"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CATEGORY_LABELS, CATEGORY_ORDER, type MenuItem } from "@/lib/menu-meta";
import { DishRow } from "./menu-ui";
import { fetchJson } from "@/lib/fetch-json";

type Filter = "all" | "veg" | "jain" | "signature";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "veg", label: "Veg" },
  { id: "jain", label: "Jain (No Onion-Garlic)" },
  { id: "signature", label: "Chef's Signature" },
];

const POLL_MS = 15_000;

export function MenuExplorer({ initial, initialLive = true }: { initial: MenuItem[]; initialLive?: boolean }) {
  const [items, setItems] = useState(initial);
  const [filter, setFilter] = useState<Filter>("all");
  const [active, setActive] = useState<string>(CATEGORY_ORDER[0]);
  const [updated, setUpdated] = useState<Date | null>(null);
  const [stale, setStale] = useState(false);
  const [live, setLive] = useState(initialLive);
  const sections = useRef<Record<string, HTMLElement | null>>({});

  // Live sync: sold-out changes made on the floor appear here without a reload.
  const refresh = useCallback(async () => {
    const res = await fetchJson<{ items: MenuItem[]; live: boolean }>("/api/menu");
    if (!res.ok || !Array.isArray(res.data.items) || res.data.items.length === 0) {
      setStale(true);
      return;
    }
    setItems(res.data.items);
    setLive(res.data.live !== false);
    setUpdated(new Date());
    setStale(false);
  }, []);
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, POLL_MS);
    const onVis = () => document.visibilityState === "visible" && void refresh();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [refresh]);

  const visible = useMemo(
    () =>
      items.filter((i) => {
        if (filter === "veg") return i.veg;
        if (filter === "jain") return i.jain;
        if (filter === "signature") return i.signature;
        return true;
      }),
    [items, filter],
  );
  const byCat = useMemo(() => CATEGORY_ORDER.map((c) => ({ c, list: visible.filter((i) => i.category === c) })).filter((g) => g.list.length), [visible]);

  // Scroll-spy for the category rail
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive((hit.target as HTMLElement).dataset.cat!);
      },
      { rootMargin: "-140px 0px -65% 0px" },
    );
    Object.values(sections.current).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [byCat.length, filter]);

  const timeLabel = updated?.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

  return (
    <>
      <div className="menu-bar sticky z-20 border-b hairline bg-paper/90 backdrop-blur-xl">
        <div className="mx-auto max-w-5xl px-5 py-3 md:px-12">
          <div className="no-scrollbar flex gap-2 overflow-x-auto" role="group" aria-label="Filter dishes">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
                className={`shrink-0 rounded-full border px-4 py-2 text-[0.95rem] transition-colors ${
                  filter === f.id ? "border-door bg-door text-paper" : "border-door/30 text-ink/80 hover:border-door"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <nav aria-label="Menu sections" className="no-scrollbar mt-2.5 flex gap-6 overflow-x-auto text-[0.98rem]">
            {byCat.map(({ c }) => (
              <a
                key={c}
                href={`#cat-${c}`}
                className={`shrink-0 border-b-2 pb-1 transition-colors ${active === c ? "border-brass text-door" : "border-transparent text-ink/60 hover:text-door"}`}
              >
                {CATEGORY_LABELS[c].label}
              </a>
            ))}
          </nav>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-5 md:px-12">
        <p className="mt-5 flex items-center gap-2 text-sm text-ink/60" aria-live="polite">
          <span className={`h-1.5 w-1.5 rounded-full ${stale || !live ? "bg-leather" : "live-dot bg-[#2f8f4e]"}`} aria-hidden />
          {stale
            ? "Reconnecting. Showing the last menu we loaded."
            : !live
              ? "Showing our standard menu. Live availability is reconnecting, so please confirm with your server."
              : timeLabel
                ? `Live menu, updated ${timeLabel}`
                : "Live menu. Sold-out dishes update automatically."}
        </p>

        {byCat.length === 0 ? (
          <p className="py-20 text-center text-ink/60">No dishes match that filter right now. Try another.</p>
        ) : (
          byCat.map(({ c, list }) => (
            <section key={c} id={`cat-${c}`} data-cat={c} ref={(el) => void (sections.current[c] = el)} className="scroll-mt-44 pt-16 md:pt-20">
              <h2 className="font-display text-[clamp(2.4rem,4.6vw,3.6rem)] font-light leading-none text-door">{CATEGORY_LABELS[c].label}</h2>
              <p className="mt-3 font-display text-xl italic text-ink/60">{CATEGORY_LABELS[c].blurb}</p>
              <div className="brass-rule mt-6" aria-hidden />
              <ul className="divide-y divide-door/12">
                {list.map((it) => (
                  <DishRow key={it.id} item={it} />
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </>
  );
}

"use client";
import { useMemo, useState } from "react";
import { CATEGORY_LABELS, CATEGORY_ORDER, type MenuItem } from "@/lib/menu-meta";
import { menuCategories, type MenuCategory } from "@/lib/validators";
import { opsApi } from "./api";

export function StockManager({ base, initial }: { base: string; initial: MenuItem[] }) {
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState("");
  const [onlySold, setOnlySold] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ name: "", description: "", category: "small" as MenuCategory, priceInr: "", veg: true, jain: false, signature: false });

  const patch = async (it: MenuItem, body: Partial<MenuItem>, okText: string) => {
    const prev = items;
    setItems((l) => l.map((x) => (x.id === it.id ? { ...x, ...body } : x)));
    const r = await opsApi<{ item: MenuItem }>(base, `/menu/${it.id}`, "PATCH", body);
    if (!r.ok) {
      setItems(prev);
      setMsg({ kind: "err", text: r.data.error ?? "Couldn't save." });
    } else {
      setItems((l) => l.map((x) => (x.id === it.id ? r.data.item : x)));
      setMsg({ kind: "ok", text: `${it.name}: ${okText}` });
    }
  };

  const shown = useMemo(
    () => items.filter((i) => (!onlySold || i.soldOut) && (!q || i.name.toLowerCase().includes(q.toLowerCase()))),
    [items, q, onlySold],
  );
  const soldCount = items.filter((i) => i.soldOut && i.active).length;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const r = await opsApi<{ item: MenuItem }>(base, "/menu", "POST", { ...draft, priceInr: Number(draft.priceInr) });
    if (!r.ok) return setMsg({ kind: "err", text: r.data.error ?? "Couldn't add the dish." });
    setItems((l) => [...l, r.data.item]);
    setDraft({ ...draft, name: "", description: "", priceInr: "" });
    setAdding(false);
    setMsg({ kind: "ok", text: `${r.data.item.name} added. It's live on the menu.` });
  }

  const input = "min-h-11 rounded-xl border border-paper/25 bg-paper/5 px-3 text-paper placeholder:text-paper/35";
  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <input className={`${input} w-full sm:w-72`} placeholder="Search dishes" aria-label="Search dishes" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" aria-pressed={onlySold} onClick={() => setOnlySold((v) => !v)} className={`min-h-11 rounded-full border px-4 text-sm ${onlySold ? "border-amber bg-amber text-night" : "border-paper/25"}`}>
          Sold out now ({soldCount})
        </button>
        <button type="button" className="btn btn-brass !min-h-11 !py-2 sm:ml-auto" onClick={() => setAdding((v) => !v)}>
          {adding ? "Close" : "Add a dish"}
        </button>
      </div>

      {msg && (
        <p role={msg.kind === "err" ? "alert" : "status"} className={`mt-4 rounded-xl px-4 py-3 ${msg.kind === "err" ? "bg-[#a3382a]/25 text-[#ffd2c9]" : "bg-[#2f8f4e]/20 text-[#bff0cd]"}`}>
          {msg.text}
        </p>
      )}

      {adding && (
        <form onSubmit={add} className="mt-4 grid gap-3 rounded-2xl border hairline bg-paper/5 p-4 sm:grid-cols-2">
          <input className={input} placeholder="Dish name" required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} aria-label="Dish name" />
          <input className={input} placeholder="Price (₹)" required inputMode="numeric" value={draft.priceInr} onChange={(e) => setDraft({ ...draft, priceInr: e.target.value.replace(/\D/g, "") })} aria-label="Price in rupees" />
          <select className={input} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as MenuCategory })} aria-label="Category">
            {menuCategories.map((c) => <option key={c} value={c} className="text-ink">{CATEGORY_LABELS[c].label}</option>)}
          </select>
          <input className={input} placeholder="Short description" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} aria-label="Description" />
          <div className="flex flex-wrap gap-4 sm:col-span-2">
            {([["veg", "Vegetarian"], ["jain", "Jain option (no onion-garlic)"], ["signature", "Chef's signature"]] as const).map(([k, label]) => (
              <label key={k} className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-amber" checked={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.checked })} />{label}</label>
            ))}
          </div>
          <div className="sm:col-span-2"><button className="btn btn-brass !min-h-11 !py-2">Add to menu</button></div>
        </form>
      )}

      {CATEGORY_ORDER.map((c) => {
        const list = shown.filter((i) => i.category === c);
        if (!list.length) return null;
        return (
          <section key={c} className="mt-9">
            <h2 className="font-display text-2xl">{CATEGORY_LABELS[c].label}</h2>
            <ul className="mt-3 divide-y divide-paper/10 rounded-2xl border hairline bg-paper/5">
              {list.map((it) => (
                <li key={it.id} className={`flex flex-wrap items-center gap-x-5 gap-y-3 p-4 ${it.active ? "" : "opacity-50"}`}>
                  <div className="min-w-[12rem] flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-lg font-medium">
                      {it.name}
                      {it.isSample && <span className="rounded bg-paper/10 px-1.5 py-0.5 text-[0.7rem] font-normal text-paper/70" title="Seeded sample item: review its details and price">Sample</span>}
                      {it.signature && <span className="rounded bg-leather/40 px-1.5 py-0.5 text-[0.7rem] font-normal text-[#f5d3b3]">Signature</span>}
                      {it.jain && <span className="rounded bg-[#d8f34a] px-1.5 py-0.5 text-[0.7rem] font-semibold text-[#1d2a00]">Jain option</span>}
                      {!it.active && <span className="rounded bg-paper/15 px-1.5 py-0.5 text-[0.7rem]">Archived</span>}
                    </p>
                    {it.description && <p className="text-sm text-paper/55">{it.description}</p>}
                  </div>
                  <PriceField it={it} onSave={(n) => patch(it, { priceInr: n }, `price set to ₹${n}`)} />
                  <div role="group" aria-label={`Stock for ${it.name}`} className="inline-flex overflow-hidden rounded-full border border-paper/30">
                    <button type="button" aria-pressed={!it.soldOut} onClick={() => it.soldOut && patch(it, { soldOut: false }, "back on the menu")} className={`min-h-11 px-4 text-sm font-medium ${!it.soldOut ? "bg-[#2f8f4e] text-white" : "hover:bg-paper/10"}`}>Available</button>
                    <button type="button" aria-pressed={it.soldOut} onClick={() => !it.soldOut && patch(it, { soldOut: true }, "marked sold out")} className={`min-h-11 px-4 text-sm font-medium ${it.soldOut ? "bg-[#a3382a] text-white" : "hover:bg-paper/10"}`}>Sold out</button>
                  </div>
                  <button type="button" className="text-sm text-paper/50 underline underline-offset-2 hover:text-paper" onClick={() => patch(it, { active: !it.active }, it.active ? "archived (hidden from guests)" : "restored to the menu")}>
                    {it.active ? "Archive" : "Restore"}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {shown.length === 0 && <p className="mt-10 text-center text-paper/60">No dishes match.</p>}
    </div>
  );
}

function PriceField({ it, onSave }: { it: MenuItem; onSave: (n: number) => void }) {
  const [v, setV] = useState(String(it.priceInr));
  const dirty = Number(v) !== it.priceInr && v !== "";
  return (
    <label className="flex items-center gap-1.5">
      <span className="text-paper/60" aria-hidden>₹</span>
      <input
        className="min-h-11 w-24 rounded-xl border border-paper/25 bg-paper/5 px-3 text-right tabular-nums"
        inputMode="numeric"
        aria-label={`Price of ${it.name}`}
        value={v}
        onChange={(e) => setV(e.target.value.replace(/\D/g, ""))}
        onBlur={() => dirty && onSave(Number(v))}
        onKeyDown={(e) => e.key === "Enter" && (e.currentTarget.blur(), void 0)}
      />
    </label>
  );
}

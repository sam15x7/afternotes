"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { computeBoardStats, STATUS_LABEL, type BoardStats, type Reservation } from "@/lib/reservation-meta";
import { formatSlot } from "@/lib/time";
import { OCCASIONS, ZONES, ZONE_INFO } from "@/lib/zones";
import type { ReservationStatus } from "@/lib/validators";
import { opsApi } from "./api";

export function JainBadge({ big = false }: { big?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md bg-[#d8f34a] font-bold uppercase tracking-wide text-[#1d2a00] ${big ? "px-3 py-1.5 text-sm" : "px-2 py-1 text-xs"}`}>
      <svg viewBox="0 0 24 24" width={big ? 16 : 13} height={big ? 16 : 13} fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
        <path d="M5 19C5 10 10 5 20 4c0 10-5 15-15 15ZM5 19l8-8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Jain · No onion-garlic
    </span>
  );
}

const STATUS_STYLE: Record<ReservationStatus, string> = {
  pending: "bg-amber/20 text-amber border-amber/50",
  confirmed: "bg-[#2f8f4e]/25 text-[#9ee6b3] border-[#2f8f4e]/60",
  seated: "bg-[#3b82c4]/25 text-[#a9d2ff] border-[#3b82c4]/60",
  completed: "bg-paper/10 text-paper/60 border-paper/20",
  no_show: "bg-[#a3382a]/25 text-[#ffb4a6] border-[#a3382a]/60",
  cancelled: "bg-paper/5 text-paper/40 border-paper/15 line-through",
};

const ACTIONS: { status: ReservationStatus; label: string }[] = [
  { status: "confirmed", label: "Confirmed" },
  { status: "seated", label: "Seated" },
  { status: "completed", label: "Completed" },
  { status: "no_show", label: "No-show" },
];

type Filter = "all" | "pending" | "jain" | "upcoming";

export function FloorBoard({ base, initial, stats: initialStats, leads, date }: { base: string; initial: Reservation[]; stats: BoardStats; leads: number; date: string }) {
  const router = useRouter();
  const [list, setList] = useState(initial);
  const [filter, setFilter] = useState<Filter>("all");
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState("");

  // Server data wins whenever the page is refreshed (date change, auto refresh).
  useEffect(() => setList(initial), [initial]);
  useEffect(() => {
    const id = setInterval(() => document.visibilityState === "visible" && router.refresh(), 30_000);
    return () => clearInterval(id);
  }, [router]);

  const stats = useMemo(() => (list === initial ? initialStats : computeBoardStats(list)), [list, initial, initialStats]);

  async function setStatus(r: Reservation, status: ReservationStatus) {
    if (r.status === status) return;
    setBusy(r.id);
    setErr("");
    const prev = list;
    setList((l) => l.map((x) => (x.id === r.id ? { ...x, status } : x)));
    const res = await opsApi(base, `/reservations/${r.id}`, "PATCH", { status });
    setBusy(null);
    if (!res.ok) {
      setList(prev);
      setErr(res.data.error ?? "Couldn't update. Try again.");
    } else router.refresh();
  }

  const shown = list.filter((r) => {
    if (filter === "pending") return r.status === "pending";
    if (filter === "jain") return r.jain;
    if (filter === "upcoming") return r.status === "pending" || r.status === "confirmed";
    return true;
  });

  const kpi = "rounded-2xl border hairline bg-paper/5 p-4";
  return (
    <div className="mt-6">
      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className={kpi}>
          <p className="text-sm text-paper/60">Today&apos;s covers</p>
          <p className="font-display text-5xl leading-none">{stats.covers}</p>
          <p className="mt-1 text-sm text-paper/50">{stats.bookings} bookings</p>
        </div>
        <div className={kpi}>
          <p className="text-sm text-paper/60">By zone</p>
          <ul className="mt-1 space-y-0.5 text-[0.95rem]">
            {ZONES.map((z) => (
              <li key={z} className="flex justify-between"><span>{ZONE_INFO[z].short}</span><span className="tabular-nums font-medium">{stats.byZone[z]}</span></li>
            ))}
          </ul>
        </div>
        <div className={`${kpi} ${stats.pending ? "!border-amber/60" : ""}`}>
          <p className="text-sm text-paper/60">Pending confirmations</p>
          <p className="font-display text-5xl leading-none text-amber">{stats.pending}</p>
          <p className="mt-1 text-sm text-paper/50">Call or WhatsApp to confirm</p>
        </div>
        <div className={kpi}>
          <p className="text-sm text-paper/60">Private event leads</p>
          <p className="font-display text-5xl leading-none">{leads}</p>
          <p className="mt-1 text-sm text-paper/50">New in the inbox</p>
        </div>
      </section>

      {stats.jainParties > 0 && (
        <p className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border-2 border-[#d8f34a]/70 bg-[#d8f34a]/10 px-4 py-3">
          <JainBadge big />
          <span>{stats.jainParties} {stats.jainParties === 1 ? "table needs" : "tables need"} onion- and garlic-free cooking today. Brief the kitchen.</span>
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter reservations">
        {([["all", "All"], ["upcoming", "Still to arrive"], ["pending", "Pending"], ["jain", "Jain only"]] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={`rounded-full border px-4 py-2 text-sm ${filter === id ? "border-amber bg-amber text-night" : "border-paper/25 hover:border-paper/60"}`}>
            {label}
          </button>
        ))}
      </div>
      {err && <p role="alert" className="mt-3 rounded-xl bg-[#a3382a]/25 px-4 py-3 text-[#ffd2c9]">{err}</p>}

      {shown.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed hairline p-10 text-center text-paper/60">
          {list.length === 0 ? `No reservations for ${date} yet.` : "Nothing matches this filter."}
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {shown.map((r) => (
            <li key={r.id} className={`rounded-2xl border bg-paper/5 p-4 ${r.jain ? "border-[#d8f34a]/60" : "hairline"} ${r.status === "completed" || r.status === "cancelled" || r.status === "no_show" ? "opacity-70" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-baseline gap-x-3">
                    <span className="font-display text-3xl leading-none tabular-nums">{formatSlot(r.slot)}</span>
                    <span className="text-xl font-medium">{r.name}</span>
                    <span className="text-paper/70">party of {r.party}</span>
                  </p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-paper/65">
                    <span className="rounded bg-paper/10 px-2 py-0.5 text-paper/90">{ZONE_INFO[r.zone].label}</span>
                    <span className="font-mono">{r.code}</span>
                    <a href={`tel:${r.phone}`} className="underline underline-offset-2 hover:text-amber">{r.phone}</a>
                    {r.occasions.map((o) => (
                      <span key={o} className="rounded-full border border-paper/25 px-2 py-0.5 text-xs">{OCCASIONS.find((x) => x.id === o)?.label ?? o}</span>
                    ))}
                  </p>
                  {r.notes && <p className="mt-2 max-w-2xl text-paper/80">“{r.notes}”</p>}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className={`rounded-full border px-3 py-1 text-sm font-medium ${STATUS_STYLE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
                  {r.jain && <JainBadge big />}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={`Update ${r.name}`}>
                {ACTIONS.map((a) => (
                  <button
                    key={a.status}
                    type="button"
                    disabled={busy === r.id}
                    aria-pressed={r.status === a.status}
                    onClick={() => setStatus(r, a.status)}
                    className={`min-h-11 rounded-full border px-4 text-[0.95rem] font-medium transition-colors ${r.status === a.status ? "border-paper bg-paper text-night" : "border-paper/30 hover:border-amber hover:text-amber"}`}
                  >
                    {a.label}
                  </button>
                ))}
                {r.status !== "cancelled" && (
                  <button type="button" disabled={busy === r.id} onClick={() => setStatus(r, "cancelled")} className="min-h-11 rounded-full px-4 text-sm text-paper/50 hover:text-[#ffb4a6]">
                    Cancel booking
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

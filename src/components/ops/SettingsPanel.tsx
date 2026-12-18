"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Settings } from "@/lib/settings";
import { ALL_SLOTS, formatLongDate, formatSlot } from "@/lib/time";
import { ZONES, ZONE_INFO } from "@/lib/zones";
import { opsApi } from "./api";

interface Blackout { id: number; date: string; zone: string | null; fromSlot: string | null; toSlot: string | null; reason: string }

export function SettingsPanel({ base, today, initial, blackouts: initialB }: { base: string; today: string; initial: Settings; blackouts: Blackout[] }) {
  const router = useRouter();
  const [s, setS] = useState(initial);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [blackouts, setBlackouts] = useState(initialB);
  const [b, setB] = useState({ date: today, zone: "", whole: true, from: "18:00", to: "22:30", reason: "" });

  const field = "min-h-11 w-full rounded-xl border border-paper/25 bg-paper/5 px-3 text-paper";
  const card = "rounded-2xl border hairline bg-paper/5 p-5";
  const flash = (kind: "ok" | "err", text: string) => setMsg({ kind, text });

  async function save(body: Partial<Settings>, okText: string) {
    const r = await opsApi<{ settings: Settings }>(base, "/settings", "PATCH", body);
    if (!r.ok) return flash("err", r.data.error ?? "Couldn't save.");
    setS(r.data.settings);
    flash("ok", okText);
    router.refresh();
  }

  async function addBlackout(e: React.FormEvent) {
    e.preventDefault();
    const r = await opsApi<{ id: number }>(base, "/blackouts", "POST", {
      date: b.date,
      zone: b.zone || null,
      fromSlot: b.whole ? null : b.from,
      toSlot: b.whole ? null : b.to,
      reason: b.reason,
    });
    if (!r.ok) return flash("err", r.data.error ?? "Couldn't add the blackout.");
    setBlackouts((l) => [...l, { id: r.data.id, date: b.date, zone: b.zone || null, fromSlot: b.whole ? null : b.from, toSlot: b.whole ? null : b.to, reason: b.reason }].sort((x, y) => x.date.localeCompare(y.date)));
    setB({ ...b, reason: "" });
    flash("ok", "Blackout added. Guests can't book those times online.");
  }
  async function removeBlackout(id: number) {
    const r = await opsApi(base, `/blackouts?id=${id}`, "DELETE");
    if (!r.ok) return flash("err", r.data.error ?? "Couldn't remove it.");
    setBlackouts((l) => l.filter((x) => x.id !== id));
    flash("ok", "Blackout removed.");
  }

  return (
    <div className="mt-6 space-y-6">
      {msg && <p role={msg.kind === "err" ? "alert" : "status"} className={`rounded-xl px-4 py-3 ${msg.kind === "err" ? "bg-[#a3382a]/25 text-[#ffd2c9]" : "bg-[#2f8f4e]/20 text-[#bff0cd]"}`}>{msg.text}</p>}

      <section className={card}>
        <h2 className="font-display text-2xl">Slot capacity</h2>
        <p className="text-paper/60">Covers each zone can seat at the same moment. Online bookings stop when a zone is full.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {ZONES.map((z) => (
            <label key={z} className="block">
              <span className="mb-1.5 block text-sm text-paper/70">{ZONE_INFO[z].label}</span>
              <input className={field} type="number" min={0} max={300} value={s.capacity[z]} onChange={(e) => setS({ ...s, capacity: { ...s.capacity, [z]: Number(e.target.value) } })} />
            </label>
          ))}
          <label className="block">
            <span className="mb-1.5 block text-sm text-paper/70">Table time (minutes)</span>
            <select className={field} value={s.dwellMinutes} onChange={(e) => setS({ ...s, dwellMinutes: Number(e.target.value) })}>
              {[60, 90, 120, 150, 180].map((m) => <option key={m} value={m} className="text-ink">{m}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm text-paper/70">Minimum notice (minutes)</span>
            <input className={field} type="number" min={0} max={600} value={s.leadMinutes} onChange={(e) => setS({ ...s, leadMinutes: Number(e.target.value) })} />
          </label>
        </div>
        <button className="btn btn-brass mt-5 !min-h-11 !py-2" onClick={() => save({ capacity: s.capacity, dwellMinutes: s.dwellMinutes, leadMinutes: s.leadMinutes }, "Capacity saved.")}>Save capacity</button>
      </section>

      <section className={card}>
        <h2 className="font-display text-2xl">Blackout times</h2>
        <p className="text-paper/60">Close a zone, or the whole café, for a private hire or a maintenance day.</p>
        <form onSubmit={addBlackout} className="mt-4 grid gap-4 sm:grid-cols-4">
          <label className="block"><span className="mb-1.5 block text-sm text-paper/70">Date</span><input className={field} type="date" min={today} value={b.date} onChange={(e) => setB({ ...b, date: e.target.value })} required /></label>
          <label className="block"><span className="mb-1.5 block text-sm text-paper/70">Zone</span>
            <select className={field} value={b.zone} onChange={(e) => setB({ ...b, zone: e.target.value })}>
              <option value="" className="text-ink">All zones</option>
              {ZONES.map((z) => <option key={z} value={z} className="text-ink">{ZONE_INFO[z].short}</option>)}
            </select>
          </label>
          <label className="flex items-end gap-2 pb-2.5"><input type="checkbox" className="h-5 w-5 accent-amber" checked={b.whole} onChange={(e) => setB({ ...b, whole: e.target.checked })} /> Whole day</label>
          <label className="block sm:col-span-1"><span className="mb-1.5 block text-sm text-paper/70">Reason</span><input className={field} value={b.reason} onChange={(e) => setB({ ...b, reason: e.target.value })} placeholder="Private hire" /></label>
          {!b.whole && (
            <>
              <label className="block"><span className="mb-1.5 block text-sm text-paper/70">From</span><select className={field} value={b.from} onChange={(e) => setB({ ...b, from: e.target.value })}>{ALL_SLOTS.map((t) => <option key={t} value={t} className="text-ink">{formatSlot(t)}</option>)}</select></label>
              <label className="block"><span className="mb-1.5 block text-sm text-paper/70">Until (last slot blocked)</span><select className={field} value={b.to} onChange={(e) => setB({ ...b, to: e.target.value })}>{ALL_SLOTS.map((t) => <option key={t} value={t} className="text-ink">{formatSlot(t)}</option>)}</select></label>
            </>
          )}
          <div className="sm:col-span-4"><button className="btn btn-brass !min-h-11 !py-2">Add blackout</button></div>
        </form>
        {blackouts.length > 0 ? (
          <ul className="mt-5 divide-y divide-paper/10 rounded-xl border hairline">
            {blackouts.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                <span>
                  <strong>{formatLongDate(x.date)}</strong> · {x.zone ? ZONE_INFO[x.zone as keyof typeof ZONE_INFO].short : "All zones"} · {x.fromSlot && x.toSlot ? `${formatSlot(x.fromSlot)} to ${formatSlot(x.toSlot)}` : "Whole day"}
                  {x.reason && <span className="text-paper/60"> · {x.reason}</span>}
                </span>
                <button className="text-sm text-[#ffb4a6] underline underline-offset-2" onClick={() => removeBlackout(x.id)}>Remove</button>
              </li>
            ))}
          </ul>
        ) : <p className="mt-4 text-paper/50">No upcoming blackouts.</p>}
      </section>

      <section className={card}>
        <h2 className="font-display text-2xl">Events deposit (UPI)</h2>
        <p className="rounded-lg border border-[#b7791f] bg-[#fdf0cf] px-3 py-2 text-sm font-medium text-[#6b4208]">The deposit step is a demo. No real charge is made and no money moves, whatever UPI ID is set here.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="mb-1.5 block text-sm text-paper/70">UPI ID shown to guests</span><input className={field} value={s.upiId} onChange={(e) => setS({ ...s, upiId: e.target.value })} placeholder="afternotes@bank" /></label>
          <label className="block"><span className="mb-1.5 block text-sm text-paper/70">Deposit amount (₹)</span><input className={field} type="number" min={0} value={s.depositAmount} onChange={(e) => setS({ ...s, depositAmount: Number(e.target.value) })} /></label>
        </div>
        <button className="btn btn-brass mt-5 !min-h-11 !py-2" onClick={() => save({ upiId: s.upiId.trim(), depositAmount: s.depositAmount }, "UPI details saved.")}>Save UPI details</button>
      </section>
    </div>
  );
}

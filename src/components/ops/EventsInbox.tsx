"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { EVENT_STATUSES, EVENT_TYPES, type EventInquiry, type EventStatus } from "@/lib/event-meta";
import { formatLongDate } from "@/lib/time";
import { opsApi } from "./api";

const LABEL: Record<EventStatus, string> = { new: "New", contacted: "Contacted", confirmed: "Confirmed", closed: "Closed" };

export function EventsInbox({ base, initial }: { base: string; initial: EventInquiry[] }) {
  const router = useRouter();
  const [list, setList] = useState(initial);
  const [err, setErr] = useState("");
  async function setStatus(e: EventInquiry, status: EventStatus) {
    const prev = list;
    setList((l) => l.map((x) => (x.id === e.id ? { ...x, status } : x)));
    const r = await opsApi(base, `/events/${e.id}`, "PATCH", { status });
    if (!r.ok) {
      setList(prev);
      setErr(r.data.error ?? "Couldn't update.");
    } else router.refresh();
  }
  if (!list.length) return <p className="mt-10 rounded-2xl border border-dashed hairline p-10 text-center text-paper/60">No enquiries yet. They&apos;ll appear here as soon as a guest submits the events form.</p>;
  return (
    <div className="mt-6">
      {err && <p role="alert" className="mb-3 rounded-xl bg-[#a3382a]/25 px-4 py-3 text-[#ffd2c9]">{err}</p>}
      <ul className="space-y-3">
        {list.map((e) => (
          <li key={e.id} className={`rounded-2xl border bg-paper/5 p-5 ${e.status === "new" ? "border-amber/60" : "hairline"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xl font-medium">{e.name}{e.company && <span className="text-paper/60"> · {e.company}</span>}</p>
                <p className="mt-0.5 text-paper/70">{EVENT_TYPES[e.eventType]} · {e.guests} guests{e.preferredDate && ` · ${formatLongDate(e.preferredDate)}`}</p>
                <p className="mt-1 flex flex-wrap gap-x-4 text-sm">
                  <a className="underline underline-offset-2 hover:text-amber" href={`tel:${e.phone}`}>{e.phone}</a>
                  {e.email && <a className="underline underline-offset-2 hover:text-amber" href={`mailto:${e.email}`}>{e.email}</a>}
                  <span className="text-paper/50">Received {new Date(e.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</span>
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className={`rounded-full px-3 py-1 text-sm font-medium ${e.status === "new" ? "bg-amber text-night" : "bg-paper/10"}`}>{LABEL[e.status]}</span>
                {e.depositStatus === "demo_paid" ? (
                  <span className="rounded-md border border-[#b7791f] bg-[#fdf0cf] px-2 py-1 text-xs font-semibold text-[#6b4208]">Demo deposit ₹{e.depositAmount.toLocaleString("en-IN")} · {e.depositRef} · no real charge</span>
                ) : (
                  <span className="text-xs text-paper/45">No deposit</span>
                )}
              </div>
            </div>
            {e.message && <p className="mt-3 max-w-2xl text-paper/85">“{e.message}”</p>}
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={`Status for ${e.name}`}>
              {EVENT_STATUSES.map((s) => (
                <button key={s} type="button" aria-pressed={e.status === s} onClick={() => setStatus(e, s)} className={`min-h-11 rounded-full border px-4 text-sm ${e.status === s ? "border-paper bg-paper text-night" : "border-paper/30 hover:border-amber hover:text-amber"}`}>
                  {LABEL[s]}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

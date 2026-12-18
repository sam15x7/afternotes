import Link from "next/link";
import { FloorBoard } from "@/components/ops/FloorBoard";
import { OpsShell } from "@/components/ops/OpsShell";
import { listEventInquiries } from "@/lib/events";
import { requireOpsPage } from "@/lib/ops-auth";
import { opsBase } from "@/lib/ops-config";
import { computeBoardStats, listReservations } from "@/lib/reservations";
import { addDays, formatLongDate, isIsoDate, istNow } from "@/lib/time";

export default async function BoardPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const session = await requireOpsPage();
  const base = opsBase();
  const today = istNow().date;
  const { date: q } = await searchParams;
  const date = q && isIsoDate(q) ? q : today;
  const [reservations, events] = await Promise.all([listReservations(date), listEventInquiries()]);
  const stats = computeBoardStats(reservations);
  const leads = events.filter((e) => e.status === "new").length;
  const nav = "rounded-full border border-paper/25 px-3.5 py-1.5 text-sm hover:border-amber hover:text-amber";
  return (
    <OpsShell active="board" user={session.user} leads={leads}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">{date === today ? "Today" : formatLongDate(date)}</h1>
          <p className="text-paper/60">{formatLongDate(date)}</p>
        </div>
        <div className="flex gap-2">
          <Link className={nav} href={`${base}/?date=${addDays(date, -1)}`}>Previous day</Link>
          {date !== today && <Link className={nav} href={`${base || "/"}`}>Today</Link>}
          <Link className={nav} href={`${base}/?date=${addDays(date, 1)}`}>Next day</Link>
        </div>
      </div>
      <FloorBoard base={base} initial={reservations} stats={stats} leads={leads} date={date} />
    </OpsShell>
  );
}

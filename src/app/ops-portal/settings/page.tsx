import { OpsShell } from "@/components/ops/OpsShell";
import { SettingsPanel } from "@/components/ops/SettingsPanel";
import { query } from "@/lib/db";
import { listEventInquiries } from "@/lib/events";
import { requireOpsPage } from "@/lib/ops-auth";
import { opsBase } from "@/lib/ops-config";
import { getSettings } from "@/lib/settings";
import { istNow } from "@/lib/time";

export default async function SettingsPage() {
  const session = await requireOpsPage();
  const today = istNow().date;
  const [settings, events, blackouts] = await Promise.all([
    getSettings(),
    listEventInquiries(),
    query<{ id: number; date: string; zone: string | null; from_slot: string | null; to_slot: string | null; reason: string }>(
      "SELECT id, date, zone, from_slot, to_slot, reason FROM blackouts WHERE date >= $1 ORDER BY date, from_slot NULLS FIRST",
      [today],
    ),
  ]);
  return (
    <OpsShell active="settings" user={session.user} leads={events.filter((e) => e.status === "new").length}>
      <h1 className="font-display text-3xl">Settings</h1>
      <p className="mt-1 text-paper/60">Seat limits, blackout times and the UPI ID used in the events deposit step.</p>
      <SettingsPanel
        base={opsBase()}
        today={today}
        initial={settings}
        blackouts={blackouts.map((b) => ({ id: b.id, date: b.date, zone: b.zone, fromSlot: b.from_slot, toSlot: b.to_slot, reason: b.reason }))}
      />
    </OpsShell>
  );
}

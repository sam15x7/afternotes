import { EventsInbox } from "@/components/ops/EventsInbox";
import { OpsShell } from "@/components/ops/OpsShell";
import { listEventInquiries } from "@/lib/events";
import { requireOpsPage } from "@/lib/ops-auth";
import { opsBase } from "@/lib/ops-config";

export default async function EventsPage() {
  const session = await requireOpsPage();
  const events = await listEventInquiries();
  return (
    <OpsShell active="events" user={session.user} leads={events.filter((e) => e.status === "new").length}>
      <h1 className="font-display text-3xl">Events inbox</h1>
      <p className="mt-1 text-paper/60">Private dinners, birthdays and Sector V team lunches.</p>
      <EventsInbox base={opsBase()} initial={events} />
    </OpsShell>
  );
}

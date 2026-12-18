import { OpsShell } from "@/components/ops/OpsShell";
import { StockManager } from "@/components/ops/StockManager";
import { listEventInquiries } from "@/lib/events";
import { listAllMenu } from "@/lib/menu";
import { requireOpsPage } from "@/lib/ops-auth";
import { opsBase } from "@/lib/ops-config";

export default async function MenuStockPage() {
  const session = await requireOpsPage();
  const [items, events] = await Promise.all([listAllMenu(), listEventInquiries()]);
  return (
    <OpsShell active="menu" user={session.user} leads={events.filter((e) => e.status === "new").length}>
      <h1 className="font-display text-3xl">Menu stock</h1>
      <p className="mt-1 max-w-2xl text-paper/60">Tap Sold out and the dish greys out on the guest menu and homepage within seconds. Edit a price and press Enter to save.</p>
      <StockManager base={opsBase()} initial={items} />
    </OpsShell>
  );
}

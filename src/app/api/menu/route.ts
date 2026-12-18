import { guarded, json } from "@/lib/http";
import { loadPublicMenu } from "@/lib/menu";

export const dynamic = "force-dynamic";

export const GET = guarded(async () => {
  const { items, live } = await loadPublicMenu();
  return json({ items, live, at: Date.now() });
});

import { json } from "@/lib/http";
import { listPublicMenu } from "@/lib/menu";

export const dynamic = "force-dynamic";

export async function GET() {
  return json({ items: await listPublicMenu(), at: Date.now() });
}

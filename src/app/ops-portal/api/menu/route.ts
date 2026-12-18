import { json, parseBody } from "@/lib/http";
import { addMenuItem, listAllMenu } from "@/lib/menu";
import { requireOpsRequest } from "@/lib/ops-guard";
import { menuItemInput } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const guard = await requireOpsRequest(req);
  if (guard instanceof Response) return guard;
  return json({ items: await listAllMenu() });
}

export async function POST(req: Request) {
  const guard = await requireOpsRequest(req);
  if (guard instanceof Response) return guard;
  const body = await parseBody(req, menuItemInput);
  if (!body.ok) return body.res;
  return json({ item: await addMenuItem(body.data) }, 201);
}

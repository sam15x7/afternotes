import { json, parseBody, guarded } from "@/lib/http";
import { addMenuItem, listAllMenu } from "@/lib/menu";
import { requireOpsRequest } from "@/lib/ops-guard";
import { menuItemInput } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const GET = guarded(async (req: Request) => {
  const guard = await requireOpsRequest(req);
  if (guard instanceof Response) return guard;
  return json({ items: await listAllMenu() });
}, "ops");

export const POST = guarded(async (req: Request) => {
  const guard = await requireOpsRequest(req);
  if (guard instanceof Response) return guard;
  const body = await parseBody(req, menuItemInput);
  if (!body.ok) return body.res;
  return json({ item: await addMenuItem(body.data) }, 201);
}, "ops");

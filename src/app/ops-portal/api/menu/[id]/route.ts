import { json, parseBody, guarded } from "@/lib/http";
import { updateMenuItem } from "@/lib/menu";
import { requireOpsRequest } from "@/lib/ops-guard";
import { menuItemPatch } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const PATCH = guarded(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const guard = await requireOpsRequest(req);
  if (guard instanceof Response) return guard;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return json({ error: "Bad id" }, 400);
  const body = await parseBody(req, menuItemPatch);
  if (!body.ok) return body.res;
  const item = await updateMenuItem(id, body.data);
  return item ? json({ item }) : json({ error: "Not found" }, 404);
}, "ops");

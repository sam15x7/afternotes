import { z } from "zod";
import { EVENT_STATUSES, setEventStatus } from "@/lib/events";
import { json, parseBody, guarded } from "@/lib/http";
import { requireOpsRequest } from "@/lib/ops-guard";

export const dynamic = "force-dynamic";

export const PATCH = guarded(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const guard = await requireOpsRequest(req);
  if (guard instanceof Response) return guard;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return json({ error: "Bad id" }, 400);
  const body = await parseBody(req, z.object({ status: z.enum(EVENT_STATUSES) }));
  if (!body.ok) return body.res;
  const e = await setEventStatus(id, body.data.status);
  return e ? json({ inquiry: e }) : json({ error: "Not found" }, 404);
}, "ops");

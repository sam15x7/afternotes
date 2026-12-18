import { z } from "zod";
import { json, parseBody, guarded } from "@/lib/http";
import { requireOpsRequest } from "@/lib/ops-guard";
import { setReservationStatus } from "@/lib/reservations";
import { reservationStatuses } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const PATCH = guarded(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const guard = await requireOpsRequest(req);
  if (guard instanceof Response) return guard;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return json({ error: "Bad id" }, 400);
  const body = await parseBody(req, z.object({ status: z.enum(reservationStatuses) }));
  if (!body.ok) return body.res;
  const r = await setReservationStatus(id, body.data.status);
  return r ? json({ reservation: r }) : json({ error: "Not found" }, 404);
}, "ops");

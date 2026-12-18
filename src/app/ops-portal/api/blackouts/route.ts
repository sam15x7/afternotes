import { z } from "zod";
import { query } from "@/lib/db";
import { json, parseBody, guarded } from "@/lib/http";
import { requireOpsRequest } from "@/lib/ops-guard";
import { ALL_SLOTS, isIsoDate } from "@/lib/time";
import { ZONES } from "@/lib/zones";

export const dynamic = "force-dynamic";

const slot = z.string().refine((s) => ALL_SLOTS.includes(s), "Pick a slot between 7:30 AM and 10:30 PM");
const schema = z
  .object({
    date: z.string().refine(isIsoDate, "Pick a valid date"),
    zone: z.enum(ZONES).nullable(),
    fromSlot: slot.nullable(),
    toSlot: slot.nullable(),
    reason: z.string().trim().max(120).default(""),
  })
  .refine((b) => (b.fromSlot === null) === (b.toSlot === null), "Set both a start and an end time, or neither for the whole day")
  .refine((b) => !b.fromSlot || !b.toSlot || b.fromSlot <= b.toSlot, "The end time must be after the start time");

export const POST = guarded(async (req: Request) => {
  const guard = await requireOpsRequest(req);
  if (guard instanceof Response) return guard;
  const body = await parseBody(req, schema);
  if (!body.ok) return body.res;
  const b = body.data;
  const rows = await query("INSERT INTO blackouts (date, zone, from_slot, to_slot, reason) VALUES ($1,$2,$3,$4,$5) RETURNING id", [
    b.date, b.zone, b.fromSlot, b.toSlot, b.reason,
  ]);
  return json({ id: rows[0].id }, 201);
}, "ops");

export const DELETE = guarded(async (req: Request) => {
  const guard = await requireOpsRequest(req);
  if (guard instanceof Response) return guard;
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return json({ error: "Bad id" }, 400);
  await query("DELETE FROM blackouts WHERE id = $1", [id]);
  return json({ ok: true });
}, "ops");

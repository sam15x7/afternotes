import { z } from "zod";
import { json, guarded } from "@/lib/http";
import { getSlots } from "@/lib/reservations";
import { ZONES } from "@/lib/zones";

export const dynamic = "force-dynamic";

const q = z.object({ date: z.string(), zone: z.enum(ZONES), party: z.coerce.number().int().min(1).max(12) });

export const GET = guarded(async (req: Request) => {
  const url = new URL(req.url);
  const parsed = q.safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success) return json({ error: "Choose a date, zone and party size" }, 400);
  const res = await getSlots(parsed.data);
  if (!res.ok) return json({ error: res.message }, 422);
  return json({ slots: res.slots });
});

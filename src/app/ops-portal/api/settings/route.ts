import { z } from "zod";
import { json, parseBody, guarded } from "@/lib/http";
import { requireOpsRequest } from "@/lib/ops-guard";
import { getSettings, saveSetting } from "@/lib/settings";

export const dynamic = "force-dynamic";

const cap = z.number().int().min(0).max(300);
const schema = z
  .object({
    capacity: z.object({ glasshouse: cap, courtyard: cap, indoor: cap }),
    dwellMinutes: z.number().int().min(30).max(240).refine((n) => n % 30 === 0, "Use 30-minute steps"),
    leadMinutes: z.number().int().min(0).max(600),
    upiId: z.string().trim().regex(/^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z]{2,64}$/, "Enter a UPI ID like name@bank"),
    depositAmount: z.number().int().min(0).max(500000),
  })
  .partial()
  .refine((o) => Object.keys(o).length > 0, "Nothing to update");

export const GET = guarded(async (req: Request) => {
  const guard = await requireOpsRequest(req);
  if (guard instanceof Response) return guard;
  return json({ settings: await getSettings() });
}, "ops");

export const PATCH = guarded(async (req: Request) => {
  const guard = await requireOpsRequest(req);
  if (guard instanceof Response) return guard;
  const body = await parseBody(req, schema);
  if (!body.ok) return body.res;
  for (const [k, v] of Object.entries(body.data)) await saveSetting(k as never, v);
  return json({ settings: await getSettings() });
}, "ops");

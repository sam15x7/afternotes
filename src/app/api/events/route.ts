import { createEventInquiry } from "@/lib/events";
import { json, parseBody, throttlePublic, guarded } from "@/lib/http";
import { getSettings } from "@/lib/settings";
import { eventInput } from "@/lib/validators";

export const dynamic = "force-dynamic";

/** Public config for the event modal (deposit amount + UPI ID shown in the demo payment step). */
export const GET = guarded(async () => {
  const s = await getSettings();
  return json({ upiId: s.upiId, depositAmount: s.depositAmount });
});

export const POST = guarded(async (req: Request) => {
  const limited = await throttlePublic(req, "event", 6);
  if (limited) return limited;
  const body = await parseBody(req, eventInput);
  if (!body.ok) return body.res;
  const e = await createEventInquiry(body.data);
  return json({ inquiry: { id: e.id, depositStatus: e.depositStatus, depositAmount: e.depositAmount, depositRef: e.depositRef } }, 201);
});

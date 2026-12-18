import { json, parseBody, throttlePublic, guarded } from "@/lib/http";
import { createReservation } from "@/lib/reservations";
import { reservationInput } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const POST = guarded(async (req: Request) => {
  const limited = await throttlePublic(req, "reserve", 12);
  if (limited) return limited;
  const body = await parseBody(req, reservationInput);
  if (!body.ok) return body.res;
  const result = await createReservation(body.data);
  if (!result.ok) return json({ error: result.message, code: result.error }, 409);
  const r = result.reservation;
  return json(
    {
      reservation: { code: r.code, name: r.name, date: r.date, slot: r.slot, party: r.party, zone: r.zone, jain: r.jain, status: r.status },
    },
    201,
  );
});

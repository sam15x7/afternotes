import { randomInt } from "node:crypto";
import { query, tx, type Queryable } from "./db";
import { computeSlots, fits, isBlackedOut, type Blackout, type Held, type SlotAvailability } from "./capacity";
import { getSettings } from "./settings";
import { addDays, istNow, isIsoDate, toMinutes } from "./time";
import type { ReservationInput, ReservationStatus } from "./validators";
import type { Zone } from "./zones";
import { ZONE_INFO } from "./zones";

/** Statuses that still occupy a table. Completed / no-show / cancelled free it up. */
export const HOLDING_STATUSES = ["pending", "confirmed", "seated"] as const;

import type { Reservation } from "./reservation-meta";
export { computeBoardStats, STATUS_LABEL, type BoardStats, type Reservation } from "./reservation-meta";

type ReservationRow = {
  id: number;
  code: string;
  name: string;
  phone: string;
  email: string | null;
  date: string;
  slot: string;
  party_size: number;
  zone: Zone;
  jain: boolean;
  occasions: string[];
  notes: string;
  status: ReservationStatus;
  created_at: Date | string;
};

export function mapReservation(r: ReservationRow): Reservation {
  return {
    id: r.id,
    code: r.code,
    name: r.name,
    phone: r.phone,
    email: r.email,
    date: r.date,
    slot: r.slot,
    party: r.party_size,
    zone: r.zone,
    jain: r.jain,
    occasions: r.occasions ?? [],
    notes: r.notes,
    status: r.status,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L
export function generateCode(): string {
  let s = "";
  for (let i = 0; i < 5; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `AN-${s}`;
}

async function loadHeld(q: Queryable, date: string, zone: string): Promise<Held[]> {
  const rows = await q.query<{ slot: string; party_size: number }>(
    `SELECT slot, party_size FROM reservations
     WHERE date = $1 AND zone = $2 AND status = ANY($3::text[])`,
    [date, zone, HOLDING_STATUSES as unknown as string[]],
  );
  return rows.map((r) => ({ slot: r.slot, party: r.party_size }));
}

async function loadBlackouts(q: Queryable, date: string): Promise<Blackout[]> {
  const rows = await q.query<{ zone: string | null; from_slot: string | null; to_slot: string | null }>(
    "SELECT zone, from_slot, to_slot FROM blackouts WHERE date = $1",
    [date],
  );
  return rows.map((r) => ({ zone: r.zone, fromSlot: r.from_slot, toSlot: r.to_slot }));
}

export type BookingError = "invalid_date" | "past" | "too_far" | "blackout" | "full" | "too_large";
export type BookingResult = { ok: true; reservation: Reservation } | { ok: false; error: BookingError; message: string };

function fail(error: BookingError, message: string): BookingResult {
  return { ok: false, error, message };
}

export async function getSlots(
  input: { date: string; zone: Zone; party: number },
  now: Date = new Date(),
): Promise<{ ok: true; slots: SlotAvailability[] } | { ok: false; message: string }> {
  if (!isIsoDate(input.date)) return { ok: false, message: "Pick a valid date" };
  const settings = await getSettings();
  const today = istNow(now);
  if (input.date < today.date) return { ok: false, message: "That date has passed" };
  if (input.date > addDays(today.date, settings.advanceDays)) {
    return { ok: false, message: `Tables open up to ${settings.advanceDays} days ahead` };
  }
  const q = { query };
  const [held, blackouts] = await Promise.all([loadHeld(q, input.date, input.zone), loadBlackouts(q, input.date)]);
  const slots = computeSlots({
    held,
    blackouts,
    zone: input.zone,
    party: input.party,
    capacity: settings.capacity[input.zone],
    dwellMinutes: settings.dwellMinutes,
    earliestMinute: input.date === today.date ? today.minutes + settings.leadMinutes : undefined,
  });
  return { ok: true, slots };
}

/**
 * Books a table. The advisory lock on (date, zone) serialises concurrent bookings for the same
 * zone-day, so two guests can never both take the last covers: the second one re-reads the
 * committed rows after the first commits and is turned away.
 */
export async function createReservation(input: ReservationInput, now: Date = new Date()): Promise<BookingResult> {
  const today = istNow(now);
  const settings = await getSettings();
  if (input.date < today.date) return fail("invalid_date", "That date has passed. Pick today or later.");
  if (input.date > addDays(today.date, settings.advanceDays)) {
    return fail("too_far", `We take bookings up to ${settings.advanceDays} days ahead.`);
  }
  if (input.date === today.date && toMinutes(input.slot) < today.minutes + settings.leadMinutes) {
    return fail("past", "That time is too soon to book online. Pick a later slot or call us.");
  }
  if (input.party > settings.capacity[input.zone]) {
    return fail("too_large", "That party is larger than this zone seats. Try another zone or enquire about a private event.");
  }

  return tx(async (q) => {
    await q.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [`res|${input.date}|${input.zone}`]);

    const blackouts = await loadBlackouts(q, input.date);
    if (isBlackedOut(blackouts, input.zone, input.slot)) {
      return fail("blackout", `${ZONE_INFO[input.zone].short} isn't taking bookings at that time. Try another slot.`);
    }
    const held = await loadHeld(q, input.date, input.zone);
    if (!fits(held, input.slot, input.party, settings.capacity[input.zone], settings.dwellMinutes)) {
      return fail("full", `${ZONE_INFO[input.zone].short} is full at that time. Try another slot or zone.`);
    }

    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateCode();
      const rows = await q.query<ReservationRow>(
        `INSERT INTO reservations (code, name, phone, email, date, slot, party_size, zone, jain, occasions, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::text[],$11)
         ON CONFLICT (code) DO NOTHING
         RETURNING *`,
        [
          code, input.name, input.phone, input.email ?? null, input.date, input.slot,
          input.party, input.zone, input.jain, input.occasions, input.notes,
        ],
      );
      if (rows[0]) return { ok: true as const, reservation: mapReservation(rows[0]) };
    }
    throw new Error("Could not allocate a confirmation code");
  });
}

export async function listReservations(date: string): Promise<Reservation[]> {
  const rows = await query<ReservationRow>(
    "SELECT * FROM reservations WHERE date = $1 ORDER BY slot, created_at, id",
    [date],
  );
  return rows.map(mapReservation);
}

export async function setReservationStatus(id: number, status: ReservationStatus): Promise<Reservation | null> {
  const rows = await query<ReservationRow>("UPDATE reservations SET status = $2 WHERE id = $1 RETURNING *", [id, status]);
  return rows[0] ? mapReservation(rows[0]) : null;
}

import { beforeEach, describe, expect, it } from "vitest";
import { query } from "../src/lib/db";
import { computeBoardStats, createReservation, getSlots, listReservations, setReservationStatus } from "../src/lib/reservations";
import { saveSetting } from "../src/lib/settings";
import { reservationInput } from "../src/lib/validators";
import { FUTURE, NOW, booking, resetDb } from "./helpers";

const make = (over: Record<string, unknown> = {}) => createReservation(reservationInput.parse(booking(over)), NOW);

beforeEach(async () => {
  await resetDb();
  await saveSetting("capacity", { glasshouse: 10, courtyard: 10, indoor: 10 });
});

describe("reservation capacity & clash checks", () => {
  it("accepts bookings until the zone is full, then turns the next one away", async () => {
    expect((await make({ party: 6 })).ok).toBe(true);
    const over = await make({ party: 5 });
    expect(over).toMatchObject({ ok: false, error: "full" });
    expect((await make({ party: 4 })).ok).toBe(true);
    expect(await make({ party: 1 })).toMatchObject({ ok: false, error: "full" });
  });

  it("treats overlapping stays as a clash and frees the table after the dwell window", async () => {
    await make({ party: 10, slot: "20:00" });
    expect(await make({ party: 1, slot: "21:00" })).toMatchObject({ ok: false, error: "full" });
    expect(await make({ party: 1, slot: "21:30" })).toMatchObject({ ok: true });
  });

  it("keeps zones independent", async () => {
    await make({ party: 10, zone: "glasshouse" });
    expect((await make({ party: 10, zone: "courtyard" })).ok).toBe(true);
    expect((await make({ party: 10, zone: "indoor" })).ok).toBe(true);
  });

  it("is clash-safe under concurrent requests: never oversells the last covers", async () => {
    await saveSetting("capacity", { glasshouse: 8, courtyard: 8, indoor: 8 });
    const results = await Promise.all(Array.from({ length: 12 }, () => make({ party: 2 })));
    expect(results.filter((r) => r.ok)).toHaveLength(4);
    expect(results.filter((r) => !r.ok)).toHaveLength(8);
    const [{ covers }] = await query<{ covers: number }>("SELECT sum(party_size)::int AS covers FROM reservations");
    expect(covers).toBe(8);
  });

  it("frees capacity when a booking is cancelled or marked no-show", async () => {
    const first = await make({ party: 10 });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(await make({ party: 2 })).toMatchObject({ ok: false });
    await setReservationStatus(first.reservation.id, "no_show");
    expect((await make({ party: 2 })).ok).toBe(true);
  });

  it("respects blackout windows", async () => {
    await query("INSERT INTO blackouts (date, zone, from_slot, to_slot, reason) VALUES ($1,'glasshouse','19:00','21:00','Private hire')", [FUTURE]);
    expect(await make({ slot: "20:00" })).toMatchObject({ ok: false, error: "blackout" });
    expect((await make({ slot: "21:30" })).ok).toBe(true);
    expect((await make({ slot: "20:00", zone: "indoor" })).ok).toBe(true);
  });

  it("refuses past dates, slots inside the lead time, and parties above the zone size", async () => {
    expect(await make({ date: "2026-12-19" })).toMatchObject({ ok: false, error: "invalid_date" });
    // NOW is 10:30 IST on 20 Dec with a 30-minute lead
    expect(await make({ date: "2026-12-20", slot: "10:30" })).toMatchObject({ ok: false, error: "past" });
    expect((await make({ date: "2026-12-20", slot: "11:00" })).ok).toBe(true);
    expect(await make({ party: 12 })).toMatchObject({ ok: false, error: "too_large" });
    expect(await make({ date: "2027-06-30" })).toMatchObject({ ok: false, error: "too_far" });
  });

  it("reports live slot availability that matches what booking would allow", async () => {
    await make({ party: 7, slot: "13:00" });
    const res = await getSlots({ date: FUTURE, zone: "glasshouse", party: 4 }, NOW);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const state = (s: string) => res.slots.find((x) => x.slot === s)?.state;
    expect(state("13:00")).toBe("full");
    expect(state("14:00")).toBe("full");
    expect(state("14:30")).toBe("available");
    expect(res.slots.find((x) => x.slot === "13:00")?.remaining).toBe(3);
  });

  it("issues unique confirmation codes", async () => {
    await saveSetting("capacity", { glasshouse: 100, courtyard: 100, indoor: 100 });
    const rs = await Promise.all(Array.from({ length: 15 }, () => make({ party: 1 })));
    const codes = rs.flatMap((r) => (r.ok ? [r.reservation.code] : []));
    expect(new Set(codes).size).toBe(15);
    expect(codes.every((c) => /^AN-[A-HJKMNP-Z2-9]{5}$/.test(c))).toBe(true);
  });
});

describe("validation", () => {
  it("normalises Indian mobiles and rejects bad input", () => {
    expect(reservationInput.parse(booking({ phone: "098300 12345" })).phone).toBe("+919830012345");
    expect(reservationInput.parse(booking({ phone: "+91 98300-12345" })).phone).toBe("+919830012345");
    expect(reservationInput.safeParse(booking({ phone: "12345" })).success).toBe(false);
    expect(reservationInput.safeParse(booking({ party: 13 })).success).toBe(false);
    expect(reservationInput.safeParse(booking({ party: 0 })).success).toBe(false);
    expect(reservationInput.safeParse(booking({ slot: "23:00" })).success).toBe(false);
    expect(reservationInput.safeParse(booking({ slot: "07:00" })).success).toBe(false);
    expect(reservationInput.safeParse(booking({ zone: "rooftop" })).success).toBe(false);
    expect(reservationInput.safeParse(booking({ website: "http://spam" })).success).toBe(false);
  });
});

describe("Jain / No Onion-Garlic flag", () => {
  it("persists on the reservation and surfaces on the floor board", async () => {
    const jain = await make({ jain: true, occasions: ["celebration"], notes: "No onion or garlic anywhere" });
    const plain = await make({ jain: false, slot: "13:00" });
    expect(jain.ok && plain.ok).toBe(true);
    const day = await listReservations(FUTURE);
    const j = day.find((r) => r.jain);
    expect(j).toMatchObject({ jain: true, occasions: ["celebration"], notes: "No onion or garlic anywhere" });
    expect(day.filter((r) => !r.jain)).toHaveLength(1);
    expect(computeBoardStats(day)).toMatchObject({ jainParties: 1, covers: 4, bookings: 2 });
    // and it survives a status change
    if (jain.ok) await setReservationStatus(jain.reservation.id, "seated");
    expect((await listReservations(FUTURE)).find((r) => r.status === "seated")?.jain).toBe(true);
  });
});

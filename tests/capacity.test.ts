import { describe, expect, it } from "vitest";
import { computeSlots, fits, isBlackedOut, remainingCovers } from "../src/lib/capacity";

describe("capacity maths", () => {
  const held = [{ slot: "20:00", party: 6 }];

  it("holds a table for the full dwell window (90 min)", () => {
    expect(remainingCovers(held, "20:00", 10, 90)).toBe(4);
    expect(remainingCovers(held, "21:00", 10, 90)).toBe(4); // overlaps 21:00–21:30 of the 20:00 stay
    expect(remainingCovers(held, "21:30", 10, 90)).toBe(10); // the 20:00 party has left
    expect(remainingCovers(held, "18:30", 10, 90)).toBe(10); // ends exactly as they arrive
    expect(remainingCovers(held, "19:30", 10, 90)).toBe(4);
  });

  it("rejects a party that would overflow at any step of its stay", () => {
    const staggered = [
      { slot: "20:00", party: 5 },
      { slot: "21:00", party: 5 },
    ];
    // A party arriving 20:30 overlaps both: 5 + 5 at 21:00–21:30
    expect(fits(staggered, "20:30", 1, 10, 90)).toBe(false);
    expect(fits(staggered, "22:00", 10, 10, 90)).toBe(false); // 21:00 stay runs to 22:30
    expect(fits(staggered, "22:30", 10, 10, 90)).toBe(true);
  });

  it("marks blackout slots, zone-specific and whole-day", () => {
    expect(isBlackedOut([{ zone: null, fromSlot: null, toSlot: null }], "indoor", "12:00")).toBe(true);
    expect(isBlackedOut([{ zone: "courtyard", fromSlot: "19:00", toSlot: "21:00" }], "courtyard", "20:30")).toBe(true);
    expect(isBlackedOut([{ zone: "courtyard", fromSlot: "19:00", toSlot: "21:00" }], "courtyard", "21:30")).toBe(false);
    expect(isBlackedOut([{ zone: "courtyard", fromSlot: "19:00", toSlot: "21:00" }], "glasshouse", "20:00")).toBe(false);
  });

  it("builds the 7:30 AM – 10:30 PM slot list with states", () => {
    const slots = computeSlots({ held, blackouts: [], zone: "glasshouse", party: 5, capacity: 10, dwellMinutes: 90 });
    expect(slots[0].slot).toBe("07:30");
    expect(slots[slots.length - 1].slot).toBe("22:30");
    expect(slots.find((s) => s.slot === "20:00")?.state).toBe("full");
    expect(slots.find((s) => s.slot === "18:00")?.state).toBe("available");
    const past = computeSlots({ held: [], blackouts: [], zone: "indoor", party: 2, capacity: 10, dwellMinutes: 90, earliestMinute: 12 * 60 });
    expect(past.find((s) => s.slot === "11:30")?.state).toBe("past");
    expect(past.find((s) => s.slot === "12:00")?.state).toBe("available");
  });
});

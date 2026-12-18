import { describe, expect, it } from "vitest";
import { reservationIcs } from "@/lib/ics";

const NOW = Date.UTC(2026, 11, 18, 12, 0, 0);
const lines = (s: string) => s.split("\r\n");

describe("reservation calendar file", () => {
  it("converts Kolkata time to UTC (IST is UTC+5:30)", () => {
    const ics = lines(reservationIcs({ code: "AN-7K2QX", date: "2026-12-19", slot: "16:30", party: 4, zone: "courtyard" }, NOW));
    expect(ics).toContain("DTSTART:20261219T110000Z");
    expect(ics).toContain("DTEND:20261219T123000Z");
    expect(ics).toContain("DTSTAMP:20261218T120000Z");
  });

  it("handles the earliest and latest seatings without changing the day", () => {
    const early = lines(reservationIcs({ code: "AN-AAAAA", date: "2026-03-01", slot: "07:30", party: 2, zone: "glasshouse" }, NOW));
    expect(early).toContain("DTSTART:20260301T020000Z");
    const late = lines(reservationIcs({ code: "AN-BBBBB", date: "2026-03-01", slot: "22:30", party: 2, zone: "indoor" }, NOW));
    expect(late).toContain("DTSTART:20260301T170000Z");
    expect(late).toContain("DTEND:20260301T183000Z");
  });

  it("rolls the end of a booking over midnight UTC correctly", () => {
    // 05:30 IST on the 2nd is 00:00 UTC; a 03:00 IST slot would be the previous UTC day.
    const ics = lines(reservationIcs({ code: "AN-CCCCC", date: "2026-03-02", slot: "03:00", party: 2, zone: "indoor" }, NOW));
    expect(ics).toContain("DTSTART:20260301T213000Z");
    expect(ics).toContain("DTEND:20260301T230000Z");
  });

  it("escapes commas in the address and names the code and zone", () => {
    const ics = reservationIcs({ code: "AN-7K2QX", date: "2026-12-19", slot: "16:30", party: 1, zone: "courtyard" }, NOW);
    expect(ics).toContain("LOCATION:DL 5\\, Salt Lake Bypass\\, DL Block");
    expect(ics).toContain("SUMMARY:Afternotes: table for 1");
    expect(ics).toContain("Confirmation code AN-7K2QX. Outdoor Courtyard.");
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR")).toBe(true);
  });
});

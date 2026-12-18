import { SITE } from "./site";
import { ZONE_INFO, type Zone } from "./zones";

export interface IcsBooking {
  code: string;
  /** YYYY-MM-DD in Kolkata */
  date: string;
  /** HH:MM, 24h, Kolkata */
  slot: string;
  party: number;
  zone: Zone;
}

/** Tables are held for about 90 minutes (the same promise the booking form makes). */
const HOLD_MINUTES = 90;
/** India has no daylight saving, so IST is a fixed UTC+5:30. */
const IST_OFFSET_MINUTES = 330;

const stamp = (t: number) => new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const escapeText = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

/** A calendar file (.ics) for a confirmed booking, in UTC, so every calendar app shows the right Kolkata time. */
export function reservationIcs(b: IcsBooking, now = Date.now()): string {
  const [y, m, d] = b.date.split("-").map(Number);
  const [hh, mm] = b.slot.split(":").map(Number);
  const start = Date.UTC(y, m - 1, d, hh, mm) - IST_OFFSET_MINUTES * 60_000;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Afternotes//Reservation//EN",
    "BEGIN:VEVENT",
    `UID:${b.code}@afternotes`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(start + HOLD_MINUTES * 60_000)}`,
    `SUMMARY:${escapeText(`Afternotes: table for ${b.party}`)}`,
    `LOCATION:${escapeText(SITE.addressOneLine)}`,
    `DESCRIPTION:${escapeText(`Confirmation code ${b.code}. ${ZONE_INFO[b.zone].label}. Questions? ${SITE.phoneDisplay}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

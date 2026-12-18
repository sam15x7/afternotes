/** Everything the café does happens on Kolkata wall-clock time, regardless of server region. */
export const TZ = "Asia/Kolkata";

const fmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export interface IstParts {
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  minutes: number; // minutes since midnight
}

export function istNow(now: Date = new Date()): IstParts {
  const p = Object.fromEntries(fmt.formatToParts(now).map((x) => [x.type, x.value]));
  const time = `${p.hour}:${p.minute}`;
  return { date: `${p.year}-${p.month}-${p.day}`, time, minutes: toMinutes(time) };
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function fromMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** "19:30" → "7:30 PM" */
export function formatSlot(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function isIsoDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function formatLongDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

// ── Opening hours ─────────────────────────────────────────────
export const OPEN_MIN = 7 * 60 + 30; // 7:30 AM
export const CLOSE_MIN = 23 * 60 + 30; // 11:30 PM
export const LAST_SEATING_MIN = 22 * 60 + 30; // 10:30 PM
export const SLOT_STEP = 30;

export const ALL_SLOTS: string[] = (() => {
  const out: string[] = [];
  for (let m = OPEN_MIN; m <= LAST_SEATING_MIN; m += SLOT_STEP) out.push(fromMinutes(m));
  return out;
})();

export interface OpenStatus {
  open: boolean;
  label: string; // "Open now · until 11:30 PM"
  detail: string;
}

export function openStatus(now: Date = new Date()): OpenStatus {
  const { minutes } = istNow(now);
  if (minutes >= OPEN_MIN && minutes < CLOSE_MIN) {
    const left = CLOSE_MIN - minutes;
    return {
      open: true,
      label: "Open now",
      detail: left <= 60 ? `Kitchen winds down soon · closes 11:30 PM` : "Until 11:30 PM",
    };
  }
  return {
    open: false,
    label: "Closed now",
    detail: minutes < OPEN_MIN ? "Opens today at 7:30 AM" : "Opens tomorrow at 7:30 AM",
  };
}

/** Which light the glasshouse is in right now. Drives the hero scene. */
export type DayPhase = "dawn" | "day" | "dusk" | "night";
export function dayPhase(now: Date = new Date()): DayPhase {
  const { minutes } = istNow(now);
  if (minutes >= 5 * 60 && minutes < 9 * 60) return "dawn";
  if (minutes >= 9 * 60 && minutes < 16 * 60 + 45) return "day";
  if (minutes >= 16 * 60 + 45 && minutes < 19 * 60 + 15) return "dusk";
  return "night";
}

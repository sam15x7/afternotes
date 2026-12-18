import { query, type Queryable } from "./db";
import type { Zone } from "./zones";

export interface Settings {
  capacity: Record<Zone, number>; // covers per zone at any moment
  dwellMinutes: number;
  leadMinutes: number; // minimum notice for online bookings
  advanceDays: number;
  upiId: string;
  depositAmount: number;
}

export const DEFAULT_SETTINGS: Settings = {
  capacity: { glasshouse: 36, courtyard: 28, indoor: 44 },
  dwellMinutes: 90,
  leadMinutes: 30,
  advanceDays: 60,
  upiId: "afternotes@demo-upi",
  depositAmount: 5000,
};

export async function getSettings(q?: Queryable): Promise<Settings> {
  const run = q ? q.query.bind(q) : query;
  const rows = await run<{ key: string; value: unknown }>("SELECT key, value FROM settings");
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    capacity: { ...DEFAULT_SETTINGS.capacity, ...((stored.capacity as object) ?? {}) },
    dwellMinutes: Number(stored.dwellMinutes ?? DEFAULT_SETTINGS.dwellMinutes),
    leadMinutes: Number(stored.leadMinutes ?? DEFAULT_SETTINGS.leadMinutes),
    advanceDays: Number(stored.advanceDays ?? DEFAULT_SETTINGS.advanceDays),
    upiId: String(stored.upiId ?? DEFAULT_SETTINGS.upiId),
    depositAmount: Number(stored.depositAmount ?? DEFAULT_SETTINGS.depositAmount),
  };
}

export async function saveSetting(key: keyof Settings, value: unknown, q?: Queryable) {
  const run = q ? q.query.bind(q) : query;
  await run(
    `INSERT INTO settings (key, value) VALUES ($1, $2::jsonb)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
    [key, JSON.stringify(value)],
  );
}

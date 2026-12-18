import { getDb, query } from "../src/lib/db";

/** Fresh, empty in-memory Postgres state for each test. */
export async function resetDb() {
  await getDb();
  await query(
    "TRUNCATE reservations, event_inquiries, blackouts, rate_events, menu_items, settings RESTART IDENTITY",
  );
}

/** Sunday 20 Dec 2026, 10:30 IST. */
export const NOW = new Date("2026-12-20T05:00:00Z");
export const FUTURE = "2026-12-22";

export function booking(over: Record<string, unknown> = {}) {
  return {
    name: "Test Guest",
    phone: "+919830012345",
    date: FUTURE,
    slot: "20:00",
    party: 2,
    zone: "glasshouse" as const,
    jain: false,
    occasions: [] as ("date_night" | "celebration" | "work_coffee")[],
    notes: "",
    ...over,
  };
}

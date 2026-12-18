import { query } from "./db";

export interface RateResult {
  allowed: boolean;
  retryAfterSec: number;
}

/** Counts events in a sliding window stored in Postgres, so limits hold across serverless instances. */
export async function isLimited(bucket: string, key: string, max: number, windowSec: number): Promise<RateResult> {
  const rows = await query<{ n: number; oldest: Date | null }>(
    `SELECT count(*)::int AS n, min(at) AS oldest FROM rate_events
     WHERE bucket = $1 AND key = $2 AND at > now() - make_interval(secs => $3)`,
    [bucket, key, windowSec],
  );
  const { n, oldest } = rows[0];
  if (n < max) return { allowed: true, retryAfterSec: 0 };
  const retry = oldest ? Math.ceil(windowSec - (Date.now() - new Date(oldest).getTime()) / 1000) : windowSec;
  return { allowed: false, retryAfterSec: Math.max(1, retry) };
}

export async function recordEvent(bucket: string, key: string) {
  await query("INSERT INTO rate_events (bucket, key) VALUES ($1, $2)", [bucket, key]);
  // Opportunistic cleanup keeps the table tiny.
  if (Math.random() < 0.02) await query("DELETE FROM rate_events WHERE at < now() - interval '1 day'");
}

export async function clearEvents(bucket: string, key: string) {
  await query("DELETE FROM rate_events WHERE bucket = $1 AND key = $2", [bucket, key]);
}

/** Best-effort client address. On Vercel the platform sets these headers itself; elsewhere they are spoofable. */
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
    headers.get("x-real-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown"
  );
}

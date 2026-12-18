import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { clientIp, isLimited, recordEvent } from "./ratelimit";
import { OPS_UNAVAILABLE_MESSAGE, UNAVAILABLE_MESSAGE } from "./messages";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export function json(data: unknown, status = 200, extra: Record<string, string> = {}) {
  return NextResponse.json(data, { status, headers: { ...NO_STORE, ...extra } });
}

export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<{ ok: true; data: T } | { ok: false; res: NextResponse }> {
  const text = await req.text();
  if (text.length > 20_000) return { ok: false, res: json({ error: "Request too large" }, 413) };
  let raw: unknown;
  try {
    raw = JSON.parse(text || "{}");
  } catch {
    return { ok: false, res: json({ error: "Invalid JSON" }, 400) };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[String(issue.path[0] ?? "form")] ??= issue.message;
    return { ok: false, res: json({ error: Object.values(fields)[0] ?? "Check the form and try again", fields }, 422) };
  }
  return { ok: true, data: parsed.data };
}

/** Public form endpoints: N submissions per hour per client address. */
export async function throttlePublic(req: Request, bucket: string, max: number): Promise<NextResponse | null> {
  const ip = clientIp(req.headers);
  const r = await isLimited(bucket, ip, max, 3600);
  if (!r.allowed) {
    return json({ error: "Too many requests. Please try again later, or call us on +91 79802 94901." }, 429, {
      "Retry-After": String(r.retryAfterSec),
    });
  }
  await recordEvent(bucket, ip);
  return null;
}


type Handler<A extends unknown[]> = (req: Request, ...args: A) => Promise<Response>;

/**
 * Wraps a route handler so an unexpected failure (database unreachable, missing DATABASE_URL, bad schema…)
 * always answers with JSON instead of an empty 500. Browsers then show a useful message, never "Unexpected end of JSON input".
 */
export function guarded<A extends unknown[]>(fn: Handler<A>, kind: "public" | "ops" = "public"): Handler<A> {
  return async (req, ...args) => {
    try {
      return await fn(req, ...args);
    } catch (err) {
      let path = "";
      try {
        path = new URL(req.url).pathname;
      } catch {}
      console.error(`[api] ${req.method} ${kind === "ops" ? "(portal)" : path} failed:`, err instanceof Error ? err.message : err);
      return json({ error: kind === "ops" ? OPS_UNAVAILABLE_MESSAGE : UNAVAILABLE_MESSAGE, code: "unavailable" }, 503, { "Retry-After": "30" });
    }
  };
}

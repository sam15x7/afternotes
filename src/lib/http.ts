import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { clientIp, isLimited, recordEvent } from "./ratelimit";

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

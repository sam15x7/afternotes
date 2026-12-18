import { NextResponse } from "next/server";
import { z } from "zod";
import { checkCredentials } from "@/lib/ops-guard";
import { opsBase, SESSION_COOKIE } from "@/lib/ops-config";
import { json, parseBody, guarded } from "@/lib/http";
import { clearEvents, clientIp, isLimited, recordEvent } from "@/lib/ratelimit";
import { sessionCookieAttrs, signSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const schema = z.object({ username: z.string().max(100), password: z.string().max(200) });
const MAX_FAILS_PER_IP = 5;
const MAX_FAILS_PER_USER = 20;
const WINDOW_SEC = 15 * 60;

export const POST = guarded(async (req: Request) => {
  const ip = clientIp(req.headers);
  const body = await parseBody(req, schema);
  if (!body.ok) return body.res;
  const userKey = body.data.username.trim().toLowerCase().slice(0, 60);

  // Brute-force guard: per address, plus a looser global cap per username to blunt distributed guessing.
  const byIp = await isLimited("login-ip", ip, MAX_FAILS_PER_IP, WINDOW_SEC);
  const byUser = await isLimited("login-user", userKey, MAX_FAILS_PER_USER, WINDOW_SEC);
  if (!byIp.allowed || !byUser.allowed) {
    const wait = Math.max(byIp.retryAfterSec, byUser.retryAfterSec);
    return json({ error: `Too many sign-in attempts. Try again in ${Math.ceil(wait / 60)} min.` }, 429, { "Retry-After": String(wait), "X-Robots-Tag": "noindex, nofollow" });
  }

  if (!checkCredentials(body.data.username.trim(), body.data.password)) {
    await Promise.all([recordEvent("login-ip", ip), recordEvent("login-user", userKey)]);
    await new Promise((r) => setTimeout(r, 350)); // make guessing slower still
    return json({ error: "Incorrect username or password." }, 401, { "X-Robots-Tag": "noindex, nofollow" });
  }

  await clearEvents("login-ip", ip);
  const token = await signSession(body.data.username.trim());
  const res = NextResponse.json({ ok: true, next: opsBase() || "/" }, { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieAttrs(opsBase()));
  return res;
}, "ops");

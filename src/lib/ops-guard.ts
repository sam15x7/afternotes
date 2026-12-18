import { createHash, timingSafeEqual } from "node:crypto";
import { appMode, opsSlug } from "./ops-config";
import { sessionFromCookieHeader, type Session } from "./session";

const digest = (s: string) => createHash("sha256").update(s).digest();

/** Credentials come from env. Demo defaults exist only outside production. */
function configuredCredentials(): { user: string; pass: string } | null {
  const prod = process.env.NODE_ENV === "production";
  const user = process.env.OPS_USERNAME?.trim() || (prod ? "" : "manager");
  const pass = process.env.OPS_PASSWORD || (prod ? "" : "afternotes2026");
  return user && pass ? { user, pass } : null;
}

export function checkCredentials(user: string, pass: string): boolean {
  const c = configuredCredentials();
  if (!c) return false;
  const a = timingSafeEqual(digest(user), digest(c.user));
  const b = timingSafeEqual(digest(pass), digest(c.pass));
  return a && b;
}

export function opsEnabled(): boolean {
  return appMode() === "ops" || opsSlug() !== null;
}

/** For route handlers: verifies the cookie on the Request itself. */
export async function sessionFromRequest(req: Request): Promise<Session | null> {
  return sessionFromCookieHeader(req.headers.get("cookie"));
}

/**
 * Guards a mutating ops API call: needs a valid session and, because cookies are SameSite=Lax,
 * a same-origin Origin header as a second CSRF layer.
 */
export async function requireOpsRequest(req: Request): Promise<Response | Session> {
  const deny = (status: number, error: string) =>
    Response.json({ error }, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } });
  const session = await sessionFromRequest(req);
  if (!session) return deny(401, "Not signed in");
  if (req.method !== "GET" && req.method !== "HEAD") {
    const origin = req.headers.get("origin");
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (origin) {
      let originHost = "";
      try {
        originHost = new URL(origin).host;
      } catch {}
      if (!host || originHost !== host) return deny(403, "Cross-origin request blocked");
    }
  }
  return session;
}

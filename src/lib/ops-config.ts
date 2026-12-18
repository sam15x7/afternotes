/**
 * Where the staff portal lives. Resolved at request time from env so the same build can serve
 *   • combined : public site + portal at an unlinked secret slug     (default)
 *   • public   : public site only, portal does not exist             (customer-facing deployment)
 *   • ops      : portal only, at the root                            (ops.afternotes.in deployment)
 */
export type AppMode = "combined" | "public" | "ops";

export const OPS_INTERNAL_PREFIX = "/ops-portal"; // never reachable directly; middleware 404s it
const DEV_DEFAULT_SLUG = "floor-7k3q9x";
const RESERVED = new Set(["menu", "reserve", "api", "_next", "robots.txt", "sitemap.xml", "favicon.ico", "ops-portal", "icon.svg"]);

export function appMode(): AppMode {
  const m = (process.env.APP_MODE ?? "combined").toLowerCase();
  return m === "public" || m === "ops" ? m : "combined";
}

const isProd = () => process.env.NODE_ENV === "production";

/** Secret path segment for combined mode, or null when the portal must not be exposed. */
export function opsSlug(): string | null {
  const mode = appMode();
  if (mode !== "combined") return null;
  const raw = (process.env.OPS_ROUTE_SLUG ?? "").trim().replace(/^\/+|\/+$/g, "");
  const slug = raw || (isProd() ? "" : DEV_DEFAULT_SLUG);
  if (!slug) return null; // production without a slug: fail closed
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{5,}$/.test(slug) || RESERVED.has(slug.toLowerCase())) return null;
  return slug;
}

/** URL prefix for portal links ("" at the root of an ops deployment). */
export function opsBase(): string {
  if (appMode() === "ops") return "";
  const slug = opsSlug();
  return slug ? `/${slug}` : "";
}

export const SESSION_COOKIE = "an_floor";
export const SESSION_TTL_SEC = 12 * 60 * 60;

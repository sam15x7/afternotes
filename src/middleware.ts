/**
 * Edge gatekeeper for the staff portal.
 *
 *  • The portal's real files live under /ops-portal. That path is never reachable directly (404).
 *  • combined mode: /<OPS_ROUTE_SLUG>/… is rewritten onto /ops-portal/…
 *  • ops mode:      every path is rewritten onto /ops-portal/… (dedicated ops deployment)
 *  • public mode / no slug configured: the portal simply does not exist.
 *  • Everything the portal serves is noindex, no-store, and requires a signed session cookie,
 *    except the login page and login endpoint.
 */
import { NextResponse, type NextRequest } from "next/server";
import { OPS_INTERNAL_PREFIX, appMode, opsSlug } from "@/lib/ops-config";
import { sessionFromCookieHeader } from "@/lib/session";

const OPEN_PATHS = new Set(["/login", "/api/login"]);

function notFound(req: NextRequest) {
  return NextResponse.rewrite(new URL("/_not-found-ops-hidden", req.url), { status: 404 });
}

function hardenHeaders(res: NextResponse) {
  res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.headers.set("Cache-Control", "no-store, max-age=0");
  return res;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const mode = appMode();

  // The internal folder is never a public URL.
  if (pathname === OPS_INTERNAL_PREFIX || pathname.startsWith(`${OPS_INTERNAL_PREFIX}/`)) {
    return hardenHeaders(notFound(req));
  }

  let base: string | null = null; // URL prefix the portal is mounted at
  let rest = "";
  if (mode === "ops") {
    if (pathname === "/robots.txt") return NextResponse.next(); // served by app/robots.ts (disallow all)
    base = "";
    rest = pathname;
  } else {
    const slug = opsSlug();
    if (slug && (pathname === `/${slug}` || pathname.startsWith(`/${slug}/`))) {
      base = `/${slug}`;
      rest = pathname.slice(base.length);
    }
  }
  if (base === null) return NextResponse.next(); // ordinary public request

  if (rest === "") rest = "/";
  if (rest.length > 1 && rest.endsWith("/")) rest = rest.slice(0, -1);

  if (!OPEN_PATHS.has(rest)) {
    const session = await sessionFromCookieHeader(req.headers.get("cookie"));
    if (!session) {
      if (rest.startsWith("/api/")) {
        return hardenHeaders(NextResponse.json({ error: "Not signed in" }, { status: 401 }));
      }
      const url = req.nextUrl.clone();
      url.pathname = `${base}/login`;
      url.search = "";
      return hardenHeaders(NextResponse.redirect(url));
    }
  }

  const target = req.nextUrl.clone();
  target.pathname = `${OPS_INTERNAL_PREFIX}${rest === "/" ? "" : rest}`;
  return hardenHeaders(NextResponse.rewrite(target));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};

import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { middleware } from "../src/middleware";
import { signSession, verifySession, parseCookie } from "../src/lib/session";
import { SESSION_COOKIE } from "../src/lib/ops-config";
import { checkCredentials } from "../src/lib/ops-guard";

const SLUG = "floor-test-slug";
const url = (p: string) => `http://localhost:3000${p}`;
const req = (p: string, cookie?: string) => new NextRequest(url(p), { headers: cookie ? { cookie } : {} });
const rewriteOf = (r: Response) => r.headers.get("x-middleware-rewrite");

const saved = { ...process.env };
afterEach(() => {
  for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k];
  Object.assign(process.env, saved);
});

describe("signed session cookie", () => {
  it("round-trips a valid token", async () => {
    const t = await signSession("manager");
    expect(await verifySession(t)).toMatchObject({ user: "manager" });
  });
  it("rejects tampered payloads, forged signatures, junk and expired tokens", async () => {
    const t = await signSession("manager");
    const [payload, sig] = t.split(".");
    const forgedPayload = btoa(JSON.stringify({ u: "owner", exp: 9999999999 })).replace(/=+$/, "");
    expect(await verifySession(`${forgedPayload}.${sig}`)).toBeNull();
    expect(await verifySession(`${payload}.${sig.slice(0, -2)}AA`)).toBeNull();
    expect(await verifySession(`${payload}.`)).toBeNull();
    expect(await verifySession("garbage")).toBeNull();
    expect(await verifySession(undefined)).toBeNull();
    expect(await verifySession(`${payload}.${sig}.extra`)).toBeNull();
    const old = await signSession("manager", Date.now() - 13 * 3600_000);
    expect(await verifySession(old)).toBeNull();
  });
  it("is invalid once the signing secret changes", async () => {
    const t = await signSession("manager");
    process.env.SESSION_SECRET = "a-completely-different-secret-value";
    expect(await verifySession(t)).toBeNull();
  });
  it("fails closed in production without a SESSION_SECRET", async () => {
    const t = await signSession("manager");
    (process.env as Record<string, string>).NODE_ENV = "production";
    delete process.env.SESSION_SECRET;
    await expect(signSession("manager")).rejects.toThrow(/SESSION_SECRET/);
    expect(await verifySession(t)).toBeNull();
  });
  it("parses cookie headers", () => {
    expect(parseCookie("a=1; an_floor=abc.def; b=2", SESSION_COOKIE)).toBe("abc.def");
    expect(parseCookie(null, SESSION_COOKIE)).toBeUndefined();
  });
});

describe("credentials", () => {
  it("accepts the configured pair only", () => {
    expect(checkCredentials("manager", "afternotes2026")).toBe(true);
    expect(checkCredentials("manager", "afternotes2027")).toBe(false);
    expect(checkCredentials("Manager", "afternotes2026")).toBe(false);
    expect(checkCredentials("", "")).toBe(false);
  });
  it("has no demo defaults in production", () => {
    (process.env as Record<string, string>).NODE_ENV = "production";
    delete process.env.OPS_USERNAME;
    delete process.env.OPS_PASSWORD;
    expect(checkCredentials("manager", "afternotes2026")).toBe(false);
  });
});

describe("middleware: the portal is hidden and gated", () => {
  it("redirects signed-out visitors to the login page, with noindex and no-store", async () => {
    const r = await middleware(req(`/${SLUG}`));
    expect(r.status).toBe(307);
    expect(new URL(r.headers.get("location")!).pathname).toBe(`/${SLUG}/login`);
    expect(r.headers.get("x-robots-tag")).toMatch(/noindex, nofollow/);
    expect(r.headers.get("cache-control")).toMatch(/no-store/);
    for (const p of ["/menu", "/events", "/settings"]) {
      expect((await middleware(req(`/${SLUG}${p}`))).status).toBe(307);
    }
  });

  it("serves the login page (rewritten internally) with X-Robots-Tag", async () => {
    const r = await middleware(req(`/${SLUG}/login`));
    expect(rewriteOf(r)).toContain("/ops-portal/login");
    expect(r.headers.get("x-robots-tag")).toMatch(/noindex, nofollow/);
  });

  it("answers 401 JSON for signed-out API calls", async () => {
    const r = await middleware(req(`/${SLUG}/api/menu`));
    expect(r.status).toBe(401);
    expect(await r.json()).toEqual({ error: "Not signed in" });
    expect((await middleware(req(`/${SLUG}/api/reservations/1`))).status).toBe(401);
  });

  it("lets a valid session through and rejects forged or expired ones", async () => {
    const good = `${SESSION_COOKIE}=${await signSession("manager")}`;
    const ok = await middleware(req(`/${SLUG}`, good));
    expect(rewriteOf(ok)).toMatch(/\/ops-portal$/);
    expect(ok.headers.get("x-robots-tag")).toMatch(/noindex/);

    const forged = `${SESSION_COOKIE}=${btoa(JSON.stringify({ u: "x", exp: 9999999999 }))}.AAAA`;
    expect((await middleware(req(`/${SLUG}`, forged))).status).toBe(307);
    const expired = `${SESSION_COOKIE}=${await signSession("manager", Date.now() - 13 * 3600_000)}`;
    expect((await middleware(req(`/${SLUG}/menu`, expired))).status).toBe(307);
  });

  it("never exposes the internal /ops-portal path directly", async () => {
    for (const p of ["/ops-portal", "/ops-portal/login", "/ops-portal/api/menu", "/ops-portal/settings"]) {
      const r = await middleware(req(p, `${SESSION_COOKIE}=${await signSession("manager")}`));
      expect(r.status).toBe(404);
    }
  });

  it("leaves public pages untouched: no portal headers, no rewrite", async () => {
    for (const p of ["/", "/menu", "/api/menu", "/admin", "/robots.txt"]) {
      const r = await middleware(req(p));
      expect(r.headers.get("x-middleware-next")).toBe("1");
      expect(rewriteOf(r)).toBeNull();
      expect(r.headers.get("x-robots-tag")).toBeNull();
    }
  });

  it("does not match a slug prefix by accident", async () => {
    const r = await middleware(req(`/${SLUG}-nope`));
    expect(r.headers.get("x-middleware-next")).toBe("1");
  });

  it("public mode: the portal does not exist at all", async () => {
    process.env.APP_MODE = "public";
    const r = await middleware(req(`/${SLUG}/login`));
    expect(r.headers.get("x-middleware-next")).toBe("1"); // falls through to a plain 404
  });

  it("production without OPS_ROUTE_SLUG: fails closed", async () => {
    (process.env as Record<string, string>).NODE_ENV = "production";
    delete process.env.OPS_ROUTE_SLUG;
    const r = await middleware(req("/floor-7k3q9x/login")); // the dev default must not leak into production
    expect(r.headers.get("x-middleware-next")).toBe("1");
  });

  it("rejects slugs that would collide with public routes or are too guessable", async () => {
    for (const bad of ["menu", "admin", "api", "ops"]) {
      process.env.OPS_ROUTE_SLUG = bad;
      const r = await middleware(req(`/${bad}/login`));
      expect(rewriteOf(r)).toBeNull();
    }
  });

  it("ops deployment mode: everything is gated, and robots is disallow-all", async () => {
    process.env.APP_MODE = "ops";
    const anon = await middleware(req("/"));
    expect(anon.status).toBe(307);
    expect(new URL(anon.headers.get("location")!).pathname).toBe("/login");
    expect(rewriteOf(await middleware(req("/login")))).toContain("/ops-portal/login");
    const authed = await middleware(req("/menu", `${SESSION_COOKIE}=${await signSession("manager")}`));
    expect(rewriteOf(authed)).toContain("/ops-portal/menu");
    expect((await middleware(req("/api/menu"))).status).toBe(401);
    const { default: robots } = await import("../src/app/robots");
    expect(robots().rules).toEqual([{ userAgent: "*", disallow: "/" }]);
    const { default: sitemap } = await import("../src/app/sitemap");
    expect(sitemap()).toEqual([]);
  });
});

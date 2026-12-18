import { beforeEach, describe, expect, it } from "vitest";
import { query } from "../src/lib/db";
import { seedAll } from "../src/lib/seed";
import { signSession } from "../src/lib/session";
import { SESSION_COOKIE } from "../src/lib/ops-config";
import { POST as login } from "../src/app/ops-portal/api/login/route";
import { PATCH as patchReservation } from "../src/app/ops-portal/api/reservations/[id]/route";
import { PATCH as patchMenu } from "../src/app/ops-portal/api/menu/[id]/route";
import { PATCH as patchSettings } from "../src/app/ops-portal/api/settings/route";
import { GET as publicMenu } from "../src/app/api/menu/route";
import { POST as reserve } from "../src/app/api/reservations/route";
import { GET as slotsApi } from "../src/app/api/slots/route";
import { POST as inquire } from "../src/app/api/events/route";
import { resetDb } from "./helpers";

const H = { "content-type": "application/json", host: "localhost:3000" };
const json = (body: unknown, headers: Record<string, string> = {}, method = "POST", path = "/x") =>
  new Request(`http://localhost:3000${path}`, { method, headers: { ...H, ...headers }, body: JSON.stringify(body) });
const ctx = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) });
const authed = async () => ({ cookie: `${SESSION_COOKIE}=${await signSession("manager")}` });

beforeEach(async () => {
  await resetDb();
  await seedAll();
});

describe("ops login & brute-force protection", () => {
  const attempt = (password: string, ip = "203.0.113.7", username = "manager") =>
    login(json({ username, password }, { "x-forwarded-for": ip }));

  it("sets an HttpOnly, SameSite=Lax session cookie on success (Secure in production)", async () => {
    const r = await attempt("afternotes2026");
    expect(r.status).toBe(200);
    const c = r.headers.get("set-cookie")!;
    expect(c).toMatch(new RegExp(`^${SESSION_COOKIE}=`));
    expect(c).toMatch(/HttpOnly/i);
    expect(c).toMatch(/SameSite=lax/i);
    expect(c).toMatch(/Path=\/floor-test-slug/);
    expect(c).not.toMatch(/;\s*Secure/i); // test env is http

    (process.env as Record<string, string>).NODE_ENV = "production";
    process.env.SESSION_SECRET = "prod-secret-prod-secret-prod-secret";
    const prod = await attempt("afternotes2026", "198.51.100.9");
    expect(prod.headers.get("set-cookie")).toMatch(/;\s*Secure/i);
    (process.env as Record<string, string>).NODE_ENV = "test";
  });

  it("rejects wrong credentials without setting a cookie", async () => {
    const r = await attempt("wrong");
    expect(r.status).toBe(401);
    expect(r.headers.get("set-cookie")).toBeNull();
  });

  it("locks an address out after 5 failures, even for the right password", async () => {
    for (let i = 0; i < 5; i++) expect((await attempt(`bad${i}`)).status).toBe(401);
    const blocked = await attempt("afternotes2026");
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(blocked.headers.get("set-cookie")).toBeNull();
    // a different address is unaffected
    expect((await attempt("afternotes2026", "198.51.100.77")).status).toBe(200);
  }, 20000);

  it("caps distributed guessing against one username", async () => {
    for (let i = 0; i < 20; i++) await query("INSERT INTO rate_events (bucket, key) VALUES ('login-user', 'manager')");
    expect((await attempt("afternotes2026", "192.0.2.50")).status).toBe(429);
  });

  it("a successful sign-in clears that address's failure count", async () => {
    for (let i = 0; i < 3; i++) await attempt("nope");
    expect((await attempt("afternotes2026")).status).toBe(200);
    for (let i = 0; i < 4; i++) expect((await attempt("nope")).status).toBe(401);
  }, 20000);
});

describe("ops API is protected", () => {
  it("rejects every mutation without a session (401)", async () => {
    expect((await patchReservation(json({ status: "seated" }, {}, "PATCH"), ctx(1))).status).toBe(401);
    expect((await patchMenu(json({ soldOut: true }, {}, "PATCH"), ctx(1))).status).toBe(401);
    expect((await patchSettings(json({ upiId: "a@b" }, {}, "PATCH"))).status).toBe(401);
    const [{ status }] = await query<{ status: string }>("SELECT status FROM reservations WHERE code = 'DEMO-05'");
    expect(status).toBe("pending");
  });

  it("rejects forged cookies and cross-origin writes", async () => {
    const forged = { cookie: `${SESSION_COOKIE}=eyJ1IjoibWUiLCJleHAiOjk5OTk5OTk5OTl9.AAAA` };
    expect((await patchMenu(json({ soldOut: true }, forged, "PATCH"), ctx(1))).status).toBe(401);
    const cross = { ...(await authed()), origin: "https://evil.example" };
    expect((await patchMenu(json({ soldOut: true }, cross, "PATCH"), ctx(1))).status).toBe(403);
  });

  it("lets a signed-in manager update reservations (1-click statuses) and validates input", async () => {
    const h = await authed();
    const [{ id }] = await query<{ id: number }>("SELECT id FROM reservations WHERE code = 'DEMO-05'");
    for (const status of ["confirmed", "seated", "completed", "no_show"]) {
      const r = await patchReservation(json({ status }, h, "PATCH"), ctx(id));
      expect(r.status).toBe(200);
      expect((await r.json()).reservation.status).toBe(status);
    }
    expect((await patchReservation(json({ status: "teleported" }, h, "PATCH"), ctx(id))).status).toBe(422);
    expect((await patchReservation(json({ status: "seated" }, h, "PATCH"), ctx(999999))).status).toBe(404);
  });
});

describe("end to end: floor → guest menu, guest → floor", () => {
  it("Sold Out toggled by staff greys the dish on the public menu API immediately", async () => {
    const before = (await (await publicMenu(new Request("http://localhost/api/menu"))).json()).items.find((i: { slug: string }) => i.slug === "avocado-bao");
    expect(before.soldOut).toBe(false);
    const r = await patchMenu(json({ soldOut: true }, await authed(), "PATCH"), ctx(before.id));
    expect(r.status).toBe(200);
    const after = (await (await publicMenu(new Request("http://localhost/api/menu"))).json()).items.find((i: { slug: string }) => i.slug === "avocado-bao");
    expect(after.soldOut).toBe(true);
    await patchMenu(json({ priceInr: 475 }, await authed(), "PATCH"), ctx(before.id));
    expect((await (await publicMenu(new Request("http://localhost/api/menu"))).json()).items.find((i: { slug: string }) => i.slug === "avocado-bao").priceInr).toBe(475);
  });

  it("a guest booking with the Jain flag reaches the floor board and respects live capacity", async () => {
    await patchSettings(json({ capacity: { glasshouse: 4, courtyard: 4, indoor: 4 } }, await authed(), "PATCH"));
    const body = { name: "Meera Shah", phone: "98300 12345", date: "2027-01-05", slot: "20:00", party: 4, zone: "glasshouse", jain: true, occasions: ["date_night"], notes: "" };
    const ok = await reserve(json(body, { "x-forwarded-for": "198.51.100.1" }));
    expect(ok.status).toBe(201);
    const { reservation } = await ok.json();
    expect(reservation).toMatchObject({ jain: true, status: "pending" });
    const [row] = await query<{ jain: boolean; occasions: string[] }>("SELECT jain, occasions FROM reservations WHERE code = $1", [reservation.code]);
    expect(row).toEqual({ jain: true, occasions: ["date_night"] });

    const full = await reserve(json({ ...body, name: "Late Guest", party: 1 }, { "x-forwarded-for": "198.51.100.1" }));
    expect(full.status).toBe(409);
    expect((await full.json()).code).toBe("full");

    const slots = await (await slotsApi(new Request("http://localhost:3000/api/slots?date=2027-01-05&zone=glasshouse&party=2"))).json();
    expect(slots.slots.find((s: { slot: string }) => s.slot === "20:00").state).toBe("full");
    expect(slots.slots.find((s: { slot: string }) => s.slot === "13:00").state).toBe("available");
  });

  it("rejects bots (honeypot) and malformed bookings with field errors", async () => {
    const base = { name: "Bot", phone: "98300 12345", date: "2027-01-05", slot: "20:00", party: 2, zone: "indoor" };
    expect((await reserve(json({ ...base, website: "http://spam.example" }, { "x-forwarded-for": "198.51.100.2" }))).status).toBe(422);
    const bad = await reserve(json({ ...base, phone: "123" }, { "x-forwarded-for": "198.51.100.2" }));
    expect(bad.status).toBe(422);
    expect((await bad.json()).fields.phone).toBeTruthy();
  });

  it("rate-limits public booking spam per address", async () => {
    const body = { name: "Spammer", phone: "98300 12345", date: "2027-01-05", slot: "08:00", party: 1, zone: "indoor" };
    let last = 0;
    for (let i = 0; i < 14; i++) last = (await reserve(json(body, { "x-forwarded-for": "203.0.113.99" }))).status;
    expect(last).toBe(429);
  }, 30000);

  it("records event enquiries and the demo deposit, clearly fake", async () => {
    const r = await inquire(json({ name: "Rahul J", phone: "98300 22222", eventType: "sector_v_lunch", guests: 30, company: "Acme", demoDeposit: true }, { "x-forwarded-for": "198.51.100.3" }));
    expect(r.status).toBe(201);
    const { inquiry } = await r.json();
    expect(inquiry.depositStatus).toBe("demo_paid");
    expect(inquiry.depositRef).toMatch(/^DEMO-\d{6}$/);
  });
});

#!/usr/bin/env node
/**
 * End-to-end browser check against a running server (dev or `npm start`).
 *
 *   BASE_URL=http://localhost:3000 OPS_SLUG=your-secret-slug node scripts/verify-browser.mjs
 *
 * Covers desktop + mobile viewports, the booking flow, menu filters, live sold-out sync, the staff
 * portal sign-in, and a crawl proving no public page links to or leaks the portal.
 * Screenshots land in .screenshots/. Exits non-zero on any failure.
 */
import { createRequire } from "node:module";
import fs from "node:fs";

const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const SLUG = process.env.OPS_SLUG ?? "floor-7k3q9x";
const USER = process.env.OPS_USERNAME ?? "manager";
const PASS = process.env.OPS_PASSWORD ?? "afternotes2026";
fs.mkdirSync(".screenshots", { recursive: true });

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

const browser = await chromium.launch();
const viewports = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

const jump = (page, y) => page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), y);

async function scrollThrough(page) {
  const h = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < h; y += 500) {
    await jump(page, y);
    await page.waitForTimeout(110);
  }
  await jump(page, 0);
}

/** Most checks want the page, not the door: mark the entrance as already seen for this browsing session. */
const skipIntro = (ctx) =>
  ctx.addInitScript(() => {
    try {
      sessionStorage.setItem("an_intro", "1");
    } catch {}
  });

// ── 1. Public pages on both viewports ───────────────────────────
const publicHtml = [];
for (const [vp, opts] of Object.entries(viewports)) {
  const ctx = await browser.newContext(opts);
  await skipIntro(ctx);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("response", (r) => r.status() >= 400 && !r.url().includes("/api/slots") && errors.push(`${r.status()} ${r.url()}`));

  for (const path of ["/", "/menu"]) {
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    await scrollThrough(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(`${vp} ${path}: no horizontal overflow`, overflow <= 1, `${overflow}px`);
    await page.screenshot({ path: `.screenshots/${vp}${path === "/" ? "-home" : "-menu"}.png`, fullPage: true });
    publicHtml.push(await page.content());
    if (path === "/") {
      const hero = await page.locator("video").first().evaluate((v) => ({ src: v.currentSrc, ready: v.readyState }));
      check(`${vp} home: hero video present`, /hero\.mp4$/.test(hero.src), hero.src.split("/").pop());
      const badge = (await page.locator('[role="status"]').first().innerText()).trim();
      check(`${vp} home: live open/closed badge`, /Open now|Closed now/.test(badge), badge.replace(/\s+/g, " "));
      const ig = await page.locator('a[href^="https://www.instagram.com/"]').count();
      check(`${vp} home: Instagram links to @afternotes.ccu`, ig >= 8, `${ig} links`);
      check(`${vp} home: Follow CTA`, (await page.getByRole("link", { name: /Follow @afternotes\.ccu/ }).count()) > 0);
      const imgs = await page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).length);
      check(`${vp} home: no broken images`, imgs === 0, `${imgs} broken`);
    }
  }
  check(`${vp}: no console/network errors on public pages`, errors.length === 0, errors.slice(0, 3).join(" | "));
  await ctx.close();
}

// ── 2. Public pages never link to, or leak, the portal ──────────
{
  const ctx = await browser.newContext(viewports.desktop);
  await skipIntro(ctx);
  const page = await ctx.newPage();
  const hrefs = new Set();
  for (const path of ["/", "/menu"]) {
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    for (const h of await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href")))) hrefs.add(h);
  }
  const bad = [...hrefs].filter((h) => h.includes(SLUG) || /ops|admin|staff|floor/i.test(h));
  check("public anchors contain no portal/admin link", bad.length === 0, bad.join(", ") || `${hrefs.size} links checked`);
  const leaked = publicHtml.filter((h) => h.includes(SLUG) || /ops-portal|\/admin/.test(h)).length;
  check("rendered public HTML never mentions the portal route", leaked === 0);
  for (const f of ["/robots.txt", "/sitemap.xml"]) {
    const body = await (await ctx.request.get(BASE + f)).text();
    check(`${f} does not mention the portal`, !body.includes(SLUG) && !/admin|ops/i.test(body.replace(/Disallow: \/api\//, "")));
  }
  for (const p of ["/admin", "/ops-portal", "/ops", "/staff"]) {
    const r = await ctx.request.get(BASE + p);
    check(`GET ${p} is 404`, r.status() === 404, String(r.status()));
  }
  const anon = await ctx.request.get(`${BASE}/${SLUG}`, { maxRedirects: 0 });
  check("portal redirects signed-out visitors to its login", anon.status() === 307 && anon.headers()["location"]?.endsWith(`/${SLUG}/login`));
  check("portal sends X-Robots-Tag: noindex, nofollow", /noindex, nofollow/.test(anon.headers()["x-robots-tag"] ?? ""));
  const api = await ctx.request.get(`${BASE}/${SLUG}/api/menu`);
  check("portal API is 401 without a session", api.status() === 401);
  await ctx.close();
}

// ── 3. Guest books a table (mobile) with the Jain flag ──────────
let bookedCode = "";
{
  const ctx = await browser.newContext(viewports.mobile);
  await skipIntro(ctx);
  const page = await ctx.newPage();
  await page.goto(BASE + "/?zone=courtyard#reserve", { waitUntil: "networkidle" });
  check("zone link pre-selects Outdoor Courtyard", (await page.locator('[role=radio][aria-checked=true]').innerText()).includes("Outdoor Courtyard"));
  await page.getByRole("button", { name: "Tomorrow" }).click();
  await page.locator('button[aria-label="More guests"]').click();
  await page.waitForSelector('button.chip:not([disabled]):has-text("PM")');
  // Take the latest open evening slot: quiet, and still free on re-runs against the same local database
  const slotChip = page.locator('button.chip:not([disabled]):has-text("PM")').last();
  const chosenSlot = (await slotChip.innerText()).trim();
  await slotChip.click();
  await page.getByLabel("Jain / No Onion-Garlic").check();
  await page.getByRole("button", { name: "Date Night" }).click();
  await page.fill("#res-name", "Browser Check");
  await page.fill("#res-phone", "98300 55555");
  await page.screenshot({ path: ".screenshots/mobile-reserve-filled.png" });
  await page.getByRole("button", { name: "Reserve table" }).click();
  await page.waitForSelector("text=Your table is held");
  bookedCode = (await page.locator('p[aria-label^="Confirmation code"]').innerText()).trim();
  check("booking returns an AN- confirmation code", /^AN-[A-Z2-9]{5}$/.test(bookedCode), bookedCode);
  check("confirmation shows the Jain flag for the kitchen", (await page.locator("text=Marked for the kitchen").count()) > 0);
  const wa = await page.getByRole("link", { name: "Confirm on WhatsApp" }).getAttribute("href");
  check("WhatsApp confirmation link is prefilled with the code", wa.startsWith("https://wa.me/917980294901") && decodeURIComponent(wa).includes(bookedCode));
  const icsHref = await page.getByRole("link", { name: "Add to calendar" }).getAttribute("href");
  const icsText = await page.evaluate(async (u) => (await fetch(u)).text(), icsHref);
  const tomorrowIst = new Date(Date.now() + 24 * 3600_000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).replaceAll("-", "");
  // IST is UTC+5:30, so an evening slot lands on the same UTC day
  const [, sh, sm, sap] = chosenSlot.match(/(\d+):(\d+)\s*(AM|PM)/);
  const utcMinutes = ((+sh % 12) + (sap === "PM" ? 12 : 0)) * 60 + +sm - 330;
  const wantStart = `DTSTART:${tomorrowIst}T${String(Math.floor(utcMinutes / 60)).padStart(2, "0")}${String(utcMinutes % 60).padStart(2, "0")}00Z`;
  check(`calendar file carries the code and the right UTC time (${chosenSlot} IST)`, icsText.includes(bookedCode) && icsText.includes(wantStart), `${icsText.match(/DTSTART:\S+/)?.[0]} vs ${wantStart}`);
  await page.screenshot({ path: ".screenshots/mobile-reserve-confirmed.png" });
  await ctx.close();
}

// ── 4. Menu filters, then staff sold-out sync ────────────────────
{
  const ctx = await browser.newContext(viewports.mobile);
  await skipIntro(ctx);
  const page = await ctx.newPage();
  await page.goto(BASE + "/menu", { waitUntil: "networkidle" });
  const total = await page.locator("main li h3").count();
  await page.getByRole("button", { name: "Jain (No Onion-Garlic)" }).click();
  const jain = await page.locator("main li h3").count();
  await page.getByRole("button", { name: "Chef's Signature" }).click();
  const sig = await page.locator("main li h3").count();
  check("menu filter pills narrow the list", jain > 0 && jain < total && sig > 0 && sig < total, `all ${total}, jain ${jain}, signature ${sig}`);
  await page.getByRole("button", { name: "All", exact: true }).click();
  check("all five categories render", (await page.locator("main section[data-cat]").count()) === 5);

  // Staff sign in and mark Miso Ramen sold out
  const staff = await browser.newContext(viewports.desktop);
  const sp = await staff.newPage();
  await sp.goto(`${BASE}/${SLUG}`, { waitUntil: "networkidle" });
  check("signed-out visit lands on the login form", sp.url().endsWith(`/${SLUG}/login`));
  await sp.fill("#u", USER);
  await sp.fill("#p", "wrong-password");
  await sp.click('button:has-text("Sign in")');
  await sp.waitForSelector("text=Incorrect username or password");
  check("wrong password is refused with a clear message", true);
  await sp.fill("#p", PASS);
  await sp.click('button:has-text("Sign in")');
  await sp.waitForURL(`${BASE}/${SLUG}`);
  await sp.waitForLoadState("networkidle");
  const cookie = (await staff.cookies()).find((c) => c.name === "an_floor");
  check("session cookie is HttpOnly + SameSite=Lax", !!cookie && cookie.httpOnly && cookie.sameSite === "Lax", cookie ? `secure=${cookie.secure}` : "missing");
  const tomorrow = new Date(Date.now() + 24 * 3600_000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const day = await staff.newPage();
  await day.goto(`${BASE}/${SLUG}/?date=${tomorrow}`, { waitUntil: "networkidle" });
  const mine = day.locator("li", { hasText: bookedCode });
  check("floor board shows the guest's new booking", (await mine.count()) === 1, bookedCode);
  check("…flagged Jain / No onion-garlic for the kitchen", (await mine.locator("text=Jain · No onion-garlic").count()) > 0);
  await day.close();
  check("floor board has KPI tiles", (await sp.locator("text=Pending confirmations").count()) > 0 && (await sp.locator("text=Private event leads").count()) > 0);
  check("Jain alert badges are shown", (await sp.locator("text=Jain · No onion-garlic").count()) > 0);
  await sp.screenshot({ path: ".screenshots/ops-board.png", fullPage: true });
  const seat = sp.locator("li", { hasText: "DEMO-05" }).getByRole("button", { name: "Seated" });
  await seat.click();
  await sp.waitForTimeout(600);
  check("1-click status update sticks", (await sp.locator("li", { hasText: "DEMO-05" }).getByText("Seated").first().isVisible()));

  await sp.goto(`${BASE}/${SLUG}/menu`, { waitUntil: "networkidle" });
  const row = sp.locator("li", { hasText: "Miso Ramen" }).first();
  await row.getByRole("button", { name: "Sold out" }).click();
  await sp.waitForTimeout(700);
  await sp.screenshot({ path: ".screenshots/ops-menu.png", fullPage: true });
  // public page (already open) picks it up on its next poll
  await page.waitForFunction(() => [...document.querySelectorAll("main li")].some((li) => li.textContent.includes("Miso Ramen") && li.textContent.includes("Sold out today")), null, { timeout: 25000 });
  check("sold-out toggle reaches the open guest menu without a reload", true);
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  // restore
  await row.getByRole("button", { name: "Available" }).click();
  await sp.waitForTimeout(500);
  await sp.goto(`${BASE}/${SLUG}/events`, { waitUntil: "networkidle" });
  await sp.screenshot({ path: ".screenshots/ops-events.png", fullPage: true });
  await sp.goto(`${BASE}/${SLUG}/settings`, { waitUntil: "networkidle" });
  await sp.screenshot({ path: ".screenshots/ops-settings.png", fullPage: true });
  await staff.close();
  await ctx.close();
}

// ── 5. Events modal shows the demo banner ───────────────────────
{
  const ctx = await browser.newContext(viewports.mobile);
  await skipIntro(ctx);
  const page = await ctx.newPage();
  await page.goto(BASE + "/#events", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Plan an event" }).click();
  await page.fill("#ev-name", "Browser Check");
  await page.fill("#ev-phone", "98300 66666");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForSelector("text=Demo mode. No real charge.");
  const banner = page.locator("[role=note]");
  check("events deposit step shows the amber demo banner", (await banner.innerText()).includes("No real charge"));
  await page.screenshot({ path: ".screenshots/mobile-events-demo.png" });
  await ctx.close();
}

// ── 6. The immersive layer: entrance door, walk-through, reveals, reduced motion ──
{
  // First visit: the door plays, can be skipped, and does not come back this session
  const ctx = await browser.newContext(viewports.desktop);
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "load" });
  check("first visit plays the door entrance", (await page.locator("#door-intro").count()) === 1 && (await page.evaluate(() => document.documentElement.classList.contains("intro-play"))));
  await page.screenshot({ path: ".screenshots/desktop-door-intro.png" });
  await page.getByRole("button", { name: "Skip" }).click();
  await page.waitForSelector("#door-intro", { state: "detached" });
  check("skipping the door unlocks scrolling", !(await page.evaluate(() => document.documentElement.classList.contains("intro-lock"))));
  await page.reload({ waitUntil: "load" });
  check("the door does not replay on the same session", (await page.locator("#door-intro").count()) === 0 && !(await page.evaluate(() => document.documentElement.classList.contains("intro-play"))));
  await ctx.close();
}
{
  // Anchor links (e.g. from the Instagram bio) never wait behind the door
  const ctx = await browser.newContext(viewports.mobile);
  const page = await ctx.newPage();
  await page.goto(BASE + "/#reserve", { waitUntil: "load" });
  check("deep links skip the door", (await page.locator("#door-intro").count()) === 0);
  await ctx.close();
}
{
  // Reduced motion: no door, everything visible, nothing left hidden by a reveal
  const ctx = await browser.newContext({ ...viewports.desktop, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const hidden = await page.evaluate(() => document.querySelectorAll("[data-reveal]:not([data-in])").length);
  const h1 = await page.locator("h1").evaluate((e) => ({ op: getComputedStyle(e).opacity, box: e.getBoundingClientRect().height }));
  check("reduced motion: no door and no hidden reveals", (await page.locator("#door-intro").count()) === 0 && hidden === 0, `${hidden} hidden`);
  check("reduced motion: the headline is simply there", h1.op === "1" && h1.box > 100);
  await ctx.close();
}
{
  // Desktop: the rooms section pins and the row glides sideways; arched photos open as they arrive
  const ctx = await browser.newContext(viewports.desktop);
  await skipIntro(ctx);
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const span = await page.evaluate(() => {
    const s = document.querySelector("#spaces");
    return { top: s.getBoundingClientRect().top + scrollY, h: s.offsetHeight, vh: innerHeight };
  });
  const tx = async (f) => {
    await jump(page, span.top + (span.h - span.vh) * f);
    await page.waitForTimeout(250);
    return page.locator("#spaces .walk-track").evaluate((t) => new DOMMatrixReadOnly(getComputedStyle(t).transform).m41);
  };
  const a = await tx(0.05);
  const b = await tx(0.6);
  const c = await tx(0.98);
  check("desktop rooms: the row travels sideways as you scroll", a > b && b > c, `${a.toFixed(0)} → ${b.toFixed(0)} → ${c.toFixed(0)}`);
  check("desktop rooms: the last room can be reached", await page.evaluate(() => {
    const t = document.querySelector("#spaces .walk-track");
    const r = t.lastElementChild.getBoundingClientRect();
    return r.right <= innerWidth + 2;
  }));
  const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("desktop rooms: no horizontal page overflow", ov <= 1, `${ov}px`);
  await scrollThrough(page);
  const doors = await page.evaluate(() => [...document.querySelectorAll('[data-reveal="door"]')].map((e) => e.hasAttribute("data-in")));
  check("arched dish and event photos open as they scroll into view", doors.length >= 7 && doors.every(Boolean), `${doors.filter(Boolean).length}/${doors.length}`);
  await ctx.close();
}
{
  // Phone: the rooms row is a real swipeable strip that bleeds to the screen edge, not a clipped carousel
  const ctx = await browser.newContext(viewports.mobile);
  await skipIntro(ctx);
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.locator("#spaces").scrollIntoViewIfNeeded();
  const m = await page.locator("#spaces .walk-track").evaluate((t) => {
    const tr = t.getBoundingClientRect();
    const first = t.querySelector("figure").getBoundingClientRect();
    return { left: tr.left, width: tr.width, vw: innerWidth, scrollable: t.scrollWidth > t.clientWidth + 50, firstLeft: first.left };
  });
  check("phone rooms: row spans the full screen width and scrolls", m.left <= 0.5 && Math.abs(m.width - m.vw) <= 1 && m.scrollable, JSON.stringify(m));
  const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("phone rooms: no horizontal page overflow", ov <= 1, `${ov}px`);
  // The menu's filter bar stays reachable while reading
  await page.goto(BASE + "/menu", { waitUntil: "networkidle" });
  await jump(page, 1800);
  await page.waitForTimeout(700);
  const bar = await page.locator(".menu-bar").evaluate((e) => e.getBoundingClientRect().top);
  check("menu: the filter bar stays pinned under the header", bar >= -1 && bar <= 80, `top ${bar.toFixed(0)}px`);
  await ctx.close();
}

// ── 7. When the booking system is unreachable the guest never sees a JSON error ──
{
  const ctx = await browser.newContext(viewports.mobile);
  await skipIntro(ctx);
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));

  // (a) availability lookups fail outright: the form offers a WhatsApp request instead
  await page.route("**/api/slots*", (r) => r.abort());
  await page.goto(BASE + "/#reserve", { waitUntil: "networkidle" });
  await page.waitForSelector("text=Live availability is reconnecting");
  check("offline: the form explains and offers a time picker", (await page.locator("select#res-time").count()) === 1);
  await page.selectOption("select#res-time", { label: "7:30 PM" });
  await page.fill("#res-name", "Browser Check");
  await page.fill("#res-phone", "98300 77777");
  // Never reach out to WhatsApp from a test: answer the popup's navigation locally and inspect where it was headed.
  await ctx.route("https://wa.me/**", (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<title>WhatsApp (stub)</title>" }));
  const [wa] = await Promise.all([ctx.waitForEvent("page"), page.getByRole("button", { name: "Send request on WhatsApp" }).click()]);
  await wa.waitForLoadState("domcontentloaded").catch(() => {});
  const waUrl = decodeURIComponent(wa.url());
  check("offline: the request opens a WhatsApp chat prefilled with the booking", waUrl.startsWith("https://wa.me/917980294901") && waUrl.includes("Browser Check") && waUrl.includes("7:30 PM"), waUrl.slice(0, 90));
  await wa.close().catch(() => {});
  await page.unroute("**/api/slots*");

  // (b) the server answers with an HTML error page instead of JSON
  await page.route("**/api/reservations", (r) => r.fulfill({ status: 500, contentType: "text/html", body: "<html><body>Internal Server Error</body></html>" }));
  await page.goto(BASE + "/?retry=1#reserve", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Tomorrow" }).click();
  await page.waitForSelector('button.chip:not([disabled]):has-text("PM")');
  await page.locator('button.chip:not([disabled]):has-text("PM")').last().click();
  await page.fill("#res-name", "Browser Check");
  await page.fill("#res-phone", "98300 77777");
  await page.getByRole("button", { name: "Reserve table" }).click();
  const alert = await page.locator("#res-error").innerText();
  check("html 500 on booking shows a plain-English message, not a JSON error", alert.length > 10 && !/JSON|Unexpected token|<html/i.test(alert), alert.slice(0, 70));
  check("no uncaught page errors during failures", pageErrors.length === 0, pageErrors.join(" | "));
  await page.screenshot({ path: ".screenshots/mobile-booking-error.png" });
  await page.unroute("**/api/reservations");

  // (c) the live menu endpoint is down: the menu still opens from the server-rendered list
  await page.route("**/api/menu", (r) => r.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "down" }) }));
  await page.goto(BASE + "/menu", { waitUntil: "networkidle" });
  check("menu opens with dishes even if the live feed is down", (await page.locator("main li h3").count()) > 20);
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);

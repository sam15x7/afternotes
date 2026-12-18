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

async function scrollThrough(page) {
  const h = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < h; y += 650) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(90);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
}

// ── 1. Public pages on both viewports ───────────────────────────
const publicHtml = [];
for (const [vp, opts] of Object.entries(viewports)) {
  const ctx = await browser.newContext(opts);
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
  const page = await ctx.newPage();
  await page.goto(BASE + "/?zone=courtyard#reserve", { waitUntil: "networkidle" });
  check("zone link pre-selects Outdoor Courtyard", (await page.locator('[role=radio][aria-checked=true]').innerText()).includes("Outdoor Courtyard"));
  await page.getByRole("button", { name: "Tomorrow" }).click();
  await page.locator('button[aria-label="More guests"]').click();
  await page.waitForSelector('button.chip:not([disabled]):has-text("PM")');
  // pick a quiet slot unlikely to clash with demo data
  await page.locator('button.chip:not([disabled]):has-text("4:30 PM")').first().click();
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
  await page.screenshot({ path: ".screenshots/mobile-reserve-confirmed.png" });
  await ctx.close();
}

// ── 4. Menu filters, then staff sold-out sync ────────────────────
{
  const ctx = await browser.newContext(viewports.mobile);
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

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);

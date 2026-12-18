# Afternotes

Website and floor-ops tool for **Afternotes by Eden**, a pure vegetarian coffee & kitchen in Salt Lake, Kolkata
([@afternotes.ccu](https://www.instagram.com/afternotes.ccu)). It replaces the Linktree + PDF menu with a direct
booking flow, a live menu, a private-events funnel and an isolated staff portal.

Next.js 15 (App Router) · TypeScript · Tailwind CSS 4 · Postgres (Neon in production, embedded Postgres locally).

## Quick start

```bash
npm install
npm run db:seed      # creates .data/pglite (local Postgres) and loads sample data
npm run dev          # http://localhost:3000
```

No database account is needed locally: without `DATABASE_URL` the app runs a real Postgres (PGlite) stored in `.data/`.

| What | Where |
| --- | --- |
| Public site | `http://localhost:3000` |
| Live menu / QR target | `http://localhost:3000/menu` (also `/reserve`, which jumps to the booking form) |
| Staff portal (dev default) | `http://localhost:3000/floor-7k3q9x` |
| Demo staff login | `manager` / `afternotes2026` (works outside production only) |

## Staff portal: isolation and security

The portal is not linked from anywhere on the public site, is not in `sitemap.xml` or `robots.txt`, and there is no `/admin`.

- **Hidden path.** In `combined` mode it lives at `/<OPS_ROUTE_SLUG>`. The real files sit under `src/app/ops-portal`, and that
  path is blocked (404) so it can't be reached directly. A wrong or missing slug is a plain 404.
- **Separate deployment.** `APP_MODE=ops` serves the portal at the root of its own deployment (e.g. `ops.afternotes.in`) and
  nothing else. `APP_MODE=public` removes the portal completely.
- **Auth.** Server-side only. `POST /<slug>/api/login` checks credentials from env (constant-time) and sets a signed
  (HMAC-SHA256), expiring (12 h) cookie: `HttpOnly`, `SameSite=Lax`, `Secure` in production, scoped to the portal path.
  Middleware blocks every portal page and API call without a valid cookie, and each API handler re-checks it.
  Mutating calls also require a same-origin `Origin` header.
- **Brute-force limits.** 5 failed sign-ins per address per 15 min, plus 20 per username, counted in Postgres so it holds
  across serverless instances. Public booking and enquiry forms are rate-limited too, with a honeypot field.
- **Never indexed.** Every portal response carries `X-Robots-Tag: noindex, nofollow, noarchive` and `Cache-Control: no-store`.
- **Fails closed in production.** No `SESSION_SECRET`, no `OPS_PASSWORD` or no `OPS_ROUTE_SLUG` means no portal. The demo
  defaults are never used when `NODE_ENV=production`.

> Rate limiting keys on `x-vercel-forwarded-for` / `x-real-ip`, which Vercel sets itself. Behind another proxy those headers
> can be spoofed; the per-username cap still applies.

## Environment variables

See `.env.example`. Real `.env*` files, `.vercel/` and `.data/` are git-ignored.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon connection string (pooled). Empty = local PGlite. |
| `APP_MODE` | `combined` (default), `public`, or `ops`. |
| `OPS_ROUTE_SLUG` | Secret path for the portal in `combined` mode. Required in production. |
| `SESSION_SECRET` | 16+ random characters for signing the cookie. Required in production. |
| `OPS_USERNAME`, `OPS_PASSWORD` | Staff login. Required in production. |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for metadata (default `https://afternotes.in`). |

## Deploying (Vercel + Neon)

1. Create a Neon project and copy the **pooled** connection string.
2. `DATABASE_URL=… npm run db:migrate && DATABASE_URL=… npm run db:seed` (the seed is idempotent; skip it to start with an empty menu).
3. Import the repo into Vercel. Either:
   - **One project**: set `DATABASE_URL`, `SESSION_SECRET`, `OPS_USERNAME`, `OPS_PASSWORD`, `OPS_ROUTE_SLUG`, or
   - **Two projects, same repo** (recommended): *public* with `APP_MODE=public` on `afternotes.in`, and *ops* with
     `APP_MODE=ops` on `ops.afternotes.in`. Both get the same `DATABASE_URL`; only *ops* needs the staff variables.

## Database

`db/schema.sql` is idempotent. Tables: `settings`, `menu_items`, `reservations`, `event_inquiries`, `blackouts`, `rate_events`.

- **Clash-safe booking.** `createReservation` runs in a transaction and takes `pg_advisory_xact_lock` on (date, zone), so two
  guests can never both take the last covers. A party holds its zone for `dwellMinutes` (default 90); a new booking must
  fit at every 30-minute step of its stay.
- **Seed** (`npm run db:seed`): menu items and settings use `ON CONFLICT DO NOTHING`, so edits made in the portal survive
  re-seeding. Demo reservations (`DEMO-xx`) are rebuilt relative to today in IST. Demo events are added only to an empty table.

## Menu

The kitchen is **pure vegetarian**, so every seeded dish is vegetarian and the Veg filter shows everything. The dishes are
sample content (`is_sample = true`, shown as a "Sample" tag in the portal): the named ones from the brief (Kunafa Dahi Kebab,
Avocado Bao, Miso Ramen, Hummus & Pita, Cold Brew, zero-proof signature drinks) plus real dishes from the Instagram posts
(Pea-et-cetra, Kunafa Paneer Doughnut, Chongqing Cheese, Edamame Avocado Salad, Doomsday Coffee, Kesariya Jalebi).
**Prices and descriptions are placeholders.** Review each one in the portal under *Menu stock* before launch.

## Media

Photos and reels come from the supplied Instagram brand kit. The optimised output is committed in `public/media`;
the raw kit is not. To rebuild it (needs `ffmpeg`):

```bash
node scripts/optimize-media.mjs /path/to/afternotes.ccu_brand_kit
```

The Instagram grid links each tile to its post using the shortcode from the export's file names (`src/lib/instagram.ts`).
To refresh it, add a photo and a line there.

## Design and motion

The public site is built around the green door: arched photographs, a brass keyline, Cormorant Garamond over Jost.

- **Entrance:** on the first visit of a browser session, home page only, the door swings open
  (`src/components/fx/DoorIntro.tsx`). Click, tap, any key or Skip dismisses it. It never plays for deep links
  (`/#reserve`), for people who prefer reduced motion, or twice in one session.
- **Scroll effects** share one animation-frame loop (`src/components/fx/scroll.ts`): arched reveals, parallax, the pinned
  "Rooms of afternotes" walk-through (a swipeable row on phones), the statement that lights word by word, and the brass progress thread.
- **Reduced motion:** the door, reveals, parallax and the pinned walk-through are all off; everything is simply visible.
- **No JavaScript:** content stays visible. Hidden "before" states only apply once the page has set `html.js`.
- **Booking confirmation** offers an "Add to calendar" file (`src/lib/ics.ts`, tested): IST converted to UTC, 90-minute hold.

## Quality checks

```bash
npm run typecheck      # tsc --noEmit
npm test               # 57 tests on in-memory Postgres
npm run build
# with a built server running:
BASE_URL=http://localhost:3000 OPS_SLUG=<your slug> npm run verify:browser   # desktop + mobile, booking, portal, leak crawl, motion, failure paths
```

Tests cover capacity and clash checks (including concurrent bookings), Jain flag persistence, sold-out toggling end to end,
session signing, middleware gating, login rate limiting, cookie flags, and that no public source or page mentions the portal.

## Known limits

- On Vercel, `vercel-build` applies the schema and a starter menu to the connected Neon database. The public reads (menu,
  availability, event settings) and the staff sign-in were checked against it, but no real booking was made there. All booking
  logic is tested on real Postgres (PGlite) using the same SQL; make one test booking after you connect your own database.
- If the database is unreachable, the menu falls back to the standard list and booking becomes a WhatsApp request, so guests never see a raw error.
- Staff share one login (set in env). There are no per-person accounts or audit log.
- Reservations start as *Pending*; staff confirm them. The WhatsApp button opens a pre-filled message; nothing is sent automatically.
- The UPI deposit is a demo: it records a clearly fake reference (`DEMO-…`) and never moves money.
- Opening hours (7:30 AM – 11:30 PM) follow the brief. One reel in the kit says "11 AM – 12 AM"; confirm which is current.

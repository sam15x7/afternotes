-- Afternotes schema. Idempotent: safe to run on every deploy.
-- Dates/times are stored as ISO text ('YYYY-MM-DD', 'HH:MM', IST wall-clock) so every
-- driver returns them identically and they sort lexicographically.

CREATE TABLE IF NOT EXISTS settings (
  key         text PRIMARY KEY,
  value       jsonb NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS menu_items (
  id          serial PRIMARY KEY,
  slug        text NOT NULL UNIQUE,
  category    text NOT NULL CHECK (category IN ('coffee','small','teppanyaki','mains','desserts')),
  name        text NOT NULL,
  description text NOT NULL DEFAULT '',
  price_inr   integer NOT NULL CHECK (price_inr >= 0),
  veg         boolean NOT NULL DEFAULT false,
  jain        boolean NOT NULL DEFAULT false,   -- can be prepared without onion & garlic
  signature   boolean NOT NULL DEFAULT false,   -- chef's signature
  sold_out    boolean NOT NULL DEFAULT false,
  active      boolean NOT NULL DEFAULT true,    -- false = archived, hidden from guests
  is_sample   boolean NOT NULL DEFAULT false,   -- seeded placeholder, edit from the ops portal
  image       text,                             -- optional /media/... photo
  sort_order  integer NOT NULL DEFAULT 0,
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS menu_items_category_idx ON menu_items (category, sort_order);

CREATE TABLE IF NOT EXISTS reservations (
  id          serial PRIMARY KEY,
  code        text NOT NULL UNIQUE,
  name        text NOT NULL,
  phone       text NOT NULL,
  email       text,
  date        text NOT NULL CHECK (date ~ '^\d{4}-\d{2}-\d{2}$'),
  slot        text NOT NULL CHECK (slot ~ '^\d{2}:\d{2}$'),
  party_size  integer NOT NULL CHECK (party_size BETWEEN 1 AND 12),
  zone        text NOT NULL CHECK (zone IN ('glasshouse','courtyard','indoor')),
  jain        boolean NOT NULL DEFAULT false,   -- Jain / No Onion-Garlic: flagged to the kitchen
  occasions   text[] NOT NULL DEFAULT '{}',
  notes       text NOT NULL DEFAULT '',
  status      text NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending','confirmed','seated','completed','no_show','cancelled')),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reservations_day_idx ON reservations (date, zone);

CREATE TABLE IF NOT EXISTS event_inquiries (
  id             serial PRIMARY KEY,
  name           text NOT NULL,
  phone          text NOT NULL,
  email          text,
  company        text,
  event_type     text NOT NULL CHECK (event_type IN ('glasshouse_dinner','birthday','sector_v_lunch','other')),
  guests         integer NOT NULL CHECK (guests BETWEEN 1 AND 300),
  preferred_date text,
  message        text NOT NULL DEFAULT '',
  deposit_status text NOT NULL DEFAULT 'none' CHECK (deposit_status IN ('none','demo_paid')),
  deposit_amount integer NOT NULL DEFAULT 0,
  deposit_ref    text,
  status         text NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','confirmed','closed')),
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS blackouts (
  id         serial PRIMARY KEY,
  date       text NOT NULL CHECK (date ~ '^\d{4}-\d{2}-\d{2}$'),
  zone       text CHECK (zone IN ('glasshouse','courtyard','indoor')),  -- NULL = every zone
  from_slot  text,   -- NULL = whole day
  to_slot    text,   -- inclusive
  reason     text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Sliding-window rate limiting (login attempts, public form submissions).
CREATE TABLE IF NOT EXISTS rate_events (
  id      bigserial PRIMARY KEY,
  bucket  text NOT NULL,
  key     text NOT NULL,
  at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rate_events_lookup_idx ON rate_events (bucket, key, at);

-- Upgrade path for databases created before the image column existed.
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS image text;

/**
 * Versioned schema migrations. Each entry runs exactly once, in order, inside
 * a transaction (see ./client.ts). Never edit a shipped migration — append a new one.
 *
 * The SQL here is plain PostgreSQL 16 and also runs on PGlite (the zero-config
 * fallback used when DATABASE_URL is not set). A migration may also have a `run` step for data
 * work that SQL alone cannot do; it runs after the SQL, in the same transaction.
 */

import type { Queryable } from './client'

/** A data step a migration runs after its SQL, inside the same transaction. */
type MigrationStep = (q: Queryable) => Promise<void>

export const MIGRATIONS: { version: number; name: string; sql: string; run?: MigrationStep }[] = [
  {
    version: 1,
    name: 'initial-commerce-schema',
    sql: `
CREATE TABLE IF NOT EXISTS settings (
  key         TEXT PRIMARY KEY,
  value       JSONB NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id             TEXT PRIMARY KEY,
  email          TEXT NOT NULL UNIQUE,
  name           TEXT NOT NULL,
  password_hash  TEXT NOT NULL,
  role           TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  points         INTEGER NOT NULL DEFAULT 0 CHECK (points >= 0),
  phone          TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at  TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS categories (
  slug         TEXT PRIMARY KEY,
  title        TEXT NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  image        TEXT NOT NULL DEFAULT '',
  position     INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id                TEXT PRIMARY KEY,
  handle            TEXT NOT NULL UNIQUE,
  title             TEXT NOT NULL,
  description       TEXT NOT NULL DEFAULT '',
  details           JSONB NOT NULL DEFAULT '{}'::jsonb,
  vendor            TEXT NOT NULL DEFAULT 'Snug&Knot',
  product_type      TEXT NOT NULL DEFAULT '',
  gender            TEXT NOT NULL DEFAULT 'unisex' CHECK (gender IN ('men', 'women', 'kids', 'unisex')),
  category          TEXT NOT NULL DEFAULT '',
  tags              TEXT[] NOT NULL DEFAULT '{}',
  price             NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  compare_at_price  NUMERIC(10, 2) CHECK (compare_at_price IS NULL OR compare_at_price >= 0),
  images            JSONB NOT NULL DEFAULT '[]'::jsonb,
  colors            JSONB NOT NULL DEFAULT '[]'::jsonb,
  sizes             TEXT[] NOT NULL DEFAULT '{}',
  featured          BOOLEAN NOT NULL DEFAULT false,
  is_new            BOOLEAN NOT NULL DEFAULT false,
  bestseller        BOOLEAN NOT NULL DEFAULT false,
  status            TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'draft', 'archived')),
  seo_title         TEXT,
  seo_description   TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS products_status_idx ON products (status);
CREATE INDEX IF NOT EXISTS products_gender_idx ON products (gender);
CREATE INDEX IF NOT EXISTS products_category_idx ON products (category);

CREATE TABLE IF NOT EXISTS variants (
  id                TEXT PRIMARY KEY,
  product_id        TEXT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  title             TEXT NOT NULL,
  sku               TEXT NOT NULL,
  size              TEXT,
  color             TEXT,
  price             NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  compare_at_price  NUMERIC(10, 2) CHECK (compare_at_price IS NULL OR compare_at_price >= 0),
  inventory         INTEGER NOT NULL DEFAULT 0 CHECK (inventory >= 0),
  position          INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS variants_product_idx ON variants (product_id);
CREATE UNIQUE INDEX IF NOT EXISTS variants_sku_key ON variants (sku);

CREATE TABLE IF NOT EXISTS collections (
  id           TEXT PRIMARY KEY,
  handle       TEXT NOT NULL UNIQUE,
  title        TEXT NOT NULL,
  subtitle     TEXT NOT NULL DEFAULT '',
  description  TEXT NOT NULL DEFAULT '',
  image        TEXT NOT NULL DEFAULT '',
  product_ids  TEXT[] NOT NULL DEFAULT '{}',
  featured     BOOLEAN NOT NULL DEFAULT false,
  position     INTEGER NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reviews (
  id           TEXT PRIMARY KEY,
  product_id   TEXT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  user_id      TEXT REFERENCES users (id) ON DELETE SET NULL,
  author       TEXT NOT NULL,
  rating       SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title        TEXT NOT NULL,
  body         TEXT NOT NULL,
  fit          TEXT CHECK (fit IS NULL OR fit IN ('small', 'true', 'large')),
  verified     BOOLEAN NOT NULL DEFAULT false,
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  helpful      INTEGER NOT NULL DEFAULT 0 CHECK (helpful >= 0),
  admin_reply  TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reviews_product_status_idx ON reviews (product_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS reviews_one_per_user_key ON reviews (product_id, user_id) WHERE user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS coupons (
  code          TEXT PRIMARY KEY,
  type          TEXT NOT NULL CHECK (type IN ('percentage', 'fixed')),
  value         NUMERIC(10, 2) NOT NULL CHECK (value > 0),
  min_purchase  NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (min_purchase >= 0),
  description   TEXT NOT NULL DEFAULT '',
  expires_at    DATE,
  active        BOOLEAN NOT NULL DEFAULT true,
  usage_limit   INTEGER CHECK (usage_limit IS NULL OR usage_limit > 0),
  used_count    INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT coupons_percentage_max CHECK (type <> 'percentage' OR value <= 100)
);

CREATE SEQUENCE IF NOT EXISTS order_number_seq START WITH 1001;

CREATE TABLE IF NOT EXISTS orders (
  id                TEXT PRIMARY KEY,
  order_number      TEXT NOT NULL UNIQUE,
  user_id           TEXT REFERENCES users (id) ON DELETE SET NULL,
  email             TEXT NOT NULL,
  customer_name     TEXT NOT NULL,
  status            TEXT NOT NULL DEFAULT 'placed'
                    CHECK (status IN ('placed', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  payment_method    TEXT NOT NULL DEFAULT 'cod',
  payment_status    TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded')),
  shipping_method   TEXT NOT NULL DEFAULT 'standard',
  subtotal          NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
  shipping          NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (shipping >= 0),
  discount          NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  tax               NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (tax >= 0),
  total             NUMERIC(10, 2) NOT NULL CHECK (total >= 0),
  coupon_code       TEXT,
  shipping_address  JSONB NOT NULL,
  tracking_number   TEXT,
  notes             TEXT,
  points_earned     INTEGER NOT NULL DEFAULT 0,
  placed_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  confirmed_at      TIMESTAMPTZ,
  shipped_at        TIMESTAMPTZ,
  delivered_at      TIMESTAMPTZ,
  cancelled_at      TIMESTAMPTZ,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS orders_user_idx ON orders (user_id);
CREATE INDEX IF NOT EXISTS orders_email_idx ON orders (lower(email));
CREATE INDEX IF NOT EXISTS orders_placed_idx ON orders (placed_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id          TEXT PRIMARY KEY,
  order_id    TEXT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_id  TEXT,
  variant_id  TEXT,
  handle      TEXT NOT NULL,
  title       TEXT NOT NULL,
  image       TEXT NOT NULL DEFAULT '',
  size        TEXT,
  color       TEXT,
  price       NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  quantity    INTEGER NOT NULL CHECK (quantity > 0)
);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items (order_id);

CREATE TABLE IF NOT EXISTS returns (
  id             TEXT PRIMARY KEY,
  order_id       TEXT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  user_id        TEXT REFERENCES users (id) ON DELETE SET NULL,
  status         TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending', 'approved', 'rejected', 'received', 'refunded')),
  reason         TEXT NOT NULL CHECK (reason IN ('wrong-size', 'defective', 'not-as-described', 'changed-mind', 'other')),
  comments       TEXT,
  items          JSONB NOT NULL,
  refund_amount  NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (refund_amount >= 0),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS returns_user_idx ON returns (user_id);

CREATE TABLE IF NOT EXISTS subscribers (
  email       TEXT PRIMARY KEY,
  source      TEXT NOT NULL DEFAULT 'footer',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS messages (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  email       TEXT NOT NULL,
  subject     TEXT NOT NULL DEFAULT '',
  body        TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'archived')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stock_alerts (
  id          TEXT PRIMARY KEY,
  product_id  TEXT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  variant_id  TEXT,
  email       TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS stock_alerts_unique_key ON stock_alerts (product_id, COALESCE(variant_id, ''), lower(email));

CREATE TABLE IF NOT EXISTS media (
  id          TEXT PRIMARY KEY,
  filename    TEXT NOT NULL,
  mime        TEXT NOT NULL CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif')),
  size        INTEGER NOT NULL CHECK (size > 0),
  data        BYTEA NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
`,
  },
  {
    version: 2,
    name: 'security',
    sql: `
-- Bumped on password change and role change: every session signed with an older value stops working.
ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 0;
-- The account whose credentials live in ADMIN_EMAIL / ADMIN_PASSWORD. It can only sign in through
-- those variables, so rotating or removing them locks out the old password and old sessions.
ALTER TABLE users ADD COLUMN IF NOT EXISTS managed_by_env BOOLEAN NOT NULL DEFAULT false;

-- Fixed-window rate limits shared by every server instance. Keys are SHA-256 hashes, never raw
-- emails or IP addresses.
CREATE TABLE IF NOT EXISTS rate_limits (
  key       TEXT PRIMARY KEY,
  count     INTEGER NOT NULL,
  reset_at  TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_limits_reset_at_idx ON rate_limits (reset_at);

-- Staff notes live apart from the customer's checkout note, which the customer can see.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS admin_notes TEXT;
`,
  },
  {
    version: 3,
    name: 'refresh-default-copy',
    // The storefront copy was rewritten (src/lib/settings-defaults.ts), but defaults only reach a
    // database when it is first seeded. Each field (or link label and target together) moves to the
    // new wording only while it still holds the old default, so anything edited in the admin stays.
    // On a fresh database this matches no rows and the seed writes the new defaults.
    sql: `
UPDATE settings SET value = jsonb_set(value, '{tagline}', to_jsonb('Hand-finished knitwear, made in small runs.'::text)), updated_at = now()
 WHERE key = 'store' AND value->>'tagline' = 'Where tension becomes tenderness.';
UPDATE settings SET value = jsonb_set(value, '{description}', to_jsonb('Knitwear in merino, cashmere blends and long-staple cotton — made in small runs and finished by hand.'::text)), updated_at = now()
 WHERE key = 'store' AND value->>'description' = 'Textiles knotted at the crossroads of tradition and nerve. Every thread earns its place.';

UPDATE settings SET value = jsonb_set(value, '{messages}', '["Free shipping on orders over $150", "Hand-finished in small batches", "30-day returns on unworn pieces"]'::jsonb), updated_at = now()
 WHERE key = 'announcement' AND value->'messages' = '["Complimentary shipping on orders over $150", "Hand-finished in small batches", "30-day returns, no questions asked"]'::jsonb;

UPDATE settings SET value = jsonb_set(value, '{heroEyebrow}', to_jsonb('Autumn–Winter 2026'::text)), updated_at = now()
 WHERE key = 'homepage' AND value->>'heroEyebrow' = 'Autumn / Winter Atelier';
UPDATE settings SET value = jsonb_set(value, '{heroTitle}', to_jsonb('Knitwear made slowly, *to wear for years*.'::text)), updated_at = now()
 WHERE key = 'homepage' AND value->>'heroTitle' = 'Knitted slowly. Worn for a lifetime.';
UPDATE settings SET value = jsonb_set(value, '{heroSubtitle}', to_jsonb('Merino, cashmere blends and long-staple cotton — knitted in small runs and finished by hand.'::text)), updated_at = now()
 WHERE key = 'homepage' AND value->>'heroSubtitle' = 'Merino, cashmere and long-staple cotton — knotted by hand in small batches, finished with intention.';
UPDATE settings SET value = value || '{"primaryCtaLabel": "Shop new in", "primaryCtaHref": "/shop?sort=newest"}'::jsonb, updated_at = now()
 WHERE key = 'homepage' AND value->>'primaryCtaLabel' = 'Shop the collection' AND value->>'primaryCtaHref' = '/shop';
UPDATE settings SET value = value || '{"secondaryCtaLabel": "See the collections", "secondaryCtaHref": "/collections"}'::jsonb, updated_at = now()
 WHERE key = 'homepage' AND value->>'secondaryCtaLabel' = 'Inside the atelier' AND value->>'secondaryCtaHref' = '/about';
UPDATE settings SET value = jsonb_set(value, '{manifesto}', to_jsonb('We make a short list of knitwear and make it properly: natural fibres, small runs, and every piece *finished by hand* before it is folded and sent to you.'::text)), updated_at = now()
 WHERE key = 'homepage' AND value->>'manifesto' = 'Tension is not the enemy of softness. Every knot is a decision, every thread earns its place, and the loom does not rush.';

UPDATE settings SET value = jsonb_set(value, '{description}', to_jsonb('Hand-finished knitwear in merino, cashmere blends and long-staple cotton: cardigans and knit tees made in small runs to be worn for years.'::text)), updated_at = now()
 WHERE key = 'seo' AND value->>'description' = 'Luxury knitwear knotted by hand: merino, cashmere and long-staple cotton cardigans and knit tees, made in small batches to last a lifetime.';
-- The old share image and the seeded collection image show a weaving loom, not knitting. The new share
-- image is a 1200x630 picture of three of the pieces.
UPDATE settings SET value = jsonb_set(value, '{ogImage}', to_jsonb('/images/og/snugandknot.jpg'::text)), updated_at = now()
 WHERE key = 'seo' AND value->>'ogImage' = '/images/Collections-Hero/Artisan.png';
UPDATE collections SET image = '/images/collection-home/Artisan''s.png', updated_at = now()
 WHERE handle = 'the-artisan-edit' AND image = '/images/Collections-Hero/Artisan.png';
`,
  },
  {
    version: 4,
    name: 'terracotta-button-copy',
    // The terracotta cardigan's photographs show pale buttons, not the wooden ones its seeded copy
    // promised. Only the seeded wording is changed; text edited in the admin is left alone.
    sql: `
UPDATE products SET description = replace(description, 'Featuring our signature wooden button detailing, this cardigan', 'Finished with a row of pale buttons down the front, this cardigan'), updated_at = now()
 WHERE handle = 'terracotta-textured-cardigan' AND description LIKE '%Featuring our signature wooden button detailing, this cardigan%';
UPDATE products SET details = jsonb_set(details, '{features}', (
         SELECT jsonb_agg(CASE WHEN f = to_jsonb('Natural wooden button closure'::text) THEN to_jsonb('Button-front closure'::text) ELSE f END ORDER BY n)
           FROM jsonb_array_elements(details->'features') WITH ORDINALITY AS t(f, n))), updated_at = now()
 WHERE handle = 'terracotta-textured-cardigan' AND details->'features' @> '["Natural wooden button closure"]'::jsonb;
UPDATE categories SET description = 'Cable, diamond and heritage stitches, buttoned down the front.'
 WHERE slug = 'cardigans' AND description = 'Cable, texture and heritage stitches, finished with natural wooden buttons.';
`,
  },
  {
    version: 5,
    name: 'seeded-products-modified-now',
    // Seeded products carried their 2024 launch date as their last change, so the sitemap told search
    // engines nothing had changed since then. Rows nobody has edited (updated_at still equals the
    // seeded created_at) move to now; anything edited in the admin already has a later date.
    sql: `
UPDATE products SET updated_at = now() WHERE updated_at = created_at AND created_at < '2025-01-01';
`,
  },
  {
    version: 6,
    name: 'notifications',
    // Every email to the store's support inbox is recorded here before it is sent, so a mail outage
    // loses nothing: failed sends are retried with a back-off, and the log shows what went out.
    // dedupe_slot makes "one notice per key per window" atomic; claimed_at times a send in progress.
    sql: `
CREATE TABLE IF NOT EXISTS notifications (
  id               TEXT PRIMARY KEY,
  type             TEXT NOT NULL,
  subject          TEXT NOT NULL,
  body_text        TEXT NOT NULL,
  body_html        TEXT NOT NULL,
  to_email         TEXT NOT NULL,
  reply_to         TEXT,
  dedupe_key       TEXT,
  dedupe_slot      TEXT,
  status           TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sending', 'sent', 'failed', 'skipped', 'suppressed')),
  attempts         INTEGER NOT NULL DEFAULT 0,
  error            TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  claimed_at       TIMESTAMPTZ,
  next_attempt_at  TIMESTAMPTZ,
  sent_at          TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS notifications_status_idx ON notifications (status, created_at);
CREATE INDEX IF NOT EXISTS notifications_created_idx ON notifications (created_at);
CREATE INDEX IF NOT EXISTS notifications_dedupe_idx ON notifications (type, dedupe_key, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS notifications_dedupe_slot_idx ON notifications (type, dedupe_slot) WHERE dedupe_slot IS NOT NULL;

-- The store's public address moves from hello@ to support@ (only where it is still the old default).
UPDATE settings SET value = jsonb_set(value, '{email}', to_jsonb('support@snugandknot.com'::text)), updated_at = now()
 WHERE key = 'store' AND value->>'email' = 'hello@snugandknot.com';
`,
  },
  {
    version: 7,
    name: 'razorpay-payments',
    // Online payments. An order paid online is saved as 'pending_payment' (its stock held) until the
    // payment is verified, then becomes 'placed'. Only adds: older code keeps working on this schema.
    // The status check is found by its definition rather than by name, so a differently named
    // constraint cannot survive and keep refusing the new status.
    sql: `
DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT conname FROM pg_constraint
     WHERE conrelid = 'orders'::regclass AND contype = 'c'
       AND pg_get_constraintdef(oid) LIKE '%status%' AND pg_get_constraintdef(oid) NOT LIKE '%payment_status%'
  LOOP
    EXECUTE format('ALTER TABLE orders DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending_payment', 'placed', 'confirmed', 'shipped', 'delivered', 'cancelled'));

ALTER TABLE orders ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT;
-- Set once, when an online payment is confirmed. NULL on cash-on-delivery orders.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS orders_razorpay_order_key ON orders (razorpay_order_id) WHERE razorpay_order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS orders_pending_payment_idx ON orders (placed_at) WHERE status = 'pending_payment';
`,
  },
  {
    version: 8,
    name: 'category-home-grid',
    // The home page's "Shop by category" tiles. badge is an optional short pill beside the name
    // (e.g. "3XL TO 6XL"); show_on_home lets the admin keep a category off the grid. Only adds
    // columns with defaults, so existing rows land on the grid with no badge and older code keeps working.
    sql: `
ALTER TABLE categories ADD COLUMN IF NOT EXISTS badge TEXT NOT NULL DEFAULT '';
ALTER TABLE categories ADD COLUMN IF NOT EXISTS show_on_home BOOLEAN NOT NULL DEFAULT true;
`,
  },
  {
    version: 9,
    name: 'multi-currency',
    // Version 8 is the category grid (badge, show_on_home). Additional currencies: products and
    // variants get prices per extra currency, coupons their amounts per extra currency, and every
    // order the currency it was placed in. Existing orders were all in the base currency of the day.
    // Only adds: older code keeps working, and an order it writes gets the default (USD, the base).
    sql: `
ALTER TABLE products ADD COLUMN IF NOT EXISTS prices JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE variants ADD COLUMN IF NOT EXISTS prices JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE coupons ADD COLUMN IF NOT EXISTS amounts JSONB NOT NULL DEFAULT '{}'::jsonb;
-- Backfill only rows with no currency yet, so running this again can never relabel an INR order.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS currency TEXT;
UPDATE orders SET currency = coalesce(
    (SELECT upper(value->>'currency') FROM settings WHERE key = 'commerce' AND value->>'currency' ~ '^[A-Za-z]{3}$'), 'USD')
 WHERE currency IS NULL;
ALTER TABLE orders ALTER COLUMN currency SET DEFAULT 'USD';
ALTER TABLE orders ALTER COLUMN currency SET NOT NULL;
`,
  },
  {
    version: 10,
    name: 'premium-home-copy',
    // The home page hero became a photograph hero ("Everyday clothing for / Men, Women &
    // Kids"). Each hero field moves to the new wording only while it still holds the previous default,
    // so anything edited in the admin stays. New home fields need nothing here: defaults fill them in.
    sql: `
UPDATE settings SET value = jsonb_set(value, '{heroEyebrow}', to_jsonb('Everyday clothing for'::text)), updated_at = now()
 WHERE key = 'homepage' AND value->>'heroEyebrow' = 'Autumn–Winter 2026';
UPDATE settings SET value = jsonb_set(value, '{heroTitle}', to_jsonb('Men, Women & Kids'::text)), updated_at = now()
 WHERE key = 'homepage' AND value->>'heroTitle' = 'Knitwear made slowly, *to wear for years*.';
UPDATE settings SET value = jsonb_set(value, '{heroSubtitle}', to_jsonb('Trendy · Comfortable · Premium'::text)), updated_at = now()
 WHERE key = 'homepage' AND value->>'heroSubtitle' = 'Merino, cashmere blends and long-staple cotton — knitted in small runs and finished by hand.';
UPDATE settings SET value = value || '{"primaryCtaLabel": "Shop now", "primaryCtaHref": "/shop"}'::jsonb, updated_at = now()
 WHERE key = 'homepage' AND value->>'primaryCtaLabel' = 'Shop new in' AND value->>'primaryCtaHref' = '/shop?sort=newest';
`,
  },
  {
    version: 11,
    name: 'points-on-delivery',
    // Loyalty points used to be granted the moment a cash-on-delivery order was placed, before anyone
    // paid. They are now granted once: on delivery (cash on delivery) or on payment (online), and this
    // column records it, so a cancellation takes back only points that were actually given.
    // Backfill: points already given (COD orders not cancelled; online orders that were paid).
    sql: `
ALTER TABLE orders ADD COLUMN IF NOT EXISTS points_granted_at TIMESTAMPTZ;
UPDATE orders SET points_granted_at = coalesce(paid_at, placed_at)
 WHERE points_granted_at IS NULL AND user_id IS NOT NULL AND points_earned > 0 AND status <> 'cancelled'
   AND (payment_method <> 'razorpay' OR paid_at IS NOT NULL);
`,
  },
  {
    version: 12,
    name: 'departments',
    // The catalogue is organised by department (Men, Women, Kids) and, inside each, by category
    // (Men → Shirts), with an optional group that heads a column in the menu (Topwear, Boys …).
    // Categories without a department are the older, department-less ones. Adds the standard
    // categories (off the home grid; they reach the menu once they have active pieces), moves the
    // pieces from the two original categories into their department's, and drops those two only if
    // nothing points at them any more.
    sql: `
ALTER TABLE categories ADD COLUMN IF NOT EXISTS department TEXT NOT NULL DEFAULT '';
ALTER TABLE categories ADD COLUMN IF NOT EXISTS menu_group TEXT NOT NULL DEFAULT '';
ALTER TABLE categories ADD COLUMN IF NOT EXISTS show_in_menu BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE categories DROP CONSTRAINT IF EXISTS categories_department_check;
ALTER TABLE categories ADD CONSTRAINT categories_department_check CHECK (department IN ('', 'men', 'women', 'kids'));
INSERT INTO categories (slug, title, department, menu_group, position, show_on_home) SELECT v.slug, v.title, v.department, v.menu_group, v.position, false FROM (VALUES
  ('men-shirts', 'Shirts', 'men', 'Topwear', 100),
  ('men-t-shirts', 'T-shirts', 'men', 'Topwear', 101),
  ('men-polos', 'Polos', 'men', 'Topwear', 102),
  ('men-knitwear', 'Knitwear', 'men', 'Topwear', 103),
  ('men-jackets', 'Jackets', 'men', 'Topwear', 104),
  ('men-trousers', 'Trousers', 'men', 'Bottomwear', 105),
  ('men-cargos', 'Cargos', 'men', 'Bottomwear', 106),
  ('men-jeans', 'Jeans', 'men', 'Bottomwear', 107),
  ('men-shorts', 'Shorts', 'men', 'Bottomwear', 108),
  ('men-co-ords', 'Co-ords', 'men', 'Sets', 109),
  ('women-tops', 'Tops', 'women', 'Topwear', 110),
  ('women-shirts', 'Shirts', 'women', 'Topwear', 111),
  ('women-t-shirts', 'T-shirts', 'women', 'Topwear', 112),
  ('women-knitwear', 'Knitwear', 'women', 'Topwear', 113),
  ('women-jackets', 'Jackets', 'women', 'Topwear', 114),
  ('women-dresses', 'Dresses', 'women', 'Dresses & bottoms', 115),
  ('women-trousers', 'Trousers', 'women', 'Dresses & bottoms', 116),
  ('women-jeans', 'Jeans', 'women', 'Dresses & bottoms', 117),
  ('women-skirts', 'Skirts', 'women', 'Dresses & bottoms', 118),
  ('women-co-ords', 'Co-ords', 'women', 'Sets', 119),
  ('kids-boys-t-shirts', 'T-shirts', 'kids', 'Boys', 120),
  ('kids-boys-shirts', 'Shirts', 'kids', 'Boys', 121),
  ('kids-boys-bottoms', 'Bottoms', 'kids', 'Boys', 122),
  ('kids-boys-sets', 'Sets', 'kids', 'Boys', 123),
  ('kids-boys-knitwear', 'Knitwear', 'kids', 'Boys', 124),
  ('kids-girls-t-shirts', 'T-shirts', 'kids', 'Girls', 125),
  ('kids-girls-shirts', 'Shirts', 'kids', 'Girls', 126),
  ('kids-girls-bottoms', 'Bottoms', 'kids', 'Girls', 127),
  ('kids-girls-sets', 'Sets', 'kids', 'Girls', 128),
  ('kids-girls-knitwear', 'Knitwear', 'kids', 'Girls', 129),
  ('kids-baby-t-shirts', 'T-shirts', 'kids', 'Baby', 130),
  ('kids-baby-shirts', 'Shirts', 'kids', 'Baby', 131),
  ('kids-baby-bottoms', 'Bottoms', 'kids', 'Baby', 132),
  ('kids-baby-sets', 'Sets', 'kids', 'Baby', 133),
  ('kids-baby-knitwear', 'Knitwear', 'kids', 'Baby', 134)
) AS v (slug, title, department, menu_group, position)
ON CONFLICT (slug) DO NOTHING;
UPDATE products SET category = gender || '-t-shirts', updated_at = now() WHERE category = 'tops' AND gender IN ('men', 'women');
UPDATE products SET category = gender || '-knitwear', updated_at = now() WHERE category = 'cardigans' AND gender IN ('men', 'women');
DELETE FROM categories c WHERE c.slug IN ('tops', 'cardigans') AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category = c.slug);
`,
  },
  {
    version: 13,
    name: 'category-images',
    // Photographs for the Men and Women categories (public/images/categories/<slug>.webp). Only a
    // category that still has no image gets one, so an image set in the admin stays.
    sql: `
UPDATE categories SET image = '/images/categories/' || slug || '.webp'
 WHERE image = '' AND slug IN ('men-shirts', 'men-t-shirts', 'men-polos', 'men-knitwear', 'men-jackets', 'men-trousers', 'men-cargos', 'men-jeans', 'men-shorts', 'men-co-ords', 'women-tops', 'women-shirts', 'women-t-shirts', 'women-knitwear', 'women-jackets', 'women-dresses', 'women-trousers', 'women-jeans', 'women-skirts', 'women-co-ords');
`,
  },
  {
    version: 14,
    name: 'categories-on-home',
    // The home page's "Shop by category" shows each department's categories with their photographs.
    // The departments' categories arrived (version 12) switched off for the home page; switch them on.
    // The admin turns any one off again with "Show on home page".
    sql: `
UPDATE categories SET show_on_home = true WHERE department <> '' AND show_on_home = false;
`,
  },
  {
    version: 15,
    name: 'announcement-free-shipping',
    // The announcement's "Free shipping on orders over $150" was typed text, so it kept saying $150
    // whatever the currency. {free-shipping} shows the amount in each shopper's currency; the default
    // message moves to it only while it still reads exactly as shipped.
    sql: `
UPDATE settings SET value = jsonb_set(value, '{messages}', (
    SELECT coalesce(jsonb_agg(CASE WHEN m = 'Free shipping on orders over $150' THEN 'Free shipping on orders over {free-shipping}' ELSE m END ORDER BY n), '[]'::jsonb)
      FROM jsonb_array_elements_text(value->'messages') WITH ORDINALITY AS t (m, n)
  )), updated_at = now()
 WHERE key = 'announcement' AND jsonb_typeof(value->'messages') = 'array' AND value->'messages' ? 'Free shipping on orders over $150';
`,
  },
  {
    version: 16,
    name: 'everyday-clothing-inr',
    // The shop is everyday clothing for men, women and kids, sold in India. The words it shipped
    // with (luxury knitwear, merino, cashmere, hand-finished) move to that line wherever they still
    // read exactly as shipped, and the placeholder New York address goes (it made search engines and
    // the checkout treat the shop as American). Then, in `run`: prices move from USD to INR, and
    // cash on delivery gives way to Razorpay where Razorpay is connected.
    sql: `
UPDATE settings SET value = jsonb_set(value, '{title}', to_jsonb('Snug&Knot — Everyday Clothing for Men, Women & Kids'::text)), updated_at = now()
 WHERE key = 'seo' AND value->>'title' = 'Snug&Knot — Luxury Knitwear, Hand-Finished';
UPDATE settings SET value = jsonb_set(value, '{description}', to_jsonb('Trendy, comfortable, premium everyday clothing for men, women and kids: shirts, T-shirts, knitwear, jeans, dresses and more, with 30-day returns.'::text)), updated_at = now()
 WHERE key = 'seo' AND value->>'description' = 'Hand-finished knitwear in merino, cashmere blends and long-staple cotton: cardigans and knit tees made in small runs to be worn for years.';
UPDATE settings SET value = jsonb_set(value, '{tagline}', to_jsonb('Everyday clothing for men, women and kids.'::text)), updated_at = now()
 WHERE key = 'store' AND value->>'tagline' = 'Hand-finished knitwear, made in small runs.';
UPDATE settings SET value = jsonb_set(value, '{description}', to_jsonb('Trendy, comfortable, premium everyday clothing for men, women and kids.'::text)), updated_at = now()
 WHERE key = 'store' AND value->>'description' = 'Knitwear in merino, cashmere blends and long-staple cotton — made in small runs and finished by hand.';
UPDATE settings SET value = jsonb_set(value, '{address}', '{"street": "", "city": "", "state": "", "zip": "", "country": "India"}'::jsonb), updated_at = now()
 WHERE key = 'store' AND value->'address'->>'street' = '142 Mercer Street' AND value->'address'->>'city' = 'New York';
UPDATE settings SET value = jsonb_set(value, '{manifesto}', to_jsonb('Everyday clothing for men, women and kids that is easy to wear and made to last: well-cut basics and seasonal pieces, chosen with *care*.'::text)), updated_at = now()
 WHERE key = 'homepage' AND value->>'manifesto' = 'We make a short list of knitwear and make it properly: natural fibres, small runs, and every piece *finished by hand* before it is folded and sent to you.';
UPDATE settings SET value = jsonb_set(value, '{messages}', (
    SELECT coalesce(jsonb_agg(CASE WHEN m = 'Hand-finished in small batches' THEN 'Delivery in 3–7 working days' ELSE m END ORDER BY n), '[]'::jsonb)
      FROM jsonb_array_elements_text(value->'messages') WITH ORDINALITY AS t (m, n)
  )), updated_at = now()
 WHERE key = 'announcement' AND jsonb_typeof(value->'messages') = 'array' AND value->'messages' ? 'Hand-finished in small batches';
`,
    run: async (q) => {
      // A brand-new database is seeded after the migrations, with nothing to convert yet.
      const [{ n }] = await q.query<{ n: string }>('SELECT count(*)::text AS n FROM products')
      if (Number(n) === 0) return
      // Prices: USD → INR at ₹96 to the dollar, rounded to prices ending in 99, exactly as Admin →
      // Settings → Change the main currency does (USD stays on as a second currency). A shop already
      // in INR, or in anything but USD, is left alone. No commerce row means the default, USD.
      const [row] = await q.query<{ value: { currency?: string } }>(`SELECT value FROM settings WHERE key = 'commerce'`)
      if ((row?.value?.currency ?? 'USD').toUpperCase() === 'USD') {
        const { switchCurrencyIn } = await import('@/server/currency-switch')
        await switchCurrencyIn(q, { code: 'INR', rate: 96, rounding: 'ninety-nine' })
      }
      // Payment: online through Razorpay. Cash on delivery is switched off only where Razorpay is
      // connected, so a shop without the keys can still take orders (it stays an admin switch).
      const { razorpayConfig } = await import('@/server/razorpay')
      const patch = razorpayConfig() ? { onlinePaymentsEnabled: true, codEnabled: false } : { onlinePaymentsEnabled: true }
      await q.query(
        `INSERT INTO settings (key, value, updated_at) VALUES ('commerce', $1::jsonb, now())
         ON CONFLICT (key) DO UPDATE SET value = settings.value || EXCLUDED.value, updated_at = now()`,
        [JSON.stringify(patch)]
      )
    },
  },
  {
    version: 17,
    name: 'inr-price-points',
    // Version 16 converted the dollar prices at 96 to the rupee (a tee came to ₹12,399). The pieces
    // get their own Indian price points instead (T-shirts ₹2,999, cardigans ₹3,999), with no "was"
    // price: the converted ones were never real rupee prices. Delivery (free from ₹999, standard ₹49,
    // express ₹99) and the coupons follow. Each
    // amount changes only while it still holds the converted value, so an amount set in the admin
    // stays; a shop that never ran the conversion (still in dollars) is untouched.
    sql: `
UPDATE products SET price = v.price, compare_at_price = NULL, updated_at = now()
  FROM (VALUES
    ('men-black-red-contrast-tee', 12399, 2999),
    ('men-navy-tan-colorblock-tee', 13299, 2999),
    ('women-terracotta-textured-cardigan', 16199, 3999),
    ('women-ivory-cable-cardigan', 18099, 3999)
  ) AS v (id, was, price)
 WHERE products.id = v.id AND products.price = v.was AND EXISTS (SELECT 1 FROM settings c WHERE c.key = 'commerce' AND c.value->>'currency' = 'INR');
UPDATE variants SET price = v.price, compare_at_price = NULL
  FROM (VALUES
    ('men-black-red-contrast-tee', 12399, 2999),
    ('men-navy-tan-colorblock-tee', 13299, 2999),
    ('women-terracotta-textured-cardigan', 16199, 3999),
    ('women-ivory-cable-cardigan', 18099, 3999)
  ) AS v (product_id, was, price)
 WHERE variants.product_id = v.product_id AND variants.price = v.was AND EXISTS (SELECT 1 FROM settings c WHERE c.key = 'commerce' AND c.value->>'currency' = 'INR');
UPDATE coupons SET value = 500, min_purchase = 4999 WHERE code = 'KNOTFREE' AND type = 'fixed' AND value = 1399 AND min_purchase = 9599 AND EXISTS (SELECT 1 FROM settings c WHERE c.key = 'commerce' AND c.value->>'currency' = 'INR');
UPDATE coupons SET min_purchase = 5999 WHERE code = 'SNUG20' AND min_purchase = 14399 AND EXISTS (SELECT 1 FROM settings c WHERE c.key = 'commerce' AND c.value->>'currency' = 'INR');
UPDATE settings SET value = jsonb_set(value, '{freeShippingThreshold}', '999'::jsonb), updated_at = now()
 WHERE key = 'commerce' AND value->>'currency' = 'INR' AND (value->>'freeShippingThreshold')::numeric = 14399;
UPDATE settings SET value = jsonb_set(value, '{standardShippingRate}', '49'::jsonb), updated_at = now()
 WHERE key = 'commerce' AND value->>'currency' = 'INR' AND (value->>'standardShippingRate')::numeric = 799;
UPDATE settings SET value = jsonb_set(value, '{expressShippingRate}', '99'::jsonb), updated_at = now()
 WHERE key = 'commerce' AND value->>'currency' = 'INR' AND (value->>'expressShippingRate')::numeric = 1699;
`,
  },
  {
    version: 18,
    name: 'review-source',
    // Where a review came from. 'site' is one written on a product page (verified only for a
    // delivered order from that account); the others are real feedback the owner received
    // elsewhere and added in Admin → Reviews with the customer's agreement, shown as "via WhatsApp"
    // and the like, never with the verified-buyer badge.
    sql: `
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'site';
ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_source_check;
ALTER TABLE reviews ADD CONSTRAINT reviews_source_check CHECK (source IN ('site', 'whatsapp', 'instagram', 'marketplace', 'email', 'in-person'));
ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_received_unverified_check;
ALTER TABLE reviews ADD CONSTRAINT reviews_received_unverified_check CHECK (source = 'site' OR verified = false);
`,
  },
  {
    version: 19,
    name: 'seo-premium-fashion',
    // The owner's own wording for the search result (title and description), in place of the line
    // version 16 set, wherever that line is still unchanged.
    sql: `
UPDATE settings SET value = jsonb_set(value, '{title}', to_jsonb('Snug & Knot | Premium Fashion for Men, Women & Kids'::text)), updated_at = now()
 WHERE key = 'seo' AND value->>'title' IN ('Snug&Knot — Everyday Clothing for Men, Women & Kids', 'Snug&Knot — Luxury Knitwear, Hand-Finished');
UPDATE settings SET value = jsonb_set(value, '{description}', to_jsonb('Discover Snug & Knot — thoughtfully designed fashion for men, women and kids. Experience modern style, everyday comfort and quality craftsmanship. Designed by us. Made by us.'::text)), updated_at = now()
 WHERE key = 'seo' AND value->>'description' IN ('Trendy, comfortable, premium everyday clothing for men, women and kids: shirts, T-shirts, knitwear, jeans, dresses and more, with 30-day returns.', 'Hand-finished knitwear in merino, cashmere blends and long-staple cotton: cardigans and knit tees made in small runs to be worn for years.');
`,
  },
  {
    version: 20,
    name: 'cash-on-delivery-on',
    // The owner asked for cash on delivery next to online payment (2026-11-30). Version 16 had
    // switched it off where Razorpay was connected. It stays an admin switch (Settings → Checkout &
    // shipping → Cash on delivery); a shop with no commerce row already gets it by default.
    sql: `
UPDATE settings SET value = jsonb_set(value, '{codEnabled}', 'true'::jsonb), updated_at = now() WHERE key = 'commerce';
`,
  },
  {
    version: 21,
    name: 'sign-in-codes',
    // One-time codes for signing in by email (server/otp.ts). Only a keyed hash of each code is kept;
    // a code lasts 10 minutes, is used once and dies after 5 wrong tries. Rows go after a day.
    sql: `
CREATE TABLE IF NOT EXISTS login_codes (
  id          TEXT PRIMARY KEY,
  email       TEXT NOT NULL,
  code_hash   TEXT NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  attempts    INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_codes_email_idx ON login_codes (email, created_at DESC);
`,
  },
  {
    version: 22,
    name: 'sample-reviews-for-the-pieces-on-sale',
    // The sample reviews were rewritten for the pieces on sale (lib/showcase.ts) and now show on the
    // live home page, each tagged Sample, until the first real review. A shop that stored the
    // starting set (a fresh database, or a save in Admin → Settings → Client showcase) keeps the
    // old ten, written for pieces it no longer sells. Only where the stored set is still exactly
    // that untouched starting set is it removed, so the new defaults apply; any edit is kept.
    sql: `
UPDATE settings SET value = value - 'reviews', updated_at = now()
 WHERE key = 'showcase' AND value->'reviews' = '[{"id":"sample-1","author":"Ananya R.","rating":5,"title":"Softer than I expected","body":"The cable knit is beautiful in person and it is really soft against the skin. I wear it over a plain tee to work almost every week.","daysAgo":4,"productHandle":"ivory-cable-knit-cardigan"},{"id":"sample-2","author":"Rohan M.","rating":5,"title":"Great fit","body":"Fits true to size and the red trim looks sharp. The fabric has a nice weight to it, not thin like most tees.","daysAgo":6,"productHandle":"black-red-contrast-knit-tee"},{"id":"sample-3","author":"Arjun P.","rating":5,"title":"My new favourite tee","body":"Comfortable all day and the colour blocking gets compliments. Delivery took four days and it came well packed.","daysAgo":12,"productHandle":"navy-tan-colorblock-knit-tee"},{"id":"sample-4","author":"Sneha K.","rating":4,"title":"Lovely colour","body":"The terracotta shade is even nicer than the photos. Slightly roomy on the shoulders, so size down if you like a closer fit.","daysAgo":9,"productHandle":"terracotta-textured-cardigan"},{"id":"sample-5","author":"Pooja D.","rating":5,"title":"Perfect for evenings","body":"Light enough for evenings out and warm enough for the office AC. The texture looks premium.","daysAgo":21,"productHandle":"terracotta-textured-cardigan"},{"id":"sample-6","author":"Vikram N.","rating":4,"title":"Ordered a second one","body":"Liked the first one so much I ordered another for my brother. Easy return process for a size swap too.","daysAgo":26,"productHandle":"navy-tan-colorblock-knit-tee"},{"id":"sample-7","author":"Meera S.","rating":5,"title":"Still like new after washing","body":"I have washed it four times on a gentle cycle and it has not pilled or lost its shape. The buttons feel sturdy too.","daysAgo":15,"productHandle":"ivory-cable-knit-cardigan"},{"id":"sample-8","author":"Karan T.","rating":4,"title":"Good everyday tee","body":"Breathes well in the afternoon heat and the knit holds its shape. I would like one more colour option.","daysAgo":18,"productHandle":"black-red-contrast-knit-tee"},{"id":"sample-9","author":"Divya A.","rating":5,"title":"Gifted it to my mother","body":"She loved it. The colour is warm without being loud and it came in a neat box, ready to give.","daysAgo":31,"productHandle":"terracotta-textured-cardigan"},{"id":"sample-10","author":"Nikhil B.","rating":4,"title":"Nice weight, runs a little long","body":"The fabric feels solid and the stitching is neat. It is a bit long on me, so I tuck it in at the front.","daysAgo":38,"productHandle":"navy-tan-colorblock-knit-tee"}]'::jsonb;
`,
  },
  {
    version: 23,
    name: 'colour-groups-for-the-knit-jumpers',
    // Pieces that are the same style in other colours now share a colour group (product details →
    // colorGroup), so each product page shows the other colours (2026-12-07). The yellow and the
    // black cotton half-zip jumpers are one style; so are the ribbed quarter-zip jumpers, whatever
    // colours of them the shop has. Only where no group is set yet: a group the admin chose stays.
    sql: `
UPDATE products SET details = jsonb_set(COALESCE(details, '{}'::jsonb), '{colorGroup}', '"cotton-half-zip-jumper"'::jsonb), updated_at = now()
 WHERE handle IN ('snug-and-knot-men-s-yellow-cotton-half-zip-ribbed-knit-jumper', 'men-s-premium-black-cotton-half-zip-knit-jumper')
   AND COALESCE(details->>'colorGroup', '') = '';
UPDATE products SET details = jsonb_set(COALESCE(details, '{}'::jsonb), '{colorGroup}', '"ribbed-quarter-zip-jumper"'::jsonb), updated_at = now()
 WHERE handle LIKE 'men-s-%-ribbed-quarter-zip-knitted-jumper'
   AND COALESCE(details->>'colorGroup', '') = '';
`,
  },
  {
    version: 24,
    name: 'uploaded-videos',
    // Videos uploaded in the admin (home page reels, product videos; 2026-12-07). A request on Vercel
    // carries at most 4.5 MB, so a video goes up in parts of a few MB each (media_parts) and is
    // served back the same way, one part per range request. A video's media row keeps the name,
    // type and size with an empty `data`; `ready` turns true once every part has arrived. Images
    // are unchanged: one row, the bytes in `data`.
    sql: `
ALTER TABLE media DROP CONSTRAINT IF EXISTS media_mime_check;
ALTER TABLE media ADD CONSTRAINT media_mime_check CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'));
ALTER TABLE media ADD COLUMN IF NOT EXISTS parts INTEGER NOT NULL DEFAULT 0 CHECK (parts >= 0);
ALTER TABLE media ADD COLUMN IF NOT EXISTS part_bytes INTEGER NOT NULL DEFAULT 0 CHECK (part_bytes >= 0);
ALTER TABLE media ADD COLUMN IF NOT EXISTS ready BOOLEAN NOT NULL DEFAULT true;
CREATE TABLE IF NOT EXISTS media_parts (
  media_id    TEXT NOT NULL REFERENCES media (id) ON DELETE CASCADE,
  seq         INTEGER NOT NULL CHECK (seq >= 0),
  data        BYTEA NOT NULL,
  PRIMARY KEY (media_id, seq)
);
`,
  },
  {
    version: 25,
    name: 'gst-invoices',
    // GST tax invoices (2026-12-09). An order gets one when the admin confirms it (if invoices are
    // switched on): its number (SK/26-27/1 …, unique, no gaps: each series counts in
    // invoice_counters, inside the same transaction as the order update) and the invoice as issued
    // (JSONB), so it never changes afterwards. A business buyer may give a GSTIN at checkout. The
    // invoice email carries the PDF, made when it is sent (notifications.invoice_order_id).
    sql: `
ALTER TABLE orders ADD COLUMN IF NOT EXISTS buyer_gstin TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS buyer_business TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS invoice_number TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS invoice_issued_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS invoice JSONB;
CREATE UNIQUE INDEX IF NOT EXISTS orders_invoice_number_idx ON orders (invoice_number) WHERE invoice_number IS NOT NULL;
CREATE TABLE IF NOT EXISTS invoice_counters (
  series       TEXT PRIMARY KEY,
  last_number  INTEGER NOT NULL CHECK (last_number > 0),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS invoice_order_id TEXT;
`,
  },
  {
    version: 26,
    name: 'review-photos',
    // Photos with a review (2026-12-10): the pictures a customer took wearing the piece, added by
    // the admin with the review's words (Admin → Reviews) and shown under them. A JSON array of
    // image URLs (uploads are /api/media/…), at most four.
    sql: `
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS photos JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_photos_check;
ALTER TABLE reviews ADD CONSTRAINT reviews_photos_check CHECK (CASE WHEN jsonb_typeof(photos) = 'array' THEN jsonb_array_length(photos) <= 4 ELSE false END);
`,
  },
]

export const LATEST_SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version

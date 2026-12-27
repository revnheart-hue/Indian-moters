/**
 * Complete Supabase SQL setup script for Indian Motors.
 * Also available to copy/download from the Owner Database Connection page.
 */
export const INDIAN_MOTORS_SQL_SCRIPT = `-- ============================================================================
-- INDIAN MOTORS (RAIPUR) - COMPLETE SUPABASE SCHEMA & RLS SCRIPT
-- Paste this entire script into Supabase -> SQL Editor -> New Query -> Run.
-- Safe to re-run (uses IF NOT EXISTS and DROP POLICY IF EXISTS).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. USER ROLES TABLE (Owner & Staff)
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL DEFAULT '',
  username text,
  role text NOT NULL CHECK (role IN ('owner', 'staff')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS username text;

ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_username_format;
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_username_format
  CHECK (
    username IS NULL
    OR (username = lower(username) AND username ~ '^[a-z0-9][a-z0-9._-]{2,31}$')
  );

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_roles_username_unique
  ON public.user_roles (lower(username))
  WHERE username IS NOT NULL;

-- 2. CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. BRANDS TABLE
CREATE TABLE IF NOT EXISTS public.brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  short_code text NOT NULL DEFAULT '',
  logo_url text NOT NULL DEFAULT '',
  is_primary boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.brands ADD COLUMN IF NOT EXISTS logo_url text NOT NULL DEFAULT '';

-- 4. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  part_number text NOT NULL,
  brand_id uuid REFERENCES public.brands(id) ON DELETE SET NULL,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  description text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  image_path text NOT NULL DEFAULT '',
  price numeric(12, 2),
  price_mode text NOT NULL DEFAULT 'call_for_estimate'
    CHECK (price_mode IN ('show_price', 'stock_only', 'call_for_estimate')),
  stock_quantity integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  in_stock boolean NOT NULL DEFAULT true,
  min_bulk_order text,
  is_featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Auto-update updated_at timestamp on products
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS products_touch_updated_at ON public.products;
CREATE TRIGGER products_touch_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 5. SITE SETTINGS TABLE (Single Row id = 1)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id integer PRIMARY KEY CHECK (id = 1),
  shop_name text NOT NULL DEFAULT 'Indian Motors',
  owner_name text NOT NULL DEFAULT 'Mr. MD Anwar',
  phone text NOT NULL DEFAULT '9546044572',
  whatsapp text NOT NULL DEFAULT '9546044572',
  email text NOT NULL DEFAULT '',
  address_line text NOT NULL DEFAULT 'Plot 14, Transport Nagar Main Road, Near Rawabhata Chowk',
  city text NOT NULL DEFAULT 'Raipur',
  state text NOT NULL DEFAULT 'Chhattisgarh',
  postal_code text NOT NULL DEFAULT '492003',
  opening_hours text NOT NULL DEFAULT 'Monday - Saturday: 9:30 AM - 7:30 PM | Sunday: Closed',
  map_embed_url text NOT NULL DEFAULT 'https://www.google.com/maps?q=Transport+Nagar+Raipur+Chhattisgarh+492003&output=embed',
  hero_intro text NOT NULL DEFAULT 'Bulk supplier of Tata and Mahindra OEM truck parts in Raipur, Chhattisgarh. Mechanical spare parts for commercial workshops, fleet owners, and retail counters across India.',
  about_heading text NOT NULL DEFAULT 'Bulk Truck Auto Parts Dealer in Raipur',
  about_body text NOT NULL DEFAULT 'Indian Motors is a wholesale truck auto parts shop in Raipur, Chhattisgarh, led by Mr. MD Anwar. We focus on dependable bulk supply for commercial vehicle workshops, fleet operators, and spare parts dealers across the region.',
  hero_slides jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS hero_slides jsonb;

-- 6. KEEP ALIVE TABLE (Small row pinged on load & twice daily)
CREATE TABLE IF NOT EXISTS public.keep_alive (
  id integer PRIMARY KEY CHECK (id = 1),
  last_ping timestamptz NOT NULL DEFAULT now()
);

-- 7. INDEXES FOR FAST CATALOGUE SEARCH & FILTERS
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand_id ON public.products(brand_id);
CREATE INDEX IF NOT EXISTS idx_products_in_stock ON public.products(in_stock);
CREATE INDEX IF NOT EXISTS idx_products_part_number ON public.products(part_number);

-- 8. ROLE HELPER FUNCTIONS (Used by RLS policies)
CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'owner'
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_staff_or_owner()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('owner', 'staff')
      AND is_active = true
  );
$$;

-- Note: Staff creation, password resets, activation toggles, and removal are handled
-- exclusively by the owner-verified Supabase Edge Function: manage-staff.

-- Auto-assign first owner when revnheart@gmail.com registers (if no owner exists yet)
CREATE OR REPLACE FUNCTION public.handle_initial_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF lower(NEW.email) = 'revnheart@gmail.com'
     AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'owner') THEN
    INSERT INTO public.user_roles (user_id, email, full_name, role, is_active)
    VALUES (NEW.id, NEW.email, 'Mr. MD Anwar', 'owner', true)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_owner ON auth.users;
CREATE TRIGGER on_auth_user_created_owner
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_initial_owner();

-- 9. EXPLICIT TABLE GRANTS (Required alongside RLS on newer Supabase projects)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.categories, public.brands, public.products, public.site_settings, public.keep_alive TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories, public.brands, public.products, public.site_settings, public.user_roles TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_owner() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_staff_or_owner() TO authenticated;

-- 10. ENABLE ROW LEVEL SECURITY ON ALL TABLES
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.keep_alive ENABLE ROW LEVEL SECURITY;

-- USER ROLES POLICIES
DROP POLICY IF EXISTS "Users read own role or owner reads all" ON public.user_roles;
CREATE POLICY "Users read own role or owner reads all"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_owner());

DROP POLICY IF EXISTS "Owner inserts roles" ON public.user_roles;
CREATE POLICY "Owner inserts roles"
  ON public.user_roles FOR INSERT
  TO authenticated
  WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "Owner updates roles" ON public.user_roles;
CREATE POLICY "Owner updates roles"
  ON public.user_roles FOR UPDATE
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "Owner deletes roles" ON public.user_roles;
CREATE POLICY "Owner deletes roles"
  ON public.user_roles FOR DELETE
  TO authenticated
  USING (public.is_owner());

-- CATEGORIES POLICIES (Public read, Owner write)
DROP POLICY IF EXISTS "Public read categories" ON public.categories;
CREATE POLICY "Public read categories"
  ON public.categories FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Owner insert categories" ON public.categories;
CREATE POLICY "Owner insert categories"
  ON public.categories FOR INSERT
  TO authenticated
  WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "Owner update categories" ON public.categories;
CREATE POLICY "Owner update categories"
  ON public.categories FOR UPDATE
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "Owner delete categories" ON public.categories;
CREATE POLICY "Owner delete categories"
  ON public.categories FOR DELETE
  TO authenticated
  USING (public.is_owner());

-- BRANDS POLICIES (Public read, Owner write)
DROP POLICY IF EXISTS "Public read brands" ON public.brands;
CREATE POLICY "Public read brands"
  ON public.brands FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Owner insert brands" ON public.brands;
CREATE POLICY "Owner insert brands"
  ON public.brands FOR INSERT
  TO authenticated
  WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "Owner update brands" ON public.brands;
CREATE POLICY "Owner update brands"
  ON public.brands FOR UPDATE
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "Owner delete brands" ON public.brands;
CREATE POLICY "Owner delete brands"
  ON public.brands FOR DELETE
  TO authenticated
  USING (public.is_owner());

-- PRODUCTS POLICIES (Public read; active Staff & Owner add/edit; ONLY Owner delete)
DROP POLICY IF EXISTS "Public read products" ON public.products;
CREATE POLICY "Public read products"
  ON public.products FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Owner and active staff insert products" ON public.products;
CREATE POLICY "Owner and active staff insert products"
  ON public.products FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_staff_or_owner());

DROP POLICY IF EXISTS "Owner and active staff update products" ON public.products;
CREATE POLICY "Owner and active staff update products"
  ON public.products FOR UPDATE
  TO authenticated
  USING (public.is_active_staff_or_owner())
  WITH CHECK (public.is_active_staff_or_owner());

DROP POLICY IF EXISTS "Owner only delete products" ON public.products;
CREATE POLICY "Owner only delete products"
  ON public.products FOR DELETE
  TO authenticated
  USING (public.is_owner());

-- SITE SETTINGS POLICIES (Public read, ONLY Owner write)
DROP POLICY IF EXISTS "Public read site_settings" ON public.site_settings;
CREATE POLICY "Public read site_settings"
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Owner insert site_settings" ON public.site_settings;
CREATE POLICY "Owner insert site_settings"
  ON public.site_settings FOR INSERT
  TO authenticated
  WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "Owner update site_settings" ON public.site_settings;
CREATE POLICY "Owner update site_settings"
  ON public.site_settings FOR UPDATE
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- KEEP ALIVE POLICIES (Public read only)
DROP POLICY IF EXISTS "Public read keep_alive" ON public.keep_alive;
CREATE POLICY "Public read keep_alive"
  ON public.keep_alive FOR SELECT
  TO anon, authenticated
  USING (true);

-- 10. STORAGE BUCKET FOR PRODUCT PHOTOS
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  1048576,
  ARRAY['image/webp', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read product images" ON storage.objects;
CREATE POLICY "Public read product images"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Owner and active staff upload product images" ON storage.objects;
CREATE POLICY "Owner and active staff upload product images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND public.is_active_staff_or_owner());

DROP POLICY IF EXISTS "Owner and active staff update product images" ON storage.objects;
CREATE POLICY "Owner and active staff update product images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'product-images' AND public.is_active_staff_or_owner());

DROP POLICY IF EXISTS "Owner only delete product images" ON storage.objects;
CREATE POLICY "Owner only delete product images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'product-images' AND public.is_owner());

-- 11. SEED INITIAL DATA (Safe to re-run)
INSERT INTO public.site_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.keep_alive (id, last_ping) VALUES (1, now()) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.categories (name, slug, description, sort_order) VALUES
  ('Engine Parts', 'engine-parts', 'Piston kits, gasket sets, oil pumps, cylinder liners, valves, and timing components.', 1),
  ('Gearbox Parts', 'gearbox-parts', 'Gearbox assemblies, synchro rings, counter shafts, bearings, and selector forks.', 2),
  ('Clutch Parts', 'clutch-parts', 'Heavy-duty clutch plates, pressure plates, release bearings, and master cylinders.', 3),
  ('Suspension & Brakes', 'suspension-brakes', 'Leaf springs, kingpin kits, brake liners, air brake chambers, and slack adjusters.', 4),
  ('Electrical', 'electrical', 'Starter motors, alternators, wiring harnesses, relays, sensors, and lighting units.', 5)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.brands (name, slug, short_code, is_primary, sort_order) VALUES
  ('Tata', 'tata', 'TATA', true, 1),
  ('Mahindra', 'mahindra', 'M&M', true, 2),
  ('Ashok Leyland', 'ashok-leyland', 'AL', false, 3),
  ('BharatBenz', 'bharatbenz', 'BB', false, 4),
  ('Eicher', 'eicher', 'EIC', false, 5),
  ('Volvo Eicher', 'volvo-eicher', 'VE', false, 6),
  ('Force Motors', 'force-motors', 'FM', false, 7),
  ('Isuzu', 'isuzu', 'ISZ', false, 8),
  ('SML Isuzu', 'sml-isuzu', 'SML', false, 9),
  ('Scania', 'scania', 'SCN', false, 10),
  ('MAN', 'man', 'MAN', false, 11),
  ('Maruti Suzuki Commercial', 'maruti-suzuki-commercial', 'MSC', false, 12)
ON CONFLICT (slug) DO NOTHING;

-- Optional starter sample products (Owner can edit or delete anytime)
INSERT INTO public.products (name, part_number, brand_id, category_id, description, price, price_mode, stock_quantity, in_stock, min_bulk_order, is_featured)
SELECT
  'Heavy Duty Clutch Plate Assembly (380mm)',
  'IM-TATA-2525-CP',
  (SELECT id FROM public.brands WHERE slug = 'tata'),
  (SELECT id FROM public.categories WHERE slug = 'clutch-parts'),
  'OEM-grade ceramic damped clutch plate suitable for Tata heavy commercial trucks and tippers. Supplied in bulk cartons for fleet workshops.',
  6850, 'show_price', 42, true, '5 units', true
WHERE NOT EXISTS (SELECT 1 FROM public.products WHERE part_number = 'IM-TATA-2525-CP');

INSERT INTO public.products (name, part_number, brand_id, category_id, description, price, price_mode, stock_quantity, in_stock, min_bulk_order, is_featured)
SELECT
  '9-Speed Synchromesh Gearbox Unit',
  'IM-MM-GB9-401',
  (SELECT id FROM public.brands WHERE slug = 'mahindra'),
  (SELECT id FROM public.categories WHERE slug = 'gearbox-parts'),
  'Complete mechanical gearbox assembly for Mahindra Blazo and commercial HCV platforms. Bulk dispatch and workshop enquiries welcome.',
  NULL, 'call_for_estimate', 6, true, NULL, true
WHERE NOT EXISTS (SELECT 1 FROM public.products WHERE part_number = 'IM-MM-GB9-401');

INSERT INTO public.products (name, part_number, brand_id, category_id, description, price, price_mode, stock_quantity, in_stock, min_bulk_order, is_featured)
SELECT
  'Full Engine Overhaul Gasket Kit',
  'IM-TATA-697-GK',
  (SELECT id FROM public.brands WHERE slug = 'tata'),
  (SELECT id FROM public.categories WHERE slug = 'engine-parts'),
  'Multi-layer head gasket, sump packing, valve cover seal, and manifold gaskets engineered for commercial diesel engine rebuilds.',
  3450, 'show_price', 65, true, '10 kits', true
WHERE NOT EXISTS (SELECT 1 FROM public.products WHERE part_number = 'IM-TATA-697-GK');

INSERT INTO public.products (name, part_number, brand_id, category_id, description, price, price_mode, stock_quantity, in_stock, min_bulk_order, is_featured)
SELECT
  '24V Heavy Duty Truck Alternator (80A)',
  'IM-BB-ALT-2480',
  (SELECT id FROM public.brands WHERE slug = 'bharatbenz'),
  (SELECT id FROM public.categories WHERE slug = 'electrical'),
  'Sealed commercial alternator assembly engineered for reliable charging in dusty highway and mining operations.',
  NULL, 'stock_only', 0, false, NULL, false
WHERE NOT EXISTS (SELECT 1 FROM public.products WHERE part_number = 'IM-BB-ALT-2480');

-- If revnheart@gmail.com was ALREADY created in Auth before running this script, promote them to Owner:
INSERT INTO public.user_roles (user_id, email, full_name, role, is_active)
SELECT id, email, 'Mr. MD Anwar', 'owner', true
FROM auth.users
WHERE lower(email) = 'revnheart@gmail.com'
ON CONFLICT (user_id) DO UPDATE SET role = 'owner', is_active = true;
`;

/**
 * Migration SQL for existing Indian Motors Supabase databases to support
 * username-based staff accounts and remove the owner's email from public shop settings.
 */
export const STAFF_USERNAME_MIGRATION_SQL = `-- ============================================================================
-- INDIAN MOTORS - STAFF USERNAME MIGRATION SQL
-- Safe to run on your existing Supabase database (keeps all existing data & roles).
-- Paste into Supabase -> SQL Editor -> New Query -> Run.
-- ============================================================================

-- 1. Add nullable username column (Owner stays NULL, Staff gets unique lowercase username)
ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS username text;

-- 2. Backfill any existing staff accounts that do not have a username yet
UPDATE public.user_roles ur
SET username = sub.clean_username
FROM (
  SELECT
    user_id,
    CASE
      WHEN row_number() OVER (PARTITION BY candidate ORDER BY created_at, user_id) = 1
        THEN candidate
      ELSE left(candidate, 25) || '-' || substr(user_id::text, 1, 6)
    END AS clean_username
  FROM (
    SELECT
      user_id,
      created_at,
      CASE
        WHEN length(cleaned) >= 3 THEN cleaned
        ELSE 'staff-' || substr(user_id::text, 1, 6)
      END AS candidate
    FROM (
      SELECT
        user_id,
        created_at,
        left(
          regexp_replace(
            regexp_replace(lower(split_part(email, '@', 1)), '[^a-z0-9._-]+', '-', 'g'),
            '^[^a-z0-9]+',
            ''
          ),
          32
        ) AS cleaned
      FROM public.user_roles
      WHERE role = 'staff' AND username IS NULL
    ) raw
  ) normalized
) sub
WHERE ur.user_id = sub.user_id;

-- 3. Enforce lowercase format with no spaces (3-32 chars: a-z, 0-9, ., _, -)
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_username_format;
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_username_format
  CHECK (
    username IS NULL
    OR (username = lower(username) AND username ~ '^[a-z0-9][a-z0-9._-]{2,31}$')
  );

-- 4. Reject duplicate usernames (case-insensitive)
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_roles_username_unique
  ON public.user_roles (lower(username))
  WHERE username IS NOT NULL;

-- 5. Keep existing Owner role intact and clear owner login email from public site_settings
UPDATE public.site_settings
SET email = ''
WHERE lower(email) = 'revnheart@gmail.com';
ALTER TABLE public.site_settings ALTER COLUMN email SET DEFAULT '';
`;


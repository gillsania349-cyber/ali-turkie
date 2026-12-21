-- Base tables that the backend expects to already exist (they came from the old
-- Supabase dump, which is no longer available). Rebuilt from how backend/src
-- queries them. The backend adds further columns on boot (ALTER ... ADD COLUMN
-- IF NOT EXISTS), so only the core columns are here.
-- Apply with: psql "$DATABASE_URL" -f backend/scripts/local-base-schema.sql

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE,
  full_name text,
  phone text,
  avatar_url text,
  bio text,
  gender text,
  date_of_birth date,
  address_line text,
  address_line1 text,
  address_line2 text,
  city text,
  state text,
  postal_code text,
  country text,
  role text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE,
  description text,
  image_url text,
  icon text,
  is_active boolean DEFAULT true,
  display_order int DEFAULT 0,
  luxury_colors jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subcategories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES categories(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text,
  description text,
  image_url text,
  is_active boolean DEFAULT true,
  display_order int DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Brands -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS wholesale_brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  brand_name text,
  display_name text,
  description text,
  logo_url text,
  cover_image_url text,
  country text,
  city text,
  contact_email text,
  phone text,
  website text,
  category text,
  category_name text,
  category_ids jsonb DEFAULT '[]'::jsonb,
  company_name text,
  tax_number text,
  tax_office text,
  authorized_person text,
  business_type text,
  total_followers int DEFAULT 0,
  total_products int DEFAULT 0,
  status text DEFAULT 'pending',
  rejection_reason text,
  admin_notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS retail_brands (LIKE wholesale_brands INCLUDING DEFAULTS INCLUDING CONSTRAINTS);
ALTER TABLE retail_brands ADD PRIMARY KEY (id);

-- Wholesale products ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS wholesale_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wholesale_brand_id uuid,
  category_id uuid,
  subcategory_id uuid,
  name text,
  slug text UNIQUE,
  sku text,
  description text,
  short_description text,
  wholesale_price numeric DEFAULT 0,
  retail_price numeric,
  sale_percentage numeric DEFAULT 0,
  barcode text,
  vat_rate numeric,
  model_code text,
  min_order_quantity int DEFAULT 1,
  min_order_amount numeric,
  stock_quantity int DEFAULT 0,
  track_inventory boolean DEFAULT true,
  low_stock_threshold int,
  status text DEFAULT 'draft',
  condition text,
  shipping_info text,
  is_shipping_free boolean DEFAULT false,
  shipping_cost numeric,
  estimated_delivery_days text,
  product_details jsonb,
  meta_title text,
  meta_description text,
  meta_keywords text,
  rating numeric DEFAULT 0,
  review_count int DEFAULT 0,
  views_count int DEFAULT 0,
  deleted_at text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS wholesale_product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES wholesale_products(id) ON DELETE CASCADE,
  image_url text,
  alt_text text,
  display_order int DEFAULT 0,
  is_primary boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS wholesale_product_pack_sizes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES wholesale_products(id) ON DELETE CASCADE,
  label text,
  quantity int,
  pack_price numeric,
  unit_price numeric,
  is_popular boolean DEFAULT false,
  is_best_value boolean DEFAULT false,
  is_available boolean DEFAULT true,
  display_order int DEFAULT 0,
  has_fixed_quantities boolean DEFAULT false,
  selectable_variation_types jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS wholesale_product_variations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES wholesale_products(id) ON DELETE CASCADE,
  variation_type text,
  name text,
  value text,
  label text,
  is_available boolean DEFAULT true,
  image_indices jsonb DEFAULT '[]'::jsonb,
  stock_quantity int DEFAULT 0,
  display_order int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Retail products --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS retail_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  retail_brand_id uuid,
  category_id uuid,
  subcategory_id uuid,
  name text,
  slug text UNIQUE,
  sku text,
  description text,
  short_description text,
  retail_price numeric DEFAULT 0,
  compare_at_price numeric,
  sale_percentage numeric DEFAULT 0,
  stock_quantity int DEFAULT 0,
  track_inventory boolean DEFAULT true,
  low_stock_threshold int,
  status text DEFAULT 'draft',
  product_details jsonb,
  is_exchangeable boolean DEFAULT false,
  is_auto_imported boolean DEFAULT false,
  source_wholesale_product_id uuid,
  source_wholesale_slug text,
  meta_title text,
  meta_description text,
  meta_keywords text,
  rating numeric DEFAULT 0,
  views_count int DEFAULT 0,
  deleted_at text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS retail_product_images (LIKE wholesale_product_images INCLUDING DEFAULTS);
ALTER TABLE retail_product_images ADD PRIMARY KEY (id);

CREATE TABLE IF NOT EXISTS retail_product_variations (LIKE wholesale_product_variations INCLUDING DEFAULTS);
ALTER TABLE retail_product_variations ADD PRIMARY KEY (id);
ALTER TABLE retail_product_variations ADD COLUMN IF NOT EXISTS combination_key text;
ALTER TABLE retail_product_variations ADD COLUMN IF NOT EXISTS preserved_quantity int DEFAULT 0;

CREATE TABLE IF NOT EXISTS retail_product_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid,
  combination_key text,
  stock_quantity int DEFAULT 0,
  preserved_quantity int DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Social ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS social_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL,
  following_id uuid NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE (follower_id, following_id)
);

CREATE TABLE IF NOT EXISTS social_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  content_type text NOT NULL,
  content_id uuid NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, content_type, content_id)
);

CREATE TABLE IF NOT EXISTS social_saves (LIKE social_likes INCLUDING ALL);

CREATE TABLE IF NOT EXISTS social_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  content_type text,
  content_id uuid,
  parent_id uuid,
  body text,
  likes_count int DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS social_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  seller_id uuid,
  caption text,
  location_text text,
  hashtags text[] DEFAULT '{}',
  media_urls text[] DEFAULT '{}',
  is_comments_enabled boolean DEFAULT true,
  status text DEFAULT 'published',
  reactions_count int DEFAULT 0,
  comments_count int DEFAULT 0,
  saves_count int DEFAULT 0,
  shares_count int DEFAULT 0,
  views_count int DEFAULT 0,
  published_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS social_reels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  caption text,
  video_url text,
  thumbnail_url text,
  duration_seconds int,
  status text DEFAULT 'published',
  reactions_count int DEFAULT 0,
  comments_count int DEFAULT 0,
  saves_count int DEFAULT 0,
  shares_count int DEFAULT 0,
  views_count int DEFAULT 0,
  published_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS social_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid,
  user_id uuid,
  title text,
  description text,
  brand text,
  category_id uuid,
  subcategory_id uuid,
  size text,
  color text,
  condition text,
  price numeric,
  original_price numeric,
  currency text DEFAULT 'TRY',
  quantity int DEFAULT 1,
  available_quantity int DEFAULT 1,
  listing_type text DEFAULT 'closet',
  source_type text,
  is_exchangeable boolean DEFAULT false,
  likes_count int DEFAULT 0,
  views_count int DEFAULT 0,
  status text DEFAULT 'active',
  published_at timestamptz,
  sold_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS social_product_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES social_products(id) ON DELETE CASCADE,
  media_url text,
  media_type text DEFAULT 'image',
  display_order int DEFAULT 0,
  is_primary boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS social_live_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id uuid,
  title text,
  topic text,
  cover_image_url text,
  status text DEFAULT 'scheduled',
  viewer_count int DEFAULT 0,
  scheduled_at timestamptz,
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS social_live_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid,
  user_id uuid,
  body text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

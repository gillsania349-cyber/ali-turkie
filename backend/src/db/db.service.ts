import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';

@Injectable()
export class DbService implements OnModuleInit, OnModuleDestroy {
  pool: Pool;

  constructor(private config: ConfigService) {}

  async onModuleInit() {
    const connectionString = this.config.get<string>('DATABASE_URL') || this.config.get<string>('NEW_SUPABASE_DB_URL');
    if (connectionString) {
      const local =
        /localhost|127\.0\.0\.1/i.test(connectionString) ||
        process.env.DATABASE_SSL === 'false';
      this.pool = new Pool({
        connectionString,
        ...(local ? {} : { ssl: { rejectUnauthorized: false } }),
      });
    } else {
      const password = this.config.get<string>('NEW_SUPABASE_DB_PASSWORD');
      const ref = 'bvnyoxmzirzqykbuzhnq';
      this.pool = new Pool({
        host: this.config.get<string>('NEW_SUPABASE_POOLER_HOST') || 'aws-0-ap-northeast-1.pooler.supabase.com',
        port: Number(this.config.get<string>('NEW_SUPABASE_DB_PORT') || 5432),
        user: `postgres.${ref}`,
        password,
        database: 'postgres',
        ssl: { rejectUnauthorized: false },
        max: 8,
      });
    }
    await this.pool.query('SELECT 1');
    await this.ensureLocalTables();
    await this.ensureColumnDefaults();
  }

  async onModuleDestroy() {
    await this.pool?.end();
  }

  query<T = any>(text: string, params: unknown[] = []) {
    return this.pool.query<T>(text, params);
  }

  private async ensureLocalTables() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS local_accounts (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email text UNIQUE NOT NULL,
        password_hash text NOT NULL,
        full_name text,
        is_admin boolean DEFAULT false,
        created_at timestamptz DEFAULT now()
      );
      ALTER TABLE local_accounts ADD COLUMN IF NOT EXISTS account_status text DEFAULT 'approved';
      ALTER TABLE local_accounts ADD COLUMN IF NOT EXISTS rejection_reason text;
      CREATE TABLE IF NOT EXISTS email_otps (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email text NOT NULL,
        purpose text NOT NULL,
        code_hash text NOT NULL,
        attempts int DEFAULT 0,
        expires_at timestamptz NOT NULL,
        created_at timestamptz DEFAULT now()
      );
      UPDATE local_accounts SET account_status = 'approved' WHERE account_status IS NULL;
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        account_id uuid NOT NULL REFERENCES local_accounts(id) ON DELETE CASCADE,
        token text UNIQUE NOT NULL,
        expires_at timestamptz NOT NULL,
        created_at timestamptz DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS wholesale_cart_items (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        account_id uuid NOT NULL,
        product_id uuid NOT NULL,
        pack_size_id uuid,
        quantity int NOT NULL DEFAULT 1,
        selected_variations jsonb DEFAULT '{}'::jsonb,
        unit_price double precision,
        pack_price double precision,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS retail_cart_items (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        account_id uuid NOT NULL,
        product_id uuid NOT NULL,
        quantity int NOT NULL DEFAULT 1,
        combination_key text,
        variation_selections jsonb DEFAULT '{}'::jsonb,
        unit_price double precision,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS wholesale_favourites (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        account_id uuid NOT NULL,
        product_id uuid NOT NULL,
        created_at timestamptz DEFAULT now(),
        UNIQUE (account_id, product_id)
      );
      CREATE TABLE IF NOT EXISTS wholesale_reviews (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        account_id uuid,
        product_id uuid NOT NULL,
        rating int NOT NULL,
        title text,
        comment text,
        quality_rating int,
        value_rating int,
        helpful_count int DEFAULT 0,
        author_name text,
        created_at timestamptz DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS wholesale_favourite_brands (
        account_id uuid NOT NULL,
        brand_id uuid NOT NULL,
        created_at timestamptz DEFAULT now(),
        PRIMARY KEY (account_id, brand_id)
      );
      CREATE TABLE IF NOT EXISTS wholesale_rfqs (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        reference text UNIQUE NOT NULL,
        account_id uuid,
        product text NOT NULL,
        category text,
        quantity numeric,
        unit text,
        target_price numeric,
        city text,
        payment_term text,
        description text,
        company text,
        contact_name text,
        contact text,
        image_urls jsonb DEFAULT '[]'::jsonb,
        status text DEFAULT 'open',
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      -- Which approved sellers were notified for an RFQ (category / similar products).
      CREATE TABLE IF NOT EXISTS wholesale_rfq_recipients (
        rfq_id uuid NOT NULL REFERENCES wholesale_rfqs(id) ON DELETE CASCADE,
        brand_id uuid NOT NULL,
        created_at timestamptz DEFAULT now(),
        PRIMARY KEY (rfq_id, brand_id)
      );
      CREATE INDEX IF NOT EXISTS wholesale_rfq_recipients_brand_idx
        ON wholesale_rfq_recipients (brand_id, created_at DESC);
      CREATE TABLE IF NOT EXISTS retail_reviews (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        account_id uuid,
        product_id uuid NOT NULL,
        rating int NOT NULL,
        title text,
        comment text,
        author_name text,
        created_at timestamptz DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS local_wholesale_orders (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        account_id uuid,
        order_number text UNIQUE,
        status text DEFAULT 'pending',
        customer_email text,
        customer_name text,
        payload jsonb,
        subtotal double precision,
        total_amount double precision,
        created_at timestamptz DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS newsletter_subscribers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email text UNIQUE NOT NULL,
        created_at timestamptz DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS local_retail_orders (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        account_id uuid,
        order_number text UNIQUE,
        status text DEFAULT 'pending',
        customer_email text,
        customer_name text,
        payload jsonb,
        subtotal double precision,
        total_amount double precision,
        created_at timestamptz DEFAULT now()
      );
    `);
    // Contact + delivery details a buyer chose to save at checkout (one row per account).
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS customer_checkout_profiles (
        account_id uuid PRIMARY KEY,
        full_name text,
        email text,
        phone text,
        company_name text,
        tax_number text,
        address_line1 text,
        address_line2 text,
        city text,
        state text,
        postal_code text,
        country text,
        updated_at timestamptz DEFAULT now()
      );
    `);
    // Admin moderation note on a product, and seller-side order tracking.
    await this.pool.query(`
      ALTER TABLE IF EXISTS wholesale_products ADD COLUMN IF NOT EXISTS rejection_reason text;
      ALTER TABLE IF EXISTS retail_products ADD COLUMN IF NOT EXISTS rejection_reason text;
      -- How a bought item fits (small, true, large), asked with the review; feeds the fit bar.
      ALTER TABLE IF EXISTS retail_reviews ADD COLUMN IF NOT EXISTS fit text;
      -- Shoppers' questions on a retail product, answered by the store.
      CREATE TABLE IF NOT EXISTS retail_product_questions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        product_id uuid NOT NULL,
        account_id uuid,
        asker_name text,
        question text NOT NULL,
        answer text,
        answered_by text,
        answered_at timestamptz,
        hidden boolean DEFAULT false,
        created_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS retail_product_questions_product_idx ON retail_product_questions (product_id, created_at DESC);
      ALTER TABLE IF EXISTS local_wholesale_orders ADD COLUMN IF NOT EXISTS status_history jsonb DEFAULT '[]'::jsonb;
      ALTER TABLE IF EXISTS local_wholesale_orders ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
      ALTER TABLE IF EXISTS local_retail_orders ADD COLUMN IF NOT EXISTS status_history jsonb DEFAULT '[]'::jsonb;
      ALTER TABLE IF EXISTS local_retail_orders ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
      ALTER TABLE IF EXISTS local_wholesale_orders ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'pending';
      ALTER TABLE IF EXISTS wholesale_product_pack_sizes ADD COLUMN IF NOT EXISTS variants jsonb DEFAULT '[]'::jsonb;
      ALTER TABLE IF EXISTS wholesale_product_pack_sizes ADD COLUMN IF NOT EXISTS allow_buyer_mix boolean DEFAULT false;
      ALTER TABLE IF EXISTS wholesale_product_pack_sizes ADD COLUMN IF NOT EXISTS color_extra_prices jsonb DEFAULT '{}'::jsonb;
      ALTER TABLE IF EXISTS categories ADD COLUMN IF NOT EXISTS luxury_colors jsonb DEFAULT '[]'::jsonb;
      ALTER TABLE IF EXISTS local_retail_orders ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'pending';
      ALTER TABLE IF EXISTS wholesale_rfqs ADD COLUMN IF NOT EXISTS forwarded_categories jsonb DEFAULT '[]'::jsonb;
      ALTER TABLE IF EXISTS wholesale_rfqs ADD COLUMN IF NOT EXISTS forwarded_at timestamptz;    `);
    // Business-verification details collected by the seller application.
    for (const table of ['wholesale_brands', 'retail_brands']) {
      await this.pool.query(`
        ALTER TABLE IF EXISTS ${table} ADD COLUMN IF NOT EXISTS company_name text;
        ALTER TABLE IF EXISTS ${table} ADD COLUMN IF NOT EXISTS tax_number text;
        ALTER TABLE IF EXISTS ${table} ADD COLUMN IF NOT EXISTS tax_office text;
        ALTER TABLE IF EXISTS ${table} ADD COLUMN IF NOT EXISTS authorized_person text;
        ALTER TABLE IF EXISTS ${table} ADD COLUMN IF NOT EXISTS business_type text;
        ALTER TABLE IF EXISTS ${table} ADD COLUMN IF NOT EXISTS category_ids text;
      `);
    }

    // Seller-paid advertising campaigns (featured on-site + external managed ads).
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS ad_campaigns (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        account_id uuid NOT NULL,
        scope text NOT NULL,
        package_id text NOT NULL,
        method text NOT NULL,
        product_id uuid,
        product_name text,
        status text NOT NULL DEFAULT 'pending_payment',
        price_try double precision NOT NULL DEFAULT 0,
        duration_days int NOT NULL DEFAULT 7,
        placements jsonb DEFAULT '[]'::jsonb,
        channels jsonb DEFAULT '[]'::jsonb,
        starts_at timestamptz,
        ends_at timestamptz,
        impressions int NOT NULL DEFAULT 0,
        clicks int NOT NULL DEFAULT 0,
        visits int NOT NULL DEFAULT 0,
        favourites int NOT NULL DEFAULT 0,
        spend_used_try double precision NOT NULL DEFAULT 0,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS ad_campaigns_account_idx ON ad_campaigns (account_id, created_at DESC);
      ALTER TABLE IF EXISTS ad_campaigns ADD COLUMN IF NOT EXISTS target_type text DEFAULT 'product';
      ALTER TABLE IF EXISTS ad_campaigns ADD COLUMN IF NOT EXISTS brand_id uuid;
      ALTER TABLE IF EXISTS ad_campaigns ADD COLUMN IF NOT EXISTS brand_name text;
      ALTER TABLE IF EXISTS ad_campaigns ADD COLUMN IF NOT EXISTS customers int NOT NULL DEFAULT 0;
      ALTER TABLE IF EXISTS ad_campaigns ADD COLUMN IF NOT EXISTS admin_notes text;
      ALTER TABLE IF EXISTS ad_campaigns ADD COLUMN IF NOT EXISTS rejection_reason text;
      ALTER TABLE IF EXISTS wholesale_products ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false;
      ALTER TABLE IF EXISTS retail_products ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false;
      ALTER TABLE IF EXISTS wholesale_brands ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false;
      ALTER TABLE IF EXISTS retail_brands ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false;
      -- Admin placement: homepage strip slot (1 = first) and search result boost rank (1 = top).
      ALTER TABLE IF EXISTS ad_campaigns ADD COLUMN IF NOT EXISTS home_slot int;
      ALTER TABLE IF EXISTS ad_campaigns ADD COLUMN IF NOT EXISTS search_rank int;
      ALTER TABLE IF EXISTS wholesale_products ADD COLUMN IF NOT EXISTS featured_home_slot int;
      ALTER TABLE IF EXISTS wholesale_products ADD COLUMN IF NOT EXISTS featured_search_rank int;
      ALTER TABLE IF EXISTS retail_products ADD COLUMN IF NOT EXISTS featured_home_slot int;
      ALTER TABLE IF EXISTS retail_products ADD COLUMN IF NOT EXISTS featured_search_rank int;
      -- Seller-authored titled bullet lists on the retail PDP (e.g. "What's included").
      ALTER TABLE IF EXISTS retail_products ADD COLUMN IF NOT EXISTS info_sections jsonb DEFAULT '[]'::jsonb;
    `);

    // Customer ↔ brand messaging (seller dashboard inbox + brand profile contact).
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS brand_message_threads (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        scope text NOT NULL,
        brand_id uuid NOT NULL,
        customer_user_id uuid NOT NULL,
        customer_name text,
        customer_email text,
        subject text NOT NULL,
        status text NOT NULL DEFAULT 'open',
        seller_unread int NOT NULL DEFAULT 1,
        customer_unread int NOT NULL DEFAULT 0,
        last_message_at timestamptz DEFAULT now(),
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS brand_message_threads_brand_idx
        ON brand_message_threads (scope, brand_id, last_message_at DESC);
      CREATE INDEX IF NOT EXISTS brand_message_threads_customer_idx
        ON brand_message_threads (customer_user_id, last_message_at DESC);
      CREATE TABLE IF NOT EXISTS brand_messages (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        thread_id uuid NOT NULL REFERENCES brand_message_threads(id) ON DELETE CASCADE,
        sender_role text NOT NULL,
        sender_user_id uuid,
        body text NOT NULL,
        created_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS brand_messages_thread_idx
        ON brand_messages (thread_id, created_at ASC);
    `);

    // Color tags on product images (gallery filter by selected color on PDP).
    await this.pool.query(`
      ALTER TABLE IF EXISTS wholesale_product_images ADD COLUMN IF NOT EXISTS color_name text;
      ALTER TABLE IF EXISTS wholesale_product_images ADD COLUMN IF NOT EXISTS color_value text;
      ALTER TABLE IF EXISTS retail_product_images ADD COLUMN IF NOT EXISTS color_name text;
      ALTER TABLE IF EXISTS retail_product_images ADD COLUMN IF NOT EXISTS color_value text;
    `);

    // Admin → seller notifications (product blocked/rejected, direct admin messages).
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS seller_notifications (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        scope text NOT NULL,
        brand_id uuid NOT NULL,
        type text NOT NULL,
        title text NOT NULL,
        body text NOT NULL,
        product_id uuid,
        read_at timestamptz,
        created_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS seller_notifications_brand_idx
        ON seller_notifications (scope, brand_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS seller_notifications_unread_idx
        ON seller_notifications (scope, brand_id, read_at);
    `);

    // Track brands that were rejected then later approved (admin review of re-approvals).
    await this.pool.query(`
      ALTER TABLE IF EXISTS wholesale_brands ADD COLUMN IF NOT EXISTS was_ever_rejected boolean DEFAULT false;
      ALTER TABLE IF EXISTS wholesale_brands ADD COLUMN IF NOT EXISTS last_rejection_reason text;
      ALTER TABLE IF EXISTS retail_brands ADD COLUMN IF NOT EXISTS was_ever_rejected boolean DEFAULT false;
      ALTER TABLE IF EXISTS retail_brands ADD COLUMN IF NOT EXISTS last_rejection_reason text;
    `);

    // Retail seller-to-seller exchanges (swap products between stores).
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS retail_exchange_addresses (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        brand_id uuid NOT NULL,
        full_name text NOT NULL,
        phone text NOT NULL,
        address_line1 text NOT NULL,
        address_line2 text,
        city text NOT NULL,
        state text,
        postal_code text,
        country text DEFAULT 'Türkiye',
        is_default boolean DEFAULT false,
        is_active boolean DEFAULT true,
        created_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS retail_exchange_addresses_brand_idx ON retail_exchange_addresses (brand_id);
      CREATE TABLE IF NOT EXISTS retail_exchanges (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        exchange_code text UNIQUE NOT NULL,
        initiator_brand_id uuid NOT NULL,
        receiver_brand_id uuid NOT NULL,
        status text NOT NULL DEFAULT 'pending',
        initiator_address_id uuid,
        receiver_address_id uuid,
        initiator_notes text,
        offer_all_products boolean DEFAULT false,
        min_exchange_value numeric DEFAULT 0,
        initiator_total numeric DEFAULT 0,
        receiver_total numeric DEFAULT 0,
        price_difference numeric DEFAULT 0,
        payment_method text DEFAULT 'cod',
        payment_status text DEFAULT 'pending',
        initiator_delivery_status text DEFAULT 'pending',
        receiver_delivery_status text DEFAULT 'pending',
        initiator_tracking_number text,
        receiver_tracking_number text,
        status_reason text,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS retail_exchanges_initiator_idx ON retail_exchanges (initiator_brand_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS retail_exchanges_receiver_idx ON retail_exchanges (receiver_brand_id, created_at DESC);
      CREATE TABLE IF NOT EXISTS retail_exchange_items (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        exchange_id uuid NOT NULL REFERENCES retail_exchanges(id) ON DELETE CASCADE,
        side text NOT NULL,
        product_id uuid,
        product_name text NOT NULL,
        product_image_url text,
        sku text,
        quantity int NOT NULL,
        unit_price numeric NOT NULL,
        total_price numeric NOT NULL,
        is_locked boolean DEFAULT false,
        created_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS retail_exchange_items_exchange_idx ON retail_exchange_items (exchange_id);
    `);

    // Seller bulk CSV/XLSX + external API product import jobs (admin review before publish).
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS product_import_jobs (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        scope text NOT NULL,
        brand_id uuid NOT NULL,
        seller_user_id uuid NOT NULL,
        source text NOT NULL,
        status text NOT NULL DEFAULT 'pending',
        original_filename text,
        file_url text,
        detected_headers jsonb DEFAULT '[]'::jsonb,
        column_map jsonb DEFAULT '{}'::jsonb,
        api_base_url text,
        api_key_encrypted text,
        row_count int NOT NULL DEFAULT 0,
        error_summary text,
        admin_notes text,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS product_import_jobs_scope_status_idx
        ON product_import_jobs (scope, status, created_at DESC);
      CREATE INDEX IF NOT EXISTS product_import_jobs_brand_idx
        ON product_import_jobs (brand_id, created_at DESC);
      CREATE TABLE IF NOT EXISTS product_import_rows (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        job_id uuid NOT NULL REFERENCES product_import_jobs(id) ON DELETE CASCADE,
        row_index int NOT NULL,
        raw jsonb DEFAULT '{}'::jsonb,
        normalized jsonb DEFAULT '{}'::jsonb,
        status text NOT NULL DEFAULT 'pending',
        published_product_id uuid,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS product_import_rows_job_idx
        ON product_import_rows (job_id, row_index);

      -- Seller-created redeem codes (% off eligible cart lines at checkout)
      CREATE TABLE IF NOT EXISTS redeem_codes (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        scope text NOT NULL,
        brand_id uuid NOT NULL,
        account_id uuid NOT NULL,
        product_id uuid,
        code text NOT NULL,
        discount_percent double precision NOT NULL,
        is_active boolean NOT NULL DEFAULT true,
        max_uses int,
        uses_count int NOT NULL DEFAULT 0,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      CREATE UNIQUE INDEX IF NOT EXISTS redeem_codes_scope_brand_code_uidx
        ON redeem_codes (scope, brand_id, lower(code));
      ALTER TABLE redeem_codes ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT false;
      ALTER TABLE redeem_codes ADD COLUMN IF NOT EXISTS ends_at timestamptz;
      CREATE TABLE IF NOT EXISTS retail_favourites (
        account_id uuid NOT NULL,
        product_id uuid NOT NULL,
        created_at timestamptz DEFAULT now(),
        PRIMARY KEY (account_id, product_id)
      );
      CREATE TABLE IF NOT EXISTS wholesale_saved_coupons (
        account_id uuid NOT NULL,
        redeem_code_id uuid NOT NULL REFERENCES redeem_codes(id) ON DELETE CASCADE,
        created_at timestamptz DEFAULT now(),
        PRIMARY KEY (account_id, redeem_code_id)
      );
      CREATE INDEX IF NOT EXISTS redeem_codes_brand_idx
        ON redeem_codes (brand_id, is_active, created_at DESC);
      CREATE INDEX IF NOT EXISTS redeem_codes_product_idx
        ON redeem_codes (product_id) WHERE product_id IS NOT NULL;
      -- Which bought wholesale order lines a retailer has moved into a retail product,
      -- so each line is stocked once and a reorder adds to the same product.
      CREATE TABLE IF NOT EXISTS retail_wholesale_imports (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        retail_brand_id uuid NOT NULL,
        retail_product_id uuid NOT NULL,
        wholesale_product_id uuid NOT NULL,
        order_id uuid NOT NULL,
        line_index int NOT NULL,
        pieces int NOT NULL DEFAULT 0,
        created_at timestamptz DEFAULT now(),
        UNIQUE (order_id, line_index)
      );
      CREATE INDEX IF NOT EXISTS retail_wholesale_imports_product_idx
        ON retail_wholesale_imports (retail_product_id);
    `);
  }

  private async ensureColumnDefaults() {
    const tables = [
      'categories',
      'subcategories',
      'wholesale_brands',
      'retail_brands',
      'wholesale_products',
      'retail_products',
      'wholesale_product_images',
      'retail_product_images',
      'wholesale_product_pack_sizes',
    ];
    const list = tables.map((table) => `'${table}'`).join(',');
    await this.pool.query(`
      DO $$
      DECLARE r record;
      BEGIN
        FOR r IN
          SELECT c.table_name
          FROM information_schema.columns c
          WHERE c.table_schema = 'public'
            AND c.column_name = 'id'
            AND c.data_type = 'uuid'
            AND c.column_default IS NULL
            AND c.table_name = ANY (ARRAY[${list}])
        LOOP
          EXECUTE format('ALTER TABLE %I ALTER COLUMN id SET DEFAULT gen_random_uuid()', r.table_name);
        END LOOP;
        FOR r IN
          SELECT c.table_name, c.column_name, c.data_type
          FROM information_schema.columns c
          WHERE c.table_schema = 'public'
            AND c.column_name IN ('created_at', 'updated_at')
            AND c.column_default IS NULL
            AND c.table_name = ANY (ARRAY[${list}])
        LOOP
          IF r.data_type IN ('timestamp with time zone', 'timestamp without time zone') THEN
            EXECUTE format('ALTER TABLE %I ALTER COLUMN %I SET DEFAULT now()', r.table_name, r.column_name);
          END IF;
        END LOOP;
      END $$;
    `);
  }
}

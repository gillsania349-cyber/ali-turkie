import { Injectable, OnModuleInit } from '@nestjs/common';
import { DbService } from '../db/db.service';
import { slugifyUsername } from './social.util';
import { seedDemoStories } from './social.demo';

/**
 * Tables for the social section (v47 design). Created on boot, like the other
 * local tables in DbService. The legacy social_* tables from the Supabase dump
 * are reused where they fit (posts, products, follows, likes…) and extended
 * with ALTER … ADD COLUMN IF NOT EXISTS.
 */
@Injectable()
export class SocialSchemaService implements OnModuleInit {
  constructor(private db: DbService) {}

  async onModuleInit() {
    await this.db.query(`
      CREATE TABLE IF NOT EXISTS social_profiles (
        id uuid PRIMARY KEY,
        username text UNIQUE NOT NULL,
        display_name text,
        avatar_url text,
        bio text,
        label text,
        city text,
        district text,
        lat double precision,
        lng double precision,
        is_private boolean DEFAULT false,
        is_verified boolean DEFAULT false,
        is_personal boolean DEFAULT false,
        sales_visibility text DEFAULT 'profile',
        no_listing_messages boolean DEFAULT false,
        vacation_until date,
        phone text,
        phone_verified_at timestamptz,
        reply_minutes int,
        rating_avg double precision DEFAULT 0,
        rating_count int DEFAULT 0,
        sales_count int DEFAULT 0,
        followers_seed int DEFAULT 0,
        is_demo boolean DEFAULT false,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      ALTER TABLE social_profiles ADD COLUMN IF NOT EXISTS swap_open boolean DEFAULT true;
      ALTER TABLE social_profiles ADD COLUMN IF NOT EXISTS swap_who text DEFAULT 'all';
      ALTER TABLE social_profiles ADD COLUMN IF NOT EXISTS welcome_dismissed boolean DEFAULT false;
      ALTER TABLE social_profiles ADD COLUMN IF NOT EXISTS notif_prefs jsonb DEFAULT '{}'::jsonb;
      ALTER TABLE social_profiles ADD COLUMN IF NOT EXISTS message_policy text DEFAULT 'requests';
      ALTER TABLE social_profiles ADD COLUMN IF NOT EXISTS country text DEFAULT 'TR';
      ALTER TABLE social_profiles ADD COLUMN IF NOT EXISTS seller_legal_name text;
      ALTER TABLE social_profiles ADD COLUMN IF NOT EXISTS seller_tckn text;
      ALTER TABLE social_profiles ADD COLUMN IF NOT EXISTS seller_iban text;
      CREATE TABLE IF NOT EXISTS social_sales_viewers (
        owner_id uuid NOT NULL,
        viewer_id uuid NOT NULL,
        created_at timestamptz DEFAULT now(),
        PRIMARY KEY (owner_id, viewer_id)
      );

      ALTER TABLE social_follows ALTER COLUMN id SET DEFAULT gen_random_uuid();
      ALTER TABLE social_follows ALTER COLUMN created_at SET DEFAULT now();
      ALTER TABLE social_follows ADD COLUMN IF NOT EXISTS status text DEFAULT 'approved';
      CREATE UNIQUE INDEX IF NOT EXISTS social_follows_pair ON social_follows (follower_id, following_id);

      ALTER TABLE social_likes ALTER COLUMN id SET DEFAULT gen_random_uuid();
      ALTER TABLE social_likes ALTER COLUMN created_at SET DEFAULT now();
      CREATE UNIQUE INDEX IF NOT EXISTS social_likes_unique ON social_likes (user_id, content_type, content_id);
      ALTER TABLE social_saves ALTER COLUMN id SET DEFAULT gen_random_uuid();
      ALTER TABLE social_saves ALTER COLUMN created_at SET DEFAULT now();
      CREATE UNIQUE INDEX IF NOT EXISTS social_saves_unique ON social_saves (user_id, content_type, content_id);
      ALTER TABLE social_comments ALTER COLUMN id SET DEFAULT gen_random_uuid();
      ALTER TABLE social_comments ALTER COLUMN created_at SET DEFAULT now();

      ALTER TABLE social_posts ALTER COLUMN id SET DEFAULT gen_random_uuid();
      ALTER TABLE social_posts ALTER COLUMN created_at SET DEFAULT now();
      ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS kind text DEFAULT 'photo';
      ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS text_bg text;
      ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS visibility text DEFAULT 'everyone';
      ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS hide_likes boolean DEFAULT false;
      ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS product_ids uuid[] DEFAULT '{}';
      ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS is_pinned boolean DEFAULT false;
      ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS video_url text;
      CREATE TABLE IF NOT EXISTS social_post_media (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        post_id uuid NOT NULL,
        url text NOT NULL,
        media_type text DEFAULT 'image',
        sort_order int DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS social_post_media_post ON social_post_media (post_id);

      CREATE TABLE IF NOT EXISTS social_stories (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL,
        media_url text NOT NULL,
        caption text,
        product_id uuid,
        created_at timestamptz DEFAULT now(),
        expires_at timestamptz DEFAULT now() + interval '24 hours'
      );
      CREATE TABLE IF NOT EXISTS social_story_views (
        story_id uuid NOT NULL,
        viewer_id uuid NOT NULL,
        PRIMARY KEY (story_id, viewer_id)
      );
      CREATE TABLE IF NOT EXISTS social_story_likes (
        story_id uuid NOT NULL,
        user_id uuid NOT NULL,
        created_at timestamptz DEFAULT now(),
        PRIMARY KEY (story_id, user_id)
      );
      CREATE TABLE IF NOT EXISTS social_story_comments (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        story_id uuid NOT NULL,
        user_id uuid NOT NULL,
        body text NOT NULL,
        created_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS social_story_comments_story ON social_story_comments (story_id, created_at);

      ALTER TABLE social_products ALTER COLUMN id SET DEFAULT gen_random_uuid();
      ALTER TABLE social_products ALTER COLUMN created_at SET DEFAULT now();
      ALTER TABLE social_products ADD COLUMN IF NOT EXISTS category text;
      ALTER TABLE social_products ADD COLUMN IF NOT EXISTS type_name text;
      ALTER TABLE social_products ADD COLUMN IF NOT EXISTS gender text;
      ALTER TABLE social_products ADD COLUMN IF NOT EXISTS item_state text DEFAULT 'sale';
      ALTER TABLE social_products ADD COLUMN IF NOT EXISTS show_name boolean DEFAULT true;
      ALTER TABLE social_products ADD COLUMN IF NOT EXISTS hand_delivery boolean DEFAULT false;
      ALTER TABLE social_products ADD COLUMN IF NOT EXISTS district text;
      ALTER TABLE social_products ADD COLUMN IF NOT EXISTS swap_wants jsonb;
      ALTER TABLE social_products ADD COLUMN IF NOT EXISTS swap_value double precision;
      ALTER TABLE social_products ADD COLUMN IF NOT EXISTS ships_today boolean DEFAULT false;
      ALTER TABLE social_products ADD COLUMN IF NOT EXISTS is_new_stock boolean DEFAULT false;
      ALTER TABLE social_products ADD COLUMN IF NOT EXISTS image_urls text[] DEFAULT '{}';
      ALTER TABLE social_products ADD COLUMN IF NOT EXISTS from_order_id uuid;
      CREATE INDEX IF NOT EXISTS social_products_seller ON social_products (seller_id);

      CREATE TABLE IF NOT EXISTS social_questions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        product_id uuid NOT NULL,
        asker_id uuid NOT NULL,
        body text NOT NULL,
        answer text,
        answered_at timestamptz,
        created_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS social_questions_product ON social_questions (product_id);
      ALTER TABLE social_questions ADD COLUMN IF NOT EXISTS hidden boolean DEFAULT false;
      ALTER TABLE social_questions ADD COLUMN IF NOT EXISTS hidden_by text;
      ALTER TABLE social_questions ADD COLUMN IF NOT EXISTS answer_edited_at timestamptz;
      CREATE TABLE IF NOT EXISTS social_question_reports (
        question_id uuid NOT NULL,
        user_id uuid NOT NULL,
        reason text,
        created_at timestamptz DEFAULT now(),
        PRIMARY KEY (question_id, user_id)
      );

      -- Swap disputes: either side opens one; both sides and moderators add messages and photos.
      CREATE TABLE IF NOT EXISTS social_swap_disputes (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        offer_id uuid NOT NULL,
        opened_by uuid NOT NULL,
        reason text NOT NULL,
        status text NOT NULL DEFAULT 'open',
        resolution text,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS social_swap_disputes_offer ON social_swap_disputes (offer_id);
      CREATE TABLE IF NOT EXISTS social_swap_dispute_messages (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        dispute_id uuid NOT NULL REFERENCES social_swap_disputes(id) ON DELETE CASCADE,
        author_id uuid,
        is_staff boolean DEFAULT false,
        body text,
        image_urls text[] DEFAULT '{}',
        created_at timestamptz DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS social_favourites (
        user_id uuid NOT NULL,
        product_id uuid NOT NULL,
        created_at timestamptz DEFAULT now(),
        PRIMARY KEY (user_id, product_id)
      );
      CREATE TABLE IF NOT EXISTS social_saved_searches (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL,
        label text NOT NULL,
        query jsonb NOT NULL,
        created_at timestamptz DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS social_wait_list (
        user_id uuid NOT NULL,
        product_id uuid NOT NULL,
        created_at timestamptz DEFAULT now(),
        PRIMARY KEY (user_id, product_id)
      );

      CREATE TABLE IF NOT EXISTS social_threads (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        box text NOT NULL DEFAULT 'chat',
        product_id uuid,
        order_id uuid,
        swap_offer_id uuid,
        buyer_id uuid,
        seller_id uuid,
        seller_hidden boolean DEFAULT false,
        is_support boolean DEFAULT false,
        created_by uuid,
        last_message_at timestamptz DEFAULT now(),
        created_at timestamptz DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS social_thread_members (
        thread_id uuid NOT NULL,
        user_id uuid NOT NULL,
        last_read_at timestamptz,
        archived boolean DEFAULT false,
        is_request boolean DEFAULT false,
        PRIMARY KEY (thread_id, user_id)
      );
      CREATE INDEX IF NOT EXISTS social_thread_members_user ON social_thread_members (user_id);
      CREATE TABLE IF NOT EXISTS social_thread_messages (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        thread_id uuid NOT NULL,
        sender_id uuid,
        body text,
        kind text DEFAULT 'text',
        payload jsonb,
        flags text[] DEFAULT '{}',
        created_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS social_thread_messages_thread ON social_thread_messages (thread_id, created_at);

      CREATE TABLE IF NOT EXISTS social_price_offers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        product_id uuid NOT NULL,
        buyer_id uuid NOT NULL,
        seller_id uuid NOT NULL,
        amount double precision NOT NULL,
        status text DEFAULT 'pending',
        thread_id uuid,
        created_at timestamptz DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS social_notifications2 (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL,
        type text NOT NULL,
        actor_id uuid,
        entity_type text,
        entity_id uuid,
        data jsonb,
        read_at timestamptz,
        created_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS social_notifications2_user ON social_notifications2 (user_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS social_cart (
        user_id uuid NOT NULL,
        product_id uuid NOT NULL,
        qty int DEFAULT 1,
        created_at timestamptz DEFAULT now(),
        PRIMARY KEY (user_id, product_id)
      );
      CREATE TABLE IF NOT EXISTS social_orders (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        order_no text UNIQUE,
        buyer_id uuid NOT NULL,
        seller_id uuid NOT NULL,
        product_id uuid NOT NULL,
        title text,
        image_url text,
        qty int DEFAULT 1,
        price double precision NOT NULL,
        shipping_fee double precision DEFAULT 0,
        discount double precision DEFAULT 0,
        total double precision NOT NULL,
        delivery text DEFAULT 'cargo',
        status text DEFAULT 'paid',
        address jsonb,
        tracking_no text,
        handover_code text,
        meetup jsonb,
        seller_hidden boolean DEFAULT false,
        cancel_reason text,
        refunded_at timestamptz,
        paid_at timestamptz DEFAULT now(),
        shipped_at timestamptz,
        delivered_at timestamptz,
        completed_at timestamptz,
        cancelled_at timestamptz,
        reminder_sent_at timestamptz,
        created_at timestamptz DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS social_orders_buyer ON social_orders (buyer_id);
      CREATE INDEX IF NOT EXISTS social_orders_seller ON social_orders (seller_id);
      -- Orders paid together in one checkout share a payment (PayTR transaction).
      ALTER TABLE social_orders ADD COLUMN IF NOT EXISTS payment_group text;
      CREATE INDEX IF NOT EXISTS social_orders_payment_group ON social_orders (payment_group);

      CREATE TABLE IF NOT EXISTS social_swap_offers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        listing_id uuid NOT NULL,
        from_user uuid NOT NULL,
        to_user uuid NOT NULL,
        offered_ids uuid[] NOT NULL,
        accepted_id uuid,
        cash_diff double precision DEFAULT 0,
        note text,
        status text DEFAULT 'pending',
        parent_id uuid,
        ship jsonb DEFAULT '{}',
        thread_id uuid,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS social_tutors (
        id uuid PRIMARY KEY,
        category text NOT NULL,
        title text NOT NULL,
        topics text[] DEFAULT '{}',
        bio text,
        hourly_rate double precision,
        online boolean DEFAULT true,
        in_person boolean DEFAULT false,
        first_free boolean DEFAULT false,
        age_groups text[] DEFAULT '{}',
        years int DEFAULT 0,
        reply_minutes int DEFAULT 120,
        rating_avg double precision DEFAULT 0,
        rating_count int DEFAULT 0,
        held_count int DEFAULT 0,
        no_show_count int DEFAULT 0,
        paused boolean DEFAULT false,
        hue int DEFAULT 180,
        created_at timestamptz DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS social_lesson_requests (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        student_id uuid NOT NULL,
        tutor_id uuid NOT NULL,
        for_whom text DEFAULT 'self',
        topic text,
        level text,
        mode text,
        when_text text,
        note text,
        status text DEFAULT 'sent',
        credit text,
        credit_refunded boolean DEFAULT false,
        proposed_times timestamptz[] DEFAULT '{}',
        scheduled_at timestamptz,
        meeting_link text,
        student_answer text,
        tutor_answer text,
        objection_until timestamptz,
        decline_reason text,
        replied_at timestamptz,
        thread_id uuid,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      ALTER TABLE social_lesson_requests ADD COLUMN IF NOT EXISTS resolution_note text;
      CREATE TABLE IF NOT EXISTS social_tutor_reviews (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        request_id uuid UNIQUE,
        tutor_id uuid NOT NULL,
        student_id uuid NOT NULL,
        rating int NOT NULL,
        body text,
        created_at timestamptz DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS social_learn_wallets (
        user_id uuid PRIMARY KEY,
        free_used int DEFAULT 0,
        paid_credits int DEFAULT 0,
        contacted uuid[] DEFAULT '{}',
        updated_at timestamptz DEFAULT now()
      );
      ALTER TABLE social_learn_wallets ADD COLUMN IF NOT EXISTS student_no_shows int DEFAULT 0;
      ALTER TABLE social_learn_wallets ADD COLUMN IF NOT EXISTS lessons_held int DEFAULT 0;
      CREATE TABLE IF NOT EXISTS social_phone_claims (
        phone_hash text PRIMARY KEY,
        user_id uuid NOT NULL,
        free_used int DEFAULT 0,
        created_at timestamptz DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS social_phone_otps (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL,
        phone text NOT NULL,
        code_hash text NOT NULL,
        attempts int DEFAULT 0,
        expires_at timestamptz NOT NULL,
        created_at timestamptz DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS social_credit_purchases (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL,
        credits int NOT NULL,
        amount double precision NOT NULL,
        status text DEFAULT 'paid',
        created_at timestamptz DEFAULT now()
      );
      ALTER TABLE social_live_messages ALTER COLUMN id SET DEFAULT gen_random_uuid();
      ALTER TABLE social_live_messages ALTER COLUMN created_at SET DEFAULT now();
      CREATE TABLE IF NOT EXISTS social_live_reminders (
        user_id uuid NOT NULL,
        session_id uuid NOT NULL,
        created_at timestamptz DEFAULT now(),
        PRIMARY KEY (user_id, session_id)
      );
      CREATE TABLE IF NOT EXISTS social_payouts (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL,
        amount double precision NOT NULL,
        created_at timestamptz DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS social_reports (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        reporter_id uuid NOT NULL,
        entity_type text NOT NULL,
        entity_id uuid,
        reason text,
        status text DEFAULT 'open',
        created_at timestamptz DEFAULT now()
      );
    `);
    await this.backfillProfiles();
    await this.normalizeLegacyProducts();
    // Not awaited: demo content must never hold up start-up.
    void seedDemoStories(this.db);
  }

  /** Maps products from the old schema onto the v47 categories, conditions and image list. Runs once per row. */
  private async normalizeLegacyProducts() {
    await this.db.query(`
      UPDATE social_products p SET
        condition = CASE lower(p.condition)
          WHEN 'new' THEN 'Yeni, etiketli' WHEN 'like-new' THEN 'Çok iyi' WHEN 'like_new' THEN 'Çok iyi'
          WHEN 'good' THEN 'İyi' WHEN 'fair' THEN 'Kullanılmış' ELSE coalesce(p.condition, 'İyi') END,
        category = CASE c.name
          WHEN 'Footwear' THEN 'Ayakkabı' WHEN 'Fashion' THEN 'Giyim' WHEN 'Electronics' THEN 'Teknoloji'
          WHEN 'Sports & Outdoor' THEN 'Hobi' WHEN 'Books & Media' THEN 'Hobi' ELSE 'Aksesuar' END,
        type_name = CASE
          WHEN c.name = 'Footwear' AND p.title ILIKE '%outdoor%' THEN 'Outdoor & yürüyüş'
          WHEN c.name = 'Footwear' AND (p.title ILIKE '%formal%' OR p.title ILIKE '%klasik%') THEN 'Klasik ayakkabı'
          WHEN c.name = 'Footwear' THEN 'Sneaker'
          WHEN c.name = 'Fashion' THEN 'Gömlek & bluz'
          WHEN c.name = 'Electronics' THEN 'Bilgisayar'
          WHEN c.name = 'Sports & Outdoor' THEN 'Spor ekipmanı'
          WHEN c.name = 'Books & Media' THEN 'Kitap'
          ELSE NULL END,
        gender = CASE WHEN p.title ILIKE '%kadın%' OR s.name ILIKE 'women%' THEN 'Kadın'
                      WHEN p.title ILIKE '%erkek%' OR s.name ILIKE 'men%' THEN 'Erkek' ELSE 'Unisex' END,
        is_new_stock = (p.source_type = 'wholesale_catalog_import'),
        item_state = 'sale',
        image_urls = coalesce((SELECT array_agg(m.media_url ORDER BY m.is_primary DESC NULLS LAST, m.display_order NULLS LAST)
                                 FROM social_product_media m WHERE m.product_id = p.id), '{}')
      FROM social_products p2
      LEFT JOIN categories c ON c.id = p2.category_id
      LEFT JOIN subcategories s ON s.id = p2.subcategory_id
      WHERE p2.id = p.id AND p.category IS NULL
    `);
  }

  /** Every account and legacy user gets a social profile with a unique username. */
  private async backfillProfiles() {
    const missing = await this.db.query(`
      SELECT a.id, a.full_name, a.email, NULL::text AS avatar_url, NULL::text AS bio, NULL::text AS city
        FROM local_accounts a
       WHERE NOT EXISTS (SELECT 1 FROM social_profiles p WHERE p.id = a.id)
      UNION ALL
      SELECT u.id, u.full_name, u.email, u.avatar_url, u.bio, u.city
        FROM users u
       WHERE NOT EXISTS (SELECT 1 FROM social_profiles p WHERE p.id = u.id)
         AND NOT EXISTS (SELECT 1 FROM local_accounts a WHERE a.id = u.id)
    `);
    for (const row of missing.rows) {
      await createProfileRow(this.db, row);
    }
  }
}

/** Inserts a profile, picking the first free username derived from the email or name. */
export async function createProfileRow(
  db: DbService,
  row: { id: string; full_name?: string | null; email?: string | null; avatar_url?: string | null; bio?: string | null; city?: string | null },
) {
  const fromEmail = (row.email || '').split('@')[0];
  const base = slugifyUsername(fromEmail || row.full_name || 'user');
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? base : `${base}${i + 1}`;
    const res = await db.query(
      `INSERT INTO social_profiles (id, username, display_name, avatar_url, bio, city)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT DO NOTHING RETURNING *`,
      [row.id, candidate, row.full_name?.trim() || candidate, row.avatar_url || null, row.bio || null, row.city || null],
    );
    if (res.rows[0]) return res.rows[0];
    const exists = await db.query(`SELECT * FROM social_profiles WHERE id = $1`, [row.id]);
    if (exists.rows[0]) return exists.rows[0];
  }
  throw new Error('Could not create a social profile');
}

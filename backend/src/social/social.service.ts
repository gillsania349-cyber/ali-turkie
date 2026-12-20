import { Injectable } from '@nestjs/common';
import { CatalogService } from '../catalog/catalog.service';
import { DbService } from '../db/db.service';
import { num, rewriteUrl } from '../common/images';

type UserRow = {
  id: string;
  full_name?: string | null;
  email?: string | null;
  avatar_url?: string | null;
};

@Injectable()
export class SocialService {
  constructor(
    private db: DbService,
    private catalog: CatalogService,
  ) {}

  private usernameFromEmail(email?: string | null): string {
    if (!email) return 'user';
    const local = email
      .split('@')[0]
      .replace(/[^a-zA-Z0-9_]/g, '_')
      .replace(/_+/g, '_')
      .slice(0, 32);
    return (local || 'user').toLowerCase();
  }

  private displayName(row: UserRow): string {
    return row.full_name?.trim() || this.usernameFromEmail(row.email);
  }

  private async usersMap(ids: string[]): Promise<Map<string, UserRow>> {
    const unique = [...new Set(ids.filter(Boolean))];
    if (!unique.length) return new Map();
    const rows = await this.db.query(`SELECT id, full_name, email, avatar_url FROM users WHERE id = ANY($1::uuid[])`, [
      unique,
    ]);
    return new Map(rows.rows.map((row) => [row.id, row]));
  }

  private userFields(row: UserRow | undefined, userId?: string) {
    if (!row) {
      return {
        user_id: userId,
        username: userId ? `user_${String(userId).slice(0, 8)}` : null,
        display_name: null,
        avatar_url: null,
      };
    }
    return {
      user_id: row.id,
      username: this.usernameFromEmail(row.email),
      display_name: this.displayName(row),
      avatar_url: rewriteUrl(row.avatar_url),
    };
  }

  private parseHashtags(value: unknown): string[] {
    if (Array.isArray(value)) return value.filter((x): x is string => typeof x === 'string');
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string');
      } catch {
        return value
          .split(/[\s,#]+/)
          .map((t) => t.trim())
          .filter(Boolean)
          .map((t) => (t.startsWith('#') ? t : `#${t}`));
      }
    }
    return [];
  }

  private async loadProductMedia(productIds: string[]) {
    if (!productIds.length) return new Map<string, any[]>();
    const rows = await this.db.query(
      `SELECT * FROM social_product_media WHERE product_id = ANY($1::uuid[]) ORDER BY display_order NULLS LAST, created_at`,
      [productIds],
    );
    const map = new Map<string, any[]>();
    for (const row of rows.rows) {
      const list = map.get(row.product_id) ?? [];
      list.push({
        id: row.id,
        media_url: rewriteUrl(row.media_url),
        media_type: row.media_type,
        is_primary: row.is_primary,
        sort_order: num(row.display_order),
        display_order: num(row.display_order),
        created_at: row.created_at,
      });
      map.set(row.product_id, list);
    }
    return map;
  }

  private mapProductRow(row: any, media: any[], seller?: UserRow) {
    const sellerFields = this.userFields(seller, row.seller_id);
    return {
      id: row.id,
      slug: row.slug,
      user_id: row.seller_id,
      username: sellerFields.username,
      display_name: sellerFields.display_name,
      avatar_url: sellerFields.avatar_url,
      title: row.title,
      description: row.description,
      brand: row.brand,
      condition: row.condition,
      size: row.size,
      color: row.color,
      category_id: row.category_id,
      subcategory_id: row.subcategory_id,
      sub_subcategory_id: row.sub_subcategory_id,
      listing_type: row.listing_type,
      source_type: row.source_type,
      status: row.status,
      quantity: num(row.quantity),
      available_quantity: num(row.available_quantity),
      price: num(row.price),
      compare_at_price: num(row.compare_at_price),
      currency: row.currency || 'TRY',
      is_exchangeable: row.is_exchangeable === true,
      likes_count: num(row.likes_count),
      views_count: num(row.views_count),
      saves_count: num(row.saves_count),
      shares_count: num(row.shares_count),
      comment_count: num(row.comments_count),
      created_at: row.created_at,
      social_product_media: media,
    };
  }

  private async fetchProducts(limit: number, listingType?: 'closet' | 'shop') {
    const params: unknown[] = [];
    let where = `status = 'active'`;
    if (listingType) {
      params.push(listingType);
      where += ` AND listing_type = $${params.length}`;
    }
    const rows = await this.db.query(
      `SELECT * FROM social_products WHERE ${where} ORDER BY coalesce(published_at, created_at) DESC LIMIT ${Math.min(100, Math.max(1, limit))}`,
      params,
    );
    const ids = rows.rows.map((r) => r.id);
    const sellerIds = rows.rows.map((r) => r.seller_id);
    const [mediaMap, users] = await Promise.all([
      this.loadProductMedia(ids),
      this.usersMap(sellerIds),
    ]);
    return rows.rows.map((row) =>
      this.mapProductRow(row, mediaMap.get(row.id) ?? [], users.get(row.seller_id)),
    );
  }

  private async fetchPosts(limit: number) {
    const rows = await this.db.query(
      `SELECT * FROM social_posts WHERE status IN ('published', 'active')
       ORDER BY coalesce(published_at, created_at) DESC LIMIT ${Math.min(100, Math.max(1, limit))}`,
    );
    const userIds = rows.rows.map((r) => r.user_id);
    const users = await this.usersMap(userIds);
    return rows.rows.map((row) => {
      const user = users.get(row.user_id);
      const u = this.userFields(user, row.user_id);
      return {
        id: row.id,
        user_id: row.user_id,
        username: u.username,
        display_name: u.display_name,
        avatar_url: u.avatar_url,
        caption: row.caption,
        hashtags: this.parseHashtags(row.hashtags),
        created_at: row.created_at,
        reactions_count: num(row.reactions_count),
        comments_count: num(row.comments_count),
        comment_count: num(row.comments_count),
        saves_count: num(row.saves_count),
        shares_count: num(row.shares_count),
        share_count: num(row.shares_count),
        is_comments_enabled: row.is_comments_enabled !== false,
        social_post_media: [] as any[],
      };
    });
  }

  private async fetchReels(limit: number) {
    const rows = await this.db.query(
      `SELECT * FROM social_reels WHERE status IN ('published', 'active')
       ORDER BY coalesce(published_at, created_at) DESC LIMIT ${Math.min(100, Math.max(1, limit))}`,
    );
    const userIds = rows.rows.map((r) => r.user_id);
    const users = await this.usersMap(userIds);
    return rows.rows.map((row) => {
      const user = users.get(row.user_id);
      const u = this.userFields(user, row.user_id);
      return {
        id: row.id,
        user_id: row.user_id,
        username: u.username,
        display_name: u.display_name,
        avatar_url: u.avatar_url,
        caption: row.caption,
        created_at: row.created_at,
        reel_url: null,
        thumbnail_url: null,
        views_count: num(row.views_count),
        likes_count: num(row.likes_count),
        comments_count: num(row.comments_count),
        comment_count: num(row.comments_count),
        saves_count: num(row.saves_count),
        shares_count: num(row.shares_count),
        share_count: num(row.shares_count),
        engagement_rate: num(row.engagement_rate),
        tagged_product_ids: [],
      };
    });
  }

  private buildRanked(
    posts: { id: string; created_at?: string }[],
    reels: { id: string; created_at?: string }[],
    products: { id: string; created_at?: string }[],
  ) {
    type Row = { content_type: 'post' | 'reel' | 'product'; content_id: string; created_at?: string };
    const merged: Row[] = [
      ...posts.map((p) => ({ content_type: 'post' as const, content_id: p.id, created_at: p.created_at })),
      ...reels.map((r) => ({ content_type: 'reel' as const, content_id: r.id, created_at: r.created_at })),
      ...products.map((p) => ({
        content_type: 'product' as const,
        content_id: p.id,
        created_at: p.created_at,
      })),
    ];
    merged.sort((a, b) => {
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
      return tb - ta;
    });
    return merged.map(({ content_type, content_id }) => ({ content_type, content_id }));
  }

  async getFeed(mode = 'all', limit = 20) {
    const cap = Math.min(50, Math.max(1, Number(limit) || 20));
    const [posts, reels, closetProducts, shopProducts] = await Promise.all([
      mode === 'reels' || mode === 'closet' ? Promise.resolve([]) : this.fetchPosts(cap),
      mode === 'posts' || mode === 'closet' ? Promise.resolve([]) : this.fetchReels(cap),
      mode === 'posts' || mode === 'reels' ? Promise.resolve([]) : this.fetchProducts(cap, 'closet'),
      mode === 'posts' || mode === 'reels' ? Promise.resolve([]) : this.fetchProducts(cap, 'shop'),
    ]);
    const closet = [...closetProducts, ...shopProducts];
    const ranked = this.buildRanked(posts, reels, closet);
    return {
      mode,
      userId: null,
      posts: mode === 'reels' || mode === 'closet' ? [] : posts,
      reels: mode === 'posts' || mode === 'closet' ? [] : reels,
      closet: mode === 'posts' || mode === 'reels' ? [] : closet,
      ranked,
      nextCursor: null,
    };
  }

  async searchProducts(kind: 'closet' | 'shop', query: Record<string, string>) {
    const limit = Math.min(50, Math.max(1, Number(query.limit || 24)));
    const listingType = kind === 'closet' ? 'closet' : 'shop';
    const params: unknown[] = [listingType];
    let where = `status = 'active' AND listing_type = $1`;
    if (query.q?.trim()) {
      params.push(`%${query.q.trim()}%`);
      where += ` AND (title ILIKE $${params.length} OR description ILIKE $${params.length})`;
    }
    const rows = await this.db.query(
      `SELECT * FROM social_products WHERE ${where} ORDER BY coalesce(published_at, created_at) DESC LIMIT ${limit}`,
      params,
    );
    const ids = rows.rows.map((r) => r.id);
    const [mediaMap, users] = await Promise.all([
      this.loadProductMedia(ids),
      this.usersMap(rows.rows.map((r) => r.seller_id)),
    ]);
    const results = rows.rows.map((row) =>
      this.mapProductRow(row, mediaMap.get(row.id) ?? [], users.get(row.seller_id)),
    );
    return { results, nextCursor: null };
  }

  async getExploreFeed(tab = 'all', limit = 20) {
    const cap = Math.min(50, Math.max(1, Number(limit) || 20));
    const posts = tab === 'reels' || tab === 'shop' ? [] : await this.fetchPosts(cap);
    const reels = tab === 'posts' || tab === 'shop' ? [] : await this.fetchReels(cap);
    const products =
      tab === 'posts' || tab === 'reels' ? [] : await this.fetchProducts(cap, tab === 'shop' ? 'shop' : undefined);
    const items: any[] = [];
    for (const row of this.buildRanked(posts, reels, products)) {
      if (row.content_type === 'post') {
        const post = posts.find((p) => p.id === row.content_id);
        if (post) items.push({ content_type: 'post', content_id: post.id, post, reel: null, product: null });
      } else if (row.content_type === 'reel') {
        const reel = reels.find((r) => r.id === row.content_id);
        if (reel) items.push({ content_type: 'reel', content_id: reel.id, post: null, reel, product: null });
      } else {
        const product = products.find((p) => p.id === row.content_id);
        if (product)
          items.push({ content_type: 'product', content_id: product.id, post: null, reel: null, product });
      }
    }
    return { tab, userId: null, items: items.slice(0, cap), nextCursor: null };
  }

  async getExploreSummary() {
    const [products, reels, sellers] = await Promise.all([
      this.fetchProducts(8, 'shop'),
      this.fetchReels(6),
      this.db.query(
        `SELECT seller_id, count(*)::int AS n FROM social_products WHERE status = 'active' GROUP BY seller_id ORDER BY n DESC LIMIT 8`,
      ),
    ]);
    const users = await this.usersMap(sellers.rows.map((r) => r.seller_id));
    const topSellers = sellers.rows.map((row) => {
      const user = users.get(row.seller_id);
      const u = this.userFields(user, row.seller_id);
      return {
        user_id: row.seller_id,
        username: u.username,
        display_name: u.display_name,
        avatar_url: u.avatar_url,
        followers_count: 0,
        following_count: 0,
        seller_reputation: null,
      };
    });
    return { trendingProducts: products, topReels: reels, topSellers };
  }

  async getReels(limit = 20) {
    const reels = await this.fetchReels(Math.min(50, Math.max(1, Number(limit) || 20)));
    return { reels, nextCursor: null };
  }

  async getLiveSessions(status?: string, limit = 12) {
    const cap = Math.min(50, Math.max(1, Number(limit) || 12));
    const params: unknown[] = [];
    let where = '1=1';
    if (status) {
      params.push(status);
      where += ` AND status = $${params.length}`;
    }
    const rows = await this.db.query(
      `SELECT * FROM social_live_sessions WHERE ${where} ORDER BY coalesce(started_at, scheduled_at, created_at) DESC LIMIT ${cap}`,
      params,
    );
    const hosts = await this.usersMap(rows.rows.map((r) => r.host_id));
    return rows.rows.map((row) => {
      const host = hosts.get(row.host_id);
      const u = this.userFields(host, row.host_id);
      return {
        id: row.id,
        host_id: row.host_id,
        username: u.username,
        display_name: u.display_name,
        avatar_url: u.avatar_url,
        title: row.title,
        topic: row.topic,
        cover_image_url: rewriteUrl(row.cover_image_url),
        cover_media_path: row.cover_media_path,
        status: row.status,
        scheduled_at: row.scheduled_at,
        playback_url: row.playback_url,
        playback_hls_url: row.playback_hls_url,
        replay_url: row.replay_url,
        replay_expires_at: row.replay_expires_at,
        provider: row.provider,
        provider_room_id: row.provider_room_id,
        viewer_count: num(row.viewer_count),
        started_at: row.started_at,
        ended_at: row.ended_at,
        status_changed_at: row.status_changed_at,
        created_at: row.created_at,
        updated_at: row.updated_at,
        is_host: false,
      };
    });
  }

  featureFlags() {
    const now = new Date().toISOString();
    const flag = (key: string) => ({
      key,
      enabled: true,
      source: 'service',
      updatedAt: now,
    });
    return {
      flags: {
        social_exchange_managed_flow: flag('social_exchange_managed_flow'),
        social_reels_enhanced_overlay: flag('social_reels_enhanced_overlay'),
        social_messages_rich_share: flag('social_messages_rich_share'),
        social_observability_tracking: flag('social_observability_tracking'),
      },
    };
  }

  async taxonomy() {
    const categories = await this.catalog.categories('social');
    return {
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        subcategories: (c.subcategories || []).map((s: any) => ({
          id: s.id,
          name: s.name,
          slug: s.slug,
        })),
      })),
    };
  }

  async searchUsers(q = '', limit = 24) {
    const term = q.trim();
    const cap = Math.min(50, Math.max(1, Number(limit) || 24));
    if (!term) return { items: [], nextCursor: null };
    const rows = await this.db.query(
      `SELECT id, full_name, email, avatar_url FROM users
       WHERE full_name ILIKE $1 OR email ILIKE $1
       ORDER BY full_name NULLS LAST LIMIT ${cap}`,
      [`%${term}%`],
    );
    return {
      items: rows.rows.map((row) => {
        const u = this.userFields(row, row.id);
        return {
          user_id: row.id,
          username: u.username,
          display_name: u.display_name,
          avatar_url: u.avatar_url,
          followers_count: 0,
          following_count: 0,
        };
      }),
      nextCursor: null,
    };
  }

  summary() {
    return {
      unread_notifications: 0,
      unread_messages: 0,
      pending_orders: 0,
    };
  }
}

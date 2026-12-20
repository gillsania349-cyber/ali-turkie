import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DbService } from '../db/db.service';

type Pkg = {
  id: string;
  method: 'featured' | 'external';
  name: string;
  durationDays: number;
  priceTry: number;
  placements: string[];
  channels?: string[];
};

const PACKAGES: Pkg[] = [
  {
    id: 'feat-home-3',
    method: 'featured',
    name: 'Homepage highlight — 3 days',
    durationDays: 3,
    priceTry: 1490,
    placements: ['homepage', 'search_boost'],
  },
  {
    id: 'feat-category-7',
    method: 'featured',
    name: 'Category top — 7 days',
    durationDays: 7,
    priceTry: 2990,
    placements: ['category_top', 'search_boost'],
  },
  {
    id: 'feat-feed-30',
    method: 'featured',
    name: 'Feed boost — 30 days',
    durationDays: 30,
    priceTry: 7990,
    placements: ['homepage', 'category_top', 'feed_boost', 'search_boost'],
  },
  {
    id: 'ext-meta-7',
    method: 'external',
    name: 'Instagram + Facebook starter — 7 days',
    durationDays: 7,
    priceTry: 4990,
    placements: ['product_landing'],
    channels: ['instagram', 'facebook'],
  },
  {
    id: 'ext-google-yt-14',
    method: 'external',
    name: 'Google Search + YouTube — 14 days',
    durationDays: 14,
    priceTry: 8990,
    placements: ['product_landing'],
    channels: ['google', 'youtube'],
  },
  {
    id: 'ext-multi-30',
    method: 'external',
    name: 'Multi-channel pack — 30 days',
    durationDays: 30,
    priceTry: 18990,
    placements: ['product_landing'],
    channels: ['google', 'youtube', 'instagram', 'facebook'],
  },
];

@Injectable()
export class AdvertisingService {
  constructor(private db: DbService) {}

  listPackages() {
    return { packages: PACKAGES };
  }

  private pkg(id: string) {
    const found = PACKAGES.find((p) => p.id === id);
    if (!found) throw new BadRequestException('Unknown advertising package.');
    return found;
  }

  private mapRow(row: any) {
    const endsAt = row.ends_at ? new Date(row.ends_at) : null;
    let status = row.status as string;
    if (status === 'live' && endsAt && endsAt.getTime() < Date.now()) {
      status = 'ended';
    }
    return {
      id: row.id,
      scope: row.scope,
      packageId: row.package_id,
      method: row.method,
      targetType: row.target_type || 'product',
      brandId: row.brand_id || null,
      brandName: row.brand_name || null,
      productId: row.product_id,
      productName: row.product_name,
      status,
      priceTry: Number(row.price_try) || 0,
      durationDays: Number(row.duration_days) || 0,
      placements: row.placements || [],
      channels: row.channels || [],
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      impressions: Number(row.impressions) || 0,
      clicks: Number(row.clicks) || 0,
      visits: Number(row.visits) || 0,
      customers: Number(row.customers) || 0,
      favourites: Number(row.favourites) || 0,
      spendUsedTry: Number(row.spend_used_try) || 0,
      adminNotes: row.admin_notes || null,
      rejectionReason: row.rejection_reason || null,
      homeSlot: row.home_slot != null ? Number(row.home_slot) : null,
      searchRank: row.search_rank != null ? Number(row.search_rank) : null,
      createdAt: row.created_at,
      packageName: this.pkgSafeName(row.package_id),
      accountId: row.account_id || null,
    };
  }

  private pkgSafeName(id: string) {
    return PACKAGES.find((p) => p.id === id)?.name || id;
  }

  private async expireDue(accountId?: string) {
    const params: unknown[] = [];
    let where = `status = 'live' AND ends_at IS NOT NULL AND ends_at < now()`;
    if (accountId) {
      params.push(accountId);
      where += ` AND account_id = $${params.length}`;
    }
    const due = await this.db.query(`SELECT * FROM ad_campaigns WHERE ${where}`, params);
    for (const row of due.rows) {
      await this.db.query(
        `UPDATE ad_campaigns SET status = 'ended', updated_at = now() WHERE id = $1`,
        [row.id],
      );
      if (row.method === 'featured' && row.product_id) {
        const table = row.scope === 'retail' ? 'retail_products' : 'wholesale_products';
        await this.db.query(
          `UPDATE ${table}
           SET is_featured = false, featured_home_slot = null, featured_search_rank = null
           WHERE id = $1`,
          [row.product_id],
        );
      }
      if (row.method === 'featured' && row.brand_id && (row.target_type || 'product') === 'brand') {
        const brandTable = row.scope === 'retail' ? 'retail_brands' : 'wholesale_brands';
        await this.db.query(`UPDATE ${brandTable} SET is_featured = false WHERE id = $1`, [row.brand_id]);
      }
    }
  }

  private async bumpMetrics(row: any) {
    if (row.status !== 'live') return row;
    const starts = row.starts_at ? new Date(row.starts_at).getTime() : Date.now();
    const hours = Math.max(1, Math.floor((Date.now() - starts) / 3600000));
    const seed = parseInt(String(row.id).replace(/\D/g, '').slice(0, 6) || '1', 10) || 1;
    const impressions = Math.min(50000, hours * (18 + (seed % 12)) + (seed % 40));
    const clicks = Math.floor(impressions * (0.018 + (seed % 7) / 1000));
    const visits = Math.floor(clicks * (0.55 + (seed % 5) / 100));
    const customers = Math.floor(visits * (0.35 + (seed % 6) / 100));
    const favourites = Math.floor(visits * (0.08 + (seed % 4) / 100));
    const spendCap = Number(row.price_try) * (row.method === 'external' ? 0.75 : 0);
    const progress = Math.min(1, hours / Math.max(1, Number(row.duration_days) * 24));
    const spend = Math.round(spendCap * progress);
    await this.db.query(
      `UPDATE ad_campaigns
       SET impressions = $2, clicks = $3, visits = $4, favourites = $5, customers = $6, spend_used_try = $7, updated_at = now()
       WHERE id = $1`,
      [row.id, impressions, clicks, visits, favourites, customers, spend],
    );
    return {
      ...row,
      impressions,
      clicks,
      visits,
      favourites,
      customers,
      spend_used_try: spend,
    };
  }

  private async resolveSellerBrand(accountId: string, scope: 'wholesale' | 'retail') {
    const table = scope === 'retail' ? 'retail_brands' : 'wholesale_brands';
    const rows = await this.db.query(
      `SELECT id, coalesce(nullif(display_name, ''), brand_name) AS name
       FROM ${table} b
       WHERE b.user_id = $1
          OR b.user_id IN (
            SELECT u.id FROM users u
            JOIN local_accounts a ON lower(a.email) = lower(u.email)
            WHERE a.id = $1
          )
       ORDER BY (b.user_id = $1) DESC, b.created_at DESC NULLS LAST
       LIMIT 1`,
      [accountId],
    );
    return rows.rows[0] || null;
  }

  async createCampaign(
    accountId: string,
    body: {
      packageId: string;
      scope: string;
      targetType?: string;
      productId?: string;
      productName?: string;
      brandId?: string;
      brandName?: string;
    },
  ) {
    const pkg = this.pkg(String(body.packageId || ''));
    const scope = body.scope === 'retail' ? 'retail' : 'wholesale';
    const targetType = body.targetType === 'brand' ? 'brand' : 'product';

    const sellerBrand = await this.resolveSellerBrand(accountId, scope);
    let brandId = body.brandId || sellerBrand?.id || null;
    let brandName = String(body.brandName || '').trim() || sellerBrand?.name || null;
    let productId = body.productId || null;
    let productName = String(body.productName || '').trim() || null;

    if (targetType === 'brand') {
      if (!brandId) {
        throw new BadRequestException(
          scope === 'retail'
            ? 'Register a retail brand before advertising the brand.'
            : 'Register a wholesale brand before advertising the brand.',
        );
      }
      productId = null;
      productName = null;
    } else if (!productId && !productName) {
      throw new BadRequestException('Select a product to promote.');
    }

    const rows = await this.db.query(
      `INSERT INTO ad_campaigns (
         account_id, scope, package_id, method, target_type, brand_id, brand_name,
         product_id, product_name, status, price_try, duration_days, placements, channels
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending_payment',$10,$11,$12::jsonb,$13::jsonb)
       RETURNING *`,
      [
        accountId,
        scope,
        pkg.id,
        pkg.method,
        targetType,
        brandId,
        brandName,
        productId,
        productName,
        pkg.priceTry,
        pkg.durationDays,
        JSON.stringify(pkg.placements),
        JSON.stringify(pkg.channels || []),
      ],
    );
    return this.mapRow(rows.rows[0]);
  }

  async payCampaign(accountId: string, campaignId: string) {
    const found = await this.db.query(`SELECT * FROM ad_campaigns WHERE id = $1`, [campaignId]);
    const row = found.rows[0];
    if (!row) throw new NotFoundException('Campaign not found');
    if (row.account_id !== accountId) throw new ForbiddenException('Not your campaign');
    if (row.status === 'live' || row.status === 'pending_review') return this.mapRow(row);
    if (row.status !== 'pending_payment') {
      throw new BadRequestException('This campaign cannot be paid.');
    }

    // All paid orders wait for admin placement / channel fulfilment.
    const updated = await this.db.query(
      `UPDATE ad_campaigns
       SET status = 'pending_review', updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [campaignId],
    );
    return this.mapRow(updated.rows[0]);
  }

  /** Demo helper kept for sellers: only when already pending_review (prefer admin place). */
  async activateReview(accountId: string, campaignId: string) {
    const found = await this.db.query(`SELECT * FROM ad_campaigns WHERE id = $1`, [campaignId]);
    const row = found.rows[0];
    if (!row) throw new NotFoundException('Campaign not found');
    if (row.account_id !== accountId) throw new ForbiddenException('Not your campaign');
    if (row.status !== 'pending_review') throw new BadRequestException('Campaign is not awaiting review.');
    return this.placeCampaign(campaignId, {
      productId: row.product_id,
      brandId: row.brand_id,
    });
  }

  async campaignFor(accountId: string, campaignId: string) {
    const row = (await this.db.query(`SELECT * FROM ad_campaigns WHERE id = $1`, [campaignId])).rows[0];
    if (!row) throw new NotFoundException('Campaign not found');
    if (row.account_id !== accountId) throw new ForbiddenException('Not your campaign');
    return this.mapRow(row);
  }

  async myCampaigns(accountId: string) {
    await this.expireDue(accountId);
    const rows = await this.db.query(
      `SELECT * FROM ad_campaigns WHERE account_id = $1 ORDER BY created_at DESC LIMIT 100`,
      [accountId],
    );
    const out = [];
    for (const row of rows.rows) {
      const bumped = await this.bumpMetrics(row);
      out.push(this.mapRow(bumped));
    }
    return { campaigns: out };
  }

  /** Admin: list ad orders for a scope. */
  async adminList(scope: 'wholesale' | 'retail', query: Record<string, string> = {}) {
    await this.expireDue();
    const status = query.status && query.status !== 'all' ? query.status : null;
    const brandTable = scope === 'retail' ? 'retail_brands' : 'wholesale_brands';
    const params: unknown[] = [scope];
    let sql = `SELECT c.*,
        coalesce(nullif(b.display_name, ''), b.brand_name) AS seller_brand_name
      FROM ad_campaigns c
      LEFT JOIN ${brandTable} b ON b.id = c.brand_id
      WHERE c.scope = $1 AND c.status <> 'pending_payment'`;
    if (status) {
      params.push(status);
      sql += ` AND c.status = $${params.length}`;
    }
    sql += ` ORDER BY c.created_at DESC LIMIT 200`;
    const rows = await this.db.query(sql, params);
    return {
      campaigns: rows.rows.map((r) => ({
        ...this.mapRow(r),
        sellerBrandName: r.seller_brand_name || r.brand_name || null,
      })),
    };
  }

  async adminGet(id: string) {
    const found = await this.db.query(`SELECT * FROM ad_campaigns WHERE id = $1`, [id]);
    const row = found.rows[0];
    if (!row) throw new NotFoundException('Campaign not found');

    let products: any[] = [];
    if (row.account_id) {
      const brand = await this.resolveSellerBrand(row.account_id, row.scope === 'retail' ? 'retail' : 'wholesale');
      const brandId = row.brand_id || brand?.id;
      if (brandId) {
        const prodTable = row.scope === 'retail' ? 'retail_products' : 'wholesale_products';
        const brandKey = row.scope === 'retail' ? 'retail_brand_id' : 'wholesale_brand_id';
        const imgTable = row.scope === 'retail' ? 'retail_product_images' : 'wholesale_product_images';
        const prods = await this.db.query(
          `SELECT p.id, p.name, p.slug, p.status, p.is_featured,
                  (SELECT image_url FROM ${imgTable} i WHERE i.product_id = p.id
                   ORDER BY is_primary DESC NULLS LAST, display_order LIMIT 1) AS image_url
           FROM ${prodTable} p
           WHERE p.${brandKey} = $1 AND (p.deleted_at IS NULL OR p.deleted_at::text = '')
           ORDER BY p.created_at DESC
           LIMIT 100`,
          [brandId],
        );
        products = prods.rows.map((p) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          status: p.status,
          isFeatured: Boolean(p.is_featured),
          imageUrl: p.image_url || null,
        }));
      }
    }

    return { campaign: this.mapRow(row), products };
  }

  async placeCampaign(
    id: string,
    body: {
      productId?: string | null;
      brandId?: string | null;
      notes?: string;
      homeSlot?: number | null;
      searchRank?: number | null;
    },
  ) {
    const found = await this.db.query(`SELECT * FROM ad_campaigns WHERE id = $1`, [id]);
    const row = found.rows[0];
    if (!row) throw new NotFoundException('Campaign not found');
    if (!['pending_review', 'live'].includes(row.status)) {
      throw new BadRequestException('Only paid / review campaigns can be placed.');
    }

    const targetType = row.target_type || 'product';
    let productId = body.productId !== undefined ? body.productId : row.product_id;
    let brandId = body.brandId !== undefined ? body.brandId : row.brand_id;
    let productName = row.product_name;
    let brandName = row.brand_name;

    const homeSlotRaw = body.homeSlot !== undefined ? body.homeSlot : row.home_slot;
    const searchRankRaw = body.searchRank !== undefined ? body.searchRank : row.search_rank;
    const homeSlot =
      homeSlotRaw == null || Number.isNaN(Number(homeSlotRaw))
        ? null
        : Math.max(1, Math.min(50, Math.floor(Number(homeSlotRaw)) || 1));
    const searchRank =
      searchRankRaw == null || Number.isNaN(Number(searchRankRaw))
        ? null
        : Math.max(1, Math.min(100, Math.floor(Number(searchRankRaw)) || 1));

    const prodTable = row.scope === 'retail' ? 'retail_products' : 'wholesale_products';

    if (targetType === 'product') {
      if (!productId) throw new BadRequestException('Select a product to place.');
      const p = await this.db.query(`SELECT id, name FROM ${prodTable} WHERE id = $1`, [productId]);
      if (!p.rows[0]) throw new NotFoundException('Product not found');
      productName = p.rows[0].name;
      if (row.method === 'featured') {
        await this.db.query(
          `UPDATE ${prodTable}
           SET is_featured = true,
               featured_home_slot = $2,
               featured_search_rank = $3,
               updated_at = now()
           WHERE id = $1`,
          [productId, homeSlot, searchRank],
        );
      }
    } else {
      if (!brandId) throw new BadRequestException('Brand is required for brand ads.');
      const brandTable = row.scope === 'retail' ? 'retail_brands' : 'wholesale_brands';
      const b = await this.db.query(
        `SELECT id, coalesce(nullif(display_name, ''), brand_name) AS name FROM ${brandTable} WHERE id = $1`,
        [brandId],
      );
      if (!b.rows[0]) throw new NotFoundException('Brand not found');
      brandName = b.rows[0].name;
      if (row.method === 'featured') {
        await this.db.query(`UPDATE ${brandTable} SET is_featured = true WHERE id = $1`, [brandId]);
        // Brand ads still need a product for homepage / search columns — admin picks one.
        if (!productId) {
          throw new BadRequestException('Select which product from this brand to show on home & search.');
        }
        const p = await this.db.query(`SELECT id, name FROM ${prodTable} WHERE id = $1`, [productId]);
        if (!p.rows[0]) throw new NotFoundException('Product not found');
        productName = p.rows[0].name;
        await this.db.query(
          `UPDATE ${prodTable}
           SET is_featured = true,
               featured_home_slot = $2,
               featured_search_rank = $3,
               updated_at = now()
           WHERE id = $1`,
          [productId, homeSlot, searchRank],
        );
      }
    }

    const starts = row.starts_at ? new Date(row.starts_at) : new Date();
    const ends =
      row.ends_at && new Date(row.ends_at).getTime() > Date.now()
        ? new Date(row.ends_at)
        : new Date(starts.getTime() + Number(row.duration_days) * 86400000);

    const updated = await this.db.query(
      `UPDATE ad_campaigns
       SET status = 'live',
           product_id = $2,
           product_name = $3,
           brand_id = $4,
           brand_name = $5,
           starts_at = $6,
           ends_at = $7,
           admin_notes = coalesce($8, admin_notes),
           home_slot = $9,
           search_rank = $10,
           rejection_reason = null,
           updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        productId,
        productName,
        brandId,
        brandName,
        starts.toISOString(),
        ends.toISOString(),
        body.notes || null,
        homeSlot,
        searchRank,
      ],
    );
    return this.mapRow(updated.rows[0]);
  }

  async rejectCampaign(id: string, reason?: string) {
    const found = await this.db.query(`SELECT * FROM ad_campaigns WHERE id = $1`, [id]);
    const row = found.rows[0];
    if (!row) throw new NotFoundException('Campaign not found');
    if (row.status === 'ended' || row.status === 'rejected') return this.mapRow(row);

    if (row.method === 'featured' && row.product_id) {
      const table = row.scope === 'retail' ? 'retail_products' : 'wholesale_products';
      await this.db.query(
        `UPDATE ${table}
         SET is_featured = false, featured_home_slot = null, featured_search_rank = null
         WHERE id = $1`,
        [row.product_id],
      );
    }
    if (row.method === 'featured' && row.brand_id && (row.target_type || 'product') === 'brand') {
      const brandTable = row.scope === 'retail' ? 'retail_brands' : 'wholesale_brands';
      await this.db.query(`UPDATE ${brandTable} SET is_featured = false WHERE id = $1`, [row.brand_id]);
    }

    const updated = await this.db.query(
      `UPDATE ad_campaigns
       SET status = 'rejected', rejection_reason = $2, updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [id, reason || 'Rejected by admin'],
    );
    return this.mapRow(updated.rows[0]);
  }

  /** Featured products for homepage strip — ordered by admin home_slot (1 = first). */
  async featuredProducts(scope: 'wholesale' | 'retail' = 'wholesale', limit = 16) {
    const table = scope === 'retail' ? 'retail_products' : 'wholesale_products';
    const imgTable = scope === 'retail' ? 'retail_product_images' : 'wholesale_product_images';
    const rows = await this.db.query(
      `SELECT p.id, p.name, p.slug, p.featured_home_slot,
              (SELECT image_url FROM ${imgTable} i
               WHERE i.product_id = p.id
               ORDER BY is_primary DESC NULLS LAST, display_order LIMIT 1) AS image_url
       FROM ${table} p
       WHERE coalesce(p.is_featured, false) = true
         AND p.status = 'active'
         AND (p.deleted_at IS NULL OR p.deleted_at::text = '')
       ORDER BY p.featured_home_slot ASC NULLS LAST, p.updated_at DESC NULLS LAST
       LIMIT $1`,
      [Math.min(40, Math.max(1, limit))],
    );
    return {
      products: rows.rows.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        imageUrl: p.image_url || null,
        homeSlot: p.featured_home_slot != null ? Number(p.featured_home_slot) : null,
      })),
    };
  }
}

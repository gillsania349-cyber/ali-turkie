import { Injectable, NotFoundException } from '@nestjs/common';
import { DbService } from '../db/db.service';
import { num, rewriteUrl } from '../common/images';

/**
 * A product is "Fixed pack" when at least one of its packs has fixed quantities.
 * Same rule as the seller form, the product page and the product card
 * (lib/wholesale/b2b-card.ts), so the Flexible / Fixed filters match what buyers see.
 */
const FIXED_PACK_SQL = `EXISTS (SELECT 1 FROM wholesale_product_pack_sizes ps
  WHERE ps.product_id = p.id AND coalesce(ps.has_fixed_quantities, false))`;

/** Order window for popularity: 'week' (7 days), 'month' (30 days, default) or 'all'. */
type OrdersWindow = 'week' | 'month' | 'all';

function ordersWindow(value?: string): OrdersWindow {
  return value === 'week' || value === 'all' ? value : 'month';
}

function windowSql(window: OrdersWindow) {
  if (window === 'all') return '';
  return `AND o.created_at > now() - interval '${window === 'week' ? 7 : 30} days'`;
}

/** Orders containing product row `p` in the window (same rule as recentOrderCounts). */
function recentOrdersSql(window: OrdersWindow) {
  return `(SELECT count(DISTINCT o.id) FROM local_wholesale_orders o
      CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(o.payload->'items') = 'array' THEN o.payload->'items' ELSE '[]'::jsonb END) AS item
      WHERE item->>'productId' = p.id::text ${windowSql(window)}
        AND coalesce(lower(o.status), '') NOT IN ('cancelled', 'canceled', 'failed', 'refunded'))`;
}

@Injectable()
export class CatalogService {
  constructor(private db: DbService) {}

  private brandCamel(row: any) {
    if (!row) return null;
    return {
      id: row.id,
      userId: row.user_id,
      brandName: row.brand_name,
      displayName: row.display_name,
      description: row.description,
      country: row.country,
      contactEmail: row.contact_email,
      phone: row.phone,
      website: row.website,
      logoUrl: rewriteUrl(row.logo_url),
      coverImageUrl: rewriteUrl(row.cover_image_url),
      category: row.category,
      categoryName: row.category_name,
      status: row.status,
      rejectionReason: row.rejection_reason,
      totalFollowers: num(row.total_followers),
      followersCount: num(row.total_followers),
      totalProducts: num(row.total_products),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      isFeatured: Boolean(row.is_featured),
    };
  }

  private brandSnake(row: any) {
    if (!row) return null;
    return {
      id: row.id,
      brand_name: row.brand_name,
      display_name: row.display_name,
      logo_url: rewriteUrl(row.logo_url),
      cover_image_url: rewriteUrl(row.cover_image_url),
      description: row.description,
      followers_count: num(row.total_followers),
      country: row.country,
      status: row.status,
    };
  }

  async categories(scope?: string) {
    let ids: string[] | null = null;
    if (scope === 'wholesale') {
      const r = await this.db.query(
        // Only categories that hold a real product (no "Demo …" items or placeholder photos),
        // the same rule the product grid uses, so a category never opens empty.
        `SELECT DISTINCT p.category_id AS id FROM wholesale_products p
         WHERE p.status = 'active' AND p.category_id IS NOT NULL
           AND (p.deleted_at IS NULL OR p.deleted_at = '')
           ${this.realCatalogSql('p')}`,
      );
      ids = r.rows.map((x) => x.id);
    } else if (scope === 'retail') {
      const r = await this.db.query(
        `SELECT DISTINCT category_id AS id FROM retail_products
         WHERE status = 'active' AND category_id IS NOT NULL AND name NOT ILIKE 'Demo%'`,
      );
      ids = r.rows.map((x) => x.id);
    } else if (scope === 'social') {
      try {
        const r = await this.db.query(
          `SELECT DISTINCT category_id AS id FROM social_products WHERE category_id IS NOT NULL`,
        );
        ids = r.rows.map((x) => x.id);
      } catch {
        ids = [];
      }
    }

    const cats = await this.db.query(
      `SELECT * FROM categories WHERE coalesce(is_active, true) = true ORDER BY display_order NULLS LAST, name`,
    );
    const subs = await this.db.query(
      `SELECT * FROM subcategories WHERE coalesce(is_active, true) = true ORDER BY display_order NULLS LAST, name`,
    );
    const filtered = ids ? cats.rows.filter((c) => ids.includes(c.id)) : cats.rows;
    return filtered.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      imageUrl: rewriteUrl(c.image_url),
      image_url: rewriteUrl(c.image_url),
      luxuryColors: Array.isArray(c.luxury_colors)
        ? c.luxury_colors
            .map((x: any) =>
              typeof x === 'string'
                ? { name: x }
                : { name: String(x?.name || ''), value: x?.value || undefined },
            )
            .filter((x: { name: string }) => x.name.trim())
        : [],
      subcategories: subs.rows
        .filter((s) => s.category_id === c.id)
        .map((s) => ({
          id: s.id,
          name: s.name,
          slug: s.slug,
          description: s.description,
          imageUrl: rewriteUrl(s.image_url),
          image_url: rewriteUrl(s.image_url),
        })),
    }));
  }

  async categoryBySlug(slug: string) {
    const all = await this.categories();
    const found = all.find((c) => c.slug === slug);
    if (!found) throw new NotFoundException('Category not found');
    return found;
  }

  /** Exclude seeded demo rows and products whose only images are placeholders. */
  private realCatalogSql(alias = 'p'): string {
    return `
      AND ${alias}.name NOT ILIKE 'Demo%'
      AND EXISTS (
        SELECT 1 FROM wholesale_product_images img
        WHERE img.product_id = ${alias}.id
          AND img.image_url IS NOT NULL
          AND TRIM(img.image_url) <> ''
          AND img.image_url NOT ILIKE '%placehold.co%'
      )`;
  }

  /**
   * Real order counts per product over the last 30 days, from stored checkout
   * orders (each order's payload lists its items by productId). Cancelled or
   * failed orders don't count. Products with no orders are simply absent.
   */
  private async recentOrderCounts(ids: string[], window: OrdersWindow = 'month'): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    if (!ids.length) return counts;
    try {
      const rows = await this.db.query(
        `SELECT item->>'productId' AS product_id, count(DISTINCT o.id)::int AS orders
         FROM local_wholesale_orders o
         CROSS JOIN LATERAL jsonb_array_elements(
           CASE WHEN jsonb_typeof(o.payload->'items') = 'array' THEN o.payload->'items' ELSE '[]'::jsonb END
         ) AS item
         WHERE TRUE ${windowSql(window)}
           AND coalesce(lower(o.status), '') NOT IN ('cancelled', 'canceled', 'failed', 'refunded')
           AND item->>'productId' = ANY($1::text[])
         GROUP BY 1`,
        [ids],
      );
      for (const row of rows.rows) counts.set(row.product_id, num(row.orders));
    } catch {
      // Order counts are a nice-to-have; never fail a product listing over them.
    }
    return counts;
  }

  private async attachWholesaleImages(products: any[], window: OrdersWindow = 'month') {
    if (!products.length) return products;
    const ids = products.map((p) => p.id);
    const [images, orders] = await Promise.all([
      this.db.query(
        `SELECT * FROM wholesale_product_images WHERE product_id = ANY($1::uuid[]) ORDER BY display_order`,
        [ids],
      ),
      this.recentOrderCounts(ids.map(String), window),
    ]);
    return products.map((p) => ({
      ...p,
      recent_orders: orders.get(String(p.id)) ?? 0,
      wholesale_price: num(p.wholesale_price),
      sale_percentage: num(p.sale_percentage),
      stock_quantity: num(p.stock_quantity),
      rating: num(p.rating),
      review_count: num(p.review_count),
      favourites_count: num(p.favourites_count),
      images: images.rows
        .filter((img) => img.product_id === p.id)
        .map((img) => ({ ...img, image_url: rewriteUrl(img.image_url) })),
    }));
  }

  async listWholesale(query: Record<string, string>) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 24)));
    const where = [`p.status = 'active'`, `(p.deleted_at IS NULL OR p.deleted_at = '')`];
    const params: unknown[] = [];
    const add = (sql: string, value: unknown) => {
      params.push(value);
      where.push(sql.replace('$?', `$${params.length}`));
    };
    if (query.search) add(`p.name ILIKE $?`, `%${query.search}%`);
    if (query.categoryId && query.categoryId !== 'all') add(`p.category_id = $?`, query.categoryId);
    if (query.brandId) add(`p.wholesale_brand_id = $?`, query.brandId);
    if (query.brandIds) {
      const ids = String(query.brandIds).split(',').map((id) => id.trim()).filter(Boolean);
      if (ids.length) {
        params.push(ids);
        where.push(`p.wholesale_brand_id = ANY($${params.length}::uuid[])`);
      }
    }
    if (query.category) add(`c.slug = $?`, query.category);
    if (query.subcategoryId) add(`p.subcategory_id = $?`, query.subcategoryId);
    if (query.inStock === 'true') where.push(`p.stock_quantity > 0`);
    if (query.priceMin) add(`p.wholesale_price >= $?`, Number(query.priceMin));
    if (query.priceMax) add(`p.wholesale_price <= $?`, Number(query.priceMax));
    if (query.priceRange && query.priceRange !== 'all' && !query.priceMin && !query.priceMax) {
      const [rawMin, rawMax] = String(query.priceRange).split('-');
      const min = Number(rawMin);
      const max = Number(rawMax);
      if (rawMin && Number.isFinite(min)) add(`p.wholesale_price >= $?`, min);
      if (rawMax && Number.isFinite(max)) add(`p.wholesale_price <= $?`, max);
    }
    if (query.minOrder) {
      const minimum = Number(query.minOrder);
      if (minimum >= 24) add(`coalesce(p.min_order_quantity, 1) >= $?`, 24);
      else add(`coalesce(p.min_order_quantity, 1) <= $?`, minimum);
    }
    if (query.rating) add(`coalesce(p.rating, 0) >= $?`, Number(query.rating));
    if (query.packMode === 'fixed') where.push(FIXED_PACK_SQL);
    if (query.packMode === 'flex') where.push(`NOT ${FIXED_PACK_SQL}`);
    if (query.filter === 'sale') where.push(`coalesce(p.sale_percentage, 0) > 0`);
    // New arrivals = the 48 newest products (ordered newest first below), so the
    // page is never empty just because nothing was added in the last few weeks.
    if (query.filter === 'new-arrivals') {
      where.push(`p.id IN (SELECT id FROM wholesale_products WHERE status = 'active' ORDER BY created_at DESC LIMIT 48)`);
    }
    if (query.includeDemo !== 'true') {
      where.push(`p.name NOT ILIKE 'Demo%'`);
      where.push(`EXISTS (
        SELECT 1 FROM wholesale_product_images img
        WHERE img.product_id = p.id
          AND img.image_url IS NOT NULL
          AND TRIM(img.image_url) <> ''
          AND img.image_url NOT ILIKE '%placehold.co%'
      )`);
    }

    // Featured (paid ads) float to admin-chosen search rank, then normal sort.
    const featuredBoost =
      'coalesce(p.is_featured, false) DESC, p.featured_search_rank ASC NULLS LAST';
    let order = `${featuredBoost}, p.created_at DESC`;
    if (query.sortBy === 'price-asc' || query.sortBy === 'price_asc') {
      order = `${featuredBoost}, p.wholesale_price ASC`;
    }
    if (query.sortBy === 'price-desc' || query.sortBy === 'price_desc') {
      order = `${featuredBoost}, p.wholesale_price DESC`;
    }
    const window = ordersWindow(query.ordersWindow);
    if (query.sortBy === 'popular') {
      order = `${featuredBoost}, ${recentOrdersSql(window)} DESC, p.total_sold DESC NULLS LAST, p.created_at DESC`;
    }
    if (query.sortBy === 'newest') order = `${featuredBoost}, p.created_at DESC`;
    if (query.sortBy === 'rating') {
      order = `${featuredBoost}, coalesce(p.rating, 0) DESC, p.created_at DESC`;
    }

    const from = `FROM wholesale_products p
      LEFT JOIN wholesale_brands b ON b.id = p.wholesale_brand_id
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE ${where.join(' AND ')}`;
    const total = await this.db.query(`SELECT count(*)::int AS n ${from}`, params);
    const rows = await this.db.query(
      `SELECT p.*, ${FIXED_PACK_SQL} AS has_fixed_pack, b.display_name AS brand_name, b.brand_name AS brand_slug, c.name AS category_name
       ${from} ORDER BY ${order} LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      params,
    );
    const products = await this.attachWholesaleImages(rows.rows, window);
    const count = total.rows[0]?.n || 0;
    return {
      products,
      pagination: { page, limit, total: count, totalPages: Math.max(1, Math.ceil(count / limit)) },
    };
  }

  /**
   * What a supplier's live catalog actually contains, so the store page only
   * offers filters that can match something.
   */
  async wholesaleBrandFacets(brandId: string) {
    const base = `FROM wholesale_products p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.wholesale_brand_id = $1
        AND p.status = 'active'
        AND (p.deleted_at IS NULL OR p.deleted_at = '')
        ${this.realCatalogSql('p')}`;

    const [summary, categories, moq] = await Promise.all([
      this.db.query(
        `SELECT
           count(*)::int AS total,
           min(p.wholesale_price)::float AS min_price,
           max(p.wholesale_price)::float AS max_price,
           count(*) FILTER (WHERE coalesce(p.sale_percentage, 0) > 0)::int AS on_sale,
           count(*) FILTER (WHERE p.stock_quantity > 0)::int AS in_stock,
           count(*) FILTER (WHERE coalesce(p.rating, 0) >= 4)::int AS rated4,
           count(*) FILTER (WHERE coalesce(p.rating, 0) >= 3)::int AS rated3,
           count(*) FILTER (WHERE p.created_at > now() - interval '90 days')::int AS new_arrivals,
           count(*) FILTER (WHERE ${FIXED_PACK_SQL})::int AS fixed_packs
         ${base}`,
        [brandId],
      ),
      this.db.query(
        `SELECT c.id, c.name, c.slug, count(*)::int AS count
         ${base} AND c.id IS NOT NULL
         GROUP BY c.id, c.name, c.slug
         ORDER BY count DESC, c.name`,
        [brandId],
      ),
      this.db.query(
        `SELECT coalesce(p.min_order_quantity, 1)::int AS moq, count(*)::int AS count
         ${base}
         GROUP BY 1 ORDER BY 1`,
        [brandId],
      ),
    ]);

    const s = summary.rows[0] || {};
    const total = num(s.total);
    const fixed = num(s.fixed_packs);
    return {
      total,
      price: { min: s.min_price == null ? null : num(s.min_price), max: s.max_price == null ? null : num(s.max_price) },
      onSale: num(s.on_sale),
      inStock: num(s.in_stock),
      newArrivals: num(s.new_arrivals),
      rating: { atLeast4: num(s.rated4), atLeast3: num(s.rated3) },
      packModes: { fixed, flex: total - fixed },
      moq: moq.rows.map((r) => ({ value: num(r.moq), count: num(r.count) })),
      categories: categories.rows.map((r) => ({ id: r.id, name: r.name, slug: r.slug, count: num(r.count) })),
    };
  }

  async wholesaleHighlights(kind: 'popular' | 'new' | 'sale', limit = 24) {
    let order = `${recentOrdersSql('month')} DESC, p.total_sold DESC, p.created_at DESC`;
    let extra = this.realCatalogSql('p');
    if (kind === 'new') order = 'p.created_at DESC';
    if (kind === 'sale') extra += ' AND coalesce(p.sale_percentage, 0) > 0';
    // Prefer footwear (real shoe catalog) on homepage strips, then other real products.
    const footwearFirst = `CASE WHEN c.slug = 'footwear' THEN 0 ELSE 1 END, `;
    const rows = await this.db.query(
      `SELECT p.*, ${FIXED_PACK_SQL} AS has_fixed_pack, b.display_name AS brand_name, c.name AS category_name, c.slug AS category_slug,
              json_build_object('display_name', b.display_name, 'brand_name', b.brand_name, 'id', b.id) AS wholesale_brands
       FROM wholesale_products p
       LEFT JOIN wholesale_brands b ON b.id = p.wholesale_brand_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.status = 'active' ${extra}
       ORDER BY ${footwearFirst}${order}
       LIMIT $1`,
      [limit],
    );
    const products = await this.attachWholesaleImages(rows.rows);
    if (kind === 'sale' && products.length === 0) {
      return this.wholesaleHighlights('popular', limit);
    }
    return products;
  }

  async wholesaleBySlug(slug: string) {
    const rows = await this.db.query(
      `SELECT p.*, c.name AS category_name
       FROM wholesale_products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.slug = $1 LIMIT 1`,
      [slug],
    );
    const product = rows.rows[0];
    if (!product) throw new NotFoundException('Product not found');
    const [images, brand, packs] = await Promise.all([
      this.db.query(`SELECT * FROM wholesale_product_images WHERE product_id = $1 ORDER BY display_order`, [product.id]),
      this.db.query(`SELECT * FROM wholesale_brands WHERE id = $1`, [product.wholesale_brand_id]),
      this.db.query(`SELECT * FROM wholesale_product_pack_sizes WHERE product_id = $1 ORDER BY display_order`, [product.id]),
    ]);
    let variations: any[] = [];
    try {
      const v = await this.db.query(
        `SELECT * FROM wholesale_product_variations WHERE product_id = $1`,
        [product.id],
      );
      variations = v.rows;
    } catch {
      variations = [];
    }
    return {
      ...product,
      wholesale_price: num(product.wholesale_price),
      retail_price: product.retail_price == null ? null : num(product.retail_price),
      sale_percentage: num(product.sale_percentage),
      stock_quantity: num(product.stock_quantity),
      vat_rate: product.vat_rate == null ? null : num(product.vat_rate),
      images: images.rows.map((img) => ({ ...img, image_url: rewriteUrl(img.image_url) })),
      wholesale_brands: this.brandSnake(brand.rows[0]),
      variations,
      packSizes: packs.rows.map((p) => {
        const colorExtraPrices =
          p.color_extra_prices && typeof p.color_extra_prices === 'object' && !Array.isArray(p.color_extra_prices)
            ? Object.fromEntries(
                Object.entries(p.color_extra_prices).map(([k, v]) => [k, num(v)]),
              )
            : {};
        return {
          ...p,
          pack_price: num(p.pack_price),
          unit_price: num(p.unit_price),
          quantity: num(p.quantity, 1),
          colorExtraPrices,
          color_extra_prices: colorExtraPrices,
          variations: [],
        };
      }),
      pack_sizes: packs.rows,
    };
  }

  async searchSuggestions(q: string, limit = 8) {
    if (!q || q.trim().length < 2) return { suggestions: [] };
    const like = `%${q.trim()}%`;
    const take = Math.min(12, Math.max(4, limit));
    const [products, retailProducts, cats, brands, retailBrands] = await Promise.all([
      this.db.query(
        `SELECT p.id, p.name, p.slug, p.wholesale_price, b.display_name AS brand,
                (SELECT image_url FROM wholesale_product_images i WHERE i.product_id = p.id ORDER BY is_primary DESC, display_order LIMIT 1) AS image
         FROM wholesale_products p
         LEFT JOIN wholesale_brands b ON b.id = p.wholesale_brand_id
         WHERE p.status = 'active' AND p.name NOT ILIKE 'Demo%' AND (p.name ILIKE $1 OR b.display_name ILIKE $1)
         LIMIT 5`,
        [like],
      ),
      this.db.query(
        `SELECT p.id, p.name, p.slug, p.retail_price, b.display_name AS brand,
                (SELECT image_url FROM retail_product_images i WHERE i.product_id = p.id ORDER BY is_primary DESC, display_order LIMIT 1) AS image
         FROM retail_products p
         LEFT JOIN retail_brands b ON b.id = p.retail_brand_id
         WHERE p.status = 'active' AND p.name NOT ILIKE 'Demo%' AND (p.name ILIKE $1 OR b.display_name ILIKE $1)
         LIMIT 4`,
        [like],
      ),
      this.db.query(`SELECT id, name, slug FROM categories WHERE name ILIKE $1 LIMIT 4`, [like]),
      this.db.query(
        `SELECT id, display_name AS name, brand_name AS slug, logo_url, cover_image_url
         FROM wholesale_brands
         WHERE status = 'approved' AND (display_name ILIKE $1 OR brand_name ILIKE $1)
         LIMIT 3`,
        [like],
      ),
      this.db.query(
        `SELECT id, display_name AS name, brand_name AS slug, logo_url, cover_image_url
         FROM retail_brands
         WHERE status = 'approved' AND (display_name ILIKE $1 OR brand_name ILIKE $1)
         LIMIT 3`,
        [like],
      ),
    ]);
    const suggestions = [
      ...products.rows.map((p) => ({
        type: 'product',
        id: p.id,
        name: p.name,
        slug: p.slug,
        brand: p.brand || '',
        price: num(p.wholesale_price),
        image: rewriteUrl(p.image),
      })),
      ...retailProducts.rows.map((p) => ({
        type: 'retail-product',
        id: p.id,
        name: p.name,
        slug: p.slug,
        brand: p.brand || '',
        price: num(p.retail_price),
        image: rewriteUrl(p.image),
      })),
      ...cats.rows.map((c) => ({ type: 'category', id: c.id, name: c.name, slug: c.slug })),
      ...brands.rows.map((b) => ({
        type: 'brand',
        id: b.id,
        name: b.name,
        slug: b.slug,
        image: rewriteUrl(b.logo_url || b.cover_image_url),
      })),
      ...retailBrands.rows.map((b) => ({
        type: 'retail-brand',
        id: b.id,
        name: b.name,
        slug: b.slug,
        image: rewriteUrl(b.logo_url || b.cover_image_url),
      })),
    ].slice(0, take);
    return { suggestions };
  }

  async approvedBrands(table: 'wholesale_brands' | 'retail_brands', query: Record<string, string>) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const params: unknown[] = [];
    let search = '';
    if (query.search) {
      params.push(`%${query.search}%`);
      search = `AND (display_name ILIKE $${params.length} OR brand_name ILIKE $${params.length})`;
    }
    const wholesale = table === 'wholesale_brands';
    const products = wholesale ? 'wholesale_products' : 'retail_products';
    const brandKey = wholesale ? 'wholesale_brand_id' : 'retail_brand_id';
    const reviews = wholesale ? 'wholesale_reviews' : 'retail_reviews';
    // Live counts: the stored total_products column is not kept up to date.
    const rows = await this.db.query(
      `SELECT b.*,
         (SELECT count(*)::int FROM ${products} p
            WHERE p.${brandKey} = b.id AND p.status = 'active' AND (p.deleted_at IS NULL OR p.deleted_at::text = '')) AS live_products,
         (SELECT round(avg(r.rating)::numeric, 1)::float FROM ${reviews} r
            WHERE r.product_id IN (SELECT id FROM ${products} p WHERE p.${brandKey} = b.id)) AS avg_rating,
         (SELECT count(*)::int FROM ${reviews} r
            WHERE r.product_id IN (SELECT id FROM ${products} p WHERE p.${brandKey} = b.id)) AS rating_count
       FROM ${table} b WHERE b.status = 'approved' ${search.replace(/display_name|brand_name/g, (m) => `b.${m}`)}
       ORDER BY coalesce(b.is_featured, false) DESC, live_products DESC, b.display_name
       LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      params,
    );
    return {
      brands: rows.rows.map((r) => ({
        ...this.brandCamel(r),
        totalProducts: Number(r.live_products) || 0,
        rating: r.avg_rating == null ? null : Number(r.avg_rating),
        ratingCount: Number(r.rating_count) || 0,
      })),
      page,
      limit,
    };
  }

  async brandProfile(table: 'wholesale_brands' | 'retail_brands', id: string) {
    const rows = await this.db.query(`SELECT * FROM ${table} WHERE id = $1`, [id]);
    if (!rows.rows[0]) throw new NotFoundException('Brand not found');
    return this.brandCamel(rows.rows[0]);
  }

  async brandByName(name: string) {
    const rows = await this.db.query(
      `SELECT * FROM wholesale_brands WHERE brand_name = $1 OR display_name = $1 LIMIT 1`,
      [name],
    );
    if (!rows.rows[0]) throw new NotFoundException('Brand not found');
    return this.brandCamel(rows.rows[0]);
  }

  async listRetail(query: Record<string, string>) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 24)));
    const where = [`p.status = 'active'`];
    const params: unknown[] = [];
    const add = (sql: string, value: unknown) => {
      params.push(value);
      where.push(sql.replace('$?', `$${params.length}`));
    };
    if (query.search) add(`p.name ILIKE $?`, `%${query.search}%`);
    if (query.category) add(`c.slug = $?`, query.category);
    if (query.categoryId) add(`p.category_id = $?`, query.categoryId);
    if (query.subcategory) add(`s.slug = $?`, query.subcategory);
    if (query.brandId) add(`p.retail_brand_id = $?`, query.brandId);
    if (query.inStock === 'true') where.push(`p.stock_quantity > 0`);
    if (query.filter === 'sale') where.push(`coalesce(p.sale_percentage, 0) > 0`);
    if (query.includeDemo !== 'true') {
      where.push(`p.name NOT ILIKE 'Demo%'`);
      where.push(`EXISTS (
        SELECT 1 FROM retail_product_images img
        WHERE img.product_id = p.id
          AND img.image_url IS NOT NULL
          AND TRIM(img.image_url) <> ''
          AND img.image_url NOT ILIKE '%placehold.co%'
      )`);
    }

    const featuredBoost =
      'coalesce(p.is_featured, false) DESC, p.featured_search_rank ASC NULLS LAST';
    let order = `${featuredBoost}, p.created_at DESC`;
    if (query.sortBy === 'price-asc') {
      order = `${featuredBoost}, p.retail_price ASC NULLS LAST, p.created_at DESC`;
    }
    if (query.sortBy === 'price-desc') {
      order = `${featuredBoost}, p.retail_price DESC NULLS LAST, p.created_at DESC`;
    }
    if (query.sortBy === 'newest') order = `${featuredBoost}, p.created_at DESC`;

    const from = `FROM retail_products p
      LEFT JOIN retail_brands b ON b.id = p.retail_brand_id
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN subcategories s ON s.id = p.subcategory_id
      WHERE ${where.join(' AND ')}`;
    const total = await this.db.query(`SELECT count(*)::int AS n ${from}`, params);
    if (query.sortBy === 'rating') order = `${featuredBoost}, (SELECT avg(r.rating) FROM retail_reviews r WHERE r.product_id = p.id) DESC NULLS LAST, p.created_at DESC`;
    const rows = await this.db.query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug, s.slug AS subcategory_slug ${from} ORDER BY ${order} LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      params,
    );
    const ids = rows.rows.map((p) => p.id);
    const images = ids.length
      ? await this.db.query(
          `SELECT * FROM retail_product_images WHERE product_id = ANY($1::uuid[]) ORDER BY display_order`,
          [ids],
        )
      : { rows: [] };
    const ratings = await this.retailRatings(ids);
    const brandIds = [...new Set(rows.rows.map((p) => p.retail_brand_id).filter(Boolean))];
    const brands = brandIds.length
      ? await this.db.query(`SELECT * FROM retail_brands WHERE id = ANY($1::uuid[])`, [brandIds])
      : { rows: [] };
    const products = rows.rows.map((p) => ({
      ...p,
      retail_price: num(p.retail_price),
      sale_percentage: num(p.sale_percentage),
      stock_quantity: num(p.stock_quantity),
      retail_product_images: images.rows
        .filter((img) => img.product_id === p.id)
        .map((img) => ({ ...img, image_url: rewriteUrl(img.image_url) })),
      retail_brands: this.brandSnake(brands.rows.find((b) => b.id === p.retail_brand_id)),
      categories: p.category_slug ? { name: p.category_name, slug: p.category_slug } : null,
      ...(ratings.get(p.id) ?? { rating: 0, review_count: 0, total_sold: 0 }),
    }));
    const count = total.rows[0]?.n || 0;
    return {
      products,
      pagination: { page, limit, total: count, totalPages: Math.max(1, Math.ceil(count / limit)) },
    };
  }

  /** Average stars, review count and pieces sold per retail product (from reviews and orders). */
  private async retailRatings(ids: string[]) {
    const out = new Map<string, { rating: number; review_count: number; total_sold: number }>();
    if (!ids.length) return out;
    const reviews = await this.db.query(
      `SELECT product_id, round(avg(rating)::numeric, 1)::float AS rating, count(*)::int AS n
         FROM retail_reviews WHERE product_id = ANY($1::uuid[]) GROUP BY product_id`,
      [ids],
    );
    // Pieces sold: order lines (payload.items) of orders that weren't cancelled.
    const sold = await this.db
      .query(
        `SELECT (it->>'productId') AS product_id, sum(coalesce((it->>'quantity')::numeric, 1))::int AS n
           FROM local_retail_orders o, jsonb_array_elements(coalesce(o.payload->'items', '[]'::jsonb)) it
          WHERE coalesce(o.status, '') NOT IN ('cancelled', 'rejected', 'returned') AND (it->>'productId') = ANY($1::text[])
          GROUP BY 1`,
        [ids],
      )
      .catch(() => ({ rows: [] as any[] }));
    for (const id of ids) out.set(id, { rating: 0, review_count: 0, total_sold: 0 });
    for (const r of reviews.rows) out.set(r.product_id, { ...out.get(r.product_id)!, rating: num(r.rating), review_count: r.n });
    for (const s of sold.rows) if (out.has(s.product_id)) out.set(s.product_id, { ...out.get(s.product_id)!, total_sold: num(s.n) });
    return out;
  }

  async retailBySlug(slug: string) {
    const rows = await this.db.query(`SELECT * FROM retail_products WHERE slug = $1 LIMIT 1`, [slug]);
    const product = rows.rows[0];
    if (!product) throw new NotFoundException('Product not found');
    // Up to 8 other active products: same category first, then the same store.
    const related = await this.db.query(
      `SELECT p.* FROM retail_products p
        WHERE p.status = 'active' AND p.id <> $1
          AND (p.category_id = $2 OR p.retail_brand_id = $3)
          AND EXISTS (SELECT 1 FROM retail_product_images i WHERE i.product_id = p.id AND coalesce(trim(i.image_url), '') <> '')
        ORDER BY (p.category_id = $2) DESC, p.created_at DESC LIMIT 8`,
      [product.id, product.category_id, product.retail_brand_id],
    );
    const relIds = related.rows.map((p) => p.id);
    const relImages = relIds.length
      ? await this.db.query(`SELECT * FROM retail_product_images WHERE product_id = ANY($1::uuid[]) ORDER BY is_primary DESC NULLS LAST, display_order`, [relIds])
      : { rows: [] as any[] };
    const relBrands = relIds.length
      ? await this.db.query(`SELECT * FROM retail_brands WHERE id = ANY($1::uuid[])`, [[...new Set(related.rows.map((p) => p.retail_brand_id))]])
      : { rows: [] as any[] };
    const ratings = await this.retailRatings([product.id, ...relIds]);
    // How buyers said it fits, from reviews that answered the question.
    const fitRows = await this.db
      .query(`SELECT fit, count(*)::int AS n FROM retail_reviews WHERE product_id = $1 AND fit IN ('small', 'true', 'large') GROUP BY fit`, [product.id])
      .catch(() => ({ rows: [] as any[] }));
    const fitCount = (k: string) => fitRows.rows.find((r: any) => r.fit === k)?.n || 0;
    const fit_summary = { small: fitCount('small'), true: fitCount('true'), large: fitCount('large') };
    const [images, brand, variations, inventory] = await Promise.all([
      this.db.query(`SELECT * FROM retail_product_images WHERE product_id = $1 ORDER BY display_order`, [product.id]),
      this.db.query(`SELECT * FROM retail_brands WHERE id = $1`, [product.retail_brand_id]),
      this.db
        .query(`SELECT * FROM retail_product_variations WHERE product_id = $1 ORDER BY display_order, name`, [product.id])
        .catch(() => ({ rows: [] as any[] })),
      this.db
        .query(`SELECT id, combination_key, stock_quantity FROM retail_product_inventory WHERE product_id = $1`, [product.id])
        .catch(() => ({ rows: [] as any[] })),
    ]);
    const infoSections = (() => {
      const raw = product.info_sections;
      if (!Array.isArray(raw)) return [];
      return raw
        .map((s: any) => ({
          title: String(s?.title || '').trim(),
          items: (Array.isArray(s?.items) ? s.items : [])
            .map((item: any) => String(item || '').trim())
            .filter(Boolean),
        }))
        .filter((s: { title: string; items: string[] }) => s.title || s.items.length > 0);
    })();
    return {
      ...product,
      retail_price: num(product.retail_price),
      sale_percentage: num(product.sale_percentage),
      info_sections: infoSections,
      fit_summary,
      retail_product_images: images.rows.map((img) => ({ ...img, image_url: rewriteUrl(img.image_url) })),
      images: images.rows.map((img) => ({ ...img, image_url: rewriteUrl(img.image_url) })),
      retail_brands: this.brandSnake(brand.rows[0]),
      // Colours / sizes and their stock, so the product page can offer them.
      retail_product_variations: variations.rows.map((v: any) => ({ ...v, display_order: num(v.display_order) })),
      retail_product_inventory: inventory.rows.map((i: any) => ({ ...i, stock_quantity: num(i.stock_quantity) })),
      ...(ratings.get(product.id) ?? { rating: 0, review_count: 0, total_sold: 0 }),
      related_products: related.rows.map((p) => ({
        ...p,
        retail_price: num(p.retail_price),
        sale_percentage: num(p.sale_percentage),
        retail_product_images: relImages.rows.filter((i) => i.product_id === p.id).map((i) => ({ ...i, image_url: rewriteUrl(i.image_url) })),
        retail_brands: this.brandSnake(relBrands.rows.find((b) => b.id === p.retail_brand_id)),
        ...(ratings.get(p.id) ?? { rating: 0, review_count: 0, total_sold: 0 }),
      })),
    };
  }

  async wholesaleFilterBrands() {
    const rows = await this.db.query(
      `SELECT id, brand_name, display_name, logo_url FROM wholesale_brands WHERE status = 'approved' ORDER BY display_name`,
    );
    return rows.rows.map((b) => ({
      id: b.id,
      brandName: b.brand_name,
      displayName: b.display_name,
      logoUrl: rewriteUrl(b.logo_url),
    }));
  }
}

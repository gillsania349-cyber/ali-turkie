import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DbService } from '../db/db.service';
import { num, rewriteUrl } from '../common/images';
import { releaseWholesaleOrderStock, STOCK_RETURN_STATUSES } from '../common/wholesale-stock';
import {
  applyColumnMap,
  maskApiKey,
  parseColorToken,
  splitMulti,
  templateColumns,
} from '../imports/import-helpers';

@Injectable()
export class AdminService {
  constructor(private db: DbService) {}

  private adminEmailSet(): Set<string> {
    const raw = process.env.ADMIN_EMAILS || '';
    return new Set(
      raw
        .split(',')
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean),
    );
  }

  private isSuperAdminEmail(email?: string | null) {
    const normalized = String(email || '')
      .trim()
      .toLowerCase();
    return Boolean(normalized) && this.adminEmailSet().has(normalized);
  }

  async assertAdmin(user: { sub?: string; isAdmin?: boolean; email?: string }) {
    if (user?.isAdmin) return;
    const found = await this.db.query(`SELECT is_admin FROM local_accounts WHERE id = $1`, [user?.sub]);
    if (found.rows[0]?.is_admin === true) return;
    throw new ForbiddenException('Admin access required');
  }

  private async resolveActor(actor: { sub?: string; email?: string; isAdmin?: boolean }) {
    const found = await this.db.query(`SELECT id, email, is_admin FROM local_accounts WHERE id = $1`, [
      actor?.sub,
    ]);
    const row = found.rows[0];
    if (!row) throw new ForbiddenException('Admin access required');
    const email = String(row.email || actor?.email || '');
    return {
      id: String(row.id),
      email,
      isAdmin: row.is_admin === true,
      isSuperAdmin: this.isSuperAdminEmail(email),
    };
  }

  private brand(row: any) {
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
      companyName: row.company_name,
      taxNumber: row.tax_number,
      taxOffice: row.tax_office,
      authorizedPerson: row.authorized_person,
      businessType: row.business_type,
      status: row.status,
      rejectionReason: row.rejection_reason,
      wasEverRejected: row.was_ever_rejected === true,
      lastRejectionReason: row.last_rejection_reason || null,
      totalFollowers: num(row.total_followers),
      totalProducts: num(row.total_products),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private category(row: any, subcategories: any[] = []) {
    const luxuryColors = Array.isArray(row.luxury_colors)
      ? row.luxury_colors.map((c: any) =>
          typeof c === 'string'
            ? { name: c }
            : { name: String(c?.name || ''), value: c?.value || undefined },
        ).filter((c: { name: string }) => c.name.trim())
      : [];
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      imageUrl: rewriteUrl(row.image_url),
      isActive: row.is_active !== false,
      displayOrder: num(row.display_order),
      luxuryColors,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      subcategories,
    };
  }

  private sub(row: any) {
    return {
      id: row.id,
      categoryId: row.category_id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      imageUrl: rewriteUrl(row.image_url),
      isActive: row.is_active !== false,
      displayOrder: num(row.display_order),
    };
  }

  async listBrands(table: 'wholesale_brands' | 'retail_brands', query: Record<string, string>) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 12)));
    const where: string[] = ['1=1'];
    const params: unknown[] = [];
    if (query.status === 'reapproved') {
      where.push(`status = 'approved' AND coalesce(was_ever_rejected, false) = true`);
    } else if (query.status === 'approved') {
      where.push(`status = 'approved' AND coalesce(was_ever_rejected, false) = false`);
    } else if (query.status && query.status !== 'all') {
      params.push(query.status);
      where.push(`status = $${params.length}`);
    }
    if (query.country) {
      params.push(String(query.country).trim());
      where.push(`lower(coalesce(country, '')) = lower($${params.length})`);
    }
    const searchSql = `(
      display_name ILIKE $S OR brand_name ILIKE $S OR contact_email ILIKE $S
      OR coalesce(company_name, '') ILIKE $S OR coalesce(phone, '') ILIKE $S
      OR coalesce(tax_number, '') ILIKE $S OR coalesce(authorized_person, '') ILIKE $S
      OR coalesce(country, '') ILIKE $S OR coalesce(business_type, '') ILIKE $S
      OR coalesce(tax_office, '') ILIKE $S OR coalesce(website, '') ILIKE $S
    )`;
    if (query.search) {
      params.push(`%${query.search}%`);
      where.push(searchSql.replace(/\$S/g, `$${params.length}`));
    }
    const whereSql = where.join(' AND ');
    const total = await this.db.query(`SELECT count(*)::int AS n FROM ${table} WHERE ${whereSql}`, params);
    const products = table === 'wholesale_brands' ? 'wholesale_products' : 'retail_products';
    const brandKey = table === 'wholesale_brands' ? 'wholesale_brand_id' : 'retail_brand_id';
    // Qualify columns for the aliased SELECT.
    const whereAliased = whereSql
      .replace(/\bwas_ever_rejected\b/g, 'b.was_ever_rejected')
      .replace(/\bstatus\b/g, 'b.status')
      .replace(/\bdisplay_name\b/g, 'b.display_name')
      .replace(/\bbrand_name\b/g, 'b.brand_name')
      .replace(/\bcontact_email\b/g, 'b.contact_email')
      .replace(/\bcompany_name\b/g, 'b.company_name')
      .replace(/\bphone\b/g, 'b.phone')
      .replace(/\btax_number\b/g, 'b.tax_number')
      .replace(/\bauthorized_person\b/g, 'b.authorized_person')
      .replace(/\bcountry\b/g, 'b.country')
      .replace(/\bbusiness_type\b/g, 'b.business_type')
      .replace(/\btax_office\b/g, 'b.tax_office')
      .replace(/\bwebsite\b/g, 'b.website');
    // Pending applications first, then newest.
    const rows = await this.db.query(
      `SELECT b.*,
         (SELECT count(*)::int FROM ${products} p WHERE p.${brandKey} = b.id AND (p.deleted_at IS NULL OR p.deleted_at::text = '')) AS live_product_count
       FROM ${table} b WHERE ${whereAliased}
       ORDER BY (b.status = 'pending') DESC, b.created_at DESC NULLS LAST LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      params,
    );
    // Counts per status for the tabs, honouring search/country but not the status filter.
    const countWhere: string[] = [];
    const countParams: unknown[] = [];
    if (query.search) {
      countParams.push(`%${query.search}%`);
      countWhere.push(searchSql.replace(/\$S/g, `$${countParams.length}`));
    }
    if (query.country) {
      countParams.push(String(query.country).trim());
      countWhere.push(`lower(coalesce(country, '')) = lower($${countParams.length})`);
    }
    const counts = await this.db.query(
      `SELECT coalesce(status, 'pending') AS status, count(*)::int AS n FROM ${table}
       ${countWhere.length ? `WHERE ${countWhere.join(' AND ')}` : ''} GROUP BY 1`,
      countParams,
    );
    const reapproved = await this.db.query(
      `SELECT count(*)::int AS n FROM ${table}
       WHERE status = 'approved' AND coalesce(was_ever_rejected, false) = true
       ${countWhere.length ? `AND ${countWhere.join(' AND ')}` : ''}`,
      countParams,
    );
    const cleanApproved = await this.db.query(
      `SELECT count(*)::int AS n FROM ${table}
       WHERE status = 'approved' AND coalesce(was_ever_rejected, false) = false
       ${countWhere.length ? `AND ${countWhere.join(' AND ')}` : ''}`,
      countParams,
    );
    const countries = await this.db.query(
      `SELECT DISTINCT country FROM ${table}
       WHERE coalesce(trim(country), '') <> ''
       ORDER BY country ASC
       LIMIT 200`,
    );
    const statusCounts = Object.fromEntries(counts.rows.map((r) => [r.status, r.n]));
    statusCounts.reapproved = reapproved.rows[0]?.n || 0;
    statusCounts.approved = cleanApproved.rows[0]?.n || 0;
    statusCounts.approved_all = (counts.rows.find((r) => r.status === 'approved')?.n as number) || 0;
    return {
      brands: rows.rows.map((row) => ({ ...this.brand(row), totalProducts: Number(row.live_product_count) || 0 })),
      total: total.rows[0]?.n || 0,
      statusCounts,
      countries: countries.rows.map((r) => String(r.country)).filter(Boolean),
      page,
      limit,
    };
  }

  async updateBrandStatus(table: 'wholesale_brands' | 'retail_brands', id: string, status: string, rejectionReason?: string) {
    const reason = String(rejectionReason || '').trim() || null;
    let rows;
    if (status === 'rejected') {
      rows = await this.db.query(
        `UPDATE ${table}
         SET status = 'rejected',
             rejection_reason = $2,
             last_rejection_reason = $2,
             was_ever_rejected = true,
             updated_at = now()
         WHERE id = $1
         RETURNING *`,
        [id, reason],
      );
    } else if (status === 'approved') {
      rows = await this.db.query(
        `UPDATE ${table}
         SET status = 'approved',
             rejection_reason = NULL,
             updated_at = now()
         WHERE id = $1
         RETURNING *`,
        [id],
      );
    } else {
      rows = await this.db.query(
        `UPDATE ${table} SET status = $2, rejection_reason = $3, updated_at = now() WHERE id = $1 RETURNING *`,
        [id, status, reason],
      );
    }
    if (!rows.rows[0]) throw new NotFoundException('Brand not found');
    return this.brand(rows.rows[0]);
  }

  async listCategories(includeInactive: boolean) {
    const cats = await this.db.query(
      `SELECT * FROM categories ${includeInactive ? '' : 'WHERE coalesce(is_active, true) = true'} ORDER BY display_order NULLS LAST, name`,
    );
    const subs = await this.db.query(`SELECT * FROM subcategories ORDER BY display_order NULLS LAST, name`);
    return cats.rows.map((row) =>
      this.category(
        row,
        subs.rows.filter((s) => s.category_id === row.id).map((s) => this.sub(s)),
      ),
    );
  }

  async getCategory(id: string) {
    const rows = await this.db.query(`SELECT * FROM categories WHERE id = $1`, [id]);
    if (!rows.rows[0]) throw new NotFoundException('Category not found');
    const subs = await this.db.query(`SELECT * FROM subcategories WHERE category_id = $1 ORDER BY display_order NULLS LAST, name`, [id]);
    return this.category(rows.rows[0], subs.rows.map((s) => this.sub(s)));
  }

  async createCategory(body: any) {
    const luxuryColors = JSON.stringify(
      (Array.isArray(body.luxuryColors)
        ? body.luxuryColors
        : Array.isArray(body.luxury_colors)
          ? body.luxury_colors
          : []
      )
        .map((c: any) =>
          typeof c === 'string'
            ? { name: c.trim() }
            : { name: String(c?.name || '').trim(), value: c?.value || undefined },
        )
        .filter((c: { name: string }) => c.name),
    );
    const rows = await this.db.query(
      `INSERT INTO categories (id, name, slug, description, image_url, is_active, display_order, luxury_colors, created_at, updated_at)
       VALUES (gen_random_uuid(), $1,$2,$3,$4,$5,$6,$7, now(), now()) RETURNING *`,
      [
        body.name,
        body.slug,
        body.description || null,
        body.imageUrl || body.image_url || null,
        body.isActive !== false,
        num(body.displayOrder),
        luxuryColors,
      ],
    );
    return this.category(rows.rows[0]);
  }

  async updateCategory(id: string, body: any) {
    const current = await this.getCategory(id);
    const luxuryColors =
      body.luxuryColors !== undefined || body.luxury_colors !== undefined
        ? JSON.stringify(
            (Array.isArray(body.luxuryColors)
              ? body.luxuryColors
              : Array.isArray(body.luxury_colors)
                ? body.luxury_colors
                : []
            )
              .map((c: any) =>
                typeof c === 'string'
                  ? { name: c.trim() }
                  : { name: String(c?.name || '').trim(), value: c?.value || undefined },
              )
              .filter((c: { name: string }) => c.name),
          )
        : JSON.stringify(current.luxuryColors || []);
    const rows = await this.db.query(
      `UPDATE categories SET name=$2, slug=$3, description=$4, image_url=$5, is_active=$6, display_order=$7, luxury_colors=$8, updated_at=now()
       WHERE id=$1 RETURNING *`,
      [
        id,
        body.name ?? current.name,
        body.slug ?? current.slug,
        body.description ?? current.description,
        body.imageUrl ?? body.image_url ?? current.imageUrl,
        body.isActive ?? current.isActive,
        body.displayOrder ?? current.displayOrder,
        luxuryColors,
      ],
    );
    return this.getCategory(rows.rows[0].id);
  }

  /** How many products (wholesale, retail, social) still use a category or subcategory. */
  private async productsUsing(column: 'category_id' | 'subcategory_id', id: string): Promise<number> {
    let total = 0;
    for (const table of ['wholesale_products', 'retail_products', 'social_products']) {
      try {
        const r = await this.db.query(`SELECT count(*)::int AS n FROM ${table} WHERE ${column} = $1`, [id]);
        total += Number(r.rows[0]?.n || 0);
      } catch {
        // table missing in this database: nothing uses it
      }
    }
    return total;
  }

  async deleteCategory(id: string) {
    // Products in this category would be left pointing at nothing and vanish from every list.
    const inUse = await this.productsUsing('category_id', id);
    if (inUse > 0) {
      throw new BadRequestException(
        `${inUse} product${inUse === 1 ? ' is' : 's are'} in this category. Move ${inUse === 1 ? 'it' : 'them'} to another category first, or set the category to Inactive to hide it.`,
      );
    }
    await this.db.query(`DELETE FROM subcategories WHERE category_id = $1`, [id]);
    await this.db.query(`DELETE FROM categories WHERE id = $1`, [id]);
    return { deleted: true };
  }

  async createSubcategory(body: any) {
    if (!body?.categoryId) throw new BadRequestException('Choose the main category for this subcategory.');
    if (!String(body?.name || '').trim()) throw new BadRequestException('Subcategory name is required.');
    const rows = await this.db.query(
      `INSERT INTO subcategories (id, category_id, name, slug, description, is_active, display_order, created_at, updated_at)
       VALUES (gen_random_uuid(), $1,$2,$3,$4,$5,$6, now(), now()) RETURNING *`,
      [body.categoryId, body.name, body.slug, body.description || null, body.isActive !== false, num(body.displayOrder)],
    );
    return this.sub(rows.rows[0]);
  }

  async updateSubcategory(id: string, body: any) {
    const current = await this.db.query(`SELECT * FROM subcategories WHERE id=$1`, [id]);
    if (!current.rows[0]) throw new NotFoundException('Subcategory not found');
    const row = current.rows[0];
    const updated = await this.db.query(
      `UPDATE subcategories SET name=$2, slug=$3, description=$4, is_active=$5, display_order=$6, updated_at=now() WHERE id=$1 RETURNING *`,
      [
        id,
        body.name ?? row.name,
        body.slug ?? row.slug,
        body.description ?? row.description,
        body.isActive ?? row.is_active,
        body.displayOrder ?? row.display_order,
      ],
    );
    return this.sub(updated.rows[0]);
  }

  async deleteSubcategory(id: string) {
    const inUse = await this.productsUsing('subcategory_id', id);
    if (inUse > 0) {
      throw new BadRequestException(
        `${inUse} product${inUse === 1 ? ' is' : 's are'} in this subcategory. Move ${inUse === 1 ? 'it' : 'them'} first, or set the subcategory to Inactive to hide it.`,
      );
    }
    await this.db.query(`DELETE FROM subcategories WHERE id=$1`, [id]);
    return { deleted: true };
  }

  async subcategoriesByCategory(categoryId: string, includeInactive: boolean) {
    const rows = await this.db.query(
      `SELECT * FROM subcategories WHERE category_id=$1 ${includeInactive ? '' : 'AND coalesce(is_active, true)=true'} ORDER BY display_order NULLS LAST, name`,
      [categoryId],
    );
    return rows.rows.map((row) => this.sub(row));
  }

  async listProducts(kind: 'wholesale' | 'retail', query: Record<string, string>) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const table = kind === 'wholesale' ? 'wholesale_products' : 'retail_products';
    const brandTable = kind === 'wholesale' ? 'wholesale_brands' : 'retail_brands';
    const brandKey = kind === 'wholesale' ? 'wholesale_brand_id' : 'retail_brand_id';
    const price = kind === 'wholesale' ? 'wholesale_price' : 'retail_price';
    const imageTable = kind === 'wholesale' ? 'wholesale_product_images' : 'retail_product_images';
    const where = ['(p.deleted_at IS NULL OR p.deleted_at::text = \'\')'];
    const params: unknown[] = [];
    if (query.search) {
      params.push(`%${query.search}%`);
      where.push(
        `(p.name ILIKE $${params.length} OR coalesce(b.display_name, '') ILIKE $${params.length} OR coalesce(b.brand_name, '') ILIKE $${params.length})`,
      );
    }
    if (query.status && query.status !== 'all') {
      params.push(query.status);
      where.push(`p.status = $${params.length}`);
    }
    const whereSql = where.join(' AND ');
    const fromSql = `FROM ${table} p LEFT JOIN ${brandTable} b ON b.id = p.${brandKey}`;
    const total = await this.db.query(`SELECT count(*)::int AS n ${fromSql} WHERE ${whereSql}`, params);
    const counts = await this.db.query(
      `SELECT coalesce(status, 'draft') AS status, count(*)::int AS n FROM ${table} WHERE deleted_at IS NULL OR deleted_at::text = '' GROUP BY 1`,
    );
    const rows = await this.db.query(
      `SELECT p.id, p.name, p.slug, p.status, p.rejection_reason, p.${price} AS price, p.stock_quantity, p.created_at, p.sale_percentage,
              p.${brandKey} AS brand_id, b.display_name AS brand_name,
              (SELECT image_url FROM ${imageTable} i WHERE i.product_id = p.id ORDER BY is_primary DESC NULLS LAST, display_order LIMIT 1) AS image_url
       ${fromSql}
       WHERE ${whereSql}
       ORDER BY p.created_at DESC NULLS LAST
       LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      params,
    );
    const totalN = total.rows[0]?.n || 0;
    return {
      products: rows.rows.map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        status: row.status,
        price: num(row.price),
        stockQuantity: num(row.stock_quantity),
        salePercentage: num(row.sale_percentage),
        brandId: row.brand_id || null,
        brandName: row.brand_name,
        rejectionReason: row.rejection_reason || null,
        imageUrl: rewriteUrl(row.image_url),
        createdAt: row.created_at,
      })),
      total: totalN,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(totalN / limit)),
      statusCounts: Object.fromEntries(counts.rows.map((r) => [r.status, r.n])),
    };
  }

  /** Full product payload for admin row-click review (any brand). */
  async getProductDetail(kind: 'wholesale' | 'retail', id: string) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new NotFoundException('Product not found');
    const table = kind === 'wholesale' ? 'wholesale_products' : 'retail_products';
    const brandTable = kind === 'wholesale' ? 'wholesale_brands' : 'retail_brands';
    const brandKey = kind === 'wholesale' ? 'wholesale_brand_id' : 'retail_brand_id';
    const imageTable = kind === 'wholesale' ? 'wholesale_product_images' : 'retail_product_images';

    const rows = await this.db.query(
      `SELECT p.*,
              b.id AS brand_id,
              coalesce(nullif(b.display_name, ''), b.brand_name) AS brand_name,
              b.status AS brand_status,
              c.name AS category_name,
              sc.name AS subcategory_name
       FROM ${table} p
       LEFT JOIN ${brandTable} b ON b.id = p.${brandKey}
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN subcategories sc ON sc.id = p.subcategory_id
       WHERE p.id = $1`,
      [id],
    );
    const p = rows.rows[0];
    if (!p) throw new NotFoundException('Product not found');

    const images = await this.db.query(
      `SELECT id, image_url, display_order, is_primary, alt_text, color_name, color_value
       FROM ${imageTable}
       WHERE product_id = $1
       ORDER BY is_primary DESC NULLS LAST, display_order ASC`,
      [id],
    );

    let packSizes: any[] = [];
    if (kind === 'wholesale') {
      const packs = await this.db.query(
        `SELECT * FROM wholesale_product_pack_sizes WHERE product_id = $1 ORDER BY display_order ASC`,
        [id],
      );
      packSizes = packs.rows.map((pack) => {
        const variants = Array.isArray(pack.variants) ? pack.variants : [];
        return {
          id: pack.id,
          label: pack.label,
          quantity: num(pack.quantity, 1),
          packPrice: num(pack.pack_price),
          unitPrice: num(pack.unit_price),
          isAvailable: pack.is_available !== false,
          hasFixedQuantities: Boolean(pack.has_fixed_quantities),
          allowBuyerMix: Boolean(pack.allow_buyer_mix),
          colorExtraPrices:
            pack.color_extra_prices && typeof pack.color_extra_prices === 'object'
              ? pack.color_extra_prices
              : {},
          variants,
        };
      });
    }

    let variations: any[] = [];
    if (kind === 'retail') {
      const vars = await this.db
        .query(`SELECT * FROM retail_product_variations WHERE product_id::text = $1`, [id])
        .catch(() => ({ rows: [] as any[] }));
      variations = vars.rows.map((v: any) => ({
        id: v.id,
        variationType: v.variation_type || v.type || '',
        name: v.name || v.label || '',
        value: v.value || '',
        isAvailable: v.is_available !== false,
        imageIndices: Array.isArray(v.image_indices) ? v.image_indices : [],
      }));
    }

    const price = kind === 'wholesale' ? num(p.wholesale_price) : num(p.retail_price);

    return {
      id: p.id,
      kind,
      name: p.name,
      slug: p.slug,
      sku: p.sku || null,
      barcode: p.barcode || null,
      modelCode: p.model_code || null,
      status: p.status,
      condition: p.condition || null,
      rejectionReason: p.rejection_reason || null,
      description: p.description || null,
      shortDescription: p.short_description || null,
      price,
      wholesalePrice: kind === 'wholesale' ? num(p.wholesale_price) : null,
      retailPrice: kind === 'wholesale' ? (p.retail_price != null ? num(p.retail_price) : null) : num(p.retail_price),
      compareAtPrice: p.compare_at_price != null ? num(p.compare_at_price) : null,
      salePercentage: p.sale_percentage != null ? num(p.sale_percentage) : null,
      vatRate: p.vat_rate != null ? num(p.vat_rate) : null,
      stockQuantity: num(p.stock_quantity),
      minOrderQuantity: p.min_order_quantity != null ? num(p.min_order_quantity) : null,
      trackInventory: p.track_inventory !== false,
      lowStockThreshold: p.low_stock_threshold != null ? num(p.low_stock_threshold) : null,
      isFeatured: Boolean(p.is_featured),
      isExchangeable: Boolean(p.is_exchangeable),
      shippingInfo: p.shipping_info || null,
      isShippingFree: Boolean(p.is_shipping_free),
      shippingCost: p.shipping_cost != null ? num(p.shipping_cost) : null,
      estimatedDeliveryDays:
        p.estimated_delivery_days != null ? num(p.estimated_delivery_days) : null,
      metaTitle: p.meta_title || null,
      metaDescription: p.meta_description || null,
      metaKeywords: p.meta_keywords || null,
      productDetails: p.product_details || null,
      categoryId: p.category_id || null,
      subcategoryId: p.subcategory_id || null,
      categoryName: p.category_name || null,
      subcategoryName: p.subcategory_name || null,
      brandId: p.brand_id || null,
      brandName: p.brand_name || null,
      brandStatus: p.brand_status || null,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
      images: images.rows.map((img) => ({
        id: img.id,
        imageUrl: rewriteUrl(img.image_url),
        displayOrder: num(img.display_order),
        isPrimary: Boolean(img.is_primary),
        altText: img.alt_text || null,
        colorName: img.color_name || null,
        colorValue: img.color_value || null,
      })),
      packSizes,
      variations,
      redeemCodes: await this.sellerRedeemCodesForProduct(kind, p.brand_id || null, id),
    };
  }

  private async sellerRedeemCodesForProduct(
    kind: 'wholesale' | 'retail',
    brandId: string | null,
    productId: string,
  ) {
    if (!brandId) return [];
    try {
      const rows = await this.db.query(
        `SELECT id, code, discount_percent, is_active, product_id, max_uses, uses_count, created_at
         FROM redeem_codes
         WHERE scope = $1 AND brand_id = $2
           AND (product_id IS NULL OR product_id = $3)
         ORDER BY is_active DESC, discount_percent DESC, created_at DESC
         LIMIT 50`,
        [kind, brandId, productId],
      );
      return rows.rows.map((r) => ({
        id: r.id,
        code: r.code,
        discountPercent: num(r.discount_percent),
        isActive: r.is_active !== false,
        productScoped: Boolean(r.product_id),
        maxUses: r.max_uses != null ? num(r.max_uses) : null,
        usesCount: num(r.uses_count),
        createdAt: r.created_at,
      }));
    } catch {
      return [];
    }
  }

  async suggestProducts(kind: 'wholesale' | 'retail', q: string) {
    const needle = String(q || '').trim();
    if (needle.length < 1) return { suggestions: [] as Array<{ label: string; value: string; hint?: string; type: string }> };
    const table = kind === 'wholesale' ? 'wholesale_products' : 'retail_products';
    const brandTable = kind === 'wholesale' ? 'wholesale_brands' : 'retail_brands';
    const like = `%${needle}%`;
    const products = await this.db.query(
      `SELECT DISTINCT p.name
       FROM ${table} p
       WHERE (p.deleted_at IS NULL OR p.deleted_at::text = '') AND p.name ILIKE $1
       ORDER BY p.name ASC
       LIMIT 6`,
      [like],
    );
    const brands = await this.db.query(
      `SELECT DISTINCT coalesce(nullif(b.display_name, ''), b.brand_name) AS name
       FROM ${brandTable} b
       WHERE coalesce(b.display_name, '') ILIKE $1 OR coalesce(b.brand_name, '') ILIKE $1
       ORDER BY 1 ASC
       LIMIT 6`,
      [like],
    );
    return {
      suggestions: [
        ...products.rows.map((r) => ({ label: String(r.name), value: String(r.name), type: 'product', hint: 'Product' })),
        ...brands.rows
          .filter((r) => r.name)
          .map((r) => ({ label: String(r.name), value: String(r.name), type: 'brand', hint: 'Brand' })),
      ].slice(0, 10),
    };
  }

  async listOrders(kind: 'wholesale' | 'retail', query: Record<string, string> = {}) {
    const local = kind === 'wholesale' ? 'local_wholesale_orders' : 'local_retail_orders';
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const where = ['1=1'];
    const params: unknown[] = [];
    if (query.search) {
      params.push(`%${query.search}%`);
      where.push(
        `(order_number ILIKE $${params.length} OR customer_name ILIKE $${params.length} OR customer_email ILIKE $${params.length} OR coalesce(payload::text, '') ILIKE $${params.length})`,
      );
    }
    if (query.status && query.status !== 'all') {
      params.push(query.status);
      where.push(`coalesce(status, 'pending') = $${params.length}`);
    }
    const whereSql = where.join(' AND ');
    const total = await this.db.query(`SELECT count(*)::int AS n FROM ${local} WHERE ${whereSql}`, params);
    const rows = await this.db.query(
      `SELECT id, order_number, status, customer_email, customer_name, subtotal, total_amount, created_at,
              CASE WHEN jsonb_typeof(payload->'items') = 'array' THEN jsonb_array_length(payload->'items') ELSE 0 END AS item_count
       FROM ${local} WHERE ${whereSql} ORDER BY created_at DESC
       LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      params,
    );
    const counts = await this.db.query(`SELECT coalesce(status, 'pending') AS status, count(*)::int AS n FROM ${local} GROUP BY 1`);
    const totalN = total.rows[0]?.n || 0;
    return {
      orders: rows.rows.map((row) => ({
        id: row.id,
        orderNumber: row.order_number,
        status: row.status || 'pending',
        customerEmail: row.customer_email,
        customerName: row.customer_name,
        itemCount: num(row.item_count),
        subtotal: num(row.subtotal),
        totalAmount: num(row.total_amount),
        createdAt: row.created_at,
      })),
      total: totalN,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(totalN / limit)),
      statusCounts: Object.fromEntries(counts.rows.map((r) => [r.status, r.n])),
    };
  }

  async suggestOrders(kind: 'wholesale' | 'retail', q: string) {
    const needle = String(q || '').trim();
    if (needle.length < 1) return { suggestions: [] as Array<{ label: string; value: string; hint?: string; type: string }> };
    const local = kind === 'wholesale' ? 'local_wholesale_orders' : 'local_retail_orders';
    const like = `%${needle}%`;
    const rows = await this.db.query(
      `SELECT order_number, customer_name, customer_email
       FROM ${local}
       WHERE order_number ILIKE $1 OR customer_name ILIKE $1 OR customer_email ILIKE $1 OR coalesce(payload::text, '') ILIKE $1
       ORDER BY created_at DESC
       LIMIT 8`,
      [like],
    );
    const seen = new Set<string>();
    const suggestions: Array<{ label: string; value: string; hint?: string; type: string }> = [];
    for (const row of rows.rows) {
      for (const [value, hint, type] of [
        [row.order_number, 'Order #', 'order'],
        [row.customer_name, 'Customer', 'customer'],
        [row.customer_email, 'Email', 'email'],
      ] as const) {
        const v = String(value || '').trim();
        if (!v || seen.has(`${type}:${v.toLowerCase()}`)) continue;
        if (!v.toLowerCase().includes(needle.toLowerCase()) && type !== 'order') continue;
        seen.add(`${type}:${v.toLowerCase()}`);
        suggestions.push({ label: v, value: v, hint, type });
        if (suggestions.length >= 10) break;
      }
      if (suggestions.length >= 10) break;
    }
    return { suggestions };
  }

  async updateProductStatus(kind: 'wholesale' | 'retail', id: string, status: string, rejectionReason?: string) {
    const allowed = ['active', 'rejected', 'draft', 'inactive'];
    if (!allowed.includes(status)) throw new BadRequestException(`Status must be one of: ${allowed.join(', ')}`);
    const needsReason = status === 'rejected' || status === 'inactive';
    const reason = needsReason ? String(rejectionReason || '').trim().slice(0, 500) : '';
    if (needsReason && !reason) {
      throw new BadRequestException(
        status === 'inactive'
          ? 'Add a short reason so the seller knows why the product was blocked.'
          : 'Add a short reason so the seller knows what to fix.',
      );
    }
    const table = kind === 'wholesale' ? 'wholesale_products' : 'retail_products';
    const brandKey = kind === 'wholesale' ? 'wholesale_brand_id' : 'retail_brand_id';
    const rows = await this.db.query(
      `UPDATE ${table} SET status = $2, rejection_reason = $3, updated_at = now()
       WHERE id = $1
       RETURNING id, name, status, rejection_reason, ${brandKey} AS brand_id`,
      [id, status, reason || null],
    );
    if (!rows.rows[0]) throw new NotFoundException('Product not found');
    const row = rows.rows[0];
    if ((status === 'rejected' || status === 'inactive') && row.brand_id) {
      const blocked = status === 'inactive';
      await this.createSellerNotification({
        scope: kind,
        brandId: row.brand_id,
        type: blocked ? 'product_blocked' : 'product_rejected',
        title: blocked ? `Product blocked: ${row.name}` : `Product rejected: ${row.name}`,
        body: reason,
        productId: row.id,
      });
    }
    return { id: row.id, status: row.status, rejectionReason: row.rejection_reason };
  }

  async createSellerNotification(input: {
    scope: 'wholesale' | 'retail';
    brandId: string;
    type: string;
    title: string;
    body: string;
    productId?: string | null;
  }) {
    const title = String(input.title || '').trim().slice(0, 200);
    const body = String(input.body || '').trim().slice(0, 2000);
    if (!title || !body) throw new BadRequestException('Title and message are required.');
    const rows = await this.db.query(
      `INSERT INTO seller_notifications (id, scope, brand_id, type, title, body, product_id, created_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, now())
       RETURNING id, scope, brand_id, type, title, body, product_id, read_at, created_at`,
      [input.scope, input.brandId, input.type, title, body, input.productId || null],
    );
    return this.mapSellerNotification(rows.rows[0]);
  }

  async messageSellerBrand(kind: 'wholesale' | 'retail', brandId: string, body: { title?: string; message?: string; productId?: string }) {
    const brandTable = kind === 'wholesale' ? 'wholesale_brands' : 'retail_brands';
    const brand = await this.db.query(`SELECT id, display_name FROM ${brandTable} WHERE id = $1`, [brandId]);
    if (!brand.rows[0]) throw new NotFoundException('Brand not found');
    const message = String(body?.message || '').trim();
    if (!message) throw new BadRequestException('Message is required.');
    const title = String(body?.title || 'Message from admin').trim().slice(0, 200) || 'Message from admin';
    return this.createSellerNotification({
      scope: kind,
      brandId,
      type: 'admin_message',
      title,
      body: message,
      productId: body?.productId || null,
    });
  }

  private mapSellerNotification(row: any) {
    return {
      id: row.id,
      scope: row.scope,
      brandId: row.brand_id,
      type: row.type,
      title: row.title,
      body: row.body,
      productId: row.product_id || null,
      readAt: row.read_at || null,
      createdAt: row.created_at,
    };
  }

  async updateOrderStatus(kind: 'wholesale' | 'retail', id: string, status: string, actor: string) {
    const allowed = ['pending', 'accepted', 'preparing', 'shipped', 'delivered', 'returned', 'rejected', 'cancelled'];
    if (!allowed.includes(status)) throw new BadRequestException(`Status must be one of: ${allowed.join(', ')}`);
    const table = kind === 'wholesale' ? 'local_wholesale_orders' : 'local_retail_orders';
    const entry = JSON.stringify([{ status, at: new Date().toISOString(), by: actor }]);
    const rows = await this.db.query(
      `UPDATE ${table} SET status = $2, updated_at = now(),
         status_history = coalesce(status_history, '[]'::jsonb) || $3::jsonb
       WHERE id::text = $1 OR order_number = $1 RETURNING id, status`,
      [id, status, entry],
    );
    if (!rows.rows[0]) throw new NotFoundException('Order not found');
    // Admin cancelling / rejecting the whole order gives every seller's packages back.
    if (kind === 'wholesale' && STOCK_RETURN_STATUSES.includes(status)) {
      await releaseWholesaleOrderStock(this.db, rows.rows[0].id);
    }
    return rows.rows[0];
  }

  private mapUser(row: any) {
    const roles: string[] = [];
    if (row.is_admin === true) roles.push('Admin');
    if (row.wholesale_brand) roles.push('Wholesaler');
    if (row.retail_brand) roles.push('Retailer');
    if (!row.wholesale_brand && !row.retail_brand) roles.push('Customer');
    const email = String(row.email || '');
    return {
      id: row.id,
      hasLogin: row.has_login !== false,
      fullName: row.full_name,
      email,
      phone: row.phone || row.wholesale_phone || row.retail_phone || null,
      city: row.city,
      state: row.state,
      country: row.country || row.wholesale_country || row.retail_country || null,
      addressLine1: row.address_line1,
      addressLine2: row.address_line2,
      postalCode: row.postal_code,
      bio: row.bio,
      gender: row.gender,
      dateOfBirth: row.date_of_birth,
      avatarUrl: rewriteUrl(row.avatar_url),
      isAdmin: row.is_admin === true,
      isSuperAdmin: this.isSuperAdminEmail(email),
      accountStatus: row.account_status || 'approved',
      rejectionReason: row.rejection_reason,
      roles,
      accountType: roles.filter((role) => role !== 'Admin').join(', ') || 'Customer',
      wholesaleBrand: row.wholesale_brand,
      wholesaleStatus: row.wholesale_status,
      retailBrand: row.retail_brand,
      retailStatus: row.retail_status,
      createdAt: row.created_at,
    };
  }

  async listUsers(actor?: { sub?: string; email?: string; isAdmin?: boolean }) {
    const viewer = actor?.sub ? await this.resolveActor(actor) : null;
    const rows = await this.db.query(
      `SELECT
         a.id,
         true AS has_login,
         coalesce(u.full_name, a.full_name) AS full_name,
         a.email,
         a.is_admin,
         coalesce(a.account_status, 'approved') AS account_status,
         a.rejection_reason,
         a.created_at,
         u.phone,
         u.city,
         u.state,
         u.country,
         u.address_line1,
         u.address_line2,
         u.postal_code,
         u.bio,
         u.gender,
         u.date_of_birth,
         u.avatar_url,
         wb.display_name AS wholesale_brand,
         wb.status AS wholesale_status,
         wb.phone AS wholesale_phone,
         wb.country AS wholesale_country,
         rb.display_name AS retail_brand,
         rb.status AS retail_status,
         rb.phone AS retail_phone,
         rb.country AS retail_country
       FROM local_accounts a
       LEFT JOIN LATERAL (
         SELECT * FROM users u
         WHERE lower(u.email) = lower(a.email)
         ORDER BY u.created_at DESC NULLS LAST
         LIMIT 1
       ) u ON true
       LEFT JOIN LATERAL (
         SELECT * FROM wholesale_brands b
         WHERE b.user_id = a.id OR b.user_id = u.id OR lower(b.contact_email) = lower(a.email)
         ORDER BY b.created_at DESC NULLS LAST
         LIMIT 1
       ) wb ON true
       LEFT JOIN LATERAL (
         SELECT * FROM retail_brands b
         WHERE b.user_id = a.id OR b.user_id = u.id OR lower(b.contact_email) = lower(a.email)
         ORDER BY b.created_at DESC NULLS LAST
         LIMIT 1
       ) rb ON true
       ORDER BY a.created_at DESC NULLS LAST`,
    );
    const profiles = await this.db.query(
      `SELECT
         u.id,
         false AS has_login,
         u.full_name,
         u.email,
         false AS is_admin,
         'approved' AS account_status,
         null AS rejection_reason,
         u.created_at,
         u.phone,
         u.city,
         u.state,
         u.country,
         u.address_line1,
         u.address_line2,
         u.postal_code,
         u.bio,
         u.gender,
         u.date_of_birth,
         u.avatar_url,
         wb.display_name AS wholesale_brand,
         wb.status AS wholesale_status,
         wb.phone AS wholesale_phone,
         wb.country AS wholesale_country,
         rb.display_name AS retail_brand,
         rb.status AS retail_status,
         rb.phone AS retail_phone,
         rb.country AS retail_country
       FROM users u
       LEFT JOIN LATERAL (
         SELECT * FROM wholesale_brands b
         WHERE b.user_id = u.id OR lower(b.contact_email) = lower(u.email)
         ORDER BY b.created_at DESC NULLS LAST
         LIMIT 1
       ) wb ON true
       LEFT JOIN LATERAL (
         SELECT * FROM retail_brands b
         WHERE b.user_id = u.id OR lower(b.contact_email) = lower(u.email)
         ORDER BY b.created_at DESC NULLS LAST
         LIMIT 1
       ) rb ON true
       WHERE u.email IS NULL
          OR NOT EXISTS (
            SELECT 1 FROM local_accounts a WHERE lower(a.email) = lower(u.email)
          )
       ORDER BY u.created_at DESC NULLS LAST`,
    );
    const users = [...rows.rows, ...profiles.rows].map((row) => this.mapUser(row));
    return {
      users,
      total: users.length,
      viewer: viewer
        ? { id: viewer.id, email: viewer.email, isSuperAdmin: viewer.isSuperAdmin }
        : null,
    };
  }

  async summary() {
    const { users, total } = await this.listUsers();
    const pendingWholesale = await this.db.query(
      `SELECT count(*)::int AS n FROM wholesale_brands WHERE status = 'pending'`,
    );
    const pendingRetail = await this.db.query(
      `SELECT count(*)::int AS n FROM retail_brands WHERE status = 'pending'`,
    );
    const brandTotals = await this.db.query(`
      SELECT
        (SELECT count(*)::int FROM wholesale_brands) AS ws_brands,
        (SELECT count(*)::int FROM retail_brands) AS rt_brands,
        (SELECT count(*)::int FROM wholesale_brands WHERE status = 'approved') AS ws_approved,
        (SELECT count(*)::int FROM retail_brands WHERE status = 'approved') AS rt_approved
    `);
    const socialTotals = await this.db
      .query(`
      SELECT
        (SELECT count(*)::int FROM social_posts) AS posts,
        (SELECT count(*)::int FROM social_posts WHERE coalesce(status, 'active') IN ('published', 'active')) AS live_posts,
        (SELECT count(*)::int FROM social_products WHERE coalesce(status, 'active') = 'active') AS products,
        (SELECT count(DISTINCT seller_id)::int FROM social_products WHERE seller_id IS NOT NULL) AS sellers
    `)
      .catch(() => ({ rows: [{ posts: 0, live_posts: 0, products: 0, sellers: 0 }] }));
    const pendingWholesaleRows = await this.db.query(
      `SELECT id, display_name, brand_name, contact_email, company_name, created_at
       FROM wholesale_brands WHERE status = 'pending'
       ORDER BY created_at DESC NULLS LAST LIMIT 8`,
    );
    const pendingRetailRows = await this.db.query(
      `SELECT id, display_name, brand_name, contact_email, company_name, created_at
       FROM retail_brands WHERE status = 'pending'
       ORDER BY created_at DESC NULLS LAST LIMIT 8`,
    );
    const draftWholesaleProducts = await this.db.query(
      `SELECT p.id, p.name, p.created_at, b.display_name AS brand_name,
              (SELECT image_url FROM wholesale_product_images i
               WHERE i.product_id = p.id ORDER BY is_primary DESC NULLS LAST, display_order LIMIT 1) AS image_url
       FROM wholesale_products p
       LEFT JOIN wholesale_brands b ON b.id = p.wholesale_brand_id
       WHERE coalesce(p.status, 'draft') = 'draft'
         AND (p.deleted_at IS NULL OR p.deleted_at::text = '')
       ORDER BY p.created_at DESC NULLS LAST LIMIT 8`,
    );
    const draftRetailProducts = await this.db.query(
      `SELECT p.id, p.name, p.created_at, b.display_name AS brand_name,
              (SELECT image_url FROM retail_product_images i
               WHERE i.product_id = p.id ORDER BY is_primary DESC NULLS LAST, display_order LIMIT 1) AS image_url
       FROM retail_products p
       LEFT JOIN retail_brands b ON b.id = p.retail_brand_id
       WHERE coalesce(p.status, 'draft') = 'draft'
         AND (p.deleted_at IS NULL OR p.deleted_at::text = '')
       ORDER BY p.created_at DESC NULLS LAST LIMIT 8`,
    );
    const kpis = await this.db.query(`
      SELECT
        (SELECT count(*)::int FROM wholesale_products WHERE status = 'active') AS ws_products,
        (SELECT count(*)::int FROM retail_products WHERE status = 'active') AS rt_products,
        (SELECT count(*)::int FROM wholesale_products WHERE coalesce(status, 'draft') = 'draft' AND (deleted_at IS NULL OR deleted_at::text = '')) AS ws_drafts,
        (SELECT count(*)::int FROM retail_products WHERE coalesce(status, 'draft') = 'draft' AND (deleted_at IS NULL OR deleted_at::text = '')) AS rt_drafts,
        (SELECT count(*)::int FROM local_wholesale_orders) AS ws_orders,
        (SELECT count(*)::int FROM local_retail_orders) AS rt_orders,
        (SELECT count(*)::int FROM local_wholesale_orders WHERE coalesce(status, 'pending') = 'pending') AS ws_pending_orders,
        (SELECT count(*)::int FROM local_retail_orders WHERE coalesce(status, 'pending') = 'pending') AS rt_pending_orders,
        (SELECT coalesce(sum(total_amount), 0)::float FROM local_wholesale_orders WHERE coalesce(status, '') NOT IN ('cancelled', 'rejected', 'returned')) AS ws_sales,
        (SELECT coalesce(sum(total_amount), 0)::float FROM local_retail_orders WHERE coalesce(status, '') NOT IN ('cancelled', 'rejected', 'returned')) AS rt_sales
    `);
    const k = kpis.rows[0] || {};
    const pendingUserList = users
      .filter((user) => user.accountStatus === 'pending')
      .slice(0, 8)
      .map((user) => ({
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        createdAt: user.createdAt,
      }));
    const mapBrandNote = (row: any, scope: 'wholesale' | 'retail') => ({
      id: row.id,
      scope,
      displayName: row.display_name || row.brand_name || 'Brand',
      brandName: row.brand_name,
      contactEmail: row.contact_email,
      companyName: row.company_name,
      createdAt: row.created_at,
    });
    const mapProductNote = (row: any, scope: 'wholesale' | 'retail') => ({
      id: row.id,
      scope,
      name: row.name || 'Product',
      brandName: row.brand_name || null,
      imageUrl: rewriteUrl(row.image_url),
      createdAt: row.created_at,
    });
    const draftProductCount = num(k.ws_drafts) + num(k.rt_drafts);
    const pendingImportsCount = await this.db.query(
      `SELECT scope, count(*)::int AS n FROM product_import_jobs
       WHERE status IN ('pending', 'mapping', 'ready')
       GROUP BY scope`,
    ).catch(() => ({ rows: [] as any[] }));
    const pendingWsImports = pendingImportsCount.rows.find((r) => r.scope === 'wholesale')?.n || 0;
    const pendingRtImports = pendingImportsCount.rows.find((r) => r.scope === 'retail')?.n || 0;
    const pendingImportRows = await this.db.query(
      `SELECT j.id, j.scope, j.source, j.status, j.original_filename, j.api_base_url, j.row_count, j.created_at,
              COALESCE(wb.display_name, rb.display_name, wb.brand_name, rb.brand_name) AS brand_name
       FROM product_import_jobs j
       LEFT JOIN wholesale_brands wb ON wb.id = j.brand_id AND j.scope = 'wholesale'
       LEFT JOIN retail_brands rb ON rb.id = j.brand_id AND j.scope = 'retail'
       WHERE j.status IN ('pending', 'mapping', 'ready')
       ORDER BY j.created_at DESC NULLS LAST LIMIT 10`,
    ).catch(() => ({ rows: [] as any[] }));
    return {
      wholesaleProducts: num(k.ws_products),
      retailProducts: num(k.rt_products),
      draftProducts: draftProductCount,
      pendingDraftProducts: draftProductCount,
      wholesaleOrders: num(k.ws_orders),
      retailOrders: num(k.rt_orders),
      pendingOrders: num(k.ws_pending_orders) + num(k.rt_pending_orders),
      wholesaleSales: num(k.ws_sales),
      retailSales: num(k.rt_sales),
      registeredUsers: total,
      pendingUsers: users.filter((user) => user.accountStatus === 'pending').length,
      wholesalers: users.filter((user) => user.roles.includes('Wholesaler')).length,
      retailers: users.filter((user) => user.roles.includes('Retailer')).length,
      customers: users.filter((user) => user.roles.includes('Customer')).length,
      pendingWholesaleBrands: pendingWholesale.rows[0]?.n || 0,
      pendingRetailBrands: pendingRetail.rows[0]?.n || 0,
      wholesaleBrands: num(brandTotals.rows[0]?.ws_brands),
      retailBrands: num(brandTotals.rows[0]?.rt_brands),
      approvedWholesaleBrands: num(brandTotals.rows[0]?.ws_approved),
      approvedRetailBrands: num(brandTotals.rows[0]?.rt_approved),
      socialPosts: num(socialTotals.rows[0]?.posts),
      socialLivePosts: num(socialTotals.rows[0]?.live_posts),
      socialProducts: num(socialTotals.rows[0]?.products),
      socialSellers: num(socialTotals.rows[0]?.sellers),
      pendingImportJobs: pendingWsImports + pendingRtImports,
      pendingWholesaleImports: pendingWsImports,
      pendingRetailImports: pendingRtImports,
      ...(await this.moderationCounts()),
      recentUsers: users.slice(0, 8),
      notifications: {
        pendingUsers: pendingUserList,
        pendingBrands: [
          ...pendingWholesaleRows.rows.map((row) => mapBrandNote(row, 'wholesale')),
          ...pendingRetailRows.rows.map((row) => mapBrandNote(row, 'retail')),
        ]
          .sort((a, b) => {
            const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return tb - ta;
          })
          .slice(0, 10),
        newProducts: [
          ...draftWholesaleProducts.rows.map((row) => mapProductNote(row, 'wholesale')),
          ...draftRetailProducts.rows.map((row) => mapProductNote(row, 'retail')),
        ]
          .sort((a, b) => {
            const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return tb - ta;
          })
          .slice(0, 10),
        pendingImports: pendingImportRows.rows.map((row) => ({
          id: row.id,
          scope: row.scope,
          source: row.source,
          status: row.status,
          brandName: row.brand_name || null,
          label: row.original_filename || row.api_base_url || 'Import',
          rowCount: num(row.row_count),
          createdAt: row.created_at,
        })),
      },
    };
  }

  private async getMappedUser(accountId: string, actor?: { sub?: string; email?: string; isAdmin?: boolean }) {
    const listed = await this.listUsers(actor);
    const user = listed.users.find((item) => item.id === accountId);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async setUserAdmin(
    actor: { sub?: string; email?: string; isAdmin?: boolean },
    accountId: string,
    isAdmin: boolean,
  ) {
    const viewer = await this.resolveActor(actor);
    if (!viewer.isSuperAdmin) {
      throw new ForbiddenException('Only a super admin can grant or remove admin access.');
    }
    if (viewer.id === accountId && !isAdmin) {
      throw new BadRequestException('You cannot remove your own admin access.');
    }
    const target = await this.db.query(`SELECT id, email, is_admin FROM local_accounts WHERE id = $1`, [
      accountId,
    ]);
    if (!target.rows[0]) throw new NotFoundException('User not found');
    if (!isAdmin && this.isSuperAdminEmail(target.rows[0].email)) {
      throw new BadRequestException('Configured super admin accounts cannot be demoted.');
    }
    if (!isAdmin) {
      const remaining = await this.db.query(
        `SELECT count(*)::int AS n FROM local_accounts WHERE is_admin = true AND id <> $1`,
        [accountId],
      );
      if ((remaining.rows[0]?.n || 0) < 1) {
        throw new BadRequestException('At least one admin account must remain.');
      }
    }
    const rows = await this.db.query(
      isAdmin
        ? `UPDATE local_accounts SET is_admin = true, account_status = 'approved', rejection_reason = NULL WHERE id = $1 RETURNING id`
        : `UPDATE local_accounts SET is_admin = false WHERE id = $1 RETURNING id`,
      [accountId],
    );
    if (!rows.rows[0]) throw new NotFoundException('User not found');
    return this.getMappedUser(accountId, actor);
  }

  async setUserStatus(
    actor: { sub?: string; email?: string; isAdmin?: boolean },
    accountId: string,
    status: string,
    rejectionReason?: string,
  ) {
    if (!['approved', 'rejected', 'pending', 'blocked'].includes(status)) {
      throw new BadRequestException('Status must be approved, rejected, pending, or blocked.');
    }
    const viewer = await this.resolveActor(actor);
    if (viewer.id === accountId && status !== 'approved') {
      throw new BadRequestException('You cannot change your own account status this way.');
    }
    const current = await this.db.query(
      `SELECT id, email, is_admin FROM local_accounts WHERE id = $1`,
      [accountId],
    );
    if (!current.rows[0]) throw new NotFoundException('User not found');
    const targetIsAdmin = current.rows[0].is_admin === true;
    const targetIsSuper = this.isSuperAdminEmail(current.rows[0].email);

    if (targetIsSuper && status !== 'approved') {
      throw new BadRequestException('Configured super admin accounts cannot be blocked or rejected.');
    }
    if (targetIsAdmin && status !== 'approved' && !viewer.isSuperAdmin) {
      throw new ForbiddenException('Only a super admin can block or reject another admin.');
    }
    if (targetIsAdmin && (status === 'rejected' || status === 'pending')) {
      throw new BadRequestException('Block the admin or remove admin access first.');
    }

    const reason =
      status === 'rejected' || status === 'blocked'
        ? String(rejectionReason || '').trim().slice(0, 500) || null
        : null;

    const rows = await this.db.query(
      `UPDATE local_accounts
       SET account_status = $2, rejection_reason = $3
       WHERE id = $1
       RETURNING id`,
      [accountId, status, reason],
    );
    if (!rows.rows[0]) throw new NotFoundException('User not found');
    if (status !== 'approved') {
      await this.db.query(`DELETE FROM refresh_tokens WHERE account_id = $1`, [accountId]);
    }
    return this.getMappedUser(accountId, actor);
  }

  async deleteUser(actor: { sub?: string; email?: string; isAdmin?: boolean }, accountId: string) {
    const viewer = await this.resolveActor(actor);
    if (viewer.id === accountId) {
      throw new BadRequestException('You cannot delete your own account.');
    }

    const account = await this.db.query(
      `SELECT id, email, is_admin FROM local_accounts WHERE id = $1`,
      [accountId],
    );
    if (account.rows[0]) {
      if (this.isSuperAdminEmail(account.rows[0].email)) {
        throw new BadRequestException('Configured super admin accounts cannot be deleted.');
      }
      if (account.rows[0].is_admin === true && !viewer.isSuperAdmin) {
        throw new ForbiddenException('Only a super admin can delete another admin.');
      }
      if (account.rows[0].is_admin === true) {
        const remaining = await this.db.query(
          `SELECT count(*)::int AS n FROM local_accounts WHERE is_admin = true AND id <> $1`,
          [accountId],
        );
        if ((remaining.rows[0]?.n || 0) < 1) {
          throw new BadRequestException('At least one admin account must remain.');
        }
      }
      await this.db.query(`DELETE FROM refresh_tokens WHERE account_id = $1`, [accountId]);
      await this.db.query(`DELETE FROM local_accounts WHERE id = $1`, [accountId]);
      return { deleted: true, id: accountId };
    }

    // Profile-only row in users (no login)
    const profile = await this.db.query(`SELECT id FROM users WHERE id = $1`, [accountId]);
    if (!profile.rows[0]) throw new NotFoundException('User not found');
    await this.db.query(`DELETE FROM users WHERE id = $1`, [accountId]);
    return { deleted: true, id: accountId };
  }

  async listPosts() {
    const rows = await this.db.query(
      `SELECT * FROM social_posts ORDER BY created_at DESC NULLS LAST LIMIT 100`,
    );
    return {
      posts: rows.rows.map((row) => ({
        id: row.id,
        caption: row.caption || row.content || row.title || row.body || '',
        userId: row.user_id,
        createdAt: row.created_at,
        status: row.status || 'active',
      })),
      total: rows.rows.length,
    };
  }

  /** Open work in the moderation queues (sidebar badges). Missing tables count as zero. */
  private async moderationCounts() {
    const n = async (sql: string) => {
      try {
        return num((await this.db.query(sql)).rows[0]?.n);
      } catch {
        return 0;
      }
    };
    return {
      reportedQuestions: await n(
        `SELECT count(DISTINCT q.id)::int AS n FROM social_questions q JOIN social_question_reports r ON r.question_id = q.id WHERE coalesce(q.hidden_by, '') <> 'moderator'`,
      ),
      openSwapDisputes: await n(`SELECT count(*)::int AS n FROM social_swap_disputes WHERE status IN ('open','escalated')`),
      disputedLessons: await n(`SELECT count(*)::int AS n FROM social_lesson_requests WHERE status = 'disputed'`),
      pendingRetailExchanges: await n(`SELECT count(*)::int AS n FROM retail_exchanges WHERE status IN ('pending','approved','in_transit')`),
    };
  }

  /* ---------------- Social: reported questions ---------------- */

  async listReportedQuestions(filter = 'reported') {
    const where =
      filter === 'hidden'
        ? `q.hidden = true`
        : filter === 'all'
          ? `(q.hidden = true OR EXISTS (SELECT 1 FROM social_question_reports r WHERE r.question_id = q.id))`
          : `EXISTS (SELECT 1 FROM social_question_reports r WHERE r.question_id = q.id) AND coalesce(q.hidden_by, '') <> 'moderator'`;
    const rows = await this.db.query(
      `SELECT q.*, p.title AS product_title, p.seller_id,
              (SELECT count(*)::int FROM social_question_reports r WHERE r.question_id = q.id) AS reports,
              (SELECT array_agg(DISTINCT r.reason) FILTER (WHERE r.reason IS NOT NULL) FROM social_question_reports r WHERE r.question_id = q.id) AS reasons,
              asker.username AS asker_username, seller.username AS seller_username
         FROM social_questions q
         JOIN social_products p ON p.id = q.product_id
         LEFT JOIN social_profiles asker ON asker.id = q.asker_id
         LEFT JOIN social_profiles seller ON seller.id = p.seller_id
        WHERE ${where}
        ORDER BY reports DESC, q.created_at DESC LIMIT 200`,
    );
    const pending = (
      await this.db.query(
        `SELECT count(DISTINCT q.id)::int AS n FROM social_questions q JOIN social_question_reports r ON r.question_id = q.id
          WHERE coalesce(q.hidden_by, '') <> 'moderator'`,
      )
    ).rows[0].n;
    return {
      pending,
      questions: rows.rows.map((q) => ({
        id: q.id,
        product_id: q.product_id,
        product_title: q.product_title,
        body: q.body,
        answer: q.answer,
        hidden: q.hidden,
        hidden_by: q.hidden_by,
        reports: q.reports,
        reasons: q.reasons || [],
        asker: q.asker_username,
        seller: q.seller_username,
        created_at: q.created_at,
      })),
    };
  }

  /** hide: keep it hidden for good · restore: show again and clear reports · dismiss: keep it, clear reports · delete */
  async moderateQuestion(id: string, action: string) {
    const q = (await this.db.query(`SELECT id FROM social_questions WHERE id::text = $1`, [id])).rows[0];
    if (!q) throw new NotFoundException('Question not found');
    if (action === 'hide') {
      await this.db.query(`UPDATE social_questions SET hidden = true, hidden_by = 'moderator' WHERE id = $1`, [q.id]);
    } else if (action === 'restore' || action === 'dismiss') {
      await this.db.query(`UPDATE social_questions SET hidden = false, hidden_by = NULL WHERE id = $1`, [q.id]);
      await this.db.query(`DELETE FROM social_question_reports WHERE question_id = $1`, [q.id]);
    } else if (action === 'delete') {
      await this.db.query(`DELETE FROM social_question_reports WHERE question_id = $1`, [q.id]);
      await this.db.query(`DELETE FROM social_questions WHERE id = $1`, [q.id]);
    } else {
      throw new BadRequestException('Action must be hide, restore, dismiss or delete.');
    }
    return { id: q.id, action };
  }

  /* ---------------- Retail: store-to-store exchanges ---------------- */

  async listRetailExchanges(query: Record<string, string>) {
    const params: unknown[] = [];
    const where: string[] = [];
    if (query.status && query.status !== 'all') {
      params.push(query.status);
      where.push(`e.status = $${params.length}`);
    }
    if (query.search) {
      params.push(`%${query.search}%`);
      where.push(`(e.exchange_code ILIKE $${params.length} OR bi.brand_name ILIKE $${params.length} OR br.brand_name ILIKE $${params.length})`);
    }
    const rows = await this.db.query(
      `SELECT e.*, coalesce(bi.display_name, bi.brand_name) AS initiator_name, coalesce(br.display_name, br.brand_name) AS receiver_name,
              (SELECT count(*)::int FROM retail_exchange_items i WHERE i.exchange_id = e.id) AS item_count
         FROM retail_exchanges e
         LEFT JOIN retail_brands bi ON bi.id = e.initiator_brand_id
         LEFT JOIN retail_brands br ON br.id = e.receiver_brand_id
         ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
        ORDER BY e.updated_at DESC LIMIT 200`,
      params,
    );
    const counts = await this.db.query(`SELECT status, count(*)::int AS n FROM retail_exchanges GROUP BY status`);
    return {
      exchanges: rows.rows.map((e) => ({
        id: e.id,
        code: e.exchange_code,
        status: e.status,
        initiator: e.initiator_name,
        receiver: e.receiver_name,
        initiator_total: num(e.initiator_total),
        receiver_total: num(e.receiver_total),
        price_difference: num(e.price_difference),
        offer_all_products: e.offer_all_products,
        initiator_delivery_status: e.initiator_delivery_status,
        receiver_delivery_status: e.receiver_delivery_status,
        initiator_tracking_number: e.initiator_tracking_number,
        receiver_tracking_number: e.receiver_tracking_number,
        item_count: e.item_count,
        status_reason: e.status_reason,
        created_at: e.created_at,
        updated_at: e.updated_at,
      })),
      statusCounts: Object.fromEntries(counts.rows.map((c) => [c.status, c.n])),
    };
  }

  async getRetailExchange(id: string) {
    const e = (
      await this.db.query(
        `SELECT e.*, coalesce(bi.display_name, bi.brand_name) AS initiator_name, coalesce(br.display_name, br.brand_name) AS receiver_name
           FROM retail_exchanges e
           LEFT JOIN retail_brands bi ON bi.id = e.initiator_brand_id
           LEFT JOIN retail_brands br ON br.id = e.receiver_brand_id
          WHERE e.id::text = $1`,
        [id],
      )
    ).rows[0];
    if (!e) throw new NotFoundException('Exchange not found');
    const items = await this.db.query(`SELECT * FROM retail_exchange_items WHERE exchange_id = $1 ORDER BY side, created_at`, [e.id]);
    return {
      ...e,
      items: items.rows.map((i) => ({ ...i, unit_price: num(i.unit_price), total_price: num(i.total_price), image: rewriteUrl(i.product_image_url) })),
    };
  }

  async listRfqs(query: Record<string, string>) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const params: unknown[] = [];
    const where: string[] = [];
    if (query.status && query.status !== 'all') {
      params.push(query.status);
      where.push(`status = $${params.length}`);
    }
    if (query.search) {
      params.push(`%${query.search}%`);
      where.push(
        `(product ILIKE $${params.length} OR company ILIKE $${params.length} OR reference ILIKE $${params.length} OR coalesce(contact, '') ILIKE $${params.length} OR coalesce(contact_name, '') ILIKE $${params.length} OR coalesce(category, '') ILIKE $${params.length})`,
      );
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = await this.db.query(`SELECT count(*)::int AS n FROM wholesale_rfqs ${whereSql}`, params);
    const rows = await this.db.query(
      `SELECT r.*, (SELECT count(*)::int FROM wholesale_rfq_recipients rec WHERE rec.rfq_id = r.id) AS forwarded_count
       FROM wholesale_rfqs r ${whereSql} ORDER BY r.created_at DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      params,
    );
    const counts = await this.db.query(`SELECT status, count(*)::int AS n FROM wholesale_rfqs GROUP BY 1`);
    const totalN = total.rows[0]?.n || 0;
    return {
      rfqs: rows.rows.map((r) => ({ ...r, quantity: Number(r.quantity), target_price: r.target_price == null ? null : Number(r.target_price) })),
      statusCounts: Object.fromEntries(counts.rows.map((r) => [r.status, r.n])),
      total: totalN,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(totalN / limit)),
    };
  }

  async suggestRfqs(q: string) {
    const needle = String(q || '').trim();
    if (needle.length < 1) return { suggestions: [] as Array<{ label: string; value: string; hint?: string; type: string }> };
    const like = `%${needle}%`;
    const rows = await this.db.query(
      `SELECT product, company, reference
       FROM wholesale_rfqs
       WHERE product ILIKE $1 OR company ILIKE $1 OR reference ILIKE $1 OR coalesce(contact, '') ILIKE $1 OR coalesce(contact_name, '') ILIKE $1
       ORDER BY created_at DESC
       LIMIT 10`,
      [like],
    );
    const seen = new Set<string>();
    const suggestions: Array<{ label: string; value: string; hint?: string; type: string }> = [];
    for (const row of rows.rows) {
      for (const [value, hint, type] of [
        [row.product, 'Product', 'product'],
        [row.company, 'Company', 'company'],
        [row.reference, 'RFQ #', 'reference'],
      ] as const) {
        const v = String(value || '').trim();
        if (!v || seen.has(`${type}:${v.toLowerCase()}`)) continue;
        seen.add(`${type}:${v.toLowerCase()}`);
        suggestions.push({ label: v, value: v, hint, type });
        if (suggestions.length >= 10) break;
      }
      if (suggestions.length >= 10) break;
    }
    return { suggestions };
  }

  async updateRfqStatus(id: string, status: string) {
    if (!['open', 'quoted', 'closed'].includes(status)) throw new BadRequestException('Status must be open, quoted or closed.');
    const rows = await this.db.query(`UPDATE wholesale_rfqs SET status=$2, updated_at=now() WHERE id::text=$1 RETURNING *`, [id, status]);
    if (!rows.rows[0]) throw new NotFoundException('Request not found');
    return rows.rows[0];
  }

  /**
   * Send an RFQ to every approved wholesale seller with active products in the chosen
   * categories / subcategories (slugs). Sellers see it under RFQs in their panel.
   */
  async forwardRfq(id: string, categorySlugs: string[]) {
    const slugs = Array.from(new Set((categorySlugs || []).map((s) => String(s || '').trim()).filter(Boolean))).slice(0, 30);
    if (!slugs.length) throw new BadRequestException('Pick at least one category to forward to.');
    const found = await this.db.query(`SELECT * FROM wholesale_rfqs WHERE id::text = $1`, [id]);
    const rfq = found.rows[0];
    if (!rfq) throw new NotFoundException('Request not found');

    const brands = await this.db.query(
      `SELECT DISTINCT p.wholesale_brand_id AS brand_id
       FROM wholesale_products p
       INNER JOIN wholesale_brands b ON b.id = p.wholesale_brand_id AND b.status = 'approved'
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN subcategories s ON s.id = p.subcategory_id
       WHERE p.status = 'active'
         AND (p.deleted_at IS NULL OR p.deleted_at::text = '')
         AND p.wholesale_brand_id IS NOT NULL
         AND (c.slug = ANY($1::text[]) OR s.slug = ANY($1::text[]))
       LIMIT 500`,
      [slugs],
    );

    const title = `New RFQ ${rfq.reference}: ${rfq.product}`.slice(0, 200);
    const body = [
      `A buyer requested a quote for “${rfq.product}”.`,
      `Qty: ${num(rfq.quantity)} ${rfq.unit || 'pieces'}`,
      rfq.city ? `City: ${rfq.city}` : null,
      `Company: ${rfq.company}`,
      `Contact: ${rfq.contact}`,
      '',
      String(rfq.description || '').slice(0, 800),
      '',
      'Open RFQ requests in your seller panel to review and respond.',
    ]
      .filter((line) => line !== null)
      .join('\n')
      .slice(0, 2000);

    let added = 0;
    for (const row of brands.rows) {
      const inserted = await this.db.query(
        `INSERT INTO wholesale_rfq_recipients (rfq_id, brand_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING brand_id`,
        [rfq.id, row.brand_id],
      );
      // Already forwarded to this seller — don't notify twice.
      if (!inserted.rows[0]) continue;
      await this.db.query(
        `INSERT INTO seller_notifications (scope, brand_id, type, title, body, created_at)
         VALUES ('wholesale', $1, 'rfq', $2, $3, now())`,
        [row.brand_id, title, body],
      );
      added += 1;
    }

    const prev: string[] = Array.isArray(rfq.forwarded_categories) ? rfq.forwarded_categories : [];
    const merged = Array.from(new Set([...prev, ...slugs]));
    await this.db.query(
      `UPDATE wholesale_rfqs SET forwarded_categories = $2, forwarded_at = now(), updated_at = now() WHERE id = $1`,
      [rfq.id, JSON.stringify(merged)],
    );
    const total = await this.db.query(`SELECT count(*)::int AS n FROM wholesale_rfq_recipients WHERE rfq_id = $1`, [rfq.id]);
    return { forwardedTo: added, forwardedCount: total.rows[0]?.n || 0, forwardedCategories: merged };
  }

  // ── Product import jobs (bulk file + API pull) ──────────────────────────

  private mapImportJobAdmin(row: any, brandName?: string | null) {
    return {
      id: row.id,
      scope: row.scope,
      brandId: row.brand_id,
      brandName: brandName || null,
      sellerUserId: row.seller_user_id,
      source: row.source,
      status: row.status,
      originalFilename: row.original_filename,
      fileUrl: rewriteUrl(row.file_url),
      detectedHeaders: row.detected_headers || [],
      columnMap: row.column_map || {},
      apiBaseUrl: row.api_base_url || null,
      apiKeyMasked: row.api_key_encrypted ? maskApiKey('xxxx') : null,
      rowCount: num(row.row_count),
      errorSummary: row.error_summary || null,
      adminNotes: row.admin_notes || null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      templateColumns: templateColumns(row.scope === 'retail' ? 'retail' : 'wholesale'),
    };
  }

  async listImportJobs(scope: 'wholesale' | 'retail', query: Record<string, string> = {}) {
    const tab = String(query.tab || 'files');
    const params: any[] = [scope];
    let sql = `
      SELECT j.*, COALESCE(wb.display_name, rb.display_name, wb.brand_name, rb.brand_name) AS brand_name
      FROM product_import_jobs j
      LEFT JOIN wholesale_brands wb ON wb.id = j.brand_id AND j.scope = 'wholesale'
      LEFT JOIN retail_brands rb ON rb.id = j.brand_id AND j.scope = 'retail'
      WHERE j.scope = $1`;
    if (tab === 'api') {
      sql += ` AND j.source = 'api_pull'`;
    } else {
      sql += ` AND j.source IN ('csv', 'xlsx')`;
    }
    if (query.status) {
      params.push(query.status);
      sql += ` AND j.status = $${params.length}`;
    }
    sql += ` ORDER BY j.created_at DESC NULLS LAST LIMIT 100`;
    const rows = await this.db.query(sql, params);
    return {
      jobs: rows.rows.map((r) => this.mapImportJobAdmin(r, r.brand_name)),
      tab,
      scope,
    };
  }

  async getImportJob(id: string) {
    const job = await this.db.query(
      `SELECT j.*, COALESCE(wb.display_name, rb.display_name, wb.brand_name, rb.brand_name) AS brand_name
       FROM product_import_jobs j
       LEFT JOIN wholesale_brands wb ON wb.id = j.brand_id AND j.scope = 'wholesale'
       LEFT JOIN retail_brands rb ON rb.id = j.brand_id AND j.scope = 'retail'
       WHERE j.id::text = $1`,
      [id],
    );
    if (!job.rows[0]) throw new NotFoundException('Import job not found');
    const rows = await this.db.query(
      `SELECT * FROM product_import_rows WHERE job_id = $1 ORDER BY row_index ASC LIMIT 500`,
      [job.rows[0].id],
    );
    return {
      job: this.mapImportJobAdmin(job.rows[0], job.rows[0].brand_name),
      rows: rows.rows.map((r) => ({
        id: r.id,
        rowIndex: r.row_index,
        raw: r.raw || {},
        normalized: r.normalized || {},
        status: r.status,
        publishedProductId: r.published_product_id,
      })),
    };
  }

  async updateImportColumnMap(id: string, body: { columnMap?: Record<string, string>; adminNotes?: string }) {
    const job = await this.db.query(`SELECT * FROM product_import_jobs WHERE id::text = $1`, [id]);
    if (!job.rows[0]) throw new NotFoundException('Import job not found');
    const columnMap = body.columnMap && typeof body.columnMap === 'object' ? body.columnMap : job.rows[0].column_map || {};
    const rows = await this.db.query(`SELECT id, raw FROM product_import_rows WHERE job_id = $1`, [job.rows[0].id]);
    for (const r of rows.rows) {
      const normalized = applyColumnMap(r.raw || {}, columnMap);
      await this.db.query(
        `UPDATE product_import_rows SET normalized=$2::jsonb, updated_at=now() WHERE id=$1`,
        [r.id, JSON.stringify(normalized)],
      );
    }
    const status = columnMap.name ? 'ready' : job.rows[0].status;
    await this.db.query(
      `UPDATE product_import_jobs SET column_map=$2::jsonb, admin_notes=COALESCE($3, admin_notes), status=$4, updated_at=now() WHERE id=$1`,
      [job.rows[0].id, JSON.stringify(columnMap), body.adminNotes ?? null, status],
    );
    return this.getImportJob(job.rows[0].id);
  }

  private async uniqueSlug(table: string, slug: string) {
    const base = String(slug || 'product')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'product';
    const taken = await this.db.query(`SELECT 1 FROM ${table} WHERE slug = $1`, [base]);
    return taken.rows[0] ? `${base}-${Date.now()}` : base;
  }

  private async resolveCategoryIds(categorySlug?: string, subcategorySlug?: string) {
    let categoryId: string | null = null;
    let subcategoryId: string | null = null;
    if (categorySlug) {
      const c = await this.db.query(`SELECT id FROM categories WHERE slug = $1 OR lower(name) = lower($1) LIMIT 1`, [
        String(categorySlug).trim(),
      ]);
      categoryId = c.rows[0]?.id || null;
    }
    if (subcategorySlug) {
      const s = await this.db.query(
        `SELECT id, category_id FROM subcategories WHERE slug = $1 OR lower(name) = lower($1) LIMIT 1`,
        [String(subcategorySlug).trim()],
      );
      if (s.rows[0]) {
        subcategoryId = s.rows[0].id;
        if (!categoryId) categoryId = s.rows[0].category_id;
      }
    }
    return { categoryId, subcategoryId };
  }

  async approveImportRows(jobId: string, body: { rowIds?: string[]; allPending?: boolean }) {
    const detail = await this.getImportJob(jobId);
    const job = detail.job;
    const selected = detail.rows.filter((r) => {
      if (r.status === 'published') return false;
      if (body.allPending) return r.status === 'pending' || r.status === 'approved';
      return Array.isArray(body.rowIds) && body.rowIds.includes(r.id);
    });
    if (!selected.length) throw new BadRequestException('No rows selected to publish');

    let created = 0;
    for (const row of selected) {
      const n = row.normalized || {};
      const name = String(n.name || '').trim();
      const price = num(n.unit_price);
      if (!name || price <= 0) continue;
      const { categoryId, subcategoryId } = await this.resolveCategoryIds(n.category_slug, n.subcategory_slug);
      const stock = Math.max(0, Math.floor(num(n.stock)));
      const moq = Math.max(1, Math.floor(num(n.moq, 1)));
      const sku = n.sku ? String(n.sku) : null;
      const description = n.description ? String(n.description) : null;
      const shortDescription = n.short_description ? String(n.short_description) : description;
      const imageUrl = n.image_url ? String(n.image_url) : null;
      const otherImages = splitMulti(n.other_image_urls);
      const colors = splitMulti(n.colors).map(parseColorToken);
      const sizes = splitMulti(String(n.sizes || '').replace(/,/g, '|'));
      const condition = n.condition ? String(n.condition) : 'new';
      const salePct = n.sale_percentage != null && n.sale_percentage !== '' ? num(n.sale_percentage) : null;
      const vatRate = n.vat_rate != null && n.vat_rate !== '' ? num(n.vat_rate) : null;
      const barcode = n.barcode ? String(n.barcode) : null;
      const modelCode = n.model_code ? String(n.model_code) : null;
      const shippingInfo = n.shipping_info ? String(n.shipping_info) : null;
      const isShippingFree = String(n.is_shipping_free || '').toLowerCase() === 'true';
      const shippingCost = n.shipping_cost != null && n.shipping_cost !== '' ? num(n.shipping_cost) : null;
      const deliveryDays =
        n.estimated_delivery_days != null && n.estimated_delivery_days !== ''
          ? Math.floor(num(n.estimated_delivery_days))
          : null;
      const metaTitle = n.meta_title ? String(n.meta_title) : null;
      const metaDescription = n.meta_description ? String(n.meta_description) : null;
      const metaKeywords = n.meta_keywords ? String(n.meta_keywords) : null;

      let productId: string | null = null;
      if (job.scope === 'wholesale') {
        const slug = await this.uniqueSlug('wholesale_products', name);
        const retailPrice =
          n.retail_price != null && n.retail_price !== '' ? num(n.retail_price) : null;
        const ins = await this.db.query(
          `INSERT INTO wholesale_products (
             id, wholesale_brand_id, category_id, subcategory_id, name, slug, sku, description, short_description,
             wholesale_price, sale_percentage, retail_price, barcode, vat_rate, model_code,
             min_order_quantity, stock_quantity, track_inventory, status, condition,
             shipping_info, is_shipping_free, shipping_cost, estimated_delivery_days,
             meta_title, meta_description, meta_keywords, created_at, updated_at
           ) VALUES (
             gen_random_uuid(), $1,$2,$3,$4,$5,$6,$7,$8,
             $9,$10,$11,$12,$13,$14,
             $15,$16,true,'draft',$17,
             $18,$19,$20,$21,
             $22,$23,$24, now(), now()
           )
           RETURNING id`,
          [
            job.brandId,
            categoryId,
            subcategoryId,
            name,
            slug,
            sku,
            description,
            shortDescription,
            price,
            salePct,
            retailPrice,
            barcode,
            vatRate,
            modelCode,
            moq,
            stock,
            condition,
            shippingInfo,
            isShippingFree,
            shippingCost,
            deliveryDays,
            metaTitle,
            metaDescription,
            metaKeywords,
          ],
        );
        productId = ins.rows[0].id;
        const packQty = Math.floor(num(n.pack_quantity));
        const packPrice = num(n.pack_price);
        if (packQty > 0) {
          const variants =
            colors.length || sizes.length
              ? colors.flatMap((c) =>
                  (sizes.length ? sizes : ['']).map((size) => ({
                    color: c.name,
                    colorValue: c.value,
                    size,
                    stock: 0,
                    fixedQuantity: 0,
                  })),
                )
              : [];
          await this.db.query(
            `INSERT INTO wholesale_product_pack_sizes
              (id, product_id, label, quantity, pack_price, unit_price, is_available, display_order,
               has_fixed_quantities, allow_buyer_mix, variants, created_at, updated_at)
             VALUES (gen_random_uuid(), $1,$2,$3,$4,$5,true,0,false,true,$6::jsonb, now(), now())`,
            [
              productId,
              `${packQty} pieces`,
              packQty,
              packPrice > 0 ? packPrice : price * packQty,
              packPrice > 0 ? packPrice / packQty : price,
              JSON.stringify(variants),
            ],
          ).catch(() => null);
        }
      } else {
        const slug = await this.uniqueSlug('retail_products', name);
        const compareAt =
          n.compare_at_price != null && n.compare_at_price !== '' ? num(n.compare_at_price) : null;
        const ins = await this.db.query(
          `INSERT INTO retail_products (
             id, retail_brand_id, name, slug, sku, description, short_description, retail_price, compare_at_price,
             stock_quantity, track_inventory, status, category_id, subcategory_id, sale_percentage, created_at, updated_at
           ) VALUES (gen_random_uuid(), $1,$2,$3,$4,$5,$6,$7,$8,$9,true,'draft',$10,$11,$12, now(), now())
           RETURNING id`,
          [
            job.brandId,
            name,
            slug,
            sku,
            description,
            shortDescription,
            price,
            compareAt,
            stock,
            categoryId,
            subcategoryId,
            salePct,
          ],
        );
        productId = ins.rows[0].id;
      }

      if (productId) {
        const imgTable = job.scope === 'wholesale' ? 'wholesale_product_images' : 'retail_product_images';
        const allImages = [
          ...(imageUrl ? [imageUrl] : []),
          ...otherImages.filter((u) => u && u !== imageUrl),
        ];
        for (let i = 0; i < allImages.length; i++) {
          const colorMeta = colors[i] || colors[0];
          await this.db.query(
            `INSERT INTO ${imgTable}
              (id, product_id, image_url, display_order, is_primary, color_name, color_value, created_at)
             VALUES (gen_random_uuid(), $1,$2,$3,$4,$5,$6, now())`,
            [
              productId,
              allImages[i],
              i,
              i === 0,
              colorMeta?.name || null,
              colorMeta?.value || null,
            ],
          ).catch(() => null);
        }
      }

      if (productId) {
        await this.db.query(
          `UPDATE product_import_rows SET status='published', published_product_id=$2, updated_at=now() WHERE id=$1`,
          [row.id, productId],
        );
        created += 1;
      }
    }

    const remaining = await this.db.query(
      `SELECT count(*)::int AS n FROM product_import_rows WHERE job_id=$1 AND status <> 'published'`,
      [job.id],
    );
    const newStatus = remaining.rows[0]?.n === 0 ? 'published' : 'ready';
    await this.db.query(`UPDATE product_import_jobs SET status=$2, updated_at=now() WHERE id=$1`, [job.id, newStatus]);

    await this.createSellerNotification({
      scope: job.scope,
      brandId: job.brandId,
      type: 'import_published',
      title: `Import reviewed: ${created} product(s) created as draft`,
      body: `Admin published ${created} row(s) from your ${job.source} import. Open Products to finish and submit for live.`,
    }).catch(() => null);

    return { created, jobStatus: newStatus, ...(await this.getImportJob(job.id)) };
  }

  async rejectImportJob(jobId: string, body: { reason?: string }) {
    const job = await this.db.query(`SELECT * FROM product_import_jobs WHERE id::text=$1`, [jobId]);
    if (!job.rows[0]) throw new NotFoundException('Import job not found');
    const reason = String(body?.reason || 'Import rejected by admin').trim();
    await this.db.query(
      `UPDATE product_import_jobs SET status='rejected', admin_notes=$2, error_summary=$2, updated_at=now() WHERE id=$1`,
      [job.rows[0].id, reason],
    );
    await this.db.query(
      `UPDATE product_import_rows SET status='rejected', updated_at=now() WHERE job_id=$1 AND status='pending'`,
      [job.rows[0].id],
    );
    await this.createSellerNotification({
      scope: job.rows[0].scope,
      brandId: job.rows[0].brand_id,
      type: 'import_rejected',
      title: 'Product import rejected',
      body: reason,
    }).catch(() => null);
    return this.getImportJob(job.rows[0].id);
  }

}

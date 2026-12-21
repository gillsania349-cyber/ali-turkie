import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import * as XLSX from 'xlsx';
import { MailerService } from '../auth/mailer.service';
import { DbService } from '../db/db.service';
import { num, rewriteUrl } from '../common/images';
import { derivePackStock } from '../common/pack-inventory';
import { releaseWholesaleOrderStock, STOCK_RETURN_STATUSES } from '../common/wholesale-stock';

/** Optional end date for a redeem code: empty means it never ends. */
function parseEndsAt(v: unknown): string | null {
  if (v === undefined || v === null || v === '') return null;
  const d = new Date(String(v));
  if (Number.isNaN(d.getTime())) throw new BadRequestException('End date is not a valid date.');
  return d.toISOString();
}
import {
  ImportScope,
  MAX_IMPORT_ROWS,
  applyColumnMap,
  autoColumnMap,
  buildTemplateCsv,
  encryptApiKey,
  extractProductsFromApiPayload,
  fieldGuideRows,
  filterDataRows,
  headersMatchTemplate,
  maskApiKey,
  parseCsv,
  requirementRowForScope,
  sampleRowForScope,
  templateColumns,
} from '../imports/import-helpers';

const PLACEHOLDER = 'https://placehold.co/600x400/E5E7EB/9CA3AF?text=Demo';

/** Deletable showcase wholesaler — login to browse products, orders, analytics, messages. */
export const SHOWCASE_WHOLESALER = {
  email: 'demo.wholesaler@gedikpasa.test',
  password: 'DemoSeller123!',
  brandHandle: 'studio-demo-ws',
  displayName: 'Studio Demo Wholesale',
} as const;

@Injectable()
export class SellerService implements OnModuleInit {
  private readonly logger = new Logger(SellerService.name);

  constructor(
    private db: DbService,
    private mailer: MailerService,
  ) {}

  async onModuleInit() {
    try {
      await this.seedDummyCatalog();
    } catch (error) {
      this.logger.error('Dummy catalog seed failed', error instanceof Error ? error.stack : error);
    }
    try {
      await this.seedShowcaseWholesaler();
    } catch (error) {
      this.logger.error('Showcase wholesaler seed failed', error instanceof Error ? error.stack : error);
    }
  }

  private brand(row: any) {
    if (!row) return { message: 'No brand' };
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
      categoryIds: row.category_ids
        ? String(row.category_ids)
            .split(',')
            .map((s: string) => s.trim())
            .filter(Boolean)
        : row.category
          ? [row.category]
          : [],
      companyName: row.company_name,
      taxNumber: row.tax_number,
      taxOffice: row.tax_office,
      authorizedPerson: row.authorized_person,
      businessType: row.business_type,
      status: row.status,
      rejectionReason: row.rejection_reason,
      totalFollowers: num(row.total_followers),
      totalProducts: num(row.total_products),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private async findBrand(table: 'wholesale_brands' | 'retail_brands', accountId: string) {
    const rows = await this.db.query(
      `SELECT b.* FROM ${table} b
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

  async myBrand(table: 'wholesale_brands' | 'retail_brands', accountId: string) {
    return this.brand(await this.findBrand(table, accountId));
  }

  async registerBrand(table: 'wholesale_brands' | 'retail_brands', accountId: string, body: any) {
    const existing = await this.findBrand(table, accountId);
    if (existing && existing.status !== 'rejected') {
      throw new ConflictException(
        existing.status === 'pending'
          ? 'Your application is already under review. Check status in your profile.'
          : 'A brand is already registered for this account',
      );
    }
    const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const categoryIds = (
      Array.isArray(body?.categories)
        ? body.categories
        : String(body?.category || '')
            .split(',')
            .map((s: string) => s.trim())
            .filter(Boolean)
    )
      .map((id: unknown) => String(id || '').trim())
      .filter((id: string) => uuidRe.test(id));
    const primaryCategory = categoryIds[0] || null;
    const categoryName = text(body.categoryName) || null;

    const missing = [
      ['companyName', 'company name'],
      ['taxNumber', 'tax number'],
      ['authorizedPerson', 'authorized person'],
      ['brandName', 'store handle'],
      ['displayName', 'display name'],
      ['country', 'country'],
      ['contactEmail', 'contact email'],
      ['phone', 'phone'],
    ]
      .filter(([key]) => !text(body?.[key]))
      .map(([, label]) => label);
    if (!primaryCategory) missing.push('category');
    if (missing.length) throw new BadRequestException(`Missing required fields: ${missing.join(', ')}`);
    const taxNumber = text(body.taxNumber).replace(/\s/g, '');
    // Turkish VKN is 10 digits; sole proprietors use their 11-digit TCKN.
    if (!/^\d{10,11}$/.test(taxNumber)) throw new BadRequestException('Tax number must be 10 or 11 digits');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(body.contactEmail))) {
      throw new BadRequestException('Contact email is not valid');
    }

    const values = [
      accountId,
      body.brandName,
      body.displayName,
      body.description || null,
      body.country,
      body.contactEmail,
      body.phone || null,
      body.website || null,
      primaryCategory,
      categoryName,
      categoryIds.join(',') || null,
      body.logoUrl || null,
      body.coverImageUrl || null,
      text(body.companyName),
      taxNumber,
      text(body.taxOffice) || null,
      text(body.authorizedPerson),
      text(body.businessType) || null,
    ];

    try {
      // Rejected applicants can update the same row and resubmit for review.
      if (existing?.status === 'rejected') {
        const rows = await this.db.query(
          `UPDATE ${table} SET
             user_id = $1,
             brand_name = $2, display_name = $3, description = $4, country = $5, contact_email = $6,
             phone = $7, website = $8, category = $9, category_name = $10, category_ids = $11,
             logo_url = $12, cover_image_url = $13, company_name = $14, tax_number = $15,
             tax_office = $16, authorized_person = $17, business_type = $18,
             status = 'pending', rejection_reason = NULL, updated_at = now()
           WHERE id = $19
           RETURNING *`,
          [...values, existing.id],
        );
        return this.brand(rows.rows[0]);
      }

      const rows = await this.db.query(
        `INSERT INTO ${table}
          (id, user_id, brand_name, display_name, description, country, contact_email, phone, website, category, category_name, category_ids, logo_url, cover_image_url,
           company_name, tax_number, tax_office, authorized_person, business_type, status, created_at, updated_at)
         VALUES (gen_random_uuid(), $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,'pending', now(), now())
         RETURNING *`,
        values,
      );
      return this.brand(rows.rows[0]);
    } catch (err: any) {
      if (err?.code === '23505') {
        throw new ConflictException('Store handle is already taken. Please choose another.');
      }
      if (err?.code === '22P02') {
        throw new BadRequestException('One or more selected categories are invalid.');
      }
      throw err;
    }
  }

  async updateBrand(table: 'wholesale_brands' | 'retail_brands', accountId: string, body: any) {
    const current = await this.findBrand(table, accountId);
    if (!current) throw new NotFoundException('No brand');
    const rows = await this.db.query(
      `UPDATE ${table} SET
         display_name = $2, description = $3, country = $4, contact_email = $5, phone = $6,
         website = $7, category = $8, logo_url = $9, cover_image_url = $10, updated_at = now()
       WHERE id = $1 RETURNING *`,
      [
        current.id,
        body.displayName ?? current.display_name,
        body.description ?? current.description,
        body.country ?? current.country,
        body.contactEmail ?? current.contact_email,
        body.phone ?? current.phone,
        body.website ?? current.website,
        body.category ?? current.category,
        body.logoUrl ?? body.logo_url ?? current.logo_url,
        body.coverImageUrl ?? body.cover_image_url ?? current.cover_image_url,
      ],
    );
    return this.brand(rows.rows[0]);
  }

  async brandCategories(includeInactive: boolean) {
    const rows = await this.db.query(
      `SELECT * FROM categories ${includeInactive ? '' : 'WHERE coalesce(is_active, true) = true'} ORDER BY display_order NULLS LAST, name`,
    );
    const subs = await this.db.query(
      `SELECT * FROM subcategories ${
        includeInactive ? '' : 'WHERE coalesce(is_active, true) = true'
      } ORDER BY display_order NULLS LAST, name`,
    );
    return rows.rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      imageUrl: rewriteUrl(row.image_url),
      isActive: row.is_active !== false,
      displayOrder: num(row.display_order),
      luxuryColors: Array.isArray(row.luxury_colors)
        ? row.luxury_colors
            .map((c: any) =>
              typeof c === 'string'
                ? { name: c }
                : { name: String(c?.name || ''), value: c?.value || undefined },
            )
            .filter((c: { name: string }) => c.name.trim())
        : [],
      subcategories: subs.rows
        .filter((s) => s.category_id === row.id)
        .map((s) => ({
          id: s.id,
          categoryId: s.category_id,
          name: s.name,
          slug: s.slug,
          description: s.description,
          imageUrl: rewriteUrl(s.image_url),
          isActive: s.is_active !== false,
          displayOrder: num(s.display_order),
        })),
    }));
  }

  async brandSubcategories(categoryId: string, includeInactive: boolean) {
    const rows = await this.db.query(
      `SELECT * FROM subcategories WHERE category_id = $1 ${
        includeInactive ? '' : 'AND coalesce(is_active, true) = true'
      } ORDER BY display_order NULLS LAST, name`,
      [categoryId],
    );
    return rows.rows.map((row) => ({
      id: row.id,
      categoryId: row.category_id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      imageUrl: rewriteUrl(row.image_url),
      isActive: row.is_active !== false,
      displayOrder: num(row.display_order),
    }));
  }

  private async images(table: string, productId: string) {
    const rows = await this.db.query(
      `SELECT * FROM ${table} WHERE product_id = $1 ORDER BY is_primary DESC NULLS LAST, display_order`,
      [productId],
    );
    return rows.rows.map((img) => ({ ...img, image_url: rewriteUrl(img.image_url) }));
  }

  private productCard(row: any, images: any[]) {
    return {
      ...row,
      wholesale_price: num(row.wholesale_price),
      retail_price: num(row.retail_price),
      sale_percentage: num(row.sale_percentage),
      stock_quantity: num(row.stock_quantity),
      info_sections: this.normalizeInfoSections(row.info_sections),
      images,
    };
  }

  /** Retail PDP titled lists: [{ title, items: string[] }]. */
  private normalizeInfoSections(input: unknown): { title: string; items: string[] }[] {
    if (typeof input === 'string') {
      try {
        input = JSON.parse(input);
      } catch {
        return [];
      }
    }
    if (!Array.isArray(input)) return [];
    return input
      .map((s: any) => ({
        title: String(s?.title || '').trim(),
        items: (Array.isArray(s?.items) ? s.items : [])
          .map((item: any) => String(item || '').trim())
          .filter(Boolean),
      }))
      .filter((s) => s.title || s.items.length > 0)
      .slice(0, 20)
      .map((s) => ({ ...s, items: s.items.slice(0, 40) }));
  }

  /** Sellers may only change their own listings; admins may change any. */
  async assertOwner(kind: 'wholesale' | 'retail', user: { sub: string; isAdmin?: boolean }, productId: string) {
    if (user?.isAdmin) return;
    const t = this.orderTables(kind);
    const brand = await this.findBrand(t.brands, user?.sub);
    const row = await this.db.query(`SELECT ${t.brandKey} AS brand_id FROM ${t.products} WHERE id::text = $1`, [productId]);
    if (!row.rows[0]) throw new NotFoundException('Product not found');
    if (!brand || String(row.rows[0].brand_id) !== String(brand.id)) {
      throw new ForbiddenException('This product belongs to another store.');
    }
  }

  private validateWholesale(body: any, partial = false) {
    if (!partial || body.name !== undefined) {
      if (!String(body.name || '').trim()) throw new BadRequestException('Product name is required.');
    }
    if (body.wholesalePrice !== undefined && num(body.wholesalePrice) < 0) throw new BadRequestException('Price cannot be negative.');
    if (body.minOrderQuantity !== undefined && (!Number.isFinite(Number(body.minOrderQuantity)) || Number(body.minOrderQuantity) < 1)) {
      throw new BadRequestException('Minimum order quantity must be at least 1.');
    }
    for (const pack of Array.isArray(body.packSizes) ? body.packSizes : []) {
      if (!String(pack.label || '').trim()) throw new BadRequestException('Every pack needs a label.');
      if (num(pack.quantity) < 1) throw new BadRequestException(`Pack "${pack.label}" needs a quantity of at least 1.`);
      if (num(pack.packPrice) <= 0) throw new BadRequestException(`Pack "${pack.label}" needs a price.`);
      const variants = Array.isArray(pack.variants) ? pack.variants : [];
      if (pack.hasFixedQuantities && variants.length) {
        const fixed = variants.reduce((a: number, v: any) => a + num(v.fixedQuantity), 0);
        if (fixed !== num(pack.quantity) && !(pack.selectableVariationTypes || []).length) {
          throw new BadRequestException(`Pack "${pack.label}": fixed quantities add up to ${fixed}, but the pack holds ${num(pack.quantity)}.`);
        }
      }
    }
  }

  /** Replace a product's packs (and each pack's colour × size variants). */
  private async savePacks(productId: string, packs: any[]) {
    await this.db.query(`DELETE FROM wholesale_product_pack_sizes WHERE product_id = $1`, [productId]);
    for (const [index, pack] of packs.entries()) {
      const quantity = num(pack.quantity, 1);
      const rawVariants = (Array.isArray(pack.variants) ? pack.variants : []).map((v: any, i: number) => ({
        id: v.id || `${index}-${i}`,
        color: v.color || '',
        colorValue: v.colorValue || null,
        size: v.size == null ? '' : String(v.size),
        customValues: v.customValues || undefined,
        barcode: v.barcode || undefined,
        stock: num(v.stock),
        fixedQuantity: pack.hasFixedQuantities ? num(v.fixedQuantity) : undefined,
        inventory: v.inventory === undefined || v.inventory === null || v.inventory === '' ? null : Math.max(0, Math.floor(num(v.inventory))),
        vatRate: v.vatRate ?? undefined,
        otvRate: v.otvRate ?? undefined,
        stockCode: v.stockCode || undefined,
        lotInfo: v.lotInfo || undefined,
        imageIndices: Array.isArray(v.imageIndices) ? v.imageIndices : [],
        displayOrder: v.displayOrder ?? i,
      }));
      // Packages left come from inventory, so buyers and the seller see the same count.
      const variants = derivePackStock(Boolean(pack.hasFixedQuantities), rawVariants);
      const rawExtras =
        pack.colorExtraPrices && typeof pack.colorExtraPrices === 'object'
          ? pack.colorExtraPrices
          : pack.color_extra_prices && typeof pack.color_extra_prices === 'object'
            ? pack.color_extra_prices
            : {};
      const colorExtraPrices: Record<string, number> = {};
      for (const [key, value] of Object.entries(rawExtras as Record<string, unknown>)) {
        const name = String(key || '').trim();
        const amount = num(value);
        if (name && amount > 0) colorExtraPrices[name] = amount;
      }
      await this.db.query(
        `INSERT INTO wholesale_product_pack_sizes
          (id, product_id, label, quantity, pack_price, unit_price, is_popular, is_best_value, is_available, display_order,
           has_fixed_quantities, allow_buyer_mix, selectable_variation_types, variants, color_extra_prices, created_at, updated_at)
         VALUES (gen_random_uuid(), $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14, now(), now())`,
        [
          productId,
          String(pack.label).trim(),
          quantity,
          num(pack.packPrice),
          num(pack.unitPrice) || num(pack.packPrice) / quantity,
          Boolean(pack.isPopular),
          Boolean(pack.isBestValue),
          pack.isAvailable !== false,
          pack.displayOrder ?? index,
          Boolean(pack.hasFixedQuantities),
          Boolean(pack.allowBuyerMix ?? pack.allow_buyer_mix),
          JSON.stringify(Array.isArray(pack.selectableVariationTypes) ? pack.selectableVariationTypes : []),
          JSON.stringify(variants),
          JSON.stringify(colorExtraPrices),
        ],
      );
    }
  }

  /** Packs in the shape the seller's edit form loads (colours/sizes rebuilt from the variants). */
  private async packsFor(productId: string) {
    const rows = await this.db.query(`SELECT * FROM wholesale_product_pack_sizes WHERE product_id = $1 ORDER BY display_order`, [productId]);
    return rows.rows.map((p) => {
      const variants: any[] = Array.isArray(p.variants) ? p.variants : [];
      const colors = new Map<string, any>();
      const sizes: string[] = [];
      const custom = new Map<string, Set<string>>();
      for (const v of variants) {
        if (v.color && !colors.has(v.color)) {
          colors.set(v.color, { id: `c-${colors.size}`, name: v.color, value: v.colorValue || '#000000', imageIndices: v.imageIndices || [] });
        }
        if (v.size && !sizes.includes(v.size)) sizes.push(v.size);
        for (const [k, val] of Object.entries(v.customValues || {})) {
          if (!custom.has(k)) custom.set(k, new Set());
          custom.get(k)!.add(String(val));
        }
      }
      const colorExtraPrices =
        p.color_extra_prices && typeof p.color_extra_prices === 'object' && !Array.isArray(p.color_extra_prices)
          ? Object.fromEntries(
              Object.entries(p.color_extra_prices).map(([k, v]) => [k, num(v)]),
            )
          : {};
      return {
        ...p,
        quantity: num(p.quantity, 1),
        pack_price: num(p.pack_price),
        unit_price: num(p.unit_price),
        allowBuyerMix: Boolean(p.allow_buyer_mix),
        colorExtraPrices,
        color_extra_prices: colorExtraPrices,
        variants,
        colors: [...colors.values()],
        sizes,
        customVariations: [...custom.entries()].map(([type, values], i) => ({ id: `cv-${i}`, type, values: [...values] })),
      };
    });
  }

  private async replaceImages(table: 'wholesale_product_images' | 'retail_product_images', productId: string, images: any[]) {
    await this.db.query(`DELETE FROM ${table} WHERE product_id=$1`, [productId]);
    for (const [index, image] of images.entries()) {
      const url = image.imageUrl || image.image_url;
      if (!url) continue;
      await this.db.query(
        `INSERT INTO ${table} (id, product_id, image_url, display_order, is_primary, alt_text, color_name, color_value, created_at)
         VALUES (gen_random_uuid(), $1,$2,$3,$4,$5,$6,$7, now())`,
        [
          productId,
          url,
          image.displayOrder ?? index,
          Boolean(image.isPrimary ?? index === 0),
          image.altText || null,
          image.colorName || image.color_name || null,
          image.colorValue || image.color_value || null,
        ],
      );
    }
  }

  async myWholesaleProducts(accountId: string, query: Record<string, string>) {
    const brand = await this.findBrand('wholesale_brands', accountId);
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 12)));
    if (!brand) return { products: [], pagination: { page, limit, total: 0, totalPages: 0 } };
    const where = [`p.wholesale_brand_id = $1`, `(p.deleted_at IS NULL OR p.deleted_at = '')`];
    const params: unknown[] = [brand.id];
    if (query.search) {
      params.push(`%${query.search}%`);
      where.push(`p.name ILIKE $${params.length}`);
    }
    if (query.categoryId && query.categoryId !== 'all') {
      params.push(query.categoryId);
      where.push(`p.category_id = $${params.length}`);
    }
    if (query.status && query.status !== 'all') {
      params.push(query.status);
      where.push(`p.status = $${params.length}`);
    }
    const whereSql = where.join(' AND ');
    const total = await this.db.query(`SELECT count(*)::int AS n FROM wholesale_products p WHERE ${whereSql}`, params);
    const rows = await this.db.query(
      `SELECT p.*, b.display_name AS brand_name, c.name AS category_name
       FROM wholesale_products p
       LEFT JOIN wholesale_brands b ON b.id = p.wholesale_brand_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE ${whereSql}
       ORDER BY p.created_at DESC NULLS LAST
       LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      params,
    );
    const products = [];
    for (const row of rows.rows) {
      products.push(this.productCard(row, await this.images('wholesale_product_images', row.id)));
    }
    const count = total.rows[0]?.n || 0;
    return { products, pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) } };
  }

  async wholesaleProduct(id: string) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new NotFoundException('Product not found');
    const rows = await this.db.query(`SELECT * FROM wholesale_products WHERE id = $1`, [id]);
    if (!rows.rows[0]) throw new NotFoundException('Product not found');
    return { ...this.productCard(rows.rows[0], await this.images('wholesale_product_images', id)), packSizes: await this.packsFor(id) };
  }

  private async uniqueSlug(table: string, slug: string) {
    const taken = await this.db.query(`SELECT 1 FROM ${table} WHERE slug = $1`, [slug]);
    return taken.rows[0] ? `${slug}-${Date.now()}` : slug;
  }

  async createWholesaleProduct(accountId: string, body: any) {
    const brand = await this.findBrand('wholesale_brands', accountId);
    if (!brand) throw new BadRequestException('Register a brand before adding products');
    this.validateWholesale(body);
    const slug = await this.uniqueSlug('wholesale_products', body.slug || String(body.name || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    const rows = await this.db.query(
      `INSERT INTO wholesale_products (
         id, wholesale_brand_id, category_id, subcategory_id, name, slug, sku, description, short_description,
         wholesale_price, sale_percentage, retail_price, barcode, vat_rate, model_code,
         min_order_quantity, min_order_amount, stock_quantity, track_inventory, low_stock_threshold,
         shipping_info, is_shipping_free, shipping_cost, estimated_delivery_days, product_details,
         meta_title, meta_description, meta_keywords, status, is_featured, condition, created_at, updated_at
       ) VALUES (
         gen_random_uuid(), $1,$2,$3,$4,$5,$6,$7,$8,
         $9,$10,$11,$12,$13,$14,
         $15,$16,$17,$18,$19,
         $20,$21,$22,$23,$24,
         $25,$26,$27,$28,$29,$30, now(), now()
       ) RETURNING *`,
      [
        brand.id,
        body.categoryId || null,
        body.subcategoryId || null,
        body.name,
        slug,
        body.sku || null,
        body.description || null,
        body.shortDescription || null,
        num(body.wholesalePrice),
        body.salePercentage ?? null,
        body.retailPrice ?? null,
        body.barcode || null,
        body.vatRate ?? null,
        body.modelCode || null,
        num(body.minOrderQuantity, 1),
        body.minOrderAmount ?? null,
        num(body.stockQuantity),
        body.trackInventory !== false,
        body.lowStockThreshold ?? null,
        body.shippingInfo || null,
        Boolean(body.isShippingFree),
        body.shippingCost ?? null,
        body.estimatedDeliveryDays ?? null,
        body.productDetails ? JSON.stringify(body.productDetails) : null,
        body.metaTitle || null,
        body.metaDescription || null,
        body.metaKeywords || null,
        body.status || 'draft',
        Boolean(body.isFeatured),
        body.condition || 'new',
      ],
    );
    const product = rows.rows[0];
    if (Array.isArray(body.packSizes) && body.packSizes.length) await this.savePacks(product.id, body.packSizes);
    if (Array.isArray(body.images) && body.images.length) await this.replaceImages('wholesale_product_images', product.id, body.images);
    return this.productCard(product, []);
  }

  async updateWholesaleProduct(id: string, body: any) {
    const current = await this.wholesaleProduct(id);
    this.validateWholesale(body, true);
    const pick = (key: string, column: string) => (body[key] !== undefined ? body[key] : current[column]);
    const slug =
      body.slug && body.slug !== current.slug ? await this.uniqueSlug('wholesale_products', String(body.slug)) : current.slug;
    await this.db.query(
      `UPDATE wholesale_products SET
         name=$2, slug=$3, sku=$4, description=$5, short_description=$6, category_id=$7, subcategory_id=$8,
         wholesale_price=$9, sale_percentage=$10, retail_price=$11, barcode=$12, vat_rate=$13, model_code=$14,
         min_order_quantity=$15, min_order_amount=$16, stock_quantity=$17, track_inventory=$18, low_stock_threshold=$19,
         shipping_info=$20, is_shipping_free=$21, shipping_cost=$22, estimated_delivery_days=$23, product_details=$24,
         meta_title=$25, meta_description=$26, meta_keywords=$27, status=$28, is_featured=$29, condition=$30,
         rejection_reason = CASE WHEN $28 = 'rejected' THEN rejection_reason ELSE NULL END,
         updated_at=now()
       WHERE id=$1`,
      [
        id,
        pick('name', 'name'),
        slug,
        pick('sku', 'sku'),
        pick('description', 'description'),
        pick('shortDescription', 'short_description'),
        pick('categoryId', 'category_id') || null,
        pick('subcategoryId', 'subcategory_id') || null,
        num(pick('wholesalePrice', 'wholesale_price')),
        pick('salePercentage', 'sale_percentage') ?? null,
        pick('retailPrice', 'retail_price') ?? null,
        pick('barcode', 'barcode') ?? null,
        pick('vatRate', 'vat_rate') ?? null,
        pick('modelCode', 'model_code') ?? null,
        num(pick('minOrderQuantity', 'min_order_quantity'), 1),
        pick('minOrderAmount', 'min_order_amount') ?? null,
        num(pick('stockQuantity', 'stock_quantity')),
        pick('trackInventory', 'track_inventory') !== false,
        pick('lowStockThreshold', 'low_stock_threshold') ?? null,
        pick('shippingInfo', 'shipping_info') ?? null,
        Boolean(pick('isShippingFree', 'is_shipping_free')),
        pick('shippingCost', 'shipping_cost') ?? null,
        pick('estimatedDeliveryDays', 'estimated_delivery_days') ?? null,
        body.productDetails !== undefined ? JSON.stringify(body.productDetails) : current.product_details ? JSON.stringify(current.product_details) : null,
        pick('metaTitle', 'meta_title') ?? null,
        pick('metaDescription', 'meta_description') ?? null,
        pick('metaKeywords', 'meta_keywords') ?? null,
        pick('status', 'status') || 'draft',
        Boolean(pick('isFeatured', 'is_featured')),
        pick('condition', 'condition') || 'new',
      ],
    );
    if (Array.isArray(body.packSizes)) await this.savePacks(id, body.packSizes);
    if (Array.isArray(body.images)) await this.replaceImages('wholesale_product_images', id, body.images);
    return this.wholesaleProduct(id);
  }

  async deleteWholesaleProduct(id: string) {
    await this.db.query(
      `UPDATE wholesale_products SET status='deleted', deleted_at=now()::text, updated_at=now() WHERE id=$1`,
      [id],
    );
    return { deleted: true, id };
  }

  /** Questions shoppers asked about this store's retail products, unanswered first. */
  async myRetailQuestions(accountId: string) {
    const brand = await this.findBrand('retail_brands', accountId);
    if (!brand) return { questions: [] };
    const rows = await this.db.query(
      `SELECT q.id, q.question, q.answer, q.answered_at, q.created_at, p.name AS product_name, p.slug AS product_slug
         FROM retail_product_questions q JOIN retail_products p ON p.id = q.product_id
        WHERE p.retail_brand_id = $1 AND coalesce(q.hidden, false) = false
        ORDER BY (q.answer IS NULL) DESC, q.created_at DESC LIMIT 200`,
      [brand.id],
    );
    return { questions: rows.rows };
  }

  /** The store answers (or changes its answer to) a question on one of its own products. */
  async answerRetailQuestion(accountId: string, questionId: string, answerText: string) {
    const brand = await this.findBrand('retail_brands', accountId);
    if (!brand) throw new ForbiddenException('No retail store on this account.');
    const answer = String(answerText || '').trim();
    if (answer.length < 2) throw new BadRequestException('Write an answer first.');
    if (answer.length > 1000) throw new BadRequestException('Keep the answer under 1000 characters.');
    const row = await this.db.query(
      `UPDATE retail_product_questions q SET answer = $1, answered_by = $2, answered_at = now()
         FROM retail_products p
        WHERE q.id = $3 AND p.id = q.product_id AND p.retail_brand_id = $4
        RETURNING q.id, q.answer, q.answered_at`,
      [answer, brand.display_name || brand.brand_name || 'The store', questionId, brand.id],
    );
    if (!row.rows[0]) throw new NotFoundException('Question not found.');
    return row.rows[0];
  }

  async myRetailProducts(accountId: string, query: Record<string, string>) {
    const brand = await this.findBrand('retail_brands', accountId);
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 12)));
    if (!brand) return [];
    const where = [`p.retail_brand_id = $1`];
    const params: unknown[] = [brand.id];
    if (query.search) {
      params.push(`%${query.search}%`);
      where.push(`p.name ILIKE $${params.length}`);
    }
    if (query.status && query.status !== 'all') {
      params.push(query.status);
      where.push(`p.status = $${params.length}`);
    }
    const whereSql = where.join(' AND ');
    const rows = await this.db.query(
      `SELECT p.*
       FROM retail_products p
       WHERE ${whereSql}
       ORDER BY p.created_at DESC NULLS LAST
       LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      params,
    );
    const products = [];
    for (const row of rows.rows) {
      products.push(this.productCard(row, await this.images('retail_product_images', row.id)));
    }
    // Dashboard expects a bare array
    return products;
  }

  async retailProduct(id: string) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new NotFoundException('Product not found');
    const rows = await this.db.query(`SELECT * FROM retail_products WHERE id = $1`, [id]);
    if (!rows.rows[0]) throw new NotFoundException('Product not found');
    return this.productCard(rows.rows[0], await this.images('retail_product_images', id));
  }

  async createRetailProduct(accountId: string, body: any) {
    const brand = await this.findBrand('retail_brands', accountId);
    if (!brand) throw new BadRequestException('Register a retail store before adding products.');
    const name = String(body.name || '').trim();
    if (!name) throw new BadRequestException('Product name is required.');
    const price = num(body.retailPrice);
    if (price <= 0) throw new BadRequestException('Set a price above zero.');
    const slug = await this.uniqueSlug(
      'retail_products',
      String(body.slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'product',
    );
    const infoSections = this.normalizeInfoSections(body.infoSections ?? body.info_sections);
    const rows = await this.db.query(
      `INSERT INTO retail_products (
         id, retail_brand_id, name, slug, sku, description, short_description, retail_price, compare_at_price,
         stock_quantity, track_inventory, low_stock_threshold, status, category_id, subcategory_id, sale_percentage,
         product_details, info_sections, is_exchangeable, is_auto_imported, created_at, updated_at
       ) VALUES (gen_random_uuid(), $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,false, now(), now())
       RETURNING id, slug`,
      [
        brand.id,
        name,
        slug,
        body.sku || null,
        body.description || null,
        body.shortDescription || null,
        price,
        body.compareAtPrice ? num(body.compareAtPrice) : null,
        Math.max(0, Math.floor(num(body.stockQuantity))),
        body.trackInventory !== false,
        body.lowStockThreshold ?? 5,
        ['active', 'draft'].includes(body.status) ? body.status : 'draft',
        body.categoryId || null,
        body.subcategoryId || null,
        body.salePercentage ?? null,
        body.productDetails ? JSON.stringify(body.productDetails) : null,
        JSON.stringify(infoSections),
        Boolean(body.isExchangeable),
      ],
    );
    const product = rows.rows[0];
    if (Array.isArray(body.images)) await this.replaceImages('retail_product_images', product.id, body.images);
    return this.retailProduct(product.id);
  }

  async setExchangeable(accountId: string, productId: string | null, value: boolean) {
    const brand = await this.findBrand('retail_brands', accountId);
    if (!brand) throw new NotFoundException('You do not have a retail store yet.');
    const rows = await this.db.query(
      `UPDATE retail_products SET is_exchangeable = $2, updated_at = now()
       WHERE retail_brand_id = $1 AND ($3::text IS NULL OR id::text = $3) RETURNING id`,
      [brand.id, value, productId],
    );
    if (productId && !rows.rows[0]) throw new NotFoundException('Product not found');
    return { updated: rows.rowCount, isExchangeable: value };
  }

  /** Per-variation reserved stock. Retail listings here have no variation rows, so there is nothing to reserve. */
  async retailInventory(productId: string) {
    const rows = await this.db
      .query(`SELECT * FROM retail_product_variations WHERE product_id::text = $1`, [productId])
      .catch(() => ({ rows: [] as any[] }));
    return rows.rows.map((r: any) => ({
      combination_key: r.combination_key || r.id,
      label: r.label || r.name || r.value || 'Variation',
      stock_quantity: num(r.stock_quantity),
      preserved_quantity: num(r.preserved_quantity),
    }));
  }

  async updateRetailProduct(id: string, body: any) {
    const current = await this.retailProduct(id);
    const infoSections =
      body.infoSections !== undefined || body.info_sections !== undefined
        ? this.normalizeInfoSections(body.infoSections ?? body.info_sections)
        : this.normalizeInfoSections(current.info_sections);
    const rows = await this.db.query(
      `UPDATE retail_products SET
         name=$2, slug=$3, sku=$4, description=$5, short_description=$6,
         retail_price=$7, compare_at_price=$8, sale_percentage=$9, status=$10,
         category_id=$11, subcategory_id=$12, meta_title=$13, meta_description=$14, meta_keywords=$15,
         low_stock_threshold=$16, stock_quantity=$17, info_sections=$18, updated_at=now()
       WHERE id=$1 RETURNING *`,
      [
        id,
        body.name ?? current.name,
        body.slug ?? current.slug,
        body.sku ?? current.sku,
        body.description ?? current.description,
        body.shortDescription ?? current.short_description,
        body.retailPrice ?? current.retail_price,
        body.compareAtPrice ?? current.compare_at_price,
        body.salePercentage ?? current.sale_percentage,
        body.status ?? current.status,
        body.categoryId ?? current.category_id,
        body.subcategoryId ?? current.subcategory_id,
        body.metaTitle ?? current.meta_title,
        body.metaDescription ?? current.meta_description,
        body.metaKeywords ?? current.meta_keywords,
        body.lowStockThreshold ?? current.low_stock_threshold,
        body.stockQuantity !== undefined ? Math.max(0, Math.floor(num(body.stockQuantity))) : current.stock_quantity,
        JSON.stringify(infoSections),
      ],
    );
    if (Array.isArray(body.images)) {
      await this.replaceImages('retail_product_images', id, body.images);
    }
    return this.retailProduct(id);
  }

  // ── Wholesale → retail import ─────────────────────────────────────────────
  // A retailer can list in their retail shop (a) their own wholesale products and
  // (b) products they bought on the wholesale side. Bought stock comes from paid
  // order lines; each line is moved once (retail_wholesale_imports), so a reorder
  // adds stock to the same retail product instead of creating a duplicate.

  /** Wholesale order statuses that mean the goods were paid for. */
  private static readonly BOUGHT_STATUSES = ['confirmed', 'processing', 'shipped', 'delivered', 'completed'];

  /** Default markup when the wholesaler gave no suggested retail price. */
  private static readonly DEFAULT_MARKUP = 1.5;

  /**
   * Paid wholesale order lines of this account that are not in a retail product yet,
   * with the pieces bought per `color:X|size:Y` combination.
   */
  private async boughtLines(accountId: string, productId?: string) {
    const params: unknown[] = [accountId, SellerService.BOUGHT_STATUSES];
    let productFilter = '';
    if (productId) {
      params.push(productId);
      productFilter = `AND (i.item->>'productId') = $3`;
    }
    const rows = await this.db.query(
      `SELECT o.id AS order_id, o.order_number, (i.ord - 1)::int AS line_index, i.item
         FROM local_wholesale_orders o
         CROSS JOIN LATERAL jsonb_array_elements(
           CASE WHEN jsonb_typeof(o.payload->'items') = 'array' THEN o.payload->'items' ELSE '[]'::jsonb END
         ) WITH ORDINALITY AS i(item, ord)
        WHERE o.account_id::text = $1 AND o.status = ANY($2)
          AND NOT EXISTS (
            SELECT 1 FROM retail_wholesale_imports x WHERE x.order_id = o.id AND x.line_index = (i.ord - 1)::int
          )
          ${productFilter}
        ORDER BY o.created_at`,
      params,
    );
    // Fixed packs: the pack's own colour/size split, used when an order line has none saved.
    const packIds = [...new Set(rows.rows.map((r: any) => String(r.item?.packSizeId || '')).filter((id) => /^[0-9a-f-]{36}$/i.test(id)))];
    const packs = packIds.length
      ? await this.db.query(`SELECT id, has_fixed_quantities, variants FROM wholesale_product_pack_sizes WHERE id = ANY($1::uuid[])`, [packIds])
      : { rows: [] as any[] };
    const packById = new Map(packs.rows.map((p: any) => [String(p.id), p]));

    return rows.rows
      .map((r: any) => {
        const item = r.item || {};
        const packCount = Math.max(0, Math.floor(num(item.quantity)));
        const perPack = Math.max(0, Math.floor(num(item.packQuantity)));
        const raw: Record<string, number> = {};
        const sel = item.selectedVariations && typeof item.selectedVariations === 'object' ? item.selectedVariations : {};
        for (const [key, v] of Object.entries(sel)) {
          const n = Math.floor(num(v));
          if (key.includes(':') && n > 0) raw[key] = (raw[key] || 0) + n;
        }
        let rawSum = Object.values(raw).reduce((a, b) => a + b, 0);
        // No split saved on the line: take it from a fixed pack whose lines add up to the pack.
        if (rawSum === 0) {
          const pack: any = packById.get(String(item.packSizeId || ''));
          const lines = Array.isArray(pack?.variants) ? pack.variants : [];
          const fixedSum = lines.reduce((s: number, v: any) => s + Math.max(0, Math.floor(num(v.fixedQuantity))), 0);
          if (pack?.has_fixed_quantities && fixedSum > 0 && fixedSum === perPack) {
            for (const v of lines) {
              const n = Math.floor(num(v.fixedQuantity));
              if (n > 0 && v.color != null && v.size != null) raw[`color:${v.color}|size:${v.size}`] = (raw[`color:${v.color}|size:${v.size}`] || 0) + n;
            }
            rawSum = fixedSum;
          }
        }
        // Counts are per package for fixed packs (sum = pieces per pack), totals for mixed ones.
        const perPackCounts = packCount > 1 && rawSum === perPack;
        const multiplier = perPackCounts ? packCount : 1;
        const breakdown: Record<string, number> = {};
        for (const [key, n] of Object.entries(raw)) breakdown[key] = n * multiplier;
        const split = Object.values(breakdown).reduce((a, b) => a + b, 0);
        const pieces = split > 0 ? split : packCount * Math.max(1, perPack);
        return {
          orderId: String(r.order_id),
          orderNumber: r.order_number as string | null,
          lineIndex: Number(r.line_index),
          productId: String(item.productId || ''),
          pieces,
          breakdown,
          unitPrice: num(item.unitPrice),
        };
      })
      .filter((l) => /^[0-9a-f-]{36}$/i.test(l.productId) && l.pieces > 0);
  }

  /** Suggested shop price: the wholesaler's suggested retail price, else cost plus the default markup. */
  private suggestedRetailPrice(suggested: unknown, unitCost: number) {
    const s = num(suggested);
    if (s > 0) return s;
    if (unitCost <= 0) return null;
    return Math.ceil((unitCost * SellerService.DEFAULT_MARKUP) / 5) * 5;
  }

  private async linkedRetailProduct(retailBrandId: string, wholesaleProductId: string) {
    const rows = await this.db.query(
      `SELECT id, slug, stock_quantity, retail_price FROM retail_products
        WHERE retail_brand_id = $1 AND source_wholesale_product_id = $2 AND (deleted_at IS NULL OR deleted_at = '')
        ORDER BY created_at LIMIT 1`,
      [retailBrandId, wholesaleProductId],
    );
    return rows.rows[0] || null;
  }

  async importableWholesale(accountId: string) {
    const wholesale = await this.findBrand('wholesale_brands', accountId);
    const retail = await this.findBrand('retail_brands', accountId);
    const hasWholesaleBrand = Boolean(wholesale && String(wholesale.status).toLowerCase() === 'approved');
    const hasRetailBrand = Boolean(retail && String(retail.status).toLowerCase() === 'approved');

    // (a) the seller's own wholesale products
    const products = [];
    if (hasWholesaleBrand && hasRetailBrand) {
      const rows = await this.db.query(
        `SELECT p.*,
                (SELECT image_url FROM wholesale_product_images i WHERE i.product_id = p.id ORDER BY is_primary DESC NULLS LAST, display_order LIMIT 1) AS primary_image,
                r.id AS imported_id, r.slug AS imported_slug
         FROM wholesale_products p
         LEFT JOIN retail_products r ON r.source_wholesale_product_id = p.id AND r.retail_brand_id = $2
              AND (r.deleted_at IS NULL OR r.deleted_at = '')
         WHERE p.wholesale_brand_id = $1 AND (p.deleted_at IS NULL OR p.deleted_at = '')
         ORDER BY p.created_at DESC NULLS LAST`,
        [wholesale.id, retail.id],
      );
      for (const row of rows.rows) {
        const packs = await this.db
          .query(`SELECT id, label, quantity, pack_price, unit_price FROM wholesale_product_pack_sizes WHERE product_id=$1 ORDER BY display_order`, [row.id])
          .catch(() => ({ rows: [] as any[] }));
        products.push({
          id: row.id,
          name: row.name,
          slug: row.slug,
          sku: row.sku,
          wholesalePrice: num(row.wholesale_price),
          suggestedRetailPrice: row.retail_price == null ? null : num(row.retail_price),
          status: row.status,
          stockQuantity: num(row.stock_quantity),
          primaryImage: rewriteUrl(row.primary_image),
          packSizes: packs.rows.map((pack: any) => ({
            id: pack.id,
            label: pack.label,
            quantity: num(pack.quantity),
            packPrice: num(pack.pack_price),
            unitPrice: pack.unit_price == null ? null : num(pack.unit_price),
          })),
          hasPacks: packs.rows.length > 0,
          alreadyImported: Boolean(row.imported_id),
          importedRetailProduct: row.imported_id ? { id: row.imported_id, slug: row.imported_slug } : null,
        });
      }
    }

    // (b) products bought from wholesalers: lines still to import, plus ones already in the shop
    const lines = await this.boughtLines(accountId);
    const importedIds = retail
      ? (
          await this.db.query(`SELECT DISTINCT wholesale_product_id FROM retail_wholesale_imports WHERE retail_brand_id = $1`, [retail.id])
        ).rows.map((r: any) => String(r.wholesale_product_id))
      : [];
    const ownIds = new Set(products.map((p) => String(p.id)));
    const ids = [...new Set([...lines.map((l) => l.productId), ...importedIds])];
    const purchased = [];
    if (ids.length) {
      const rows = await this.db.query(
        `SELECT p.id, p.name, p.slug, p.sku, p.wholesale_price, p.retail_price, b.display_name, b.brand_name,
                (SELECT image_url FROM wholesale_product_images i WHERE i.product_id = p.id ORDER BY is_primary DESC NULLS LAST, display_order LIMIT 1) AS primary_image
           FROM wholesale_products p
           LEFT JOIN wholesale_brands b ON b.id = p.wholesale_brand_id
          WHERE p.id = ANY($1::uuid[])`,
        [ids],
      );
      for (const row of rows.rows) {
        const mine = lines.filter((l) => l.productId === String(row.id));
        const pieces = mine.reduce((s, l) => s + l.pieces, 0);
        const breakdown: Record<string, number> = {};
        for (const l of mine) for (const [k, n] of Object.entries(l.breakdown)) breakdown[k] = (breakdown[k] || 0) + n;
        const cost = pieces > 0 ? mine.reduce((s, l) => s + l.unitPrice * l.pieces, 0) / pieces : num(row.wholesale_price);
        const linked = retail ? await this.linkedRetailProduct(retail.id, row.id) : null;
        purchased.push({
          id: row.id,
          name: row.name,
          slug: row.slug,
          sku: row.sku,
          supplier: row.display_name || row.brand_name || null,
          primaryImage: rewriteUrl(row.primary_image),
          unitCost: Math.round(cost * 100) / 100,
          suggestedRetailPrice: this.suggestedRetailPrice(row.retail_price, cost),
          newPieces: pieces,
          breakdown,
          orders: [...new Set(mine.map((l) => l.orderNumber).filter(Boolean))],
          isOwnProduct: ownIds.has(String(row.id)),
          importedRetailProduct: linked ? { id: linked.id, slug: linked.slug, stockQuantity: num(linked.stock_quantity) } : null,
        });
      }
      purchased.sort((a, b) => b.newPieces - a.newPieces);
    }
    return { products, purchased, hasWholesaleBrand, hasRetailBrand };
  }

  async importWholesale(accountId: string, body: any) {
    const retail = await this.findBrand('retail_brands', accountId);
    if (!retail) throw new BadRequestException('Register a retail store first.');
    const productId = String(body?.wholesaleProductId || '');
    if (!/^[0-9a-f-]{36}$/i.test(productId)) throw new BadRequestException('Choose a product to import.');
    const source = await this.db.query(`SELECT * FROM wholesale_products WHERE id = $1`, [productId]);
    const product = source.rows[0];
    if (!product) throw new NotFoundException('Wholesale product not found');
    const fromPurchases = body?.source === 'purchased';

    let pieces = 0;
    let unitCost = 0;
    const breakdown: Record<string, number> = {};
    let lines: Awaited<ReturnType<SellerService['boughtLines']>> = [];
    if (fromPurchases) {
      lines = await this.boughtLines(accountId, productId);
      if (!lines.length) {
        const done = await this.linkedRetailProduct(retail.id, productId);
        if (done) throw new BadRequestException('Everything you bought of this product is already in your shop.');
        throw new ForbiddenException('You can only import products you bought on Gedikpaşa Wholesale.');
      }
      for (const l of lines) {
        pieces += l.pieces;
        for (const [k, n] of Object.entries(l.breakdown)) breakdown[k] = (breakdown[k] || 0) + n;
      }
      unitCost = lines.reduce((s, l) => s + l.unitPrice * l.pieces, 0) / pieces;
    } else {
      // Own products only: the seller's wholesale brand must own the product.
      const wholesale = await this.findBrand('wholesale_brands', accountId);
      if (!wholesale || String(product.wholesale_brand_id) !== String(wholesale.id)) {
        throw new ForbiddenException('You can only import your own wholesale products or products you bought.');
      }
      if (body?.packSizeId) {
        const pack = await this.db.query(`SELECT quantity, pack_price, unit_price FROM wholesale_product_pack_sizes WHERE id::text = $1 AND product_id = $2`, [
          String(body.packSizeId),
          productId,
        ]);
        if (!pack.rows[0]) throw new BadRequestException('That pack does not belong to this product.');
        const count = Math.floor(num(body.numberOfPacks));
        if (count < 1) throw new BadRequestException('Number of packs must be at least 1.');
        const perPack = Math.max(1, Math.floor(num(pack.rows[0].quantity)));
        pieces = count * perPack;
        unitCost = pack.rows[0].unit_price != null ? num(pack.rows[0].unit_price) : num(pack.rows[0].pack_price) / perPack;
      } else {
        pieces = Math.floor(num(body?.quantity));
        if (pieces < 1) throw new BadRequestException('Quantity must be at least 1.');
        unitCost = num(product.wholesale_price);
      }
    }

    const price = num(body?.retailPrice);
    const existing = await this.linkedRetailProduct(retail.id, productId);
    if (!existing && price <= 0) throw new BadRequestException('Set a retail price above zero.');
    if (price > 0 && unitCost > 0 && price < unitCost) {
      throw new BadRequestException(`The retail price cannot be below your cost (${unitCost.toFixed(2)}).`);
    }

    const client = await this.db.pool.connect();
    try {
      await client.query('BEGIN');
      let retailId: string;
      let slug: string;
      if (existing) {
        retailId = String(existing.id);
        slug = existing.slug;
        await client.query(
          `UPDATE retail_products
              SET stock_quantity = COALESCE(stock_quantity, 0) + $2,
                  retail_price = CASE WHEN $3::numeric > 0 THEN $3::numeric ELSE retail_price END,
                  cost_price = CASE WHEN $4::bigint > 0 THEN $4::bigint ELSE cost_price END,
                  updated_at = now()
            WHERE id = $1`,
          // cost_price is a whole-lira column
          [retailId, pieces, price, Math.round(unitCost)],
        );
      } else {
        slug = await this.uniqueSlug('retail_products', product.slug || 'product');
        const inserted = await client.query(
          `INSERT INTO retail_products (
             id, retail_brand_id, name, slug, sku, description, short_description, retail_price, cost_price, stock_quantity,
             track_inventory, status, category_id, subcategory_id, product_details, info_sections,
             source_wholesale_product_id, source_wholesale_slug, is_auto_imported, created_at, updated_at
           ) VALUES (
             gen_random_uuid(), $1,$2,$3,$4,$5,$6,$7,$8,$9, true, 'draft', $10,$11,$12, '[]'::jsonb, $13,$14, true, now(), now()
           ) RETURNING id, slug`,
          [
            retail.id,
            product.name,
            slug,
            product.sku,
            product.description,
            product.short_description,
            price,
            Math.round(unitCost), // whole-lira column
            pieces,
            product.category_id,
            product.subcategory_id,
            product.product_details ? JSON.stringify(product.product_details) : null,
            product.id,
            product.slug,
          ],
        );
        retailId = String(inserted.rows[0].id);
        slug = inserted.rows[0].slug;
        const images = await client.query(`SELECT * FROM wholesale_product_images WHERE product_id = $1 ORDER BY display_order`, [product.id]);
        for (const image of images.rows) {
          await client.query(
            `INSERT INTO retail_product_images (id, product_id, image_url, display_order, is_primary, alt_text, created_at)
             VALUES (gen_random_uuid(), $1,$2,$3,$4,$5, now())`,
            [retailId, image.image_url, image.display_order || 0, Boolean(image.is_primary), image.alt_text || null],
          );
        }
      }

      // Sizes and colours: one stock row per combination, plus the options the product page shows.
      if (Object.keys(breakdown).length) {
        const packs = await client.query(`SELECT variants FROM wholesale_product_pack_sizes WHERE product_id = $1`, [product.id]);
        const colourInfo = new Map<string, { value: string | null; images: unknown }>();
        for (const p of packs.rows) {
          for (const v of Array.isArray(p.variants) ? p.variants : []) {
            if (v?.color != null && !colourInfo.has(String(v.color))) {
              colourInfo.set(String(v.color), { value: v.colorValue || v.color_value || null, images: v.imageIndices ?? v.image_indices ?? null });
            }
          }
        }
        const current = await client.query(`SELECT variation_type, name, display_order FROM retail_product_variations WHERE product_id = $1`, [retailId]);
        const have = new Set(current.rows.map((v: any) => `${v.variation_type}:${v.name}`));
        let order = current.rows.reduce((m: number, v: any) => Math.max(m, num(v.display_order) + 1), 0);
        for (const [key, n] of Object.entries(breakdown)) {
          for (const part of key.split('|')) {
            const at = part.indexOf(':');
            if (at <= 0) continue;
            const type = part.slice(0, at);
            const name = part.slice(at + 1);
            if (have.has(part)) continue;
            have.add(part);
            const colour = /colou?r|renk/i.test(type) ? colourInfo.get(name) : undefined;
            await client.query(
              `INSERT INTO retail_product_variations (id, product_id, variation_type, name, value, is_available, image_indices, display_order)
               VALUES (gen_random_uuid(), $1, $2, $3, $4, true, $5, $6)`,
              [retailId, type, name, colour?.value || name, colour?.images != null ? JSON.stringify(colour.images) : null, order++],
            );
          }
          const row = await client.query(`SELECT id FROM retail_product_inventory WHERE product_id = $1 AND combination_key = $2 LIMIT 1`, [retailId, key]);
          if (row.rows[0]) {
            await client.query(`UPDATE retail_product_inventory SET stock_quantity = COALESCE(stock_quantity, 0) + $2 WHERE id = $1`, [row.rows[0].id, n]);
          } else {
            await client.query(
              `INSERT INTO retail_product_inventory (id, product_id, combination_key, stock_quantity) VALUES (gen_random_uuid(), $1, $2, $3)`,
              [retailId, key, n],
            );
          }
        }
      }

      for (const l of lines) {
        await client.query(
          `INSERT INTO retail_wholesale_imports (retail_brand_id, retail_product_id, wholesale_product_id, order_id, line_index, pieces)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [retail.id, retailId, productId, l.orderId, l.lineIndex, l.pieces],
        );
      }
      await client.query('COMMIT');
      return { id: retailId, slug, pieces, restocked: Boolean(existing), breakdown };
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      if ((err as any)?.code === '23505') throw new ConflictException('These items were just imported. Refresh the page.');
      throw err;
    } finally {
      client.release();
    }
  }

  // ── Seller orders ────────────────────────────────────────────────────────
  // Checkout stores each order's items in `payload.items` (with productId). An
  // order belongs to a seller when any item is one of the seller's products;
  // the seller only ever sees their own lines and totals.

  private orderTables(kind: 'wholesale' | 'retail') {
    return kind === 'wholesale'
      ? { orders: 'local_wholesale_orders', products: 'wholesale_products', brandKey: 'wholesale_brand_id', brands: 'wholesale_brands' as const }
      : { orders: 'local_retail_orders', products: 'retail_products', brandKey: 'retail_brand_id', brands: 'retail_brands' as const };
  }

  private async sellerBrandId(kind: 'wholesale' | 'retail', accountId: string) {
    const brand = await this.findBrand(this.orderTables(kind).brands, accountId);
    if (!brand) throw new NotFoundException('You do not have a store yet.');
    return String(brand.id);
  }

  /** Orders containing at least one of the brand's products, with only the brand's lines kept. */
  private async brandOrderRows(kind: 'wholesale' | 'retail', brandId: string, extraWhere = '', extraParams: unknown[] = []) {
    const t = this.orderTables(kind);
    const rows = await this.db.query(
      `SELECT o.*,
         (SELECT coalesce(jsonb_agg(item), '[]'::jsonb)
            FROM jsonb_array_elements(CASE WHEN jsonb_typeof(o.payload->'items') = 'array' THEN o.payload->'items' ELSE '[]'::jsonb END) AS item
            WHERE (item->>'productId') IN (SELECT id::text FROM ${t.products} WHERE ${t.brandKey} = $1)
         ) AS brand_items
       FROM ${t.orders} o
       WHERE EXISTS (
         SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(o.payload->'items') = 'array' THEN o.payload->'items' ELSE '[]'::jsonb END) AS item
         WHERE (item->>'productId') IN (SELECT id::text FROM ${t.products} WHERE ${t.brandKey} = $1)
       ) ${extraWhere}
       ORDER BY o.created_at DESC`,
      [brandId, ...extraParams],
    );
    return rows.rows.map((row) => this.mapSellerOrder(row));
  }

  private mapSellerOrder(row: any) {
    const items: any[] = Array.isArray(row.brand_items) ? row.brand_items : [];
    const lineTotal = (i: any) => num(i.packPrice || i.unitPrice) * num(i.quantity);
    const payload = row.payload || {};
    return {
      id: row.id,
      orderNumber: row.order_number,
      status: row.status || 'pending',
      paymentStatus: row.payment_status || 'pending',
      customerName: row.customer_name,
      customerEmail: row.customer_email,
      customerPhone: payload.customerPhone || null,
      shippingAddress: payload.shippingAddress || null,
      notes: payload.notes || null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      statusHistory: Array.isArray(row.status_history) ? row.status_history : [],
      items: items.map((i) => ({
        productId: i.productId,
        name: i.productName || 'Product',
        image: i.productImage || null,
        slug: i.productSlug || null,
        quantity: num(i.quantity),
        packLabel: i.packLabel || null,
        packQuantity: num(i.packQuantity) || 1,
        unitPrice: num(i.unitPrice),
        packPrice: num(i.packPrice),
        lineTotal: lineTotal(i),
      })),
      itemCount: items.length,
      brandRevenue: items.reduce((sum, i) => sum + lineTotal(i), 0),
      brandPacks: items.reduce((sum, i) => sum + num(i.quantity), 0),
      totalAmount: num(row.total_amount),
    };
  }

  async sellerOrders(kind: 'wholesale' | 'retail', accountId: string, query: Record<string, string>) {
    const brandId = await this.sellerBrandId(kind, accountId);
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    let all = await this.brandOrderRows(kind, brandId);
    const statusCounts: Record<string, number> = {};
    for (const o of all) statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    if (query.status && query.status !== 'all') all = all.filter((o) => o.status === query.status);
    const needle = String(query.search || '').trim().toLowerCase();
    if (needle) {
      all = all.filter((o) =>
        [o.orderNumber, o.customerName, o.customerEmail].some((v) => String(v || '').toLowerCase().includes(needle)),
      );
    }
    const total = all.length;
    return {
      orders: all.slice((page - 1) * limit, page * limit),
      statusCounts,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  async sellerOrder(kind: 'wholesale' | 'retail', accountId: string, id: string) {
    const brandId = await this.sellerBrandId(kind, accountId);
    const rows = await this.brandOrderRows(kind, brandId, 'AND (o.id::text = $2 OR o.order_number = $2)', [id]);
    if (!rows[0]) throw new NotFoundException('Order not found');
    return rows[0];
  }

  private static readonly NEXT_STATUS: Record<string, string[]> = {
    pending: ['accepted', 'rejected'],
    accepted: ['preparing', 'shipped', 'rejected'],
    preparing: ['shipped'],
    shipped: ['delivered', 'returned'],
    delivered: ['returned'],
    returned: [],
    rejected: [],
    cancelled: [],
  };

  async updateSellerOrderStatus(kind: 'wholesale' | 'retail', accountId: string, id: string, status: string, note = '') {
    const order = await this.sellerOrder(kind, accountId, id);
    const allowed = SellerService.NEXT_STATUS[order.status] || [];
    if (!allowed.includes(status)) {
      throw new BadRequestException(
        allowed.length
          ? `An order that is ${order.status} can only move to: ${allowed.join(', ')}.`
          : `This order is ${order.status} and can no longer change.`,
      );
    }
    if (status === 'rejected' && !note.trim()) throw new BadRequestException('Tell the buyer why the order is rejected.');
    const entry = JSON.stringify([{ status, at: new Date().toISOString(), by: 'seller', ...(note.trim() ? { note: note.trim().slice(0, 500) } : {}) }]);
    await this.db.query(
      `UPDATE ${this.orderTables(kind).orders} SET status = $2, updated_at = now(),
         status_history = coalesce(status_history, '[]'::jsonb) || $3::jsonb
       WHERE id = $1`,
      [order.id, status, entry],
    );
    // A rejected wholesale order gives this seller's packages back to their inventory.
    if (kind === 'wholesale' && STOCK_RETURN_STATUSES.includes(status)) {
      await releaseWholesaleOrderStock(this.db, order.id, await this.sellerBrandId(kind, accountId));
    }
    const site = process.env.FRONTEND_URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
    const words: Record<string, string> = {
      accepted: 'The seller accepted your order and is getting it ready.',
      preparing: 'The seller is preparing your items.',
      shipped: 'Your items are on the way.',
      delivered: 'Your items were delivered. We hope you like them.',
      rejected: `The seller could not fulfil their part of your order${note.trim() ? `: ${note.trim()}` : '.'}`,
      returned: 'The return for your items was recorded.',
    };
    void this.mailer.sendOrderEmail({
      to: order.customerEmail,
      subject: `Order #${order.orderNumber}: ${status}`,
      heading: `Your order is ${status}`,
      intro: words[status] || `Your order is now ${status}.`,
      rows: [['Order', `#${order.orderNumber}`]],
      ctaLabel: 'Track your order',
      ctaUrl:
        kind === 'wholesale'
          ? `${site}/wholesale/track-order?order=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(order.customerEmail || '')}`
          : `${site}/retail/orders`,
    });
    return this.sellerOrder(kind, accountId, order.id);
  }

  async sellerAnalytics(kind: 'wholesale' | 'retail', accountId: string, query: Record<string, string> = {}) {
    const brandId = await this.sellerBrandId(kind, accountId);
    const days = query.dateRange === 'last-7-days' ? 7 : query.dateRange === 'last-90-days' ? 90 : query.dateRange === 'all-time' ? 3650 : 30;
    const all = await this.brandOrderRows(kind, brandId);
    const now = Date.now();
    const inWindow = (o: any, from: number, to: number) => {
      const t = new Date(o.createdAt).getTime();
      return t >= from && t < to;
    };
    const live = (o: any) => !['rejected', 'cancelled', 'returned'].includes(o.status);
    const cur = all.filter((o) => live(o) && inWindow(o, now - days * 864e5, now + 1));
    const prev = all.filter((o) => live(o) && inWindow(o, now - 2 * days * 864e5, now - days * 864e5));
    const sum = (list: any[], key: 'brandRevenue' | 'brandPacks') => list.reduce((a, o) => a + o[key], 0);
    const products = new Map<string, any>();
    for (const o of cur) {
      for (const i of o.items) {
        const p = products.get(i.productId) || { productId: i.productId, name: i.name, image: i.image || '', revenue: 0, orders: 0, packs: 0 };
        p.revenue += i.lineTotal;
        p.orders += 1;
        p.packs += i.quantity;
        products.set(i.productId, p);
      }
    }
    const byStatus: Record<string, number> = { pending: 0, confirmed: 0, processing: 0, shipped: 0, delivered: 0, cancelled: 0 };
    for (const o of all) {
      const key = o.status === 'accepted' ? 'confirmed' : o.status === 'preparing' ? 'processing' : ['rejected', 'returned'].includes(o.status) ? 'cancelled' : o.status;
      byStatus[key] = (byStatus[key] || 0) + 1;
    }
    const revenue = sum(cur, 'brandRevenue');
    const prevRevenue = sum(prev, 'brandRevenue');
    return {
      kpis: {
        totalRevenue: revenue,
        totalOrders: cur.length,
        averageOrderValue: cur.length ? revenue / cur.length : 0,
        totalPacks: sum(cur, 'brandPacks'),
        previousRevenue: prevRevenue,
        previousOrders: prev.length,
        previousAOV: prev.length ? prevRevenue / prev.length : 0,
        previousPacks: sum(prev, 'brandPacks'),
      },
      topProducts: [...products.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
      recentOrders: all.slice(0, 6).map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        status: o.status,
        createdAt: o.createdAt,
        brandRevenue: o.brandRevenue,
        brandPacks: o.brandPacks,
      })),
      ordersByStatus: byStatus,
    };
  }

  async saveProductImage(
    table: 'wholesale_product_images' | 'retail_product_images',
    productId: string,
    url: string,
    displayOrder = 0,
    meta?: { isPrimary?: boolean; colorName?: string | null; colorValue?: string | null },
  ) {
    const isPrimary = meta?.isPrimary ?? displayOrder === 0;
    if (isPrimary) {
      await this.db.query(`UPDATE ${table} SET is_primary = false WHERE product_id = $1`, [productId]);
    }
    await this.db.query(
      `INSERT INTO ${table} (id, product_id, image_url, display_order, is_primary, color_name, color_value, created_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, now())`,
      [
        productId,
        url,
        displayOrder,
        Boolean(isPrimary),
        meta?.colorName || null,
        meta?.colorValue || null,
      ],
    );
    return {
      url,
      image_url: url,
      displayOrder,
      isPrimary: Boolean(isPrimary),
      colorName: meta?.colorName || null,
      colorValue: meta?.colorValue || null,
    };
  }

  /**
   * One deletable wholesale account with packs (fixed / mixed / both), sample
   * orders, messages and notifications so the seller dashboard looks filled.
   * Login: demo.wholesaler@gedikpasa.test / DemoSeller123!
   * Delete from Admin → Users when finished exploring.
   */
  private async seedShowcaseWholesaler() {
    const email = SHOWCASE_WHOLESALER.email;
    const existing = await this.db.query(`SELECT id FROM local_accounts WHERE lower(email) = lower($1)`, [email]);
    if (existing.rows[0]) {
      this.logger.log(`Showcase wholesaler already present (${email})`);
      return;
    }

    const passwordHash = await bcrypt.hash(SHOWCASE_WHOLESALER.password, 10);
    const account = await this.db.query(
      `INSERT INTO local_accounts (email, password_hash, full_name, is_admin, account_status)
       VALUES ($1, $2, $3, false, 'approved') RETURNING id`,
      [email, passwordHash, 'Demo Wholesaler'],
    );
    const accountId = account.rows[0].id;

    const cat = await this.db.query(
      `SELECT id, name FROM categories WHERE coalesce(is_active, true) = true ORDER BY display_order NULLS LAST, name LIMIT 1`,
    );
    const categoryId = cat.rows[0]?.id || null;
    const categoryName = cat.rows[0]?.name || 'Footwear';

    const brand = await this.db.query(
      `INSERT INTO wholesale_brands
        (id, user_id, brand_name, display_name, description, country, contact_email, phone, website,
         category, category_name, category_ids, company_name, tax_number, tax_office, authorized_person,
         business_type, status, created_at, updated_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, 'Turkey', $5, '+90 555 010 2030', null,
         $6, $7, $8, 'Studio Demo Ticaret Ltd.', '1234567890', 'Kadıköy', 'Demo Owner',
         'limited', 'approved', now(), now())
       RETURNING id, brand_name, display_name`,
      [
        accountId,
        SHOWCASE_WHOLESALER.brandHandle,
        SHOWCASE_WHOLESALER.displayName,
        'Deletable showcase store — fixed packs, mixed packs, MOQ, orders and messages for dashboard demos.',
        email,
        categoryId,
        categoryName,
        categoryId ? String(categoryId) : null,
      ],
    );
    const brandId = brand.rows[0].id;

    const img = (label: string, bg = 'E2E8F0') =>
      `https://placehold.co/800x800/${bg}/0F172A/png?text=${encodeURIComponent(label)}`;

    const productSpecs: Array<{
      name: string;
      slug: string;
      price: number;
      moq: number;
      stock: number;
      sale?: number;
      packs: any[];
      images: string[];
    }> = [
      {
        name: 'Atlas Mesh Casual',
        slug: 'atlas-mesh-casual-showcase',
        price: 100,
        moq: 50,
        stock: 240,
        sale: 10,
        images: [img('Atlas+White', 'F8FAFC'), img('Atlas+Blue', 'DBEAFE')],
        packs: [
          {
            label: '9 pieces',
            quantity: 9,
            packPrice: 810,
            unitPrice: 90,
            isPopular: true,
            hasFixedQuantities: true,
            allowBuyerMix: false,
            selectableVariationTypes: [],
            variants: [
              { color: 'White', colorValue: '#F8FAFC', size: '42', stock: 40, fixedQuantity: 3 },
              { color: 'White', colorValue: '#F8FAFC', size: '44', stock: 40, fixedQuantity: 3 },
              { color: 'Alice Blue', colorValue: '#F0F8FF', size: '40', stock: 30, fixedQuantity: 3 },
            ],
          },
        ],
      },
      {
        name: 'Nova Runner Mix Pack',
        slug: 'nova-runner-mix-showcase',
        price: 85,
        moq: 24,
        stock: 180,
        images: [img('Nova+Black', '1E293B'), img('Nova+Gray', '94A3B8')],
        packs: [
          {
            label: '12 pieces',
            quantity: 12,
            packPrice: 960,
            unitPrice: 80,
            isBestValue: true,
            hasFixedQuantities: false,
            allowBuyerMix: true,
            selectableVariationTypes: [],
            variants: [
              { color: 'Black', colorValue: '#0F172A', size: '41', stock: 60, fixedQuantity: 0 },
              { color: 'Black', colorValue: '#0F172A', size: '43', stock: 50, fixedQuantity: 0 },
              { color: 'Slate', colorValue: '#64748B', size: '42', stock: 40, fixedQuantity: 0 },
              { color: 'Slate', colorValue: '#64748B', size: '44', stock: 30, fixedQuantity: 0 },
            ],
          },
        ],
      },
      {
        name: 'Flex City Slip-On',
        slug: 'flex-city-slipon-showcase',
        price: 70,
        moq: 36,
        stock: 200,
        images: [img('Flex+Tan', 'D6C3A8'), img('Flex+Navy', '1E3A5F')],
        packs: [
          {
            label: '12 pieces',
            quantity: 12,
            packPrice: 780,
            unitPrice: 65,
            hasFixedQuantities: true,
            allowBuyerMix: true,
            selectableVariationTypes: [],
            variants: [
              { color: 'Tan', colorValue: '#D2B48C', size: '40', stock: 45, fixedQuantity: 4 },
              { color: 'Tan', colorValue: '#D2B48C', size: '42', stock: 45, fixedQuantity: 4 },
              { color: 'Navy', colorValue: '#1E3A5F', size: '41', stock: 40, fixedQuantity: 4 },
            ],
          },
        ],
      },
    ];

    const productIds: string[] = [];
    for (const spec of productSpecs) {
      const slug = await this.uniqueSlug('wholesale_products', spec.slug);
      const inserted = await this.db.query(
        `INSERT INTO wholesale_products (
           id, wholesale_brand_id, category_id, name, slug, description, short_description,
           wholesale_price, sale_percentage, retail_price, vat_rate, min_order_quantity, stock_quantity,
           track_inventory, status, created_at, updated_at
         ) VALUES (
           gen_random_uuid(), $1, $2, $3, $4, $5, $6,
           $7, $8, $9, 20, $10, $11,
           true, 'active', now(), now()
         ) RETURNING id`,
        [
          brandId,
          categoryId,
          spec.name,
          slug,
          `${spec.name} — showcase listing with wholesale packs (safe to delete with the demo account).`,
          `Wholesale ${spec.name} with MOQ ${spec.moq}.`,
          spec.price,
          spec.sale ?? null,
          spec.price * 2,
          spec.moq,
          spec.stock,
        ],
      );
      const productId = inserted.rows[0].id;
      productIds.push(productId);
      await this.savePacks(
        productId,
        spec.packs.map((p, i) => ({
          ...p,
          isAvailable: true,
          displayOrder: i,
          variants: p.variants.map((v: any, vi: number) => ({
            ...v,
            id: `${i}-${vi}`,
            imageIndices: [0],
            displayOrder: vi,
          })),
        })),
      );
      for (let i = 0; i < spec.images.length; i++) {
        const firstColor = spec.packs[0]?.variants?.[0];
        const otherColor = spec.packs[0]?.variants?.find((v: any) => v.color !== firstColor?.color);
        const colorMeta = i === 0 ? firstColor : otherColor || firstColor;
        await this.saveProductImage('wholesale_product_images', productId, spec.images[i], i, {
          isPrimary: i === 0,
          colorName: colorMeta?.color || null,
          colorValue: colorMeta?.colorValue || null,
        });
      }
    }

    // Sample orders for analytics / orders list
    const orderStatuses = ['pending', 'confirmed', 'shipped', 'delivered'] as const;
    for (let i = 0; i < orderStatuses.length; i++) {
      const pid = productIds[i % productIds.length];
      const qty = 2 + i;
      const packPrice = 810 - i * 20;
      await this.db.query(
        `INSERT INTO local_wholesale_orders
          (id, account_id, order_number, status, payment_status, customer_email, customer_name, payload, subtotal, total_amount, created_at, updated_at)
         VALUES (gen_random_uuid(), $1, $2, $3, 'paid', $4, $5, $6::jsonb, $7, $7, now() - ($8 || ' days')::interval, now())`,
        [
          accountId,
          `WS-DEMO-${1000 + i}`,
          orderStatuses[i],
          `buyer${i + 1}@example.com`,
          `Demo Buyer ${i + 1}`,
          JSON.stringify({
            customerPhone: '+90 532 000 000' + i,
            shippingAddress: {
              addressLine1: 'Demo Cad. No ' + (10 + i),
              city: 'Istanbul',
              postalCode: '3400' + i,
              country: 'Turkey',
            },
            notes: 'Showcase order — safe to delete',
            items: [
              {
                productId: pid,
                productName: productSpecs[i % productSpecs.length].name,
                productSlug: productSpecs[i % productSpecs.length].slug,
                productImage: productSpecs[i % productSpecs.length].images[0],
                quantity: qty,
                packLabel: 'Pack',
                packQuantity: productSpecs[i % productSpecs.length].packs[0].quantity,
                unitPrice: packPrice / productSpecs[i % productSpecs.length].packs[0].quantity,
                packPrice,
              },
            ],
          }),
          packPrice * qty,
          String(3 + i * 4),
        ],
      );
    }

    // Buyer message thread
    const buyer = await this.db.query(
      `INSERT INTO local_accounts (email, password_hash, full_name, is_admin, account_status)
       VALUES ($1, $2, 'Demo Buyer', false, 'approved')
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      ['demo.buyer@gedikpasa.test', passwordHash],
    );
    let buyerId = buyer.rows[0]?.id;
    if (!buyerId) {
      const found = await this.db.query(`SELECT id FROM local_accounts WHERE lower(email)=lower($1)`, [
        'demo.buyer@gedikpasa.test',
      ]);
      buyerId = found.rows[0]?.id;
    }
    if (buyerId) {
      const thread = await this.db.query(
        `INSERT INTO brand_message_threads
          (scope, brand_id, customer_user_id, customer_name, customer_email, subject, seller_unread, customer_unread, last_message_at)
         VALUES ('wholesale', $1, $2, 'Demo Buyer', 'demo.buyer@gedikpasa.test', 'MOQ and pack mix question', 1, 0, now())
         RETURNING id`,
        [brandId, buyerId],
      );
      await this.db.query(
        `INSERT INTO brand_messages (thread_id, sender_role, sender_user_id, body) VALUES
          ($1, 'customer', $2, 'Hi — can I order the Atlas Mesh as a fixed pack with MOQ 50?'),
          ($1, 'seller', $3, 'Yes. The 9-piece fixed pack auto-selects enough packs to meet MOQ. Happy to help.')`,
        [thread.rows[0].id, buyerId, accountId],
      );
    }

    await this.db.query(
      `INSERT INTO seller_notifications (scope, brand_id, type, title, body, created_at)
       VALUES
         ('wholesale', $1, 'info', 'Welcome to your showcase store', 'Explore products, orders, analytics and messages. Delete this account anytime from Admin → Users.', now()),
         ('wholesale', $1, 'order', 'New order WS-DEMO-1000', 'A sample pending order is waiting in Orders.', now() - interval '1 hour')`,
      [brandId],
    );

    this.logger.log(
      `Showcase wholesaler ready → ${SHOWCASE_WHOLESALER.email} / ${SHOWCASE_WHOLESALER.password} (brand ${SHOWCASE_WHOLESALER.brandHandle})`,
    );
  }

  private async seedDummyCatalog() {
    await this.db.query(
      `UPDATE categories SET description = 'Demo details for ' || name WHERE description IS NULL`,
    );
    await this.db.query(`UPDATE categories SET image_url = $1 WHERE image_url IS NULL`, [PLACEHOLDER]);
    const wholesaleBrand = await this.db.query(
      `SELECT id FROM wholesale_brands WHERE status = 'approved' ORDER BY created_at NULLS LAST LIMIT 1`,
    );
    const retailBrand = await this.db.query(
      `SELECT id FROM retail_brands WHERE status = 'approved' ORDER BY created_at NULLS LAST LIMIT 1`,
    );
    const missingWholesale = wholesaleBrand.rows[0]
      ? await this.db.query(
          `SELECT c.* FROM categories c
           WHERE coalesce(c.is_active, true) = true
             AND NOT EXISTS (
               SELECT 1 FROM wholesale_products p
               WHERE p.category_id = c.id AND p.status = 'active' AND (p.deleted_at IS NULL OR p.deleted_at = '')
             )`,
        )
      : { rows: [] };
    for (const category of missingWholesale.rows) {
      await this.insertDemoProduct('wholesale', wholesaleBrand.rows[0].id, category);
    }
    const missingRetail = retailBrand.rows[0]
      ? await this.db.query(
          `SELECT c.* FROM categories c
           WHERE coalesce(c.is_active, true) = true
             AND NOT EXISTS (
               SELECT 1 FROM retail_products p
               WHERE p.category_id = c.id AND p.status = 'active' AND (p.deleted_at IS NULL OR p.deleted_at = '')
             )`,
        )
      : { rows: [] };
    for (const category of missingRetail.rows) {
      await this.insertDemoProduct('retail', retailBrand.rows[0].id, category);
    }
  }

  private async insertDemoProduct(kind: 'wholesale' | 'retail', brandId: string, category: any) {
    const sub = await this.db.query(
      `SELECT id FROM subcategories WHERE category_id = $1 ORDER BY display_order NULLS LAST LIMIT 1`,
      [category.id],
    );
    const slug = await this.uniqueSlug(
      kind === 'wholesale' ? 'wholesale_products' : 'retail_products',
      `demo-${category.slug || 'category'}`,
    );
    const name = `Demo ${category.name}`;
    if (kind === 'wholesale') {
      const inserted = await this.db.query(
        `INSERT INTO wholesale_products (
           id, wholesale_brand_id, category_id, subcategory_id, name, slug, description, short_description,
           wholesale_price, stock_quantity, status, created_at, updated_at
         ) VALUES (gen_random_uuid(), $1,$2,$3,$4,$5,$6,$6,100,10,'active', now(), now()) RETURNING id`,
        [brandId, category.id, sub.rows[0]?.id || null, name, slug, `Demo product for ${category.name}`],
      );
      await this.saveProductImage('wholesale_product_images', inserted.rows[0].id, PLACEHOLDER, 0);
      return;
    }
    const inserted = await this.db.query(
      `INSERT INTO retail_products (
         id, retail_brand_id, category_id, subcategory_id, name, slug, description, short_description,
         retail_price, stock_quantity, status, created_at, updated_at
       ) VALUES (gen_random_uuid(), $1,$2,$3,$4,$5,$6,$6,120,10,'active', now(), now()) RETURNING id`,
      [brandId, category.id, sub.rows[0]?.id || null, name, slug, `Demo product for ${category.name}`],
    );
    await this.saveProductImage('retail_product_images', inserted.rows[0].id, PLACEHOLDER, 0);
  }

  private brandTable(scope: 'wholesale' | 'retail') {
    return scope === 'wholesale' ? 'wholesale_brands' : 'retail_brands';
  }

  private mapThread(row: any, messages: any[] = []) {
    return {
      id: row.id,
      scope: row.scope,
      brandId: row.brand_id,
      brandName: row.brand_name || null,
      displayName: row.display_name || null,
      logoUrl: rewriteUrl(row.logo_url),
      customerUserId: row.customer_user_id,
      customerName: row.customer_name,
      customerEmail: row.customer_email,
      subject: row.subject,
      status: row.status,
      sellerUnread: num(row.seller_unread),
      customerUnread: num(row.customer_unread),
      lastMessageAt: row.last_message_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      preview: row.preview || null,
      messages: messages.map((m) => ({
        id: m.id,
        senderRole: m.sender_role,
        senderUserId: m.sender_user_id,
        body: m.body,
        createdAt: m.created_at,
      })),
    };
  }

  private async loadMessages(threadId: string) {
    const rows = await this.db.query(
      `SELECT * FROM brand_messages WHERE thread_id = $1 ORDER BY created_at ASC`,
      [threadId],
    );
    return rows.rows;
  }

  private async ownedBrandId(scope: 'wholesale' | 'retail', userId: string) {
    const brand = await this.findBrand(this.brandTable(scope), userId);
    if (!brand?.id) throw new NotFoundException('Brand not found');
    return String(brand.id);
  }

  async startBrandMessage(
    scope: 'wholesale' | 'retail',
    brandId: string,
    user: { sub: string; email?: string; name?: string },
    body: { subject?: string; body?: string; customerName?: string; customerEmail?: string },
  ) {
    const subject = String(body.subject || '').trim();
    const text = String(body.body || '').trim();
    if (subject.length < 3 || subject.length > 160) throw new BadRequestException('Subject must be 3–160 characters.');
    if (text.length < 5 || text.length > 4000) throw new BadRequestException('Message must be 5–4000 characters.');

    const brand = await this.db.query(
      `SELECT id, user_id, display_name, brand_name FROM ${this.brandTable(scope)} WHERE id = $1 AND status = 'approved' LIMIT 1`,
      [brandId],
    );
    if (!brand.rows[0]) throw new NotFoundException('Brand not found');
    if (String(brand.rows[0].user_id) === String(user.sub)) {
      throw new BadRequestException('You cannot message your own store.');
    }

    const account = await this.db.query(`SELECT full_name, email FROM local_accounts WHERE id = $1 LIMIT 1`, [user.sub]);
    const customerName =
      String(body.customerName || '').trim() ||
      account.rows[0]?.full_name ||
      user.name ||
      'Customer';
    const customerEmail =
      String(body.customerEmail || '').trim() ||
      account.rows[0]?.email ||
      user.email ||
      null;

    const thread = await this.db.query(
      `INSERT INTO brand_message_threads (
         scope, brand_id, customer_user_id, customer_name, customer_email, subject, seller_unread, customer_unread, last_message_at
       ) VALUES ($1,$2,$3,$4,$5,$6,1,0,now())
       RETURNING *`,
      [scope, brandId, user.sub, customerName, customerEmail, subject],
    );
    await this.db.query(
      `INSERT INTO brand_messages (thread_id, sender_role, sender_user_id, body) VALUES ($1,'customer',$2,$3)`,
      [thread.rows[0].id, user.sub, text],
    );
    const messages = await this.loadMessages(thread.rows[0].id);
    return this.mapThread({ ...thread.rows[0], brand_name: brand.rows[0].brand_name, display_name: brand.rows[0].display_name }, messages);
  }

  async listSellerMessageThreads(scope: 'wholesale' | 'retail', userId: string) {
    const brandId = await this.ownedBrandId(scope, userId);
    const rows = await this.db.query(
      `SELECT t.*,
              (SELECT m.body FROM brand_messages m WHERE m.thread_id = t.id ORDER BY m.created_at DESC LIMIT 1) AS preview
       FROM brand_message_threads t
       WHERE t.scope = $1 AND t.brand_id = $2
       ORDER BY t.last_message_at DESC NULLS LAST
       LIMIT 100`,
      [scope, brandId],
    );
    return rows.rows.map((row) => this.mapThread(row));
  }

  async getSellerMessageThread(scope: 'wholesale' | 'retail', userId: string, threadId: string) {
    const brandId = await this.ownedBrandId(scope, userId);
    const rows = await this.db.query(
      `SELECT * FROM brand_message_threads WHERE id = $1 AND scope = $2 AND brand_id = $3 LIMIT 1`,
      [threadId, scope, brandId],
    );
    if (!rows.rows[0]) throw new NotFoundException('Conversation not found');
    await this.db.query(
      `UPDATE brand_message_threads SET seller_unread = 0, updated_at = now() WHERE id = $1`,
      [threadId],
    );
    const messages = await this.loadMessages(threadId);
    return this.mapThread({ ...rows.rows[0], seller_unread: 0 }, messages);
  }

  async replySellerMessage(scope: 'wholesale' | 'retail', userId: string, threadId: string, body: { body?: string }) {
    const text = String(body.body || '').trim();
    if (text.length < 1 || text.length > 4000) throw new BadRequestException('Reply must be 1–4000 characters.');
    const brandId = await this.ownedBrandId(scope, userId);
    const rows = await this.db.query(
      `SELECT * FROM brand_message_threads WHERE id = $1 AND scope = $2 AND brand_id = $3 LIMIT 1`,
      [threadId, scope, brandId],
    );
    if (!rows.rows[0]) throw new NotFoundException('Conversation not found');
    await this.db.query(
      `INSERT INTO brand_messages (thread_id, sender_role, sender_user_id, body) VALUES ($1,'seller',$2,$3)`,
      [threadId, userId, text],
    );
    await this.db.query(
      `UPDATE brand_message_threads
       SET status = 'replied', customer_unread = coalesce(customer_unread,0) + 1, seller_unread = 0,
           last_message_at = now(), updated_at = now()
       WHERE id = $1`,
      [threadId],
    );
    return this.getSellerMessageThread(scope, userId, threadId);
  }

  async listCustomerMessageThreads(userId: string) {
    const rows = await this.db.query(
      `SELECT t.*,
              CASE WHEN t.scope = 'wholesale' THEN wb.brand_name ELSE rb.brand_name END AS brand_name,
              CASE WHEN t.scope = 'wholesale' THEN wb.display_name ELSE rb.display_name END AS display_name,
              CASE WHEN t.scope = 'wholesale' THEN wb.logo_url ELSE rb.logo_url END AS logo_url,
              (SELECT m.body FROM brand_messages m WHERE m.thread_id = t.id ORDER BY m.created_at DESC LIMIT 1) AS preview
       FROM brand_message_threads t
       LEFT JOIN wholesale_brands wb ON t.scope = 'wholesale' AND wb.id = t.brand_id
       LEFT JOIN retail_brands rb ON t.scope = 'retail' AND rb.id = t.brand_id
       WHERE t.customer_user_id = $1
       ORDER BY t.last_message_at DESC NULLS LAST
       LIMIT 100`,
      [userId],
    );
    return rows.rows.map((row) => this.mapThread(row));
  }

  async getCustomerMessageThread(userId: string, threadId: string) {
    const rows = await this.db.query(
      `SELECT t.*,
              CASE WHEN t.scope = 'wholesale' THEN wb.brand_name ELSE rb.brand_name END AS brand_name,
              CASE WHEN t.scope = 'wholesale' THEN wb.display_name ELSE rb.display_name END AS display_name,
              CASE WHEN t.scope = 'wholesale' THEN wb.logo_url ELSE rb.logo_url END AS logo_url
       FROM brand_message_threads t
       LEFT JOIN wholesale_brands wb ON t.scope = 'wholesale' AND wb.id = t.brand_id
       LEFT JOIN retail_brands rb ON t.scope = 'retail' AND rb.id = t.brand_id
       WHERE t.id = $1 AND t.customer_user_id = $2
       LIMIT 1`,
      [threadId, userId],
    );
    if (!rows.rows[0]) throw new NotFoundException('Conversation not found');
    await this.db.query(
      `UPDATE brand_message_threads SET customer_unread = 0, updated_at = now() WHERE id = $1`,
      [threadId],
    );
    const messages = await this.loadMessages(threadId);
    return this.mapThread({ ...rows.rows[0], customer_unread: 0 }, messages);
  }

  async replyCustomerMessage(userId: string, threadId: string, body: { body?: string }) {
    const text = String(body.body || '').trim();
    if (text.length < 1 || text.length > 4000) throw new BadRequestException('Reply must be 1–4000 characters.');
    const rows = await this.db.query(
      `SELECT * FROM brand_message_threads WHERE id = $1 AND customer_user_id = $2 LIMIT 1`,
      [threadId, userId],
    );
    if (!rows.rows[0]) throw new NotFoundException('Conversation not found');
    await this.db.query(
      `INSERT INTO brand_messages (thread_id, sender_role, sender_user_id, body) VALUES ($1,'customer',$2,$3)`,
      [threadId, userId, text],
    );
    await this.db.query(
      `UPDATE brand_message_threads
       SET status = 'open', seller_unread = coalesce(seller_unread,0) + 1, customer_unread = 0,
           last_message_at = now(), updated_at = now()
       WHERE id = $1`,
      [threadId],
    );
    return this.getCustomerMessageThread(userId, threadId);
  }

  /** RFQs routed to this wholesale brand (category / similar products match). */
  async listSellerRfqs(accountId: string) {
    const brand = await this.findBrand('wholesale_brands', accountId);
    if (!brand) return { rfqs: [] };
    const rows = await this.db.query(
      `SELECT r.id, r.reference, r.product, r.category, r.quantity, r.unit, r.target_price,
              r.city, r.payment_term, r.description, r.company, r.contact_name, r.contact,
              r.status, r.created_at, rec.created_at AS notified_at
       FROM wholesale_rfq_recipients rec
       INNER JOIN wholesale_rfqs r ON r.id = rec.rfq_id
       WHERE rec.brand_id = $1
       ORDER BY r.created_at DESC
       LIMIT 100`,
      [brand.id],
    );
    return {
      rfqs: rows.rows.map((r) => ({
        id: r.id,
        reference: r.reference,
        product: r.product,
        category: r.category,
        quantity: num(r.quantity),
        unit: r.unit || 'pieces',
        targetPrice: r.target_price != null ? num(r.target_price) : null,
        city: r.city,
        paymentTerm: r.payment_term,
        description: r.description,
        company: r.company,
        contactName: r.contact_name,
        contact: r.contact,
        status: r.status || 'open',
        createdAt: r.created_at,
        notifiedAt: r.notified_at,
      })),
    };
  }

  async listSellerNotifications(scope: 'wholesale' | 'retail', accountId: string) {
    const brand = await this.findBrand(this.brandTable(scope), accountId);
    if (!brand) return { notifications: [], unreadCount: 0 };
    const rows = await this.db.query(
      `SELECT * FROM seller_notifications
       WHERE scope = $1 AND brand_id = $2
       ORDER BY created_at DESC
       LIMIT 100`,
      [scope, brand.id],
    );
    const notifications = rows.rows.map((row) => ({
      id: row.id,
      type: row.type,
      title: row.title,
      body: row.body,
      productId: row.product_id || null,
      readAt: row.read_at || null,
      createdAt: row.created_at,
    }));
    return {
      notifications,
      unreadCount: notifications.filter((n) => !n.readAt).length,
    };
  }

  async sellerNotificationSummary(scope: 'wholesale' | 'retail', accountId: string) {
    const brand = await this.findBrand(this.brandTable(scope), accountId);
    if (!brand) {
      return { notificationsUnread: 0, messagesUnread: 0, productsAttention: 0 };
    }
    const [notif, messages, products] = await Promise.all([
      this.db.query(
        `SELECT count(*)::int AS n FROM seller_notifications
         WHERE scope = $1 AND brand_id = $2 AND read_at IS NULL`,
        [scope, brand.id],
      ),
      this.db.query(
        `SELECT coalesce(sum(seller_unread), 0)::int AS n FROM brand_message_threads
         WHERE scope = $1 AND brand_id = $2`,
        [scope, brand.id],
      ),
      this.db.query(
        `SELECT count(*)::int AS n FROM ${scope === 'wholesale' ? 'wholesale_products' : 'retail_products'}
         WHERE ${scope === 'wholesale' ? 'wholesale_brand_id' : 'retail_brand_id'} = $1
           AND status IN ('rejected', 'inactive')
           AND (deleted_at IS NULL OR deleted_at::text = '')`,
        [brand.id],
      ),
    ]);
    return {
      notificationsUnread: notif.rows[0]?.n || 0,
      messagesUnread: messages.rows[0]?.n || 0,
      productsAttention: products.rows[0]?.n || 0,
    };
  }

  async markSellerNotificationRead(scope: 'wholesale' | 'retail', accountId: string, notificationId: string) {
    const brand = await this.findBrand(this.brandTable(scope), accountId);
    if (!brand) throw new NotFoundException('Brand not found');
    const rows = await this.db.query(
      `UPDATE seller_notifications
       SET read_at = coalesce(read_at, now())
       WHERE id = $1 AND scope = $2 AND brand_id = $3
       RETURNING id, read_at`,
      [notificationId, scope, brand.id],
    );
    if (!rows.rows[0]) throw new NotFoundException('Notification not found');
    return { id: rows.rows[0].id, readAt: rows.rows[0].read_at };
  }

  async markAllSellerNotificationsRead(scope: 'wholesale' | 'retail', accountId: string) {
    const brand = await this.findBrand(this.brandTable(scope), accountId);
    if (!brand) return { updated: 0 };
    const rows = await this.db.query(
      `UPDATE seller_notifications
       SET read_at = now()
       WHERE scope = $1 AND brand_id = $2 AND read_at IS NULL`,
      [scope, brand.id],
    );
    return { updated: rows.rowCount || 0 };
  }

  // ── Product bulk import / API pull ──────────────────────────────────────

  private assertImportScope(scope: string): ImportScope {
    if (scope !== 'wholesale' && scope !== 'retail') {
      throw new BadRequestException('scope must be wholesale or retail');
    }
    return scope;
  }

  private async brandForImport(scope: ImportScope, accountId: string) {
    const table = scope === 'wholesale' ? 'wholesale_brands' : 'retail_brands';
    const brand = await this.findBrand(table, accountId);
    if (!brand) throw new BadRequestException('Register and get your brand approved before importing products');
    return brand;
  }

  importTemplateCsv(scopeRaw: string) {
    const scope = this.assertImportScope(scopeRaw || 'wholesale');
    return { filename: `product-import-template-${scope}.csv`, content: buildTemplateCsv(scope), columns: templateColumns(scope) };
  }

  importTemplateXlsx(scopeRaw: string): { filename: string; buffer: Buffer; columns: string[] } {
    const scope = this.assertImportScope(scopeRaw || 'wholesale');
    const cols = templateColumns(scope);
    const reqRow = requirementRowForScope(scope);
    const sample = sampleRowForScope(scope);
    const productSheet = XLSX.utils.json_to_sheet([reqRow, sample], { header: cols });
    const guideSheet = XLSX.utils.json_to_sheet(fieldGuideRows(scope));
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, productSheet, 'Products');
    XLSX.utils.book_append_sheet(book, guideSheet, 'Field_guide');
    const buffer = XLSX.write(book, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
    return { filename: `product-import-template-${scope}.xlsx`, buffer, columns: cols };
  }

  private mapImportJob(row: any) {
    return {
      id: row.id,
      scope: row.scope,
      brandId: row.brand_id,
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
    };
  }

  async myImportJobs(accountId: string, scopeRaw?: string) {
    const scope = scopeRaw ? this.assertImportScope(scopeRaw) : null;
    const brandWs = await this.findBrand('wholesale_brands', accountId);
    const brandRt = await this.findBrand('retail_brands', accountId);
    const brandIds = [brandWs?.id, brandRt?.id].filter(Boolean);
    if (!brandIds.length) return { jobs: [] };
    const params: any[] = [brandIds];
    let sql = `SELECT * FROM product_import_jobs WHERE brand_id = ANY($1::uuid[])`;
    if (scope) {
      params.push(scope);
      sql += ` AND scope = $${params.length}`;
    }
    sql += ` ORDER BY created_at DESC LIMIT 50`;
    const rows = await this.db.query(sql, params);
    return { jobs: rows.rows.map((r) => this.mapImportJob(r)) };
  }

  private async insertImportRows(jobId: string, rows: Record<string, any>[], columnMap: Record<string, string>) {
    const limited = rows.slice(0, MAX_IMPORT_ROWS);
    for (let i = 0; i < limited.length; i++) {
      const raw = limited[i];
      const normalized = applyColumnMap(raw, columnMap);
      await this.db.query(
        `INSERT INTO product_import_rows (id, job_id, row_index, raw, normalized, status, created_at, updated_at)
         VALUES (gen_random_uuid(), $1, $2, $3::jsonb, $4::jsonb, 'pending', now(), now())`,
        [jobId, i, JSON.stringify(raw), JSON.stringify(normalized)],
      );
    }
    return limited.length;
  }

  async uploadImportFile(
    accountId: string,
    scopeRaw: string,
    file: Express.Multer.File,
    fileUrl?: string | null,
  ) {
    const scope = this.assertImportScope(scopeRaw);
    const brand = await this.brandForImport(scope, accountId);
    if (!file?.buffer?.length) throw new BadRequestException('File is required');
    const name = String(file.originalname || 'upload').toLowerCase();
    const isCsv = name.endsWith('.csv') || file.mimetype?.includes('csv');
    const isXlsx =
      name.endsWith('.xlsx') ||
      name.endsWith('.xls') ||
      file.mimetype?.includes('spreadsheet') ||
      file.mimetype?.includes('excel');
    if (!isCsv && !isXlsx) throw new BadRequestException('Only CSV or Excel (.xlsx) files are allowed');

    let headers: string[] = [];
    let dataRows: Record<string, any>[] = [];
    try {
      if (isCsv) {
        const parsed = parseCsv(file.buffer.toString('utf8'));
        headers = parsed.headers;
        dataRows = parsed.rows;
      } else {
        const book = XLSX.read(file.buffer, { type: 'buffer' });
        const sheetName =
          book.SheetNames.find((n) => /^products$/i.test(n)) || book.SheetNames[0];
        const sheet = book.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: '' });
        headers = json.length ? Object.keys(json[0]) : [];
        dataRows = filterDataRows(headers, json);
      }
    } catch (e) {
      throw new BadRequestException(`Could not parse file: ${e instanceof Error ? e.message : 'invalid format'}`);
    }

    if (!dataRows.length) throw new BadRequestException('File has no data rows');
    const columnMap = autoColumnMap(headers, scope);
    const matched = headersMatchTemplate(headers, scope);
    const source = isCsv ? 'csv' : 'xlsx';
    const status = matched ? 'pending' : 'mapping';

    const job = await this.db.query(
      `INSERT INTO product_import_jobs
        (id, scope, brand_id, seller_user_id, source, status, original_filename, file_url,
         detected_headers, column_map, row_count, created_at, updated_at)
       VALUES (gen_random_uuid(), $1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,0, now(), now())
       RETURNING *`,
      [
        scope,
        brand.id,
        accountId,
        source,
        status,
        file.originalname || name,
        fileUrl || null,
        JSON.stringify(headers),
        JSON.stringify(columnMap),
      ],
    );
    const jobId = job.rows[0].id;
    const count = await this.insertImportRows(jobId, dataRows, columnMap);
    await this.db.query(`UPDATE product_import_jobs SET row_count=$2, updated_at=now() WHERE id=$1`, [jobId, count]);
    const refreshed = await this.db.query(`SELECT * FROM product_import_jobs WHERE id=$1`, [jobId]);
    return {
      job: this.mapImportJob(refreshed.rows[0]),
      matched,
      message: matched
        ? 'Upload received. Admin will review before products go live.'
        : 'Headers did not fully match the template. File saved for admin to map columns.',
    };
  }

  async connectImportApi(
    accountId: string,
    body: { scope?: string; apiBaseUrl?: string; apiKey?: string; path?: string },
  ) {
    const scope = this.assertImportScope(body.scope || 'wholesale');
    const brand = await this.brandForImport(scope, accountId);
    const base = String(body.apiBaseUrl || '').trim().replace(/\/$/, '');
    const key = String(body.apiKey || '').trim();
    const path = String(body.path || '').trim();
    if (!base) throw new BadRequestException('API base URL is required');
    if (!key) throw new BadRequestException('API key is required');
    let url: URL;
    try {
      url = new URL(path ? `${base}${path.startsWith('/') ? '' : '/'}${path}` : base);
    } catch {
      throw new BadRequestException('Invalid API URL');
    }
    if (!['http:', 'https:'].includes(url.protocol)) throw new BadRequestException('API URL must be http or https');

    const encrypted = encryptApiKey(key);
    const jobIns = await this.db.query(
      `INSERT INTO product_import_jobs
        (id, scope, brand_id, seller_user_id, source, status, api_base_url, api_key_encrypted,
         detected_headers, column_map, row_count, created_at, updated_at)
       VALUES (gen_random_uuid(), $1,$2,$3,'api_pull','pending',$4,$5,'[]'::jsonb,'{}'::jsonb,0, now(), now())
       RETURNING *`,
      [scope, brand.id, accountId, url.toString(), encrypted],
    );
    const jobId = jobIns.rows[0].id;
    let errorSummary: string | null = null;
    let count = 0;
    let headers: string[] = [];
    let columnMap: Record<string, string> = {};
    let status: string = 'pending';

    try {
      const res = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${key}`,
          'X-Api-Key': key,
        },
        signal: AbortSignal.timeout(25000),
      });
      if (!res.ok) {
        errorSummary = `API responded with HTTP ${res.status}`;
        status = 'mapping';
      } else {
        const data = await res.json();
        const products = extractProductsFromApiPayload(data).slice(0, MAX_IMPORT_ROWS);
        if (!products.length) {
          errorSummary = 'API returned no products';
          status = 'mapping';
        } else {
          headers = Object.keys(products[0] || {});
          columnMap = autoColumnMap(headers, scope);
          const matched = headersMatchTemplate(headers, scope);
          status = matched ? 'pending' : 'mapping';
          count = await this.insertImportRows(jobId, products, columnMap);
          if (!matched) errorSummary = 'API fields did not fully match the expected shape; admin will map columns.';
        }
      }
    } catch (e) {
      errorSummary = e instanceof Error ? e.message : 'Failed to fetch API';
      status = 'mapping';
    }

    await this.db.query(
      `UPDATE product_import_jobs
       SET status=$2, row_count=$3, detected_headers=$4::jsonb, column_map=$5::jsonb, error_summary=$6, updated_at=now()
       WHERE id=$1`,
      [jobId, status, count, JSON.stringify(headers), JSON.stringify(columnMap), errorSummary],
    );
    const refreshed = await this.db.query(`SELECT * FROM product_import_jobs WHERE id=$1`, [jobId]);
    return {
      job: this.mapImportJob(refreshed.rows[0]),
      message: errorSummary
        ? `Connection saved. ${errorSummary} Admin will review.`
        : 'Products pulled successfully. Admin will review before they go live.',
      expectedShape: {
        description: 'GET should return a JSON array of products, or { "products": [ ... ] }',
        fields: templateColumns(scope),
      },
    };
  }

  // ── Redeem codes (% off at checkout) ─────────────────────────────────────

  private mapRedeemCode(row: any) {
    if (!row) return null;
    return {
      id: row.id,
      scope: row.scope,
      brandId: row.brand_id,
      accountId: row.account_id,
      productId: row.product_id || null,
      productName: row.product_name || null,
      code: row.code,
      discountPercent: num(row.discount_percent),
      isActive: row.is_active !== false,
      isPublic: row.is_public === true,
      endsAt: row.ends_at || null,
      maxUses: row.max_uses != null ? num(row.max_uses) : null,
      usesCount: num(row.uses_count),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async listRedeemCodes(scope: 'wholesale' | 'retail', accountId: string) {
    const brandTable = scope === 'wholesale' ? 'wholesale_brands' : 'retail_brands';
    const brand = await this.findBrand(brandTable, accountId);
    if (!brand) throw new NotFoundException('Brand not found');
    const productTable = scope === 'wholesale' ? 'wholesale_products' : 'retail_products';
    const rows = await this.db.query(
      `SELECT r.*, p.name AS product_name
       FROM redeem_codes r
       LEFT JOIN ${productTable} p ON p.id = r.product_id
       WHERE r.scope = $1 AND r.brand_id = $2
       ORDER BY r.created_at DESC`,
      [scope, brand.id],
    );
    return { codes: rows.rows.map((r) => this.mapRedeemCode(r)) };
  }

  async createRedeemCode(scope: 'wholesale' | 'retail', accountId: string, body: any) {
    const brandTable = scope === 'wholesale' ? 'wholesale_brands' : 'retail_brands';
    const brand = await this.findBrand(brandTable, accountId);
    if (!brand) throw new NotFoundException('Brand not found');

    const code = String(body?.code || '')
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '');
    if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
      throw new BadRequestException('Code must be 3–32 characters (letters, numbers, - or _).');
    }

    const discountPercent = Number(body?.discountPercent ?? body?.discount_percent);
    if (!Number.isFinite(discountPercent) || discountPercent <= 0 || discountPercent > 100) {
      throw new BadRequestException('Discount percent must be between 1 and 100.');
    }

    let productId: string | null = body?.productId || body?.product_id || null;
    if (productId) {
      const productTable = scope === 'wholesale' ? 'wholesale_products' : 'retail_products';
      const brandKey = scope === 'wholesale' ? 'wholesale_brand_id' : 'retail_brand_id';
      const owned = await this.db.query(
        `SELECT id FROM ${productTable} WHERE id = $1 AND ${brandKey} = $2 LIMIT 1`,
        [productId, brand.id],
      );
      if (!owned.rows[0]) throw new BadRequestException('Product not found for this brand.');
    } else {
      productId = null;
    }

    const maxUsesRaw = body?.maxUses ?? body?.max_uses;
    const maxUses =
      maxUsesRaw === '' || maxUsesRaw == null ? null : Math.max(1, Math.floor(Number(maxUsesRaw)));
    if (maxUsesRaw != null && maxUsesRaw !== '' && (!Number.isFinite(maxUses) || (maxUses as number) < 1)) {
      throw new BadRequestException('Max uses must be a positive number or empty.');
    }

    const endsAt = parseEndsAt(body?.endsAt ?? body?.ends_at);

    try {
      const inserted = await this.db.query(
        `INSERT INTO redeem_codes
           (scope, brand_id, account_id, product_id, code, discount_percent, is_active, max_uses, is_public, ends_at)
         VALUES ($1,$2,$3,$4,$5,$6,true,$7,$8,$9)
         RETURNING *`,
        [scope, brand.id, accountId, productId, code, discountPercent, maxUses, Boolean(body?.isPublic ?? body?.is_public), endsAt],
      );
      return this.mapRedeemCode(inserted.rows[0]);
    } catch (err: any) {
      if (String(err?.code) === '23505') {
        throw new ConflictException('This redeem code already exists for your brand.');
      }
      throw err;
    }
  }

  async updateRedeemCode(scope: 'wholesale' | 'retail', accountId: string, id: string, body: any) {
    const brandTable = scope === 'wholesale' ? 'wholesale_brands' : 'retail_brands';
    const brand = await this.findBrand(brandTable, accountId);
    if (!brand) throw new NotFoundException('Brand not found');
    const current = await this.db.query(
      `SELECT * FROM redeem_codes WHERE id = $1 AND scope = $2 AND brand_id = $3`,
      [id, scope, brand.id],
    );
    if (!current.rows[0]) throw new NotFoundException('Redeem code not found');

    let discountPercent = num(current.rows[0].discount_percent);
    if (body?.discountPercent != null || body?.discount_percent != null) {
      const next = Number(body?.discountPercent ?? body?.discount_percent);
      if (!Number.isFinite(next) || next <= 0 || next > 100) {
        throw new BadRequestException('Discount percent must be between 1 and 100.');
      }
      discountPercent = next;
    }

    const isActive =
      body?.isActive != null || body?.is_active != null
        ? Boolean(body?.isActive ?? body?.is_active)
        : current.rows[0].is_active !== false;

    let maxUses = current.rows[0].max_uses;
    if (body?.maxUses !== undefined || body?.max_uses !== undefined) {
      const raw = body?.maxUses ?? body?.max_uses;
      maxUses = raw === '' || raw == null ? null : Math.max(1, Math.floor(Number(raw)));
    }

    const isPublic =
      body?.isPublic != null || body?.is_public != null ? Boolean(body?.isPublic ?? body?.is_public) : current.rows[0].is_public === true;
    const endsAt = body?.endsAt !== undefined || body?.ends_at !== undefined ? parseEndsAt(body?.endsAt ?? body?.ends_at) : current.rows[0].ends_at;

    const updated = await this.db.query(
      `UPDATE redeem_codes
       SET discount_percent = $2, is_active = $3, max_uses = $4, is_public = $5, ends_at = $6, updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [id, discountPercent, isActive, maxUses, isPublic, endsAt],
    );
    return this.mapRedeemCode(updated.rows[0]);
  }

  async deleteRedeemCode(scope: 'wholesale' | 'retail', accountId: string, id: string) {
    const brandTable = scope === 'wholesale' ? 'wholesale_brands' : 'retail_brands';
    const brand = await this.findBrand(brandTable, accountId);
    if (!brand) throw new NotFoundException('Brand not found');
    const deleted = await this.db.query(
      `DELETE FROM redeem_codes WHERE id = $1 AND scope = $2 AND brand_id = $3 RETURNING id`,
      [id, scope, brand.id],
    );
    if (!deleted.rows[0]) throw new NotFoundException('Redeem code not found');
    return { ok: true };
  }

  async redeemCodesForProduct(scope: 'wholesale' | 'retail', brandId: string | null, productId: string) {
    if (!brandId) return [];
    const rows = await this.db.query(
      `SELECT * FROM redeem_codes
       WHERE scope = $1 AND brand_id = $2 AND is_active = true
         AND (product_id IS NULL OR product_id = $3)
       ORDER BY discount_percent DESC, created_at DESC
       LIMIT 50`,
      [scope, brandId, productId],
    );
    return rows.rows.map((r) => this.mapRedeemCode(r));
  }
}

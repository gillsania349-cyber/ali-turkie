import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MailerService } from '../auth/mailer.service';
import { randomBytes } from 'crypto';
import { v2 as cloudinary } from 'cloudinary';
import { DbService } from '../db/db.service';
import { num, rewriteUrl } from '../common/images';
import type { PoolClient } from 'pg';
import { deductPackLines, shortageFor } from '../common/pack-inventory';
import type { StockReservation } from '../common/wholesale-stock';

@Injectable()
export class StoreService {
  constructor(
    private db: DbService,
    private mailer: MailerService,
  ) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  }

  private orderNumber() {
    return `PC${Date.now().toString(36).toUpperCase()}${randomBytes(2).toString('hex').toUpperCase()}`;
  }

  async getWholesaleCart(accountId: string) {
    const items = await this.db.query(
      `SELECT ci.*, p.name, p.slug, p.wholesale_price, p.sale_percentage, p.vat_rate, p.status, p.stock_quantity, p.min_order_quantity, p.deleted_at,
              b.id AS brand_id, b.display_name AS brand_name, b.brand_name AS brand_slug,
              ps.label AS pack_label, ps.quantity AS pack_quantity, ps.pack_price AS pack_price_now, ps.unit_price AS unit_price_now, ps.is_available,
              (SELECT image_url FROM wholesale_product_images i WHERE i.product_id = p.id ORDER BY is_primary DESC, display_order LIMIT 1) AS image
       FROM wholesale_cart_items ci
       JOIN wholesale_products p ON p.id = ci.product_id
       LEFT JOIN wholesale_brands b ON b.id = p.wholesale_brand_id
       LEFT JOIN wholesale_product_pack_sizes ps ON ps.id = ci.pack_size_id
       WHERE ci.account_id = $1
       ORDER BY ci.created_at`,
      [accountId],
    );
    const mapped = items.rows.map((row) => {
      const unit = num(row.unit_price ?? row.unit_price_now ?? row.wholesale_price);
      const pack = num(row.pack_price ?? row.pack_price_now ?? unit);
      const pieces = num(row.pack_quantity, 1) * num(row.quantity, 1);
      return {
        id: row.id,
        productId: row.product_id,
        packSizeId: row.pack_size_id,
        quantity: num(row.quantity, 1),
        selectedVariations: row.selected_variations || {},
        unitPrice: unit,
        packPrice: pack,
        currentUnitPrice: unit,
        currentPackPrice: pack,
        itemTotal: pack * num(row.quantity, 1),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        product: {
          id: row.product_id,
          name: row.name,
          slug: row.slug,
          wholesalePrice: num(row.wholesale_price),
          salePercentage: num(row.sale_percentage),
          vatRate: row.vat_rate == null ? null : num(row.vat_rate),
          status: row.status,
          stockQuantity: num(row.stock_quantity),
          minOrderQuantity: Math.max(1, num(row.min_order_quantity, 1)),
          isDeleted: Boolean(row.deleted_at),
          image: rewriteUrl(row.image),
          brand: row.brand_id ? { id: row.brand_id, name: row.brand_name, slug: row.brand_slug } : null,
        },
        packSize: row.pack_size_id
          ? {
              id: row.pack_size_id,
              label: row.pack_label,
              quantity: num(row.pack_quantity, 1),
              packPrice: pack,
              unitPrice: unit,
              isAvailable: row.is_available !== false,
            }
          : null,
        pieces,
      };
    });
    const summary = {
      subtotal: mapped.reduce((s, i) => s + i.itemTotal, 0),
      totalItems: mapped.reduce((s, i) => s + i.quantity, 0),
      totalPieces: mapped.reduce((s, i) => s + i.pieces, 0),
      itemCount: mapped.length,
    };
    return { items: mapped, summary };
  }

  async addWholesaleCart(accountId: string, body: any) {
    const existing = await this.db.query(
      `SELECT id FROM wholesale_cart_items WHERE account_id = $1 AND product_id = $2 AND pack_size_id IS NOT DISTINCT FROM $3`,
      [accountId, body.productId, body.packSizeId || null],
    );
    if (existing.rows[0]) {
      await this.db.query(
        `UPDATE wholesale_cart_items SET quantity = quantity + $2, updated_at = now() WHERE id = $1`,
        [existing.rows[0].id, num(body.quantity, 1)],
      );
    } else {
      await this.db.query(
        `INSERT INTO wholesale_cart_items (account_id, product_id, pack_size_id, quantity, selected_variations, unit_price, pack_price)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          accountId,
          body.productId,
          body.packSizeId || null,
          num(body.quantity, 1),
          JSON.stringify(body.selectedVariations || {}),
          body.unitPrice ?? null,
          body.packPrice ?? null,
        ],
      );
    }
    return this.getWholesaleCart(accountId);
  }

  async updateWholesaleItem(accountId: string, id: string, body: any) {
    await this.db.query(
      `UPDATE wholesale_cart_items SET quantity = coalesce($3, quantity), selected_variations = coalesce($4, selected_variations), updated_at = now()
       WHERE id = $1 AND account_id = $2`,
      [id, accountId, body.quantity ?? null, body.selectedVariations ? JSON.stringify(body.selectedVariations) : null],
    );
    return this.getWholesaleCart(accountId);
  }

  async removeWholesaleItem(accountId: string, id: string) {
    await this.db.query(`DELETE FROM wholesale_cart_items WHERE id = $1 AND account_id = $2`, [id, accountId]);
    return this.getWholesaleCart(accountId);
  }

  async clearWholesale(accountId: string) {
    await this.db.query(`DELETE FROM wholesale_cart_items WHERE account_id = $1`, [accountId]);
    return this.getWholesaleCart(accountId);
  }

  async syncWholesale(accountId: string, items: any[] = []) {
    await this.clearWholesale(accountId);
    for (const item of items) await this.addWholesaleCart(accountId, item);
    return this.getWholesaleCart(accountId);
  }

  async getRetailCart(accountId: string) {
    const items = await this.db.query(
      `SELECT ci.*, p.name, p.slug, p.retail_price, p.sale_percentage, p.status, p.stock_quantity, p.deleted_at,
              b.id AS brand_id, b.display_name AS brand_name, b.brand_name AS brand_slug,
              (SELECT image_url FROM retail_product_images i WHERE i.product_id = p.id ORDER BY is_primary DESC, display_order LIMIT 1) AS image
       FROM retail_cart_items ci
       JOIN retail_products p ON p.id = ci.product_id
       LEFT JOIN retail_brands b ON b.id = p.retail_brand_id
       WHERE ci.account_id = $1`,
      [accountId],
    );
    const mapped = items.rows.map((row) => {
      const unit = num(row.unit_price ?? row.retail_price);
      return {
        id: row.id,
        productId: row.product_id,
        quantity: num(row.quantity, 1),
        combinationKey: row.combination_key,
        variationSelections: row.variation_selections || {},
        unitPrice: unit,
        currentUnitPrice: unit,
        itemTotal: unit * num(row.quantity, 1),
        availableStock: num(row.stock_quantity),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        product: {
          id: row.product_id,
          name: row.name,
          slug: row.slug,
          retailPrice: num(row.retail_price),
          salePrice: num(row.sale_percentage) > 0 ? num(row.retail_price) * (1 - num(row.sale_percentage) / 100) : null,
          status: row.status,
          stockQuantity: num(row.stock_quantity),
          isDeleted: Boolean(row.deleted_at),
          image: rewriteUrl(row.image),
          brand: row.brand_id ? { id: row.brand_id, name: row.brand_name, slug: row.brand_slug } : null,
        },
      };
    });
    const subtotal = mapped.reduce((s, i) => s + i.itemTotal, 0);
    return {
      items: mapped,
      summary: {
        subtotal,
        total: subtotal,
        totalItems: mapped.reduce((s, i) => s + i.quantity, 0),
        totalPieces: mapped.reduce((s, i) => s + i.quantity, 0),
        itemCount: mapped.length,
      },
    };
  }

  async addRetailCart(accountId: string, body: any) {
    const existing = await this.db.query(
      `SELECT id FROM retail_cart_items WHERE account_id=$1 AND product_id=$2 AND combination_key IS NOT DISTINCT FROM $3`,
      [accountId, body.productId, body.combinationKey || null],
    );
    if (existing.rows[0]) {
      await this.db.query(`UPDATE retail_cart_items SET quantity = quantity + $2, updated_at=now() WHERE id=$1`, [
        existing.rows[0].id,
        num(body.quantity, 1),
      ]);
    } else {
      await this.db.query(
        `INSERT INTO retail_cart_items (account_id, product_id, quantity, combination_key, variation_selections, unit_price)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [
          accountId,
          body.productId,
          num(body.quantity, 1),
          body.combinationKey || null,
          JSON.stringify(body.variationSelections || {}),
          body.unitPrice ?? null,
        ],
      );
    }
    return this.getRetailCart(accountId);
  }

  async updateRetailItem(accountId: string, id: string, quantity: number) {
    await this.db.query(`UPDATE retail_cart_items SET quantity=$3, updated_at=now() WHERE id=$1 AND account_id=$2`, [
      id,
      accountId,
      quantity,
    ]);
    return this.getRetailCart(accountId);
  }

  async removeRetailItem(accountId: string, id: string) {
    await this.db.query(`DELETE FROM retail_cart_items WHERE id=$1 AND account_id=$2`, [id, accountId]);
    return this.getRetailCart(accountId);
  }

  async clearRetail(accountId: string) {
    await this.db.query(`DELETE FROM retail_cart_items WHERE account_id=$1`, [accountId]);
    return this.getRetailCart(accountId);
  }

  async syncRetail(accountId: string, items: any[] = []) {
    await this.clearRetail(accountId);
    for (const item of items) await this.addRetailCart(accountId, item);
    return this.getRetailCart(accountId);
  }

  private checkoutDetails(row: any) {
    if (!row) return null;
    return {
      fullName: row.full_name || '',
      email: row.email || '',
      phone: row.phone || '',
      companyName: row.company_name || '',
      taxNumber: row.tax_number || '',
      addressLine1: row.address_line1 || '',
      addressLine2: row.address_line2 || '',
      city: row.city || '',
      state: row.state || '',
      postalCode: row.postal_code || '',
      country: row.country || '',
      updatedAt: row.updated_at,
    };
  }

  async getCheckoutDetails(accountId: string) {
    const rows = await this.db.query(`SELECT * FROM customer_checkout_profiles WHERE account_id = $1`, [accountId]);
    return { details: this.checkoutDetails(rows.rows[0]) };
  }

  /** Create or replace the buyer's saved checkout details. */
  async saveCheckoutDetails(accountId: string, body: any) {
    const clean = (value: unknown, max = 200) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
    const email = clean(body?.email, 180);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Enter a valid email address.');
    }
    const rows = await this.db.query(
      `INSERT INTO customer_checkout_profiles
         (account_id, full_name, email, phone, company_name, tax_number, address_line1, address_line2, city, state, postal_code, country, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12, now())
       ON CONFLICT (account_id) DO UPDATE SET
         full_name = EXCLUDED.full_name, email = EXCLUDED.email, phone = EXCLUDED.phone,
         company_name = EXCLUDED.company_name, tax_number = EXCLUDED.tax_number,
         address_line1 = EXCLUDED.address_line1, address_line2 = EXCLUDED.address_line2,
         city = EXCLUDED.city, state = EXCLUDED.state, postal_code = EXCLUDED.postal_code,
         country = EXCLUDED.country, updated_at = now()
       RETURNING *`,
      [
        accountId,
        clean(body?.fullName, 120),
        email,
        clean(body?.phone, 40),
        clean(body?.companyName, 160),
        clean(body?.taxNumber, 20),
        clean(body?.addressLine1),
        clean(body?.addressLine2),
        clean(body?.city, 80),
        clean(body?.state, 80),
        clean(body?.postalCode, 20),
        clean(body?.country, 80),
      ],
    );
    return { details: this.checkoutDetails(rows.rows[0]) };
  }

  /** Reject wholesale orders below a product's minimum order quantity (counted in pieces). */
  private async assertMinimums(items: any[]) {
    const units = new Map<string, number>();
    for (const item of items) {
      if (!item?.productId) continue;
      const qty = Math.floor(num(item.quantity));
      if (qty < 1) throw new BadRequestException('Every item needs a quantity of at least 1.');
      units.set(String(item.productId), (units.get(String(item.productId)) || 0) + qty * Math.max(1, num(item.packQuantity) || 1));
    }
    if (!units.size) return;
    const rows = await this.db.query(
      `SELECT id::text AS id, name, min_order_quantity FROM wholesale_products WHERE id::text = ANY($1::text[])`,
      [[...units.keys()]],
    );
    for (const row of rows.rows) {
      const moq = Math.max(1, num(row.min_order_quantity, 1));
      const have = units.get(row.id) || 0;
      if (have < moq) {
        throw new BadRequestException(`${row.name}: the minimum order is ${moq} pieces (you have ${have}).`);
      }
    }
  }

  /** Buyer confirmation plus a heads-up to every seller with items in the order. */
  private async notifyNewOrder(kind: 'wholesale' | 'retail', orderNumber: string, body: any, items: any[]) {
    const site = process.env.FRONTEND_URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
    const money = (n: number) => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(n);
    const line = (i: any) => num(i.packPrice || i.unitPrice) * num(i.quantity);
    try {
      await this.mailer.sendOrderEmail({
        to: body.customerEmail,
        subject: `Order ${orderNumber} received`,
        heading: `Thanks, ${String(body.customerName || '').split(' ')[0] || 'there'} — we have your order`,
        intro: 'Each seller confirms their part of the order. We email you as it moves along.',
        rows: [
          ['Order', `#${orderNumber}`],
          ['Items', String(items.length)],
          ['Total', money(num(body.totalAmount ?? body.subtotal))],
        ],
        ctaLabel: 'Track your order',
        ctaUrl:
        kind === 'wholesale'
          ? `${site}/wholesale/track-order?order=${encodeURIComponent(orderNumber)}&email=${encodeURIComponent(body.customerEmail || '')}`
          : `${site}/retail/orders`,
      });
      const products = kind === 'wholesale' ? 'wholesale_products' : 'retail_products';
      const brands = kind === 'wholesale' ? 'wholesale_brands' : 'retail_brands';
      const brandKey = kind === 'wholesale' ? 'wholesale_brand_id' : 'retail_brand_id';
      const ids = [...new Set(items.map((i) => String(i.productId || '')).filter(Boolean))];
      if (!ids.length) return;
      const rows = await this.db.query(
        `SELECT p.id::text AS product_id, b.id AS brand_id, b.contact_email, b.display_name
         FROM ${products} p JOIN ${brands} b ON b.id = p.${brandKey}
         WHERE p.id::text = ANY($1::text[])`,
        [ids],
      );
      const byBrand = new Map<string, { email: string; total: number; count: number }>();
      for (const r of rows.rows) {
        const mine = items.filter((i) => String(i.productId) === r.product_id);
        const entry = byBrand.get(r.brand_id) || { email: r.contact_email, total: 0, count: 0 };
        entry.total += mine.reduce((a, i) => a + line(i), 0);
        entry.count += mine.length;
        byBrand.set(r.brand_id, entry);
      }
      for (const b of byBrand.values()) {
        await this.mailer.sendOrderEmail({
          to: b.email,
          subject: `New order #${orderNumber}`,
          heading: 'You have a new order',
          intro: 'Accept it from your dashboard so the buyer knows it is on the way.',
          rows: [
            ['Order', `#${orderNumber}`],
            ['Your items', String(b.count)],
            ['Your total', money(b.total)],
          ],
          ctaLabel: 'Review order',
          ctaUrl: `${site}/${kind}/dashboard/orders`,
        });
      }
    } catch {
      // Notifications are best effort.
    }
  }

  /**
   * Validate a seller redeem code against cart line items.
   * Discount applies only to lines from that brand (and product if code is product-scoped).
   */
  async validateRedeemCode(
    kind: 'wholesale' | 'retail',
    codeRaw: string,
    items: Array<{ productId?: string; product_id?: string; lineTotal?: number; packPrice?: number; unitPrice?: number; quantity?: number }>,
  ) {
    const code = String(codeRaw || '')
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '');
    if (!code) throw new BadRequestException('Enter a redeem code.');

    const found = await this.db.query(
      `SELECT * FROM redeem_codes
       WHERE scope = $1 AND lower(code) = lower($2) AND is_active = true
       LIMIT 1`,
      [kind, code],
    );
    const row = found.rows[0];
    if (!row) throw new BadRequestException('This redeem code is not valid.');
    if (row.max_uses != null && num(row.uses_count) >= num(row.max_uses)) {
      throw new BadRequestException('This redeem code has reached its usage limit.');
    }
    if (row.ends_at && new Date(row.ends_at).getTime() < Date.now()) {
      throw new BadRequestException('This redeem code has expired.');
    }

    const productTable = kind === 'wholesale' ? 'wholesale_products' : 'retail_products';
    const brandKey = kind === 'wholesale' ? 'wholesale_brand_id' : 'retail_brand_id';

    let eligible = 0;
    let matchedLines = 0;
    for (const item of items || []) {
      const productId = String(item.productId || item.product_id || '');
      if (!productId) continue;
      const owned = await this.db.query(
        `SELECT id FROM ${productTable}
         WHERE id = $1 AND ${brandKey} = $2
           AND ($3::uuid IS NULL OR id = $3)
         LIMIT 1`,
        [productId, row.brand_id, row.product_id || null],
      );
      if (!owned.rows[0]) continue;
      const line =
        num(item.lineTotal) ||
        num(item.packPrice) * Math.max(1, num(item.quantity, 1)) ||
        num(item.unitPrice) * Math.max(1, num(item.quantity, 1));
      if (line > 0) {
        eligible += line;
        matchedLines += 1;
      }
    }

    if (matchedLines === 0 || eligible <= 0) {
      throw new BadRequestException(
        row.product_id
          ? 'This code only applies to a specific product that is not in your cart.'
          : 'This code only applies to products from the seller who created it. Add their products to use it.',
      );
    }

    const percent = Math.min(100, Math.max(0, num(row.discount_percent)));
    const discountAmount = Math.round(eligible * (percent / 100) * 100) / 100;
    const cartSubtotal = (items || []).reduce((sum, item) => {
      const line =
        num(item.lineTotal) ||
        num(item.packPrice) * Math.max(1, num(item.quantity, 1)) ||
        num(item.unitPrice) * Math.max(1, num(item.quantity, 1));
      return sum + line;
    }, 0);
    const subtotal = cartSubtotal > 0 ? cartSubtotal : eligible;
    const totalAmount = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

    return {
      ok: true,
      code: row.code,
      redeemCodeId: row.id,
      brandId: row.brand_id,
      productId: row.product_id || null,
      discountPercent: percent,
      eligibleAmount: eligible,
      discountAmount,
      subtotal,
      totalAmount,
      matchedLines,
    };
  }

  async createOrder(kind: 'wholesale' | 'retail', accountId: string | null, body: any) {
    const table = kind === 'wholesale' ? 'local_wholesale_orders' : 'local_retail_orders';
    const items = Array.isArray(body?.items) ? body.items : [];
    if (!items.length) throw new BadRequestException('Your order has no items.');
    if (kind === 'wholesale') await this.assertMinimums(items);

    const subtotal = num(body.subtotal);
    let totalAmount = num(body.totalAmount ?? body.total_amount ?? body.subtotal);
    let redeemMeta: Record<string, unknown> | null = null;
    const redeemCode = String(body.redeemCode || body.redeem_code || '').trim();
    if (redeemCode) {
      const pricedItems = items.map((item: any) => ({
        productId: item.productId || item.product_id,
        quantity: item.quantity,
        packPrice: item.packPrice ?? item.pack_price,
        unitPrice: item.unitPrice ?? item.unit_price,
        lineTotal:
          item.lineTotal ??
          (item.packPrice != null
            ? num(item.packPrice) * Math.max(1, num(item.quantity, 1))
            : num(item.unitPrice) * Math.max(1, num(item.quantity, 1))),
      }));
      const applied = await this.validateRedeemCode(kind, redeemCode, pricedItems);
      totalAmount = applied.totalAmount;
      redeemMeta = {
        redeemCodeId: applied.redeemCodeId,
        code: applied.code,
        discountPercent: applied.discountPercent,
        discountAmount: applied.discountAmount,
        eligibleAmount: applied.eligibleAmount,
      };
    }

    const orderNumber = this.orderNumber();
    const payload: Record<string, unknown> = { ...body, redeem: redeemMeta, totalAmount, subtotal };
    const insertSql = `INSERT INTO ${table} (account_id, order_number, customer_email, customer_name, payload, subtotal, total_amount)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`;
    const insertParams = () => [
      accountId,
      orderNumber,
      body.customerEmail || null,
      body.customerName || null,
      JSON.stringify(payload),
      subtotal,
      totalAmount,
    ];
    let inserted: { rows: any[] };
    if (kind === 'wholesale') {
      // Reserve stock and save the order together, with the pack rows locked, so two buyers can't
      // both take the last package. What was taken is kept on the order so a cancel can put it back.
      const client = await this.db.pool.connect();
      try {
        await client.query('BEGIN');
        payload.stock = await this.reserveWholesaleStock(client, items);
        inserted = await client.query(insertSql, insertParams());
        await client.query('COMMIT');
      } catch (e) {
        await client.query('ROLLBACK');
        throw e;
      } finally {
        client.release();
      }
    } else {
      inserted = await this.db.query(insertSql, insertParams());
    }
    if (redeemMeta) {
      await this.db.query(`UPDATE redeem_codes SET uses_count = uses_count + 1, updated_at = now() WHERE id = $1`, [redeemMeta.redeemCodeId]);
    }
    void this.notifyNewOrder(kind, orderNumber, body, items);
    if (accountId && body.saveDetails) {
      const address = body.shippingAddress || {};
      try {
        await this.saveCheckoutDetails(accountId, {
          fullName: body.customerName,
          email: body.customerEmail,
          phone: body.customerPhone,
          companyName: body.companyName,
          taxNumber: body.taxNumber,
          addressLine1: address.addressLine1,
          addressLine2: address.addressLine2,
          city: address.city,
          state: address.state,
          postalCode: address.postalCode,
          country: address.country,
        });
      } catch {
        // Saving details must never block the order itself.
      }
    }
    // A "Buy now" order bypasses the cart, so the cart stays as it was.
    if (accountId && !body.buyNow) {
      if (kind === 'wholesale') await this.clearWholesale(accountId);
      else await this.clearRetail(accountId);
    }
    return {
      ...inserted.rows[0],
      id: inserted.rows[0].id,
      order_number: orderNumber,
      orderNumber,
      total_amount: totalAmount,
      totalAmount,
      discountAmount: redeemMeta ? num((redeemMeta as any).discountAmount) : 0,
      redeemCode: redeemMeta ? String((redeemMeta as any).code || '') : null,
    };
  }

  /**
   * Called by PaymentsService when PayTR (or a demo payment) settles the order.
   * The order then shows up as paid in admin and in the seller's dashboard.
   */
  async setPaymentStatus(kind: 'wholesale' | 'retail', orderId: string, paymentStatus: string, by: string) {
    const table = kind === 'retail' ? 'local_retail_orders' : 'local_wholesale_orders';
    const entry = JSON.stringify([{ status: paymentStatus, at: new Date().toISOString(), by: `payment:${by}` }]);
    const rows = await this.db.query(
      `UPDATE ${table} SET payment_status = $3, updated_at = now(),
         status_history = coalesce(status_history, '[]'::jsonb) || $2::jsonb
       WHERE id::text = $1 RETURNING id`,
      [String(orderId || ''), entry, paymentStatus],
    );
    if (!rows.rows[0]) throw new NotFoundException('Order not found');
  }

  /** Map DB order row → camelCase shape expected by buyer order pages. */
  private mapBuyerOrder(row: any) {
    const payload = (row?.payload && typeof row.payload === 'object' ? row.payload : {}) as Record<string, any>;
    const rawItems = Array.isArray(payload.items) ? payload.items : [];
    const items = rawItems.map((item: any, idx: number) => {
      const quantity = Math.max(1, num(item.quantity, 1));
      const packQuantity = Math.max(1, num(item.packQuantity ?? item.pack_quantity, 1));
      const packPrice = num(item.packPrice ?? item.pack_price);
      const unitPrice = num(item.unitPrice ?? item.unit_price);
      const itemTotal =
        item.itemTotal != null || item.lineTotal != null
          ? num(item.itemTotal ?? item.lineTotal)
          : packPrice > 0
            ? packPrice * quantity
            : unitPrice * quantity;
      const productId = item.productId || item.product_id || null;
      // Same product can appear on multiple lines; never use productId alone as the key.
      const lineId = item.lineId || item.line_id || item.cartItemId || item.cart_item_id;
      return {
        id: String(lineId || `${productId || item.id || 'item'}-${idx}`),
        productId,
        packSizeId: item.packSizeId || item.pack_size_id || null,
        productName: item.productName || item.name || 'Product',
        productSlug: item.productSlug || item.slug || null,
        productImage: rewriteUrl(item.productImage || item.image || null),
        brandName: item.brandName || item.brand_name || null,
        packLabel: item.packLabel || item.pack_label || null,
        packQuantity,
        quantity,
        unitPrice,
        packPrice,
        itemTotal,
        selectedVariations: item.selectedVariations || item.selected_variations || null,
      };
    });
    const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
    const totalPieces = items.reduce((sum, i) => sum + i.quantity * i.packQuantity, 0);
    const shipping = payload.shippingAddress || payload.shipping_address || null;
    const billing = payload.billingAddress || payload.billing_address || null;

    return {
      id: row.id,
      orderNumber: row.order_number,
      userId: row.account_id || null,
      customerEmail: row.customer_email || payload.customerEmail || null,
      customerName: row.customer_name || payload.customerName || null,
      customerPhone: payload.customerPhone || payload.customer_phone || null,
      shippingAddress: shipping,
      billingSameAsShipping: payload.billingSameAsShipping !== false,
      billingAddress: billing,
      subtotal: num(row.subtotal ?? payload.subtotal),
      shippingCost: num(payload.shippingCost ?? payload.shipping_cost),
      taxAmount: num(payload.taxAmount ?? payload.tax_amount),
      discountAmount: num(payload.redeem?.discountAmount ?? payload.discountAmount),
      totalAmount: num(row.total_amount),
      totalItems,
      totalPieces,
      status: String(row.status || 'pending'),
      paymentStatus: String(row.payment_status || payload.paymentStatus || 'pending'),
      paymentMethod: payload.paymentMethod || payload.payment_method || null,
      paymentReference: payload.paymentReference || payload.payment_reference || null,
      notes: payload.notes || null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      confirmedAt: row.confirmed_at || null,
      shippedAt: row.shipped_at || null,
      deliveredAt: row.delivered_at || null,
      cancelledAt: row.cancelled_at || null,
      items,
    };
  }

  async listOrders(kind: 'wholesale' | 'retail', accountId: string, page = 1, limit = 10) {
    const table = kind === 'wholesale' ? 'local_wholesale_orders' : 'local_retail_orders';
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
    const totalResult = await this.db.query(
      `SELECT count(*)::int AS n FROM ${table} WHERE account_id = $1`,
      [accountId],
    );
    const total = totalResult.rows[0]?.n || 0;
    const totalPages = Math.max(1, Math.ceil(total / safeLimit));
    const rows = await this.db.query(
      `SELECT * FROM ${table} WHERE account_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      [accountId, safeLimit, (safePage - 1) * safeLimit],
    );
    return {
      orders: rows.rows.map((row) => this.mapBuyerOrder(row)),
      page: safePage,
      limit: safeLimit,
      total,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages,
      },
    };
  }

  async getOrder(kind: 'wholesale' | 'retail', id: string, accountId?: string) {
    const table = kind === 'wholesale' ? 'local_wholesale_orders' : 'local_retail_orders';
    const rows = accountId
      ? await this.db.query(
          `SELECT * FROM ${table} WHERE (id::text = $1 OR order_number = $1) AND account_id = $2`,
          [id, accountId],
        )
      : await this.db.query(`SELECT * FROM ${table} WHERE id::text = $1 OR order_number = $1`, [id]);
    if (!rows.rows[0]) throw new NotFoundException('Order not found');
    return this.mapBuyerOrder(rows.rows[0]);
  }

  /**
   * Public order lookup. The order number alone is guessable, so the email used
   * at checkout must match too, and only tracking details are returned — never
   * the customer's contact data or full address.
   */
  async trackOrder(orderNumber: string, email?: string) {
    const number = String(orderNumber || '').trim().toUpperCase();
    const mail = String(email || '').trim().toLowerCase();
    if (!number || !mail) throw new NotFoundException('Order not found');
    const rows = await this.db.query(
      `SELECT * FROM local_wholesale_orders WHERE upper(order_number) = $1 AND lower(customer_email) = $2 LIMIT 1`,
      [number, mail],
    );
    const order = rows.rows[0];
    // Same message whether the number or the email is wrong, so neither can be probed.
    if (!order) throw new NotFoundException('Order not found');
    const payload = (order.payload || {}) as Record<string, any>;
    const items = Array.isArray(payload.items) ? payload.items : [];
    return {
      orderNumber: order.order_number,
      status: order.status || 'pending',
      createdAt: order.created_at,
      totalAmount: num(order.total_amount),
      city: payload.shippingAddress?.city || null,
      country: payload.shippingAddress?.country || null,
      items: items.map((item: any) => ({
        name: item.productName || 'Product',
        image: item.productImage || null,
        quantity: num(item.quantity),
        packLabel: item.packLabel || null,
      })),
    };
  }

  async toggleFavourite(accountId: string, productId: string) {
    const existing = await this.db.query(
      `SELECT id FROM wholesale_favourites WHERE account_id=$1 AND product_id=$2`,
      [accountId, productId],
    );
    if (existing.rows[0]) {
      await this.db.query(`DELETE FROM wholesale_favourites WHERE id=$1`, [existing.rows[0].id]);
      return { favourited: false };
    }
    await this.db.query(`INSERT INTO wholesale_favourites (account_id, product_id) VALUES ($1,$2)`, [accountId, productId]);
    return { favourited: true };
  }

  async listFavourites(accountId: string, page = 1, limit = 20) {
    const rows = await this.db.query(
      `SELECT p.*, f.created_at AS favourited_at
       FROM wholesale_favourites f JOIN wholesale_products p ON p.id = f.product_id
       WHERE f.account_id = $1 ORDER BY f.created_at DESC LIMIT $2 OFFSET $3`,
      [accountId, limit, (page - 1) * limit],
    );
    return { products: rows.rows, favourites: rows.rows, page, limit };
  }

  async favouriteCount(accountId: string) {
    const rows = await this.db.query(`SELECT count(*)::int AS n FROM wholesale_favourites WHERE account_id=$1`, [accountId]);
    return { count: rows.rows[0].n };
  }

  async checkFavourite(accountId: string, productId: string) {
    const rows = await this.db.query(
      `SELECT 1 FROM wholesale_favourites WHERE account_id=$1 AND product_id=$2`,
      [accountId, productId],
    );
    return { favourited: Boolean(rows.rows[0]) };
  }

  async clearFavourites(accountId: string) {
    await this.db.query(`DELETE FROM wholesale_favourites WHERE account_id=$1`, [accountId]);
    return { cleared: true };
  }

  async checkFavouriteBatch(accountId: string, productIds: string[] = []) {
    if (!productIds.length) return { favourites: {} };
    const rows = await this.db.query(
      `SELECT product_id FROM wholesale_favourites WHERE account_id=$1 AND product_id = ANY($2::uuid[])`,
      [accountId, productIds],
    );
    const set = new Set(rows.rows.map((r) => r.product_id));
    const favourites: Record<string, boolean> = {};
    for (const id of productIds) favourites[id] = set.has(id);
    return { favourites };
  }

  async productReviews(productId: string, page = 1, limit = 10, kind: 'wholesale' | 'retail' = 'wholesale') {
    const table = kind === 'retail' ? 'retail_reviews' : 'wholesale_reviews';
    if (!/^[0-9a-f-]{36}$/i.test(productId)) return { reviews: [], rating: 0, review_count: 0, page, limit };
    const rows = await this.db.query(
      `SELECT * FROM ${table} WHERE product_id=$1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      [productId, limit, (page - 1) * limit],
    );
    const avg = await this.db.query(
      `SELECT coalesce(avg(rating),0)::float AS rating, count(*)::int AS count FROM ${table} WHERE product_id=$1`,
      [productId],
    );
    return { reviews: rows.rows, rating: avg.rows[0].rating, review_count: avg.rows[0].count, page, limit };
  }

  /* ---------------- Retail product questions ---------------- */

  /** "Elif Kaya" → "Elif K.": no full names or emails on the public page. */
  private shortName(name: string | null) {
    const parts = String(name || '').replace(/@.*/, '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'Shopper';
    return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}.` : parts[0];
  }

  /** Questions on a product, newest first. Unanswered ones are shown as waiting for the store. */
  async productQuestions(productId: string) {
    if (!/^[0-9a-f-]{36}$/i.test(productId)) return { questions: [] };
    const rows = await this.db.query(
      `SELECT id, question, answer, answered_by, answered_at, asker_name, created_at
         FROM retail_product_questions WHERE product_id = $1 AND coalesce(hidden, false) = false
        ORDER BY created_at DESC LIMIT 50`,
      [productId],
    );
    return {
      questions: rows.rows.map((q) => ({
        id: q.id,
        question: q.question,
        answer: q.answer,
        answeredBy: q.answered_by,
        answeredAt: q.answered_at,
        asker: this.shortName(q.asker_name),
        createdAt: q.created_at,
      })),
    };
  }

  /** A signed-in shopper asks the store a question. At most 5 a day per account. */
  async askQuestion(accountId: string, askerName: string, body: any) {
    const productId = String(body?.productId || '');
    const question = typeof body?.question === 'string' ? body.question.replace(/\s+/g, ' ').trim() : '';
    if (!/^[0-9a-f-]{36}$/i.test(productId)) throw new BadRequestException('Product is required.');
    if (question.length < 5) throw new BadRequestException('Write your question in a few words.');
    if (question.length > 500) throw new BadRequestException('Keep your question under 500 characters.');
    const product = await this.db.query(`SELECT id FROM retail_products WHERE id = $1 AND status = 'active'`, [productId]);
    if (!product.rows[0]) throw new BadRequestException('This product is not available.');
    const today = await this.db.query(
      `SELECT count(*)::int AS n FROM retail_product_questions WHERE account_id = $1 AND created_at > now() - interval '1 day'`,
      [accountId],
    );
    if ((today.rows[0]?.n || 0) >= 5) throw new BadRequestException('You have asked 5 questions today. Please try again tomorrow.');
    const row = await this.db.query(
      `INSERT INTO retail_product_questions (product_id, account_id, asker_name, question) VALUES ($1, $2, $3, $4)
       RETURNING id, question, answer, answered_by, answered_at, asker_name, created_at`,
      [productId, accountId, askerName, question],
    );
    const q = row.rows[0];
    return { id: q.id, question: q.question, answer: null, answeredBy: null, answeredAt: null, asker: this.shortName(q.asker_name), createdAt: q.created_at };
  }

  /* ---------------- Retail favourites (per account) ---------------- */

  async retailFavouriteIds(accountId: string) {
    const rows = await this.db.query(
      `SELECT f.product_id FROM retail_favourites f JOIN retail_products p ON p.id = f.product_id
        WHERE f.account_id = $1 ORDER BY f.created_at DESC`,
      [accountId],
    );
    return { ids: rows.rows.map((r) => r.product_id as string) };
  }

  /** Add or remove; unknown product ids are ignored. */
  async setRetailFavourite(accountId: string, productId: string, on: boolean) {
    if (!/^[0-9a-f-]{36}$/i.test(productId)) return this.retailFavouriteIds(accountId);
    if (on) {
      await this.db.query(
        `INSERT INTO retail_favourites (account_id, product_id)
         SELECT $1, id FROM retail_products WHERE id = $2::uuid ON CONFLICT DO NOTHING`,
        [accountId, productId],
      );
    } else {
      await this.db.query(`DELETE FROM retail_favourites WHERE account_id = $1 AND product_id = $2::uuid`, [accountId, productId]);
    }
    return this.retailFavouriteIds(accountId);
  }

  /** Newest written retail reviews for the home page (only buyers can review, so all are verified). */
  async latestRetailReviews(limit = 6) {
    const rows = await this.db.query(
      `SELECT r.id, r.rating, r.title, r.comment, r.author_name, r.created_at, p.name AS product_name, p.slug AS product_slug
         FROM retail_reviews r JOIN retail_products p ON p.id = r.product_id AND p.status = 'active'
        WHERE coalesce(trim(r.comment), '') <> ''
        ORDER BY r.created_at DESC LIMIT $1`,
      [Math.min(12, Math.max(1, limit))],
    );
    // "Elif Kaya" → "Elif K." (no full names or emails on the public page).
    const short = (name: string | null) => {
      const parts = String(name || '').replace(/@.*/, '').trim().split(/\s+/).filter(Boolean);
      if (!parts.length) return 'Buyer';
      return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}.` : parts[0];
    };
    return {
      reviews: rows.rows.map((r) => ({
        id: r.id,
        rating: num(r.rating),
        title: r.title,
        comment: r.comment,
        author: short(r.author_name),
        product: { name: r.product_name, slug: r.product_slug },
        created_at: r.created_at,
      })),
    };
  }

  /** True when the account has a non-cancelled order that contains the product. */
  private async hasPurchased(accountId: string, productId: string, kind: 'wholesale' | 'retail' = 'wholesale') {
    const rows = await this.db.query(
      `SELECT 1 FROM ${kind === 'retail' ? 'local_retail_orders' : 'local_wholesale_orders'} o
       CROSS JOIN LATERAL jsonb_array_elements(
         CASE WHEN jsonb_typeof(o.payload->'items') = 'array' THEN o.payload->'items' ELSE '[]'::jsonb END
       ) AS item
       WHERE o.account_id = $1
         AND item->>'productId' = $2
         AND coalesce(lower(o.status), '') NOT IN ('cancelled', 'canceled', 'failed', 'refunded', 'rejected')
       LIMIT 1`,
      [accountId, productId],
    );
    return rows.rows.length > 0;
  }

  /** Everyone can read reviews; only buyers of the product can write one, once. */
  async reviewEligibility(accountId: string | null, productId: string, kind: 'wholesale' | 'retail' = 'wholesale') {
    if (!accountId) return { hasReviewed: false, review: null, canReview: false, reason: 'login' };
    const existing = await this.db.query(
      `SELECT * FROM ${kind === 'retail' ? 'retail_reviews' : 'wholesale_reviews'} WHERE account_id = $1 AND product_id::text = $2 ORDER BY created_at DESC LIMIT 1`,
      [accountId, productId],
    );
    if (existing.rows[0]) {
      return { hasReviewed: true, review: existing.rows[0], canReview: false, reason: 'reviewed' };
    }
    const purchased = await this.hasPurchased(accountId, productId, kind);
    return { hasReviewed: false, review: null, canReview: purchased, reason: purchased ? null : 'not_purchased' };
  }

  async createReview(accountId: string, authorName: string, body: any, kind: 'wholesale' | 'retail' = 'wholesale') {
    const productId = String(body?.productId || '');
    const rating = Number(body?.rating);
    if (!productId) throw new BadRequestException('Product is required.');
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new BadRequestException('Rating must be between 1 and 5.');
    }
    const eligibility = await this.reviewEligibility(accountId, productId, kind);
    if (eligibility.reason === 'reviewed') throw new BadRequestException('You have already reviewed this product.');
    if (!eligibility.canReview) {
      throw new BadRequestException('Only buyers who ordered this product can review it.');
    }
    if (kind === 'retail') {
      const row = await this.db.query(
        `INSERT INTO retail_reviews (account_id, product_id, rating, title, comment, author_name, fit)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [
          accountId,
          productId,
          rating,
          typeof body.title === 'string' ? body.title.trim().slice(0, 120) || null : null,
          typeof body.comment === 'string' ? body.comment.trim().slice(0, 2000) || null : null,
          authorName,
          // Optional: only these three answers are kept.
          ['small', 'true', 'large'].includes(body?.fit) ? body.fit : null,
        ],
      );
      return row.rows[0];
    }
    const inserted = await this.db.query(
      `INSERT INTO wholesale_reviews (account_id, product_id, rating, title, comment, quality_rating, value_rating, author_name)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        accountId,
        productId,
        rating,
        typeof body.title === 'string' ? body.title.trim().slice(0, 120) || null : null,
        typeof body.comment === 'string' ? body.comment.trim().slice(0, 2000) || null : null,
        body.qualityRating || null,
        body.valueRating || null,
        authorName,
      ],
    );
    return inserted.rows[0];
  }

  // ── Favourite stores ──────────────────────────────────────────────────
  async favouriteBrands(accountId: string) {
    const rows = await this.db.query(
      `SELECT b.id, b.brand_name, b.display_name, b.logo_url, b.country, f.created_at AS saved_at,
         (SELECT count(*)::int FROM wholesale_products p
            WHERE p.wholesale_brand_id = b.id AND p.status = 'active' AND (p.deleted_at IS NULL OR p.deleted_at::text = '')) AS products
       FROM wholesale_favourite_brands f JOIN wholesale_brands b ON b.id = f.brand_id
       WHERE f.account_id = $1 ORDER BY f.created_at DESC`,
      [accountId],
    );
    return {
      brands: rows.rows.map((r) => ({
        id: r.id,
        brandName: r.brand_name,
        displayName: r.display_name,
        logoUrl: rewriteUrl(r.logo_url),
        country: r.country,
        totalProducts: Number(r.products) || 0,
        savedAt: r.saved_at,
      })),
    };
  }

  async setFavouriteBrand(accountId: string, brandId: string, on: boolean) {
    if (!/^[0-9a-f-]{36}$/i.test(brandId)) throw new BadRequestException('Unknown store.');
    if (on) {
      const exists = await this.db.query(`SELECT 1 FROM wholesale_brands WHERE id = $1`, [brandId]);
      if (!exists.rows[0]) throw new NotFoundException('Store not found');
      await this.db.query(
        `INSERT INTO wholesale_favourite_brands (account_id, brand_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [accountId, brandId],
      );
    } else {
      await this.db.query(`DELETE FROM wholesale_favourite_brands WHERE account_id = $1 AND brand_id = $2`, [accountId, brandId]);
    }
    return { brandId, favourite: on };
  }

  async isFavouriteBrand(accountId: string | null, brandId: string) {
    if (!accountId || !/^[0-9a-f-]{36}$/i.test(brandId)) return { favourite: false };
    const rows = await this.db.query(
      `SELECT 1 FROM wholesale_favourite_brands WHERE account_id = $1 AND brand_id = $2`,
      [accountId, brandId],
    );
    return { favourite: rows.rows.length > 0 };
  }

  /** Reviews across all of a store's products, newest first, with the rating spread. */
  async brandReviews(brandId: string, page = 1, limit = 10) {
    const empty = { reviews: [], rating: 0, count: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }, page, limit };
    if (!/^[0-9a-f-]{36}$/i.test(brandId)) return empty;
    const scope = `r.product_id IN (SELECT id FROM wholesale_products WHERE wholesale_brand_id = $1)`;
    const [rows, stats] = await Promise.all([
      this.db.query(
        `SELECT r.id, r.rating, r.title, r.comment, r.author_name, r.created_at,
                p.name AS product_name, p.slug AS product_slug,
                (SELECT image_url FROM wholesale_product_images i WHERE i.product_id = p.id
                   ORDER BY is_primary DESC NULLS LAST, display_order LIMIT 1) AS product_image
         FROM wholesale_reviews r JOIN wholesale_products p ON p.id = r.product_id
         WHERE ${scope} ORDER BY r.created_at DESC LIMIT $2 OFFSET $3`,
        [brandId, limit, (page - 1) * limit],
      ),
      this.db.query(
        `SELECT r.rating, count(*)::int AS n FROM wholesale_reviews r WHERE ${scope} GROUP BY r.rating`,
        [brandId],
      ),
    ]);
    const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let count = 0;
    let sum = 0;
    for (const s of stats.rows) {
      distribution[s.rating] = s.n;
      count += s.n;
      sum += s.rating * s.n;
    }
    return {
      reviews: rows.rows.map((r) => ({ ...r, product_image: rewriteUrl(r.product_image) })),
      rating: count ? Math.round((sum / count) * 10) / 10 : 0,
      count,
      distribution,
      page,
      limit,
    };
  }

  /* ---------------- Wholesale coupons (sellers' public redeem codes) ---------------- */

  private couponCard(row: any) {
    const left = row.max_uses != null ? Math.max(0, num(row.max_uses) - num(row.uses_count)) : null;
    return {
      id: row.id,
      code: row.code,
      discountPercent: num(row.discount_percent),
      brand: { id: row.brand_id, name: row.brand_name, slug: row.brand_slug || null },
      product: row.product_id ? { id: row.product_id, name: row.product_name, slug: row.product_slug } : null,
      endsAt: row.ends_at || null,
      usesLeft: left,
    };
  }

  private static readonly COUPON_SELECT = `
    SELECT r.*, coalesce(b.display_name, b.brand_name) AS brand_name, b.brand_name AS brand_slug,
           p.name AS product_name, p.slug AS product_slug
      FROM redeem_codes r
      JOIN wholesale_brands b ON b.id = r.brand_id AND b.status = 'approved'
      LEFT JOIN wholesale_products p ON p.id = r.product_id
     WHERE r.scope = 'wholesale' AND r.is_active = true
       AND (r.ends_at IS NULL OR r.ends_at > now())
       AND (r.max_uses IS NULL OR r.uses_count < r.max_uses)`;

  /** Codes sellers chose to show on the coupons page. */
  async publicCoupons() {
    const rows = await this.db.query(`${StoreService.COUPON_SELECT} AND r.is_public = true ORDER BY r.discount_percent DESC, r.created_at DESC LIMIT 60`);
    return { coupons: rows.rows.map((r) => this.couponCard(r)) };
  }

  /** The buyer's saved coupons (codes that are no longer valid drop out). */
  async savedCoupons(accountId: string) {
    const rows = await this.db.query(
      `${StoreService.COUPON_SELECT} AND r.id IN (SELECT redeem_code_id FROM wholesale_saved_coupons WHERE account_id = $1)
       ORDER BY r.discount_percent DESC`,
      [accountId],
    );
    return { coupons: rows.rows.map((r) => this.couponCard(r)) };
  }

  /** Save a coupon by code (public or a private code a seller gave the buyer). */
  async saveCoupon(accountId: string, rawCode: string) {
    const code = String(rawCode || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!code) throw new BadRequestException('Enter a coupon code.');
    const rows = await this.db.query(`${StoreService.COUPON_SELECT} AND lower(r.code) = lower($1)`, [code]);
    if (!rows.rows.length) throw new BadRequestException('This coupon code is not valid or has expired.');
    for (const r of rows.rows) {
      await this.db.query(`INSERT INTO wholesale_saved_coupons (account_id, redeem_code_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [accountId, r.id]);
    }
    return this.savedCoupons(accountId);
  }

  async removeCoupon(accountId: string, id: string) {
    await this.db.query(`DELETE FROM wholesale_saved_coupons WHERE account_id = $1 AND redeem_code_id::text = $2`, [accountId, id]);
    return this.savedCoupons(accountId);
  }

  /**
   * Take ordered packages out of each pack's inventory, inside the order's transaction.
   * Pack rows are locked (FOR UPDATE), so a second buyer waits and then sees the new stock.
   * `selectedVariations` is pieces per package for a fixed mix, or total pieces when the buyer
   * mixes; the line sum tells them apart. Returns what was taken, so a cancel can put it back.
   */
  private async reserveWholesaleStock(client: PoolClient, items: any[]): Promise<StockReservation[]> {
    const taken: StockReservation[] = [];
    for (const item of items) {
      const packId = item.packSizeId || item.pack_size_id;
      const packsSold = Math.max(0, Math.floor(num(item.quantity)));
      if (!packId || !packsSold) continue;
      const found = await client.query(
        `SELECT ps.id, ps.label, ps.quantity, ps.has_fixed_quantities, ps.variants, p.name, p.track_inventory
           FROM wholesale_product_pack_sizes ps JOIN wholesale_products p ON p.id = ps.product_id
          WHERE ps.id::text = $1 FOR UPDATE OF ps`,
        [String(packId)],
      );
      const pack = found.rows[0];
      if (!pack) continue;
      const lines: any[] = Array.isArray(pack.variants) ? pack.variants : [];
      // Products that don't track stock are never limited.
      if (!lines.length || pack.track_inventory === false) continue;

      const selected: Record<string, number> =
        item.selectedVariations && typeof item.selectedVariations === 'object' ? item.selectedVariations : {};
      const selectedTotal = Object.values(selected).reduce((a, b) => a + num(b), 0);
      const perPackage = selectedTotal > 0 && selectedTotal <= num(pack.quantity, 1);
      const fixed = Boolean(pack.has_fixed_quantities);

      const pieces: Record<string, number> = {};
      if (selectedTotal > 0) {
        for (const [key, qty] of Object.entries(selected)) pieces[key] = num(qty) * (perPackage ? packsSold : 1);
      } else {
        for (const v of lines) pieces[`color:${v.color}|size:${v.size}`] = num(v.fixedQuantity) * packsSold;
      }

      const short = shortageFor(fixed, lines, pieces, packsSold);
      if (short) throw new BadRequestException(`${pack.name} (${pack.label}): ${short} Please update your cart.`);
      await client.query(`UPDATE wholesale_product_pack_sizes SET variants = $2, updated_at = now() WHERE id = $1`, [
        pack.id,
        JSON.stringify(deductPackLines(fixed, lines, pieces, packsSold)),
      ]);
      taken.push({ packId: pack.id, fixed, pieces, packsSold });
    }
    return taken;
  }

  /**
   * Buyer RFQ / bulk quote. Saved for admin and emailed to support; the admin then
   * forwards it to sellers in the chosen categories (AdminService.forwardRfq).
   */
  async createRfq(accountId: string | null, body: any) {
    const text = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
    const product = text(body?.product, 160);
    const quantity = Number(body?.quantity);
    const contact = text(body?.contact, 160);
    const description = text(body?.description, 1000);
    if (!product) throw new BadRequestException('Tell us which product you need.');
    if (!Number.isFinite(quantity) || quantity <= 0) throw new BadRequestException('Enter a quantity greater than 0.');
    if (description.length < 20) throw new BadRequestException('Describe the request in at least 20 characters.');
    if (!text(body?.company)) throw new BadRequestException('Company name is required.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) && !/^[+\d][\d\s()-]{8,}$/.test(contact)) {
      throw new BadRequestException('Enter a valid phone number or email.');
    }
    const reference = `RFQ-${randomBytes(4).toString('hex').toUpperCase()}`;
    const targetPrice = Number(body?.targetPrice);
    const categorySlug = text(body?.category, 80) || null;
    const unit = text(body?.unit, 20) || 'pieces';
    const company = text(body?.company, 160);
    const city = text(body?.city, 80) || null;
    const images = (Array.isArray(body?.imageUrls) ? body.imageUrls : [])
      .filter((u: unknown) => typeof u === 'string' && /^https?:\/\//.test(u))
      .slice(0, 3);

    await this.db.query(
      `INSERT INTO wholesale_rfqs (reference, account_id, product, category, quantity, unit, target_price, city, payment_term,
         description, company, contact_name, contact, image_urls)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        reference,
        accountId,
        product,
        categorySlug,
        quantity,
        unit,
        Number.isFinite(targetPrice) && targetPrice > 0 ? targetPrice : null,
        city,
        text(body?.paymentTerm, 20) || null,
        description,
        company,
        text(body?.contactName, 120) || null,
        contact,
        JSON.stringify(images),
      ],
    );
    void this.mailer.sendOrderEmail({
      to: process.env.SUPPORT_INBOX || process.env.SMTP_USER,
      subject: `New RFQ ${reference}: ${product}`,
      heading: 'New request for quotation',
      intro: `${description}

Review it in Admin → RFQs and forward it to sellers in the right categories.`,
      rows: [
        ['Reference', reference],
        ['Product', product],
        ['Category', categorySlug || '—'],
        ['Quantity', `${quantity} ${unit}`],
        ['Company', company],
        ['Contact', contact],
        ['City', city || '—'],
      ],
    });
    if (/@/.test(contact)) {
      void this.mailer.sendOrderEmail({
        to: contact,
        subject: `We received your request ${reference}`,
        heading: 'Your request is with our sourcing team',
        intro:
          'Our team will review your request and forward it to matching suppliers. They can reply with quotes, usually within 24 hours.',
        rows: [
          ['Reference', reference],
          ['Product', product],
          ['Quantity', `${quantity} ${unit}`],
        ],
      });
    }
    return { reference, status: 'open' };
  }

  async uploadImage(file: Express.Multer.File, folder: string) {
    if (!process.env.CLOUDINARY_CLOUD_NAME) {
      return { url: null, message: 'Cloudinary is not configured' };
    }
    const result = await new Promise<any>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: `gedikpascha/${folder}`, resource_type: 'auto' },
        (err, res) => (err ? reject(err) : resolve(res)),
      );
      stream.end(file.buffer);
    });
    return { url: result.secure_url, image_url: result.secure_url };
  }
}

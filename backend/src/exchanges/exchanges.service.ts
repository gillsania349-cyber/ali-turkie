import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import type { PoolClient } from 'pg';
import { DbService } from '../db/db.service';
import { num, rewriteUrl } from '../common/images';

type Row = Record<string, any>;
type ItemInput = { productId?: string; quantity?: number };

const PRODUCT_COLUMNS = `p.id, p.name, p.slug, p.sku, p.retail_price, p.sale_percentage, p.stock_quantity, p.retail_brand_id,
  p.created_at, c.name AS category,
  (SELECT image_url FROM retail_product_images i WHERE i.product_id = p.id ORDER BY is_primary DESC NULLS LAST, display_order LIMIT 1) AS image`;

const SORTS: Record<string, string> = {
  name_asc: 'p.name ASC',
  name_desc: 'p.name DESC',
  price_asc: 'p.retail_price ASC',
  price_desc: 'p.retail_price DESC',
  newest: 'p.created_at DESC',
};

/** Price a store gets credit for in an exchange: the sale price buyers would pay. */
const exchangePrice = (row: Row) =>
  Math.round(num(row.retail_price) * (1 - Math.min(100, Math.max(0, num(row.sale_percentage))) / 100) * 100) / 100;

/**
 * Retail seller-to-seller exchange.
 *
 * pending → (receiver approves) approved → (both shipped) in_transit → (both received) completed.
 * Pending exchanges can be rejected by the receiver or cancelled by the initiator. Stock is
 * reserved when the receiver approves. The price difference is settled cash on delivery.
 */
@Injectable()
export class ExchangesService {
  constructor(private db: DbService) {}

  // ── helpers ────────────────────────────────────────────────────────────

  private async myBrand(accountId: string) {
    const rows = await this.db.query(
      `SELECT b.* FROM retail_brands b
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
    const brand = rows.rows[0];
    if (!brand) throw new ForbiddenException('Open a retail store first to use exchanges.');
    if (brand.status !== 'approved') throw new ForbiddenException('Your retail store must be approved before you can exchange.');
    return brand;
  }

  private productCard(row: Row, brand?: Row) {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      sku: row.sku || '',
      // The exchange screens read the price from `wholesale_price`.
      wholesale_price: exchangePrice(row),
      images: row.image ? [rewriteUrl(row.image)] : [],
      stock_quantity: num(row.stock_quantity),
      category: row.category || undefined,
      ...(brand
        ? {
            brand: {
              id: brand.id,
              brand_name: brand.brand_name,
              display_name: brand.display_name || brand.brand_name,
              logo_url: rewriteUrl(brand.logo_url),
              user_id: brand.user_id,
            },
          }
        : {}),
    };
  }

  /** Shared product search for the marketplace lists. */
  private async searchProducts(where: string[], params: unknown[], q: Record<string, any>, paged = true) {
    const add = (sql: string, value: unknown) => {
      params.push(value);
      where.push(sql.replace('$?', `$${params.length}`));
    };
    if (q.search) add(`p.name ILIKE $?`, `%${String(q.search).trim()}%`);
    if (q.category) add(`c.name = $?`, String(q.category));
    if (q.priceRange) {
      const [rawMin, rawMax] = String(q.priceRange).split('-');
      if (rawMin && Number.isFinite(Number(rawMin))) add(`p.retail_price >= $?`, Number(rawMin));
      if (rawMax && Number.isFinite(Number(rawMax))) add(`p.retail_price <= $?`, Number(rawMax));
    }
    const from = `FROM retail_products p LEFT JOIN categories c ON c.id = p.category_id WHERE ${where.join(' AND ')}`;
    const order = SORTS[String(q.sortBy || '')] || SORTS.name_asc;
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 24));
    const page = Math.max(1, Number(q.page) || 1);
    const rows = await this.db.query(
      `SELECT ${PRODUCT_COLUMNS} ${from} ORDER BY ${order}${paged ? ` LIMIT ${limit} OFFSET ${(page - 1) * limit}` : ' LIMIT 500'}`,
      params,
    );
    const total = paged ? (await this.db.query(`SELECT count(*)::int AS n ${from}`, params)).rows[0]?.n || 0 : rows.rows.length;
    return { rows: rows.rows, page, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
  }

  /** Validate items against a store's products and price them from the database. */
  private async priceItems(items: ItemInput[], brandId: string, requireExchangeable: boolean) {
    const wanted = new Map<string, number>();
    for (const item of items) {
      const id = String(item?.productId || '');
      const qty = Math.floor(Number(item?.quantity));
      if (!id || !Number.isFinite(qty) || qty < 1) throw new BadRequestException('Every product needs a quantity of at least 1.');
      wanted.set(id, (wanted.get(id) || 0) + qty);
    }
    if (!wanted.size) return { lines: [], total: 0 };
    const rows = await this.db.query(
      `SELECT ${PRODUCT_COLUMNS}, p.is_exchangeable, p.status, p.deleted_at
       FROM retail_products p LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id::text = ANY($1::text[])`,
      [[...wanted.keys()]],
    );
    const byId = new Map(rows.rows.map((r) => [String(r.id), r]));
    const lines = [...wanted.entries()].map(([id, qty]) => {
      const p = byId.get(id);
      if (!p || p.retail_brand_id !== brandId || p.status !== 'active' || (p.deleted_at && String(p.deleted_at) !== '')) {
        throw new BadRequestException('One of the products is no longer available.');
      }
      if (requireExchangeable && !p.is_exchangeable) throw new BadRequestException(`“${p.name}” is not open to exchange.`);
      if (num(p.stock_quantity) < qty) throw new BadRequestException(`Only ${num(p.stock_quantity)} of “${p.name}” in stock.`);
      const unit = exchangePrice(p);
      return {
        productId: p.id,
        productName: p.name,
        productImageUrl: p.image ? rewriteUrl(p.image) : null,
        sku: p.sku || null,
        quantity: qty,
        unitPrice: unit,
        totalPrice: Math.round(unit * qty * 100) / 100,
      };
    });
    return { lines, total: Math.round(lines.reduce((s, l) => s + l.totalPrice, 0) * 100) / 100 };
  }

  private async insertItems(client: Pick<PoolClient, 'query'> | DbService, exchangeId: string, side: 'initiator' | 'receiver', lines: Row[]) {
    const run = (text: string, params: unknown[]) => (client as DbService).query(text, params);
    for (const l of lines) {
      await run(
        `INSERT INTO retail_exchange_items (exchange_id, side, product_id, product_name, product_image_url, sku, quantity, unit_price, total_price)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [exchangeId, side, l.productId, l.productName, l.productImageUrl, l.sku, l.quantity, l.unitPrice, l.totalPrice],
      );
    }
  }

  private async notify(brandId: string, title: string, body: string) {
    try {
      await this.db.query(
        `INSERT INTO seller_notifications (scope, brand_id, type, title, body, created_at) VALUES ('retail', $1, 'exchange', $2, $3, now())`,
        [brandId, title.slice(0, 200), body.slice(0, 2000)],
      );
    } catch {
      // A missed notification must never block the exchange.
    }
  }

  /** Exchange rows as the screens expect them; ids are filled from the viewer's side. */
  private async present(rows: Row[], viewerId: string, brand: Row) {
    if (!rows.length) return [];
    const ids = rows.map((r) => r.id);
    const items = await this.db.query(`SELECT * FROM retail_exchange_items WHERE exchange_id = ANY($1::uuid[]) ORDER BY created_at`, [ids]);
    const otherIds = rows.map((r) => (r.initiator_brand_id === brand.id ? r.receiver_brand_id : r.initiator_brand_id));
    const others = await this.db.query(`SELECT id, user_id, brand_name, display_name, logo_url FROM retail_brands WHERE id = ANY($1::uuid[])`, [otherIds]);
    const brandById = new Map(others.rows.map((b) => [b.id, b]));
    return rows.map((r) => {
      const iAmInitiator = r.initiator_brand_id === brand.id;
      const other = brandById.get(iAmInitiator ? r.receiver_brand_id : r.initiator_brand_id);
      return {
        ...r,
        initiator_id: iAmInitiator ? viewerId : other?.user_id || null,
        receiver_id: iAmInitiator ? other?.user_id || null : viewerId,
        other_brand: other
          ? { id: other.id, name: other.display_name || other.brand_name, logo_url: rewriteUrl(other.logo_url) }
          : null,
        min_exchange_value: num(r.min_exchange_value),
        initiator_total: num(r.initiator_total),
        receiver_total: num(r.receiver_total),
        price_difference: num(r.price_difference),
        retail_exchange_items: items.rows
          .filter((it) => it.exchange_id === r.id)
          .map((it) => ({
            ...it,
            product_image_url: rewriteUrl(it.product_image_url) || '',
            quantity: num(it.quantity),
            unit_price: num(it.unit_price),
            total_price: num(it.total_price),
          })),
      };
    });
  }

  private async loadForParty(id: string, brand: Row) {
    const rows = await this.db.query(`SELECT * FROM retail_exchanges WHERE id::text = $1`, [id]);
    const ex = rows.rows[0];
    if (!ex || (ex.initiator_brand_id !== brand.id && ex.receiver_brand_id !== brand.id)) {
      throw new NotFoundException('Exchange not found');
    }
    return ex;
  }

  private async assertAddress(addressId: string, brandId: string) {
    const rows = await this.db.query(
      `SELECT id FROM retail_exchange_addresses WHERE id::text = $1 AND brand_id = $2 AND is_active`,
      [String(addressId || ''), brandId],
    );
    if (!rows.rows[0]) throw new BadRequestException('Choose one of your saved shipping addresses.');
  }

  // ── offers ─────────────────────────────────────────────────────────────

  async create(accountId: string, body: Row) {
    const me = await this.myBrand(accountId);
    const receiverRows = await this.db.query(
      `SELECT * FROM retail_brands WHERE (user_id::text = $1 OR id::text = $1) AND status = 'approved' LIMIT 1`,
      [String(body?.receiverId || '')],
    );
    const receiver = receiverRows.rows[0];
    if (!receiver) throw new BadRequestException('That store is not available for exchanges.');
    if (receiver.id === me.id) throw new BadRequestException('You cannot exchange with your own store.');
    await this.assertAddress(body?.initiatorAddressId, me.id);

    const receiverSide = await this.priceItems(Array.isArray(body?.receiverItems) ? body.receiverItems : [], receiver.id, true);
    if (!receiverSide.lines.length) throw new BadRequestException('Pick at least one product you want to receive.');

    const offerAll = Boolean(body?.offerAllProducts);
    const initiatorSide = offerAll
      ? { lines: [], total: 0 }
      : await this.priceItems(Array.isArray(body?.initiatorItems) ? body.initiatorItems : [], me.id, false);
    if (!offerAll && !initiatorSide.lines.length) {
      throw new BadRequestException('Pick the products you offer, or offer your whole catalogue.');
    }
    const minValue = offerAll ? Math.max(0, Math.round(num(body?.minExchangeValue) * 100) / 100) : 0;

    const code = `EX-${randomBytes(3).toString('hex').toUpperCase()}`;
    const inserted = await this.db.query(
      `INSERT INTO retail_exchanges (exchange_code, initiator_brand_id, receiver_brand_id, initiator_address_id, initiator_notes,
         offer_all_products, min_exchange_value, initiator_total, receiver_total, price_difference)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [
        code,
        me.id,
        receiver.id,
        body.initiatorAddressId,
        body?.initiatorNotes ? String(body.initiatorNotes).slice(0, 1000) : null,
        offerAll,
        minValue,
        initiatorSide.total,
        receiverSide.total,
        Math.round((initiatorSide.total - receiverSide.total) * 100) / 100,
      ],
    );
    const ex = inserted.rows[0];
    await this.insertItems(this.db, ex.id, 'receiver', receiverSide.lines);
    await this.insertItems(this.db, ex.id, 'initiator', initiatorSide.lines);
    await this.notify(
      receiver.id,
      `New exchange offer ${code}`,
      `${me.display_name || me.brand_name} wants ${receiverSide.lines.length} of your product(s)` +
        (offerAll ? ` and lets you pick from their catalogue (min ₺${minValue}).` : ` in exchange for ${initiatorSide.lines.length} of theirs.`) +
        ' Review it under Exchanges → Requests.',
    );
    return (await this.present([ex], accountId, me))[0];
  }

  async list(accountId: string, q: Row) {
    const me = await this.myBrand(accountId);
    const params: unknown[] = [me.id];
    let where =
      q.role === 'initiator'
        ? 'initiator_brand_id = $1'
        : q.role === 'receiver'
          ? 'receiver_brand_id = $1'
          : '(initiator_brand_id = $1 OR receiver_brand_id = $1)';
    if (q.status && q.status !== 'all') {
      params.push(String(q.status));
      where += ` AND status = $${params.length}`;
    }
    const rows = await this.db.query(`SELECT * FROM retail_exchanges WHERE ${where} ORDER BY created_at DESC LIMIT 200`, params);
    return this.present(rows.rows, accountId, me);
  }

  async get(accountId: string, id: string) {
    const me = await this.myBrand(accountId);
    return (await this.present([await this.loadForParty(id, me)], accountId, me))[0];
  }

  async approve(accountId: string, id: string, body: Row) {
    const me = await this.myBrand(accountId);
    const ex = await this.loadForParty(id, me);
    if (ex.receiver_brand_id !== me.id) throw new ForbiddenException('Only the store receiving the offer can approve it.');
    if (ex.status !== 'pending') throw new BadRequestException('This exchange is no longer waiting for approval.');
    await this.assertAddress(body?.receiverAddressId, me.id);

    let picked: { lines: Row[]; total: number } = { lines: [], total: 0 };
    if (ex.offer_all_products) {
      picked = await this.priceItems(Array.isArray(body?.selectedInitiatorItems) ? body.selectedInitiatorItems : [], ex.initiator_brand_id, false);
      if (!picked.lines.length) throw new BadRequestException('Pick the products you want from their catalogue.');
      if (picked.total < num(ex.min_exchange_value)) {
        throw new BadRequestException(`Pick at least ₺${num(ex.min_exchange_value)} worth of products.`);
      }
    }

    const client = await this.db.pool.connect();
    try {
      await client.query('BEGIN');
      const locked = await client.query(`SELECT status FROM retail_exchanges WHERE id = $1 FOR UPDATE`, [ex.id]);
      if (locked.rows[0]?.status !== 'pending') throw new BadRequestException('This exchange is no longer waiting for approval.');
      if (picked.lines.length) await this.insertItems(client, ex.id, 'initiator', picked.lines);

      // Reserve stock on both sides; fail the whole approval if anything ran out.
      const items = await client.query(`SELECT product_id, product_name, quantity FROM retail_exchange_items WHERE exchange_id = $1`, [ex.id]);
      for (const it of items.rows) {
        if (!it.product_id) continue;
        const res = await client.query(
          `UPDATE retail_products SET stock_quantity = stock_quantity - $2, updated_at = now() WHERE id = $1 AND stock_quantity >= $2`,
          [it.product_id, num(it.quantity)],
        );
        if (!res.rowCount) throw new BadRequestException(`“${it.product_name}” no longer has enough stock.`);
      }
      await client.query(`UPDATE retail_exchange_items SET is_locked = true WHERE exchange_id = $1`, [ex.id]);

      const initiatorTotal = ex.offer_all_products ? picked.total : num(ex.initiator_total);
      await client.query(
        `UPDATE retail_exchanges SET status = 'approved', receiver_address_id = $2, initiator_total = $3,
           price_difference = $4, updated_at = now() WHERE id = $1`,
        [ex.id, body.receiverAddressId, initiatorTotal, Math.round((initiatorTotal - num(ex.receiver_total)) * 100) / 100],
      );
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    await this.notify(ex.initiator_brand_id, `Exchange ${ex.exchange_code} approved`, `${me.display_name || me.brand_name} approved your exchange. Ship your products and mark them as shipped.`);
    return this.get(accountId, ex.id);
  }

  async reject(accountId: string, id: string, reason: string) {
    const me = await this.myBrand(accountId);
    const ex = await this.loadForParty(id, me);
    if (ex.receiver_brand_id !== me.id) throw new ForbiddenException('Only the store receiving the offer can reject it.');
    return this.close(accountId, me, ex, 'rejected', reason, ex.initiator_brand_id);
  }

  async cancel(accountId: string, id: string, reason: string) {
    const me = await this.myBrand(accountId);
    const ex = await this.loadForParty(id, me);
    if (ex.initiator_brand_id !== me.id) throw new ForbiddenException('Only the store that sent the offer can cancel it.');
    return this.close(accountId, me, ex, 'cancelled', reason, ex.receiver_brand_id);
  }

  private async close(accountId: string, me: Row, ex: Row, status: 'rejected' | 'cancelled', reason: string, notifyBrand: string) {
    const res = await this.db.query(
      `UPDATE retail_exchanges SET status = $2, status_reason = $3, updated_at = now() WHERE id = $1 AND status = 'pending'`,
      [ex.id, status, String(reason || '').slice(0, 500) || null],
    );
    if (!res.rowCount) throw new BadRequestException('Only pending exchanges can be rejected or cancelled.');
    await this.notify(notifyBrand, `Exchange ${ex.exchange_code} ${status}`, `${me.display_name || me.brand_name} ${status} the exchange.${reason ? ` Reason: ${reason}` : ''}`);
    return this.get(accountId, ex.id);
  }

  /**
   * "shipped" marks my own shipment (with an optional tracking number);
   * "delivered" confirms I received the other store's shipment.
   */
  async delivery(accountId: string, id: string, body: Row) {
    const me = await this.myBrand(accountId);
    const ex = await this.loadForParty(id, me);
    if (!['approved', 'in_transit'].includes(ex.status)) throw new BadRequestException('Delivery can be updated only on approved exchanges.');
    const mine = ex.initiator_brand_id === me.id ? 'initiator' : 'receiver';
    const theirs = mine === 'initiator' ? 'receiver' : 'initiator';
    const status = String(body?.deliveryStatus || '');

    if (status === 'shipped' || status === 'in_transit') {
      if (ex[`${mine}_delivery_status`] === 'delivered') throw new BadRequestException('Your shipment was already received.');
      await this.db.query(
        `UPDATE retail_exchanges SET ${mine}_delivery_status = $2, ${mine}_tracking_number = coalesce($3, ${mine}_tracking_number), updated_at = now() WHERE id = $1`,
        [ex.id, status, body?.trackingNumber ? String(body.trackingNumber).slice(0, 80) : null],
      );
      await this.notify(
        ex[`${theirs}_brand_id`],
        `Exchange ${ex.exchange_code}: products shipped`,
        `${me.display_name || me.brand_name} shipped their products${body?.trackingNumber ? ` (tracking ${body.trackingNumber})` : ''}.`,
      );
    } else if (status === 'delivered') {
      if (!['shipped', 'in_transit'].includes(ex[`${theirs}_delivery_status`])) {
        throw new BadRequestException('The other store has not shipped yet.');
      }
      await this.db.query(`UPDATE retail_exchanges SET ${theirs}_delivery_status = 'delivered', updated_at = now() WHERE id = $1`, [ex.id]);
    } else {
      throw new BadRequestException('Delivery status must be shipped or delivered.');
    }

    // Move the exchange along once both sides have shipped / received.
    await this.db.query(
      `UPDATE retail_exchanges SET
         status = CASE
           WHEN initiator_delivery_status = 'delivered' AND receiver_delivery_status = 'delivered' THEN 'completed'
           WHEN initiator_delivery_status <> 'pending' AND receiver_delivery_status <> 'pending' THEN 'in_transit'
           ELSE status END,
         payment_status = CASE
           WHEN initiator_delivery_status = 'delivered' AND receiver_delivery_status = 'delivered' THEN 'settled'
           ELSE payment_status END,
         updated_at = now()
       WHERE id = $1`,
      [ex.id],
    );
    return this.get(accountId, ex.id);
  }

  // ── addresses ──────────────────────────────────────────────────────────

  async addresses(accountId: string) {
    const me = await this.myBrand(accountId);
    const rows = await this.db.query(
      `SELECT * FROM retail_exchange_addresses WHERE brand_id = $1 AND is_active ORDER BY is_default DESC, created_at DESC`,
      [me.id],
    );
    return rows.rows;
  }

  async createAddress(accountId: string, body: Row) {
    const me = await this.myBrand(accountId);
    const text = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
    for (const [key, label] of [
      ['fullName', 'Full name'],
      ['phone', 'Phone'],
      ['addressLine1', 'Address'],
      ['city', 'City'],
    ] as const) {
      if (!text(body?.[key])) throw new BadRequestException(`${label} is required.`);
    }
    const existing = await this.db.query(`SELECT count(*)::int AS n FROM retail_exchange_addresses WHERE brand_id = $1 AND is_active`, [me.id]);
    const makeDefault = Boolean(body?.isDefault) || !existing.rows[0]?.n;
    if (makeDefault) await this.db.query(`UPDATE retail_exchange_addresses SET is_default = false WHERE brand_id = $1`, [me.id]);
    const rows = await this.db.query(
      `INSERT INTO retail_exchange_addresses (brand_id, full_name, phone, address_line1, address_line2, city, state, postal_code, country, is_default)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [
        me.id,
        text(body.fullName, 120),
        text(body.phone, 40),
        text(body.addressLine1),
        text(body.addressLine2) || null,
        text(body.city, 80),
        text(body.state, 80) || null,
        text(body.postalCode, 20) || null,
        text(body.country, 80) || 'Türkiye',
        makeDefault,
      ],
    );
    return rows.rows[0];
  }

  async deleteAddress(accountId: string, id: string) {
    const me = await this.myBrand(accountId);
    // Soft delete: exchanges in progress still point at this address.
    const res = await this.db.query(
      `UPDATE retail_exchange_addresses SET is_active = false, is_default = false WHERE id::text = $1 AND brand_id = $2 RETURNING id`,
      [id, me.id],
    );
    if (!res.rows[0]) throw new NotFoundException('Address not found');
    return { success: true };
  }

  // ── marketplace ────────────────────────────────────────────────────────

  async retailers(accountId: string, search?: string) {
    const me = await this.myBrand(accountId);
    const params: unknown[] = [me.id];
    let extra = '';
    if (search) {
      params.push(`%${search.trim()}%`);
      extra = ` AND (b.brand_name ILIKE $2 OR b.display_name ILIKE $2)`;
    }
    const rows = await this.db.query(
      `SELECT b.id, b.user_id, b.brand_name, b.display_name, b.logo_url, count(p.id)::int AS exchangeable_products
       FROM retail_brands b
       JOIN retail_products p ON p.retail_brand_id = b.id AND p.is_exchangeable AND p.status = 'active' AND p.stock_quantity > 0
       WHERE b.status = 'approved' AND b.id <> $1${extra}
       GROUP BY b.id ORDER BY exchangeable_products DESC LIMIT 100`,
      params,
    );
    return rows.rows.map((b) => ({ ...b, logo_url: rewriteUrl(b.logo_url) }));
  }

  async myProducts(accountId: string) {
    const me = await this.myBrand(accountId);
    const res = await this.searchProducts([`p.retail_brand_id = $1`, `p.status = 'active'`, `p.stock_quantity > 0`], [me.id], {}, false);
    return res.rows.map((r) => this.productCard(r));
  }

  async retailerProducts(accountId: string, brandId: string, q: Row) {
    const me = await this.myBrand(accountId);
    const brandRows = await this.db.query(`SELECT * FROM retail_brands WHERE id::text = $1 AND status = 'approved'`, [brandId]);
    const brand = brandRows.rows[0];
    if (!brand || brand.id === me.id) throw new NotFoundException('Store not found');
    const base = [`p.retail_brand_id = $1`, `p.status = 'active'`, `p.is_exchangeable`, `p.stock_quantity > 0`];
    const res = await this.searchProducts([...base], [brand.id], q);
    const cats = await this.db.query(
      `SELECT DISTINCT c.name FROM retail_products p JOIN categories c ON c.id = p.category_id WHERE ${base.join(' AND ')} ORDER BY c.name`,
      [brand.id],
    );
    return {
      products: res.rows.map((r) => this.productCard(r, brand)),
      pagination: { page: res.page, total: res.total, totalPages: res.totalPages },
      categories: cats.rows.map((c) => c.name),
      brandName: brand.display_name || brand.brand_name,
    };
  }

  async allProducts(accountId: string, q: Row) {
    const me = await this.myBrand(accountId);
    const res = await this.searchProducts(
      [
        `p.retail_brand_id <> $1`,
        `p.status = 'active'`,
        `p.is_exchangeable`,
        `p.stock_quantity > 0`,
        `p.retail_brand_id IN (SELECT id FROM retail_brands WHERE status = 'approved')`,
      ],
      [me.id],
      q,
    );
    const brandIds = [...new Set(res.rows.map((r) => r.retail_brand_id))];
    const brands = brandIds.length
      ? await this.db.query(`SELECT * FROM retail_brands WHERE id = ANY($1::uuid[])`, [brandIds])
      : { rows: [] as Row[] };
    const byId = new Map<string, Row>(brands.rows.map((b): [string, Row] => [b.id, b]));
    return {
      products: res.rows.map((r) => this.productCard(r, byId.get(r.retail_brand_id))),
      pagination: { page: res.page, total: res.total, totalPages: res.totalPages },
    };
  }

  /** Receiver browses the initiator's catalogue when the offer is "all my products". */
  async initiatorProducts(accountId: string, id: string, q: Row) {
    const me = await this.myBrand(accountId);
    const ex = await this.loadForParty(id, me);
    if (ex.receiver_brand_id !== me.id) throw new ForbiddenException('Only the receiving store can browse this catalogue.');
    const res = await this.searchProducts(
      [`p.retail_brand_id = $1`, `p.status = 'active'`, `p.stock_quantity > 0`],
      [ex.initiator_brand_id],
      { ...q, limit: 100 },
    );
    return { products: res.rows.map((r) => this.productCard(r)) };
  }
}

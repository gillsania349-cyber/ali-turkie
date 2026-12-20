import { BadRequestException, ForbiddenException, Injectable, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { randomInt, randomUUID } from 'crypto';
import { DbService } from '../db/db.service';
import { num, rewriteUrl } from '../common/images';
import { PaymentScopeHandler, PaymentsService } from '../payments/payments.service';
import { ListingsService } from './listings.service';
import { MessagesService } from './messages.service';
import { PeopleService, publicPerson } from './people.service';
import { COMMISSION_RATE, FREE_SHIPPING_FROM, MEET_SPOTS, orderNo, SHIPPING_FEE, shortName } from './social.util';

type Row = Record<string, any>;

const HAND_CODE_DAYS = 3;
const AUTO_CONFIRM_DAYS = 2;
/** Reserved items go back on sale if the PayTR payment isn't finished in time. */
const PAYMENT_WINDOW_MINUTES = 45;

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Two working days after the sale (weekends don't count). */
function shipDeadline(from: Date) {
  const d = new Date(from);
  let added = 0;
  while (added < 2) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) added++;
  }
  d.setHours(23, 59, 0, 0);
  return d;
}

@Injectable()
export class OrdersService implements OnModuleInit, OnModuleDestroy {
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private db: DbService,
    private people: PeopleService,
    private listings: ListingsService,
    private messages: MessagesService,
    private payments: PaymentsService,
  ) {}

  onModuleInit() {
    this.payments.register('social', this.checkoutPayments());
    this.timer = setInterval(() => void this.sweep().catch((e) => console.error('[social] order sweep', e.message)), 60_000);
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  /* ---------------- Cart ---------------- */

  async cart(userId: string) {
    const r = await this.db.query(
      `SELECT p.*, c.qty FROM social_cart c JOIN social_products p ON p.id = c.product_id WHERE c.user_id = $1 ORDER BY c.created_at DESC`,
      [userId],
    );
    const cards = await this.listings.cards(r.rows, userId);
    const offers = await this.db.query(
      `SELECT product_id, amount FROM social_price_offers WHERE buyer_id = $1 AND status = 'accepted'`,
      [userId],
    );
    const offerMap = new Map(offers.rows.map((o) => [o.product_id, num(o.amount)]));
    const items = cards.map((c) => ({
      ...c,
      available: c.status === 'active' && !c.on_vacation && !c.is_mine,
      unit_price: offerMap.get(c.id) ?? c.price,
      offer_price: offerMap.get(c.id) ?? null,
    }));
    // Group by seller; hidden sellers get their own group so they stay anonymous.
    const groups = new Map<string, any>();
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const row = r.rows[i];
      const key = it.seller_hidden ? `hidden:${row.seller_id}` : row.seller_id;
      const g = groups.get(key) ?? { key, seller: it.seller, seller_hidden: it.seller_hidden, seller_rating: it.seller_rating, items: [] as any[] };
      g.items.push(it);
      groups.set(key, g);
    }
    const out = [...groups.values()].map((g) => {
      const available = g.items.filter((x: any) => x.available);
      const subtotal = available.reduce((s: number, x: any) => s + x.unit_price, 0);
      // Bundle discount from the same seller: 2 items 10%, 3+ items 15%.
      const pct = available.length >= 3 ? 15 : available.length === 2 ? 10 : 0;
      const discount = Math.round(subtotal * pct) / 100;
      const shipping = available.length === 0 || subtotal - discount >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
      return { ...g, subtotal, bundle_pct: pct, discount, shipping, total: subtotal - discount + shipping };
    });
    return {
      groups: out,
      count: items.length,
      total: out.reduce((s, g) => s + g.total, 0),
      free_shipping_from: FREE_SHIPPING_FROM,
    };
  }

  async addToCart(userId: string, productId: string) {
    const p = await this.listings.getRow(productId);
    if (p.seller_id === userId) throw new BadRequestException('This is your own listing.');
    if (p.status !== 'active') throw new BadRequestException('This item isn’t on sale.');
    await this.db.query(`INSERT INTO social_cart (user_id, product_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [userId, productId]);
    return this.cart(userId);
  }

  async removeFromCart(userId: string, productId: string) {
    await this.db.query(`DELETE FROM social_cart WHERE user_id = $1 AND product_id = $2`, [userId, productId]);
    return this.cart(userId);
  }

  /* ---------------- Checkout ---------------- */

  /**
   * Places one order per item, all paid together in one payment. Orders start
   * as `pending_payment` with the items reserved; they become `paid` when
   * PayTR confirms (or at once in demo mode, after the test card is checked).
   * The money is then held until the buyer confirms (cargo) or the handover
   * code is entered (hand).
   */
  async checkout(userId: string, body: any, ip = '') {
    const ids: string[] = Array.isArray(body.product_ids) ? body.product_ids : [];
    if (!ids.length) throw new BadRequestException('Your cart is empty.');
    const delivery: Record<string, 'cargo' | 'hand'> = body.delivery || {};
    const buyer = await this.people.ensure(userId);
    const addr = body.address || null;
    const needsCargo = ids.some((id) => delivery[id] !== 'hand');
    if (needsCargo) {
      if (!addr?.full_name || !addr?.phone || !addr?.city || !addr?.line) throw new BadRequestException('Fill in the delivery address.');
      if (addr.country && addr.country !== 'TR') throw new BadRequestException('We only ship within Türkiye for now.');
    }
    if (!this.payments.live) this.validateCard(body.card);
    const paymentGroup = randomUUID();

    const rows = await this.db.query(`SELECT * FROM social_products WHERE id = ANY($1::uuid[]) FOR UPDATE`, [ids]);
    const offers = await this.db.query(`SELECT product_id, amount FROM social_price_offers WHERE buyer_id = $1 AND status = 'accepted'`, [userId]);
    const offerMap = new Map(offers.rows.map((o) => [o.product_id, num(o.amount)]));
    const bySeller = new Map<string, Row[]>();
    for (const p of rows.rows) {
      if (p.status !== 'active') throw new BadRequestException(`“${p.title}” was just sold.`);
      if (p.seller_id === userId) throw new BadRequestException('You can’t buy your own listing.');
      bySeller.set(p.seller_id, [...(bySeller.get(p.seller_id) ?? []), p]);
    }
    const sellers = await this.people.byIds([...bySeller.keys()]);
    const created: Row[] = [];
    for (const [sellerId, items] of bySeller) {
      const seller = sellers.get(sellerId)!;
      const cargoItems = items.filter((p) => delivery[p.id] !== 'hand');
      const pct = items.length >= 3 ? 15 : items.length === 2 ? 10 : 0;
      const groupSubtotal = items.reduce((s, p) => s + (offerMap.get(p.id) ?? num(p.price)), 0);
      const cargoSubtotal = cargoItems.reduce((s, p) => s + (offerMap.get(p.id) ?? num(p.price)), 0);
      const shippingTotal = cargoItems.length && cargoSubtotal * (1 - pct / 100) < FREE_SHIPPING_FROM ? SHIPPING_FEE : 0;
      for (const p of items) {
        const hand = delivery[p.id] === 'hand';
        if (hand) {
          const place = this.people.placeLabel(buyer.district, p.district || seller.district, true);
          if (!p.hand_delivery || seller.no_listing_messages || !place?.same_city) {
            throw new BadRequestException(`Hand delivery isn’t available for “${p.title}”.`);
          }
        }
        const price = offerMap.get(p.id) ?? num(p.price);
        const discount = Math.round(price * pct) / 100;
        const shipping = !hand && cargoItems[0]?.id === p.id ? shippingTotal : 0;
        const nameVisible = await this.people.sellerNameVisible(userId, seller, p.show_name !== false);
        const o = await this.db.query(
          `INSERT INTO social_orders (order_no, buyer_id, seller_id, product_id, title, image_url, price, shipping_fee, discount, total,
                                      delivery, status, address, handover_code, seller_hidden, paid_at, payment_group)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'pending_payment',$12,$13,$14, NULL, $15) RETURNING *`,
          [
            orderNo(),
            userId,
            sellerId,
            p.id,
            p.title,
            p.image_urls?.[0] || null,
            price,
            shipping,
            discount,
            price - discount + shipping,
            hand ? 'hand' : 'cargo',
            hand ? null : JSON.stringify(addr),
            hand ? String(randomInt(1000, 10000)) : null,
            !nameVisible,
            paymentGroup,
          ],
        );
        await this.db.query(`UPDATE social_products SET status = 'reserved', updated_at = now() WHERE id = $1`, [p.id]);
        created.push(o.rows[0]);
        void groupSubtotal;
      }
    }

    const payment = await this.payments.start('social', paymentGroup, userId, ip, {
      buyer: { name: addr?.full_name, gsmNumber: addr?.phone },
      shippingAddress: addr ? { address: addr.line, city: addr.city, country: 'TR' } : undefined,
    });
    if (payment.demo) await this.payments.confirmDemo(payment.transactionId);
    const fresh = await this.db.query(`SELECT * FROM social_orders WHERE payment_group = $1 ORDER BY created_at`, [paymentGroup]);
    const orders = await this.mapOrders(fresh.rows.length ? fresh.rows : created, userId);
    return payment.demo ? { orders } : { orders, payment };
  }

  private checkoutPayments(): PaymentScopeHandler {
    const group = (id: string) => this.db.query(`SELECT * FROM social_orders WHERE payment_group = $1 ORDER BY created_at`, [id]);
    return {
      describe: async (groupId, actorId) => {
        const rows = (await group(groupId)).rows;
        if (!rows.length) throw new NotFoundException('Order not found');
        if (rows[0].buyer_id !== actorId) throw new ForbiddenException('Not your order.');
        const contact = await this.people.paymentContact(rows[0].buyer_id);
        return {
          amount: rows.reduce((s, o) => s + num(o.total), 0),
          email: contact.email,
          name: contact.name,
          basket: rows.map((o) => ({ name: o.title || 'Ürün', price: num(o.total), quantity: 1 })),
          ownerId: rows[0].buyer_id,
          orderNumber: rows[0].order_no,
          alreadyPaid: rows.every((o) => o.status !== 'pending_payment'),
        };
      },
      onPaid: async (tx) => {
        const paid = await this.db.query(
          `UPDATE social_orders SET status = 'paid', paid_at = now() WHERE payment_group = $1 AND status = 'pending_payment' RETURNING *`,
          [tx.order_id],
        );
        for (const o of paid.rows) {
          await this.db.query(`UPDATE social_products SET status = 'sold', sold_at = now()::text, updated_at = now() WHERE id = $1`, [o.product_id]);
          await this.db.query(`DELETE FROM social_cart WHERE product_id = $1`, [o.product_id]);
          await this.db.query(`UPDATE social_price_offers SET status = 'used' WHERE product_id = $1 AND buyer_id = $2 AND status = 'accepted'`, [
            o.product_id,
            o.buyer_id,
          ]);
          const buyer = await this.people.ensure(o.buyer_id);
          await this.people.notify(o.seller_id, o.delivery === 'hand' ? 'sold_hand' : 'sold', o.buyer_id, 'order', o.id, {
            title: o.title,
            buyer: shortName(buyer.display_name),
          });
        }
      },
      onFailed: (tx) => this.releaseUnpaid(tx.order_id),
    };
  }

  /** Payment failed or was abandoned: cancel the orders and put the items back on sale. */
  private async releaseUnpaid(paymentGroup: string) {
    const cancelled = await this.db.query(
      `UPDATE social_orders SET status = 'cancelled', cancel_reason = 'payment_failed', cancelled_at = now()
       WHERE payment_group = $1 AND status = 'pending_payment' RETURNING product_id`,
      [paymentGroup],
    );
    for (const o of cancelled.rows) {
      await this.db.query(`UPDATE social_products SET status = 'active', updated_at = now() WHERE id = $1 AND status = 'reserved'`, [o.product_id]);
    }
  }

  private validateCard(card: any) {
    const number = String(card?.number || '').replace(/\D/g, '');
    if (number.length < 15 || number.length > 16) throw new BadRequestException('Check the card number.');
    let sum = 0;
    for (let i = 0; i < number.length; i++) {
      let d = Number(number[number.length - 1 - i]);
      if (i % 2 === 1) {
        d *= 2;
        if (d > 9) d -= 9;
      }
      sum += d;
    }
    if (sum % 10 !== 0) throw new BadRequestException('Check the card number.');
    const [mm, yy] = String(card?.expiry || '').split('/').map((x) => Number(x));
    if (!mm || mm > 12 || !yy) throw new BadRequestException('Check the expiry date.');
    const exp = new Date(2000 + yy, mm, 0, 23, 59);
    if (exp < new Date()) throw new BadRequestException('This card has expired.');
    if (!/^\d{3,4}$/.test(String(card?.cvc || ''))) throw new BadRequestException('Check the CVC.');
  }

  /* ---------------- Reading orders ---------------- */

  private async mapOrders(rows: Row[], userId: string) {
    const people = await this.people.byIds(rows.flatMap((o) => [o.buyer_id, o.seller_id]));
    const now = new Date();
    return rows.map((o) => {
      const iAmBuyer = o.buyer_id === userId;
      const seller = people.get(o.seller_id);
      const buyer = people.get(o.buyer_id);
      const meetup = o.meetup || null;
      const meetTime = meetup?.time ? new Date(meetup.time) : null;
      const paidAt = new Date(o.paid_at || o.created_at);
      const codeDeadline = new Date(paidAt.getTime() + HAND_CODE_DAYS * 86400_000);
      return {
        id: o.id,
        order_no: o.order_no,
        role: iAmBuyer ? 'buyer' : 'seller',
        product_id: o.product_id,
        title: o.title,
        image: rewriteUrl(o.image_url),
        price: num(o.price),
        shipping_fee: num(o.shipping_fee),
        discount: num(o.discount),
        total: num(o.total),
        net: Math.round((num(o.price) - num(o.discount)) * (1 - COMMISSION_RATE) * 100) / 100,
        delivery: o.delivery,
        status: o.status,
        // Only the buyer ever sees the handover code.
        handover_code: iAmBuyer && o.delivery === 'hand' ? o.handover_code : null,
        tracking_no: o.tracking_no,
        address: iAmBuyer ? o.address : o.address ? { full_name: shortName(o.address.full_name), city: o.address.city, district: o.address.district, line: o.address.line, phone: null } : null,
        seller: iAmBuyer && o.seller_hidden ? null : publicPerson(seller),
        seller_hidden: iAmBuyer && o.seller_hidden,
        seller_rating: seller ? Number(seller.rating_avg || 0) : null,
        buyer_name: shortName(buyer?.display_name),
        meetup,
        meetup_today: Boolean(meetTime && meetup?.status === 'agreed' && sameDay(meetTime, now)),
        meetup_passed: Boolean(meetTime && meetup?.status === 'agreed' && meetTime < now),
        meet_spots: o.delivery === 'hand' ? MEET_SPOTS[seller?.district || ''] || MEET_SPOTS[buyer?.district || ''] || [] : [],
        code_deadline: o.delivery === 'hand' ? codeDeadline.toISOString() : null,
        ship_deadline: o.delivery === 'cargo' ? shipDeadline(paidAt).toISOString() : null,
        auto_confirm_at: o.delivered_at ? new Date(new Date(o.delivered_at).getTime() + AUTO_CONFIRM_DAYS * 86400_000).toISOString() : null,
        cancel_reason: o.cancel_reason,
        refunded: Boolean(o.refunded_at),
        paid_at: o.paid_at,
        shipped_at: o.shipped_at,
        delivered_at: o.delivered_at,
        completed_at: o.completed_at,
        cancelled_at: o.cancelled_at,
        created_at: o.created_at,
      };
    });
  }

  async myOrders(userId: string) {
    const r = await this.db.query(`SELECT * FROM social_orders WHERE buyer_id = $1 ORDER BY created_at DESC`, [userId]);
    return this.mapOrders(r.rows, userId);
  }

  async mySales(userId: string) {
    const r = await this.db.query(`SELECT * FROM social_orders WHERE seller_id = $1 ORDER BY created_at DESC`, [userId]);
    return this.mapOrders(r.rows, userId);
  }

  async order(userId: string, id: string) {
    const o = await this.getOrder(id);
    if (o.buyer_id !== userId && o.seller_id !== userId) throw new ForbiddenException('Not your order.');
    return (await this.mapOrders([o], userId))[0];
  }

  private async getOrder(id: string) {
    const r = await this.db.query(`SELECT * FROM social_orders WHERE id = $1`, [id]);
    if (!r.rows[0]) throw new NotFoundException('Order not found');
    return r.rows[0];
  }

  async earnings(userId: string) {
    const sales = await this.mySales(userId);
    const payouts = await this.db.query(`SELECT * FROM social_payouts WHERE user_id = $1 ORDER BY created_at DESC`, [userId]);
    const transferred = payouts.rows.reduce((s, p) => s + num(p.amount), 0);
    const completed = sales.filter((s) => s.status === 'completed').reduce((s, o) => s + o.net, 0);
    const pending = sales.filter((s) => ['paid', 'shipped', 'delivered'].includes(s.status)).reduce((s, o) => s + o.net, 0);
    return {
      commission_rate: COMMISSION_RATE,
      pending: Math.round(pending * 100) / 100,
      withdrawable: Math.round((completed - transferred) * 100) / 100,
      transferred: Math.round(transferred * 100) / 100,
      history: [
        ...sales
          .filter((s) => s.status !== 'cancelled')
          .map((s) => ({
            kind: 'sale',
            title: s.title,
            amount: s.net,
            state: s.status === 'completed' ? 'withdrawable' : 'pending',
            hand: s.delivery === 'hand',
            at: s.completed_at || s.paid_at,
          })),
        ...payouts.rows.map((p) => ({ kind: 'payout', title: 'Hesaba aktarıldı', amount: -num(p.amount), state: 'transferred', at: p.created_at })),
      ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()),
    };
  }

  async withdraw(userId: string) {
    const e = await this.earnings(userId);
    if (e.withdrawable <= 0) throw new BadRequestException('Nothing to transfer yet.');
    // Money goes only to a verified account in the seller's own name.
    const s = (await this.db.query(`SELECT seller_legal_name, seller_tckn, seller_iban FROM social_profiles WHERE id = $1`, [userId])).rows[0];
    if (!s?.seller_legal_name || !s?.seller_tckn || !s?.seller_iban) {
      throw new BadRequestException('Add your seller details (name, ID number and IBAN) in Settings first.');
    }
    await this.db.query(`INSERT INTO social_payouts (user_id, amount) VALUES ($1, $2)`, [userId, e.withdrawable]);
    return this.earnings(userId);
  }

  /* ---------------- Status changes ---------------- */

  private async cancel(o: Row, reason: string, actorId: string | null) {
    // Full refund of this order's share of the payment (PayTR refund, or bookkeeping in demo mode).
    if (o.payment_group) {
      try {
        await this.payments.refundOrder('social', o.payment_group, num(o.total), reason);
      } catch (e) {
        console.error(`[social] refund failed for order ${o.order_no}: ${e instanceof Error ? e.message : e}`);
      }
    }
    await this.db.query(
      `UPDATE social_orders SET status = 'cancelled', cancel_reason = $2, cancelled_at = now(), refunded_at = now() WHERE id = $1`,
      [o.id, reason],
    );
    // The listing goes back on sale.
    await this.db.query(`UPDATE social_products SET status = 'active', sold_at = NULL, updated_at = now() WHERE id = $1 AND status = 'sold'`, [
      o.product_id,
    ]);
    for (const uid of [o.buyer_id, o.seller_id]) {
      if (uid !== actorId) await this.people.notify(uid, 'order_cancelled', actorId, 'order', o.id, { title: o.title, reason, anonymous: true });
    }
  }

  private async complete(o: Row) {
    await this.db.query(`UPDATE social_orders SET status = 'completed', completed_at = now() WHERE id = $1`, [o.id]);
    await this.db.query(`UPDATE social_profiles SET sales_count = coalesce(sales_count,0) + 1 WHERE id = $1`, [o.seller_id]);
    // The bought item lands in the buyer's Items, marked as bought here.
    const p = await this.listings.getRow(o.product_id);
    await this.db.query(
      `INSERT INTO social_products (seller_id, title, brand, category, type_name, size, color, condition, price, image_urls, status, item_state,
                                    district, listing_type, currency, quantity, available_quantity, from_order_id, show_name)
       SELECT $1, title, brand, category, type_name, size, color, condition, price, image_urls, 'kept', 'sale', NULL, 'closet', 'TRY', 1, 1, $2, true
         FROM social_products WHERE id = $3`,
      [o.buyer_id, o.id, p.id],
    );
  }

  async action(userId: string, id: string, body: any) {
    const o = await this.getOrder(id);
    const isBuyer = o.buyer_id === userId;
    const isSeller = o.seller_id === userId;
    if (!isBuyer && !isSeller) throw new ForbiddenException('Not your order.');
    const action = String(body.action || '');
    const meetup = o.meetup || null;
    const meetTime = meetup?.time ? new Date(meetup.time) : null;
    const now = new Date();

    switch (action) {
      /* Cargo */
      case 'ship': {
        if (!isSeller || o.delivery !== 'cargo' || o.status !== 'paid') throw new BadRequestException('Can’t ship this order.');
        const tracking = String(body.tracking_no || `KRG-${randomInt(10000000, 99999999)}`).slice(0, 40);
        await this.db.query(`UPDATE social_orders SET status = 'shipped', shipped_at = now(), tracking_no = $2 WHERE id = $1`, [id, tracking]);
        await this.people.notify(o.buyer_id, 'order_shipped', userId, 'order', id, { title: o.title, tracking, anonymous: o.seller_hidden });
        break;
      }
      case 'delivered': {
        // Stand-in for the cargo company's delivery event.
        if (o.delivery !== 'cargo' || o.status !== 'shipped') throw new BadRequestException('Not on the way.');
        await this.db.query(`UPDATE social_orders SET status = 'delivered', delivered_at = now() WHERE id = $1`, [id]);
        await this.people.notify(o.buyer_id, 'order_delivered', null, 'order', id, { title: o.title });
        break;
      }
      case 'confirm_received': {
        if (!isBuyer || !['shipped', 'delivered'].includes(o.status)) throw new BadRequestException('Can’t confirm yet.');
        await this.complete(o);
        await this.people.notify(o.seller_id, 'order_completed', userId, 'order', id, { title: o.title, anonymous: true });
        break;
      }
      case 'cancel': {
        // Buyer: cargo before shipping, or hand delivery before the meet-up day.
        if (!isBuyer) throw new ForbiddenException('Only the buyer can cancel.');
        if (o.delivery === 'cargo' && o.status !== 'paid') throw new BadRequestException('Already shipped; open a return instead.');
        if (o.delivery === 'hand' && (o.status !== 'paid' || (meetTime && (sameDay(meetTime, now) || meetTime < now)))) {
          throw new BadRequestException('On the meet-up day use “I won’t take it”.');
        }
        await this.cancel(o, 'buyer_cancelled', userId);
        break;
      }

      /* Hand delivery */
      case 'propose_meetup': {
        if (o.delivery !== 'hand' || o.status !== 'paid') throw new BadRequestException('No meet-up for this order.');
        const place = String(body.place || '').trim();
        const times: string[] = (Array.isArray(body.times) ? body.times : []).slice(0, 3);
        if (!place) throw new BadRequestException('Choose a busy public place.');
        if (!times.length) throw new BadRequestException('Offer at least one time.');
        const deadline = new Date(new Date(o.paid_at).getTime() + HAND_CODE_DAYS * 86400_000);
        for (const t of times) {
          const d = new Date(t);
          if (Number.isNaN(d.getTime()) || d < now) throw new BadRequestException('Pick times in the future.');
          if (d > deadline) throw new BadRequestException('The meet-up has to happen within 3 days of payment.');
        }
        const next = { place, times, proposed_by: isBuyer ? 'buyer' : 'seller', status: 'proposed', time: null };
        await this.db.query(`UPDATE social_orders SET meetup = $2, reminder_sent_at = NULL WHERE id = $1`, [id, JSON.stringify(next)]);
        await this.people.notify(isBuyer ? o.seller_id : o.buyer_id, 'meetup_proposed', userId, 'order', id, { title: o.title, place, anonymous: true });
        await this.dealMessage(o, `📍 Buluşma önerisi: ${place} · ${times.length} saat seçeneği`, { kind: 'meetup', order_id: id });
        break;
      }
      case 'accept_meetup': {
        if (!meetup || meetup.status !== 'proposed') throw new BadRequestException('No proposal to accept.');
        const proposerIsBuyer = meetup.proposed_by === 'buyer';
        if ((proposerIsBuyer && isBuyer) || (!proposerIsBuyer && isSeller)) throw new BadRequestException('Wait for the other side to answer.');
        const time = String(body.time || '');
        if (!meetup.times.includes(time)) throw new BadRequestException('Pick one of the offered times.');
        const next = { ...meetup, status: 'agreed', time };
        await this.db.query(`UPDATE social_orders SET meetup = $2 WHERE id = $1`, [id, JSON.stringify(next)]);
        await this.people.notify(isBuyer ? o.seller_id : o.buyer_id, 'meetup_agreed', userId, 'order', id, { title: o.title, time, place: meetup.place, anonymous: true });
        await this.dealMessage(o, `✅ Buluşma kesinleşti: ${meetup.place}`, { kind: 'meetup', order_id: id, time });
        break;
      }
      case 'enter_code': {
        if (!isSeller || o.delivery !== 'hand' || o.status !== 'paid') throw new BadRequestException('No code to enter.');
        if (String(body.code || '').trim() !== o.handover_code) throw new BadRequestException('That code doesn’t match. Ask the buyer again.');
        await this.complete(o);
        await this.people.notify(o.buyer_id, 'handover_done', userId, 'order', id, { title: o.title, anonymous: o.seller_hidden });
        break;
      }
      case 'wont_take': {
        if (!isBuyer || o.delivery !== 'hand' || o.status !== 'paid') throw new BadRequestException('Not possible now.');
        if (!meetTime || !(sameDay(meetTime, now) || meetTime < now)) throw new BadRequestException('Available on the meet-up day.');
        await this.cancel(o, 'buyer_declined_item', userId);
        break;
      }
      case 'buyer_no_show': {
        if (!isSeller || o.delivery !== 'hand' || o.status !== 'paid' || !meetTime || meetTime > now) throw new BadRequestException('Available after the meet-up time.');
        await this.cancel(o, 'buyer_no_show', userId);
        break;
      }
      case 'seller_no_show': {
        if (!isBuyer || o.delivery !== 'hand' || o.status !== 'paid' || !meetTime || meetTime > now) throw new BadRequestException('Available after the meet-up time.');
        await this.cancel(o, 'seller_no_show', userId);
        break;
      }
      default:
        throw new BadRequestException('Unknown action');
    }
    return this.order(userId, id);
  }

  private async dealMessage(o: Row, text: string, payload: Row) {
    const t = await this.db.query(`SELECT id FROM social_threads WHERE box = 'deal' AND product_id = $1 AND buyer_id = $2 LIMIT 1`, [o.product_id, o.buyer_id]);
    if (t.rows[0]) await this.messages.systemMessage(t.rows[0].id, text, 'meetup', payload);
  }

  async orderThread(userId: string, id: string) {
    const o = await this.getOrder(id);
    if (o.buyer_id !== userId && o.seller_id !== userId) throw new ForbiddenException('Not your order.');
    const existing = await this.db.query(`SELECT id FROM social_threads WHERE box = 'deal' AND product_id = $1 AND buyer_id = $2 LIMIT 1`, [
      o.product_id,
      o.buyer_id,
    ]);
    if (existing.rows[0]) return { id: existing.rows[0].id };
    return this.messages.openDeal(o.buyer_id, o.product_id, { orderId: o.id });
  }

  /* ---------------- Timers ---------------- */

  /** Runs every minute: 3-day rule, 24 h reminders, auto-confirm after delivery. */
  async sweep() {
    const abandoned = await this.db.query(
      `SELECT DISTINCT payment_group FROM social_orders
       WHERE status = 'pending_payment' AND created_at < now() - interval '${PAYMENT_WINDOW_MINUTES} minutes'`,
    );
    for (const g of abandoned.rows) await this.releaseUnpaid(g.payment_group);

    const expired = await this.db.query(
      `SELECT * FROM social_orders WHERE delivery = 'hand' AND status = 'paid' AND paid_at < now() - interval '${HAND_CODE_DAYS} days'`,
    );
    for (const o of expired.rows) await this.cancel(o, 'code_timeout', null);

    const remind = await this.db.query(
      `SELECT * FROM social_orders WHERE delivery = 'hand' AND status = 'paid' AND meetup->>'status' = 'agreed'
         AND reminder_sent_at IS NULL AND (meetup->>'time')::timestamptz BETWEEN now() AND now() + interval '24 hours'`,
    );
    for (const o of remind.rows) {
      for (const uid of [o.buyer_id, o.seller_id]) {
        await this.people.notify(uid, 'meetup_reminder', null, 'order', o.id, { title: o.title, place: o.meetup.place, time: o.meetup.time });
      }
      await this.db.query(`UPDATE social_orders SET reminder_sent_at = now() WHERE id = $1`, [o.id]);
    }

    const auto = await this.db.query(
      `SELECT * FROM social_orders WHERE delivery = 'cargo' AND status = 'delivered' AND delivered_at < now() - interval '${AUTO_CONFIRM_DAYS} days'`,
    );
    for (const o of auto.rows) await this.complete(o);
  }

  /* ---------------- Pending tasks ---------------- */

  async tasks(userId: string) {
    const [buys, sells] = await Promise.all([this.myOrders(userId), this.mySales(userId)]);
    const tasks: any[] = [];
    const upcoming: any[] = [];
    const now = Date.now();
    const push = (t: any) => tasks.push(t);
    for (const o of sells) {
      if (o.status !== 'paid') continue;
      if (o.delivery === 'cargo') {
        push({ kind: 'ship', order_id: o.id, title: o.title, image: o.image, due: o.ship_deadline });
      } else {
        const m = o.meetup;
        if (!m) push({ kind: 'set_meetup', order_id: o.id, title: o.title, image: o.image, due: o.code_deadline });
        else if (m.status === 'proposed' && m.proposed_by === 'buyer') push({ kind: 'pick_time', order_id: o.id, title: o.title, image: o.image, times: m.times, due: o.code_deadline });
        else if (m.status === 'proposed') upcoming.push({ kind: 'waiting_answer', order_id: o.id, title: o.title, place: m.place });
        else if (o.meetup_passed) push({ kind: 'meetup_happened', order_id: o.id, title: o.title, image: o.image, due: o.code_deadline, role: 'seller' });
        else if (o.meetup_today) push({ kind: 'meetup_today', order_id: o.id, title: o.title, image: o.image, time: m.time, place: m.place, role: 'seller' });
        else upcoming.push({ kind: 'meetup', order_id: o.id, title: o.title, time: m.time, place: m.place });
      }
    }
    for (const o of buys) {
      if (o.delivery === 'cargo' && o.status === 'delivered') push({ kind: 'confirm_received', order_id: o.id, title: o.title, image: o.image, due: o.auto_confirm_at });
      if (o.delivery === 'hand' && o.status === 'paid') {
        const m = o.meetup;
        if (!m) upcoming.push({ kind: 'waiting_seller', order_id: o.id, title: o.title });
        else if (m.status === 'proposed' && m.proposed_by === 'seller') push({ kind: 'pick_time', order_id: o.id, title: o.title, image: o.image, times: m.times, due: o.code_deadline });
        else if (m.status === 'proposed') upcoming.push({ kind: 'waiting_answer', order_id: o.id, title: o.title, place: m.place });
        else if (o.meetup_passed) push({ kind: 'meetup_happened', order_id: o.id, title: o.title, image: o.image, due: o.code_deadline, role: 'buyer' });
        else if (o.meetup_today) push({ kind: 'meetup_today', order_id: o.id, title: o.title, image: o.image, time: m.time, place: m.place, role: 'buyer', code: o.handover_code });
        else upcoming.push({ kind: 'meetup', order_id: o.id, title: o.title, time: m.time, place: m.place });
      }
    }

    // Questions waiting for an answer on my listings.
    const qs = await this.db.query(
      `SELECT p.id, p.title, count(*)::int AS n FROM social_questions q JOIN social_products p ON p.id = q.product_id
        WHERE p.seller_id = $1 AND q.answer IS NULL GROUP BY p.id, p.title ORDER BY max(q.created_at) DESC`,
      [userId],
    );
    if (qs.rows.length) {
      push({ kind: 'questions', count: qs.rows.reduce((s, r) => s + r.n, 0), titles: qs.rows.map((r) => r.title), product_id: qs.rows[0].id });
    }
    const waiting = await this.messages.waitingBuyers(userId);
    if (waiting.length) push({ kind: 'buyers_waiting', count: waiting.length, titles: waiting.map((w) => w.title), thread_id: waiting[0].id });

    // Swap offers waiting for me, per item.
    const swaps = await this.db.query(
      `SELECT o.listing_id, p.title, p.image_urls, count(*)::int AS n FROM social_swap_offers o JOIN social_products p ON p.id = o.listing_id
        WHERE o.to_user = $1 AND o.status = 'pending' GROUP BY o.listing_id, p.title, p.image_urls`,
      [userId],
    );
    for (const s of swaps.rows) push({ kind: 'swap_offers', listing_id: s.listing_id, title: s.title, image: rewriteUrl(s.image_urls?.[0]), count: s.n });
    const counters = await this.db.query(
      `SELECT o.id, a.title AS their_title, b.title AS my_title, o.cash_diff FROM social_swap_offers o
         JOIN social_products a ON a.id = o.listing_id JOIN social_products b ON b.id = o.offered_ids[1]
        WHERE o.to_user = $1 AND o.status = 'countered'`,
      [userId],
    );
    for (const c of counters.rows) push({ kind: 'swap_counter', offer_id: c.id, title: `${c.my_title} ↔ ${c.their_title}`, cash: num(c.cash_diff) });

    // Lessons.
    const lessons = await this.db.query(
      `SELECT r.*, s.display_name AS student_name, t.display_name AS tutor_name FROM social_lesson_requests r
         JOIN social_profiles s ON s.id = r.student_id JOIN social_profiles t ON t.id = r.tutor_id
        WHERE (r.student_id = $1 OR r.tutor_id = $1) AND r.status IN ('sent','replied','scheduled')`,
      [userId],
    );
    for (const l of lessons.rows) {
      const student = l.student_id === userId;
      const passed = l.scheduled_at && new Date(l.scheduled_at).getTime() < now;
      if (!student && l.status === 'sent') push({ kind: 'lesson_new', request_id: l.id, title: `${l.topic} · ${shortName(l.student_name)}` });
      if (student && l.status === 'replied' && l.proposed_times?.length) push({ kind: 'lesson_pick_time', request_id: l.id, title: `${l.topic} · ${l.tutor_name}` });
      if (l.status === 'scheduled' && passed && ((student && !l.student_answer) || (!student && !l.tutor_answer))) {
        push({ kind: 'lesson_happened', request_id: l.id, title: `${l.topic} · ${student ? l.tutor_name : shortName(l.student_name)}` });
      }
      if (l.status === 'scheduled' && !passed) upcoming.push({ kind: 'lesson', request_id: l.id, title: l.topic, time: l.scheduled_at });
    }

    tasks.sort((a, b) => (a.due ? new Date(a.due).getTime() : Infinity) - (b.due ? new Date(b.due).getTime() : Infinity));
    upcoming.sort((a, b) => (a.time ? new Date(a.time).getTime() : Infinity) - (b.time ? new Date(b.time).getTime() : Infinity));
    return { tasks, upcoming };
  }
}

import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DbService } from '../db/db.service';
import { num, rewriteUrl } from '../common/images';
import { ListingsService } from './listings.service';
import { PeopleService, publicPerson } from './people.service';
import { contactFlags, shortName } from './social.util';

type Row = Record<string, any>;

const PHONE_RE = /(\+?90[\s-]?)?0?\s?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}/g;
const IBAN_RE = /\bTR\s?\d{2}(?:\s?\d{4}){5}\s?\d{2}\b/gi;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

/** "0532 123 45 90" → "0••• ••• •• 90". The reveal happens in the client, in place. */
function maskContacts(text: string) {
  return text
    .replace(IBAN_RE, (m) => `TR•• •••• •••• ${m.replace(/\s/g, '').slice(-4)}`)
    .replace(PHONE_RE, (m) => `0••• ••• •• ${m.replace(/\D/g, '').slice(-2)}`)
    .replace(EMAIL_RE, (m) => `${m.charAt(0)}•••@${m.split('@')[1]}`);
}

@Injectable()
export class MessagesService {
  constructor(
    private db: DbService,
    private people: PeopleService,
    private listings: ListingsService,
  ) {}

  private async member(threadId: string, userId: string) {
    const r = await this.db.query(
      `SELECT t.*, m.last_read_at, m.archived, m.is_request FROM social_threads t
         JOIN social_thread_members m ON m.thread_id = t.id AND m.user_id = $2 WHERE t.id = $1`,
      [threadId, userId],
    );
    if (!r.rows[0]) throw new NotFoundException('Conversation not found');
    return r.rows[0];
  }

  private async addMembers(threadId: string, ids: string[], requestFor: string | null = null) {
    for (const id of ids) {
      await this.db.query(
        `INSERT INTO social_thread_members (thread_id, user_id, is_request) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
        [threadId, id, id === requestFor],
      );
    }
  }

  /* ---------------- Opening threads ---------------- */

  /** A chat started from a listing, order or swap goes to Shopping; from a profile, to Chats. */
  async openDeal(userId: string, productId: string, opts: { orderId?: string; swapOfferId?: string; allowWhenClosed?: boolean } = {}) {
    const product = await this.listings.getRow(productId);
    if (product.seller_id === userId) throw new BadRequestException('This is your own listing.');
    const seller = await this.people.ensure(product.seller_id);
    if (seller.no_listing_messages && !opts.allowWhenClosed && !opts.orderId) {
      // Buyers can still use Q&A and offers; a plain chat about the listing isn't possible.
      throw new ForbiddenException({ statusCode: 403, message: 'This seller doesn’t take messages; ask a public question instead.', code: 'seller_no_messages' });
    }
    const existing = await this.db.query(
      `SELECT id FROM social_threads WHERE box = 'deal' AND product_id = $1 AND buyer_id = $2
         AND coalesce(order_id::text,'') = coalesce($3::text,'') AND coalesce(swap_offer_id::text,'') = coalesce($4::text,'') LIMIT 1`,
      [productId, userId, opts.orderId || null, opts.swapOfferId || null],
    );
    if (existing.rows[0]) return { id: existing.rows[0].id };
    const nameVisible = await this.people.sellerNameVisible(userId, seller, product.show_name !== false);
    const r = await this.db.query(
      `INSERT INTO social_threads (box, product_id, order_id, swap_offer_id, buyer_id, seller_id, seller_hidden, created_by)
       VALUES ('deal', $1, $2, $3, $4, $5, $6, $4) RETURNING id`,
      [productId, opts.orderId || null, opts.swapOfferId || null, userId, product.seller_id, !nameVisible],
    );
    await this.addMembers(r.rows[0].id, [userId, product.seller_id]);
    return { id: r.rows[0].id };
  }

  async openChat(userId: string, username: string) {
    const other = await this.people.byUsername(username);
    if (other.id === userId) throw new BadRequestException('You can’t message yourself.');
    const existing = await this.db.query(
      `SELECT t.id FROM social_threads t
         JOIN social_thread_members a ON a.thread_id = t.id AND a.user_id = $1
         JOIN social_thread_members b ON b.thread_id = t.id AND b.user_id = $2
        WHERE t.box = 'chat' LIMIT 1`,
      [userId, other.id],
    );
    if (existing.rows[0]) return { id: existing.rows[0].id };
    // A first message from someone the recipient doesn't follow lands in their requests,
    // unless the recipient only takes new chats from people they follow, or from no one.
    const follows = await this.people.followState(other.id, userId);
    const policy = (await this.db.query(`SELECT message_policy FROM social_profiles WHERE id = $1`, [other.id])).rows[0]?.message_policy || 'requests';
    if (policy === 'none') throw new BadRequestException('This person isn’t taking new chats.');
    if (policy === 'following' && follows !== 'approved') throw new BadRequestException('This person only takes new chats from people they follow.');
    const r = await this.db.query(`INSERT INTO social_threads (box, created_by) VALUES ('chat', $1) RETURNING id`, [userId]);
    await this.addMembers(r.rows[0].id, [userId, other.id], follows === 'approved' ? null : other.id);
    return { id: r.rows[0].id };
  }

  async openSupport(userId: string) {
    const existing = await this.db.query(
      `SELECT t.id FROM social_threads t JOIN social_thread_members m ON m.thread_id = t.id AND m.user_id = $1 WHERE t.is_support LIMIT 1`,
      [userId],
    );
    if (existing.rows[0]) return { id: existing.rows[0].id };
    const r = await this.db.query(`INSERT INTO social_threads (box, is_support, created_by) VALUES ('chat', true, $1) RETURNING id`, [userId]);
    await this.addMembers(r.rows[0].id, [userId]);
    await this.db.query(
      `INSERT INTO social_thread_messages (thread_id, sender_id, body, kind) VALUES ($1, NULL, $2, 'system')`,
      [r.rows[0].id, 'Merhaba! Gedikpascha Destek ekibi burada. Sorununu yaz, en kısa sürede dönelim.'],
    );
    return { id: r.rows[0].id };
  }

  /* ---------------- Listing ---------------- */

  private async describe(rows: Row[], userId: string) {
    if (!rows.length) return [];
    const ids = rows.map((t) => t.id);
    const [members, last, unread] = await Promise.all([
      this.db.query(`SELECT * FROM social_thread_members WHERE thread_id = ANY($1::uuid[])`, [ids]),
      this.db.query(
        `SELECT DISTINCT ON (thread_id) * FROM social_thread_messages WHERE thread_id = ANY($1::uuid[]) ORDER BY thread_id, created_at DESC`,
        [ids],
      ),
      this.db.query(
        `SELECT m.thread_id, count(*)::int AS n FROM social_thread_messages m
           JOIN social_thread_members me ON me.thread_id = m.thread_id AND me.user_id = $1
          WHERE m.thread_id = ANY($2::uuid[]) AND coalesce(m.sender_id::text,'') <> $1::text
            AND (me.last_read_at IS NULL OR m.created_at > me.last_read_at)
          GROUP BY m.thread_id`,
        [userId, ids],
      ),
    ]);
    const memberMap = new Map<string, Row[]>();
    for (const m of members.rows) memberMap.set(m.thread_id, [...(memberMap.get(m.thread_id) ?? []), m]);
    const lastMap = new Map(last.rows.map((m) => [m.thread_id, m]));
    const unreadMap = new Map(unread.rows.map((u) => [u.thread_id, u.n]));
    const people = await this.people.byIds(members.rows.map((m) => m.user_id));
    const products = await this.db.query(`SELECT * FROM social_products WHERE id = ANY($1::uuid[])`, [rows.map((t) => t.product_id).filter(Boolean)]);
    const productMap = new Map(products.rows.map((p) => [p.id, p]));
    const orders = await this.db.query(`SELECT * FROM social_orders WHERE id = ANY($1::uuid[]) OR product_id = ANY($2::uuid[])`, [
      rows.map((t) => t.order_id).filter(Boolean),
      rows.map((t) => t.product_id).filter(Boolean),
    ]);
    const swaps = await this.db.query(`SELECT * FROM social_swap_offers WHERE id = ANY($1::uuid[])`, [rows.map((t) => t.swap_offer_id).filter(Boolean)]);
    const swapMap = new Map(swaps.rows.map((s) => [s.id, s]));
    const offers = await this.db.query(
      `SELECT DISTINCT ON (thread_id) * FROM social_price_offers WHERE thread_id = ANY($1::uuid[]) ORDER BY thread_id, created_at DESC`,
      [ids],
    );
    const offerMap = new Map(offers.rows.map((o) => [o.thread_id, o]));

    return rows.map((t) => {
      const mine = (memberMap.get(t.id) ?? []).find((m) => m.user_id === userId);
      const otherMember = (memberMap.get(t.id) ?? []).find((m) => m.user_id !== userId);
      const other = otherMember ? people.get(otherMember.user_id) : undefined;
      const lastMsg = lastMap.get(t.id);
      const product = t.product_id ? productMap.get(t.product_id) : null;
      const iAmSeller = t.seller_id === userId;
      let counterpart: any;
      if (t.is_support) counterpart = { kind: 'support', name: 'Gedikpascha Destek' };
      else if (t.box === 'deal') {
        if (iAmSeller) {
          // Buyers are shown by first name and initial, without a profile link.
          counterpart = { kind: 'buyer', name: shortName(other?.display_name), initial: (other?.display_name || '?').charAt(0) };
        } else if (t.seller_hidden) {
          counterpart = { kind: 'seller_hidden', name: null, rating: other ? Number(other.rating_avg || 0) : null, sales: other?.sales_count ?? 0 };
        } else {
          counterpart = { kind: 'seller', person: publicPerson(other), rating: other ? Number(other.rating_avg || 0) : null, sales: other?.sales_count ?? 0 };
        }
      } else counterpart = { kind: 'person', person: publicPerson(other) };

      // The latest order on this item between these two people decides the status.
      const order = t.order_id
        ? orders.rows.find((o) => o.id === t.order_id)
        : orders.rows
            .filter((o) => o.product_id === t.product_id && o.buyer_id === t.buyer_id)
            .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];
      const swap = t.swap_offer_id ? swapMap.get(t.swap_offer_id) : null;
      const offer = offerMap.get(t.id);
      let status: string | null = null;
      if (order) status = `order:${order.delivery === 'hand' && ['paid'].includes(order.status) ? 'meetup' : order.status}`;
      else if (swap) status = `swap:${swap.status}`;
      else if (offer) status = `offer:${offer.status}`;
      // A chat moves to the archive once the deal is over; a cancelled order on an item that's back on sale stays open.
      const finished =
        (order && (order.status === 'completed' || (order.status === 'cancelled' && product?.status !== 'active'))) ||
        (swap && ['completed', 'declined', 'withdrawn', 'cancelled', 'auto_declined'].includes(swap.status));

      return {
        id: t.id,
        box: t.is_support ? 'support' : t.box,
        role: t.box === 'deal' ? (iAmSeller ? 'seller' : 'buyer') : null,
        counterpart,
        product: product
          ? {
              id: product.id,
              title: product.title,
              image: rewriteUrl(product.image_urls?.[0] || null),
              price: num(product.price),
              status: product.status,
              allow_offers: product.allow_offers === true,
            }
          : null,
        seller_id: t.seller_id,
        seller_hidden: t.seller_hidden,
        order_id: order?.id || null,
        swap_offer_id: t.swap_offer_id,
        status,
        archived: Boolean(mine?.archived || finished),
        is_request: Boolean(mine?.is_request),
        unread: unreadMap.get(t.id) ?? 0,
        last: lastMsg
          ? { body: lastMsg.kind === 'text' ? maskContacts(lastMsg.body || '') : lastMsg.body, kind: lastMsg.kind, mine: lastMsg.sender_id === userId, at: lastMsg.created_at }
          : null,
        updated_at: t.last_message_at,
      };
    });
  }

  async threads(userId: string) {
    const r = await this.db.query(
      `SELECT t.* FROM social_threads t JOIN social_thread_members m ON m.thread_id = t.id AND m.user_id = $1
        WHERE t.box IN ('chat','deal') AND (EXISTS (SELECT 1 FROM social_thread_messages x WHERE x.thread_id = t.id) OR t.created_by = $1)
        ORDER BY t.last_message_at DESC LIMIT 300`,
      [userId],
    );
    const all = await this.describe(r.rows, userId);
    const chats = all.filter((t) => (t.box === 'chat' || t.box === 'support') && !t.is_request);
    const deals = all.filter((t) => t.box === 'deal');
    return {
      chats: chats.filter((t) => !t.archived),
      deals: deals.filter((t) => !t.archived),
      archived: deals.filter((t) => t.archived),
      requests: all.filter((t) => t.is_request),
      unread: {
        chats: chats.filter((t) => t.unread > 0).length,
        deals: deals.filter((t) => t.unread > 0 && !t.archived).length,
        requests: all.filter((t) => t.is_request).length,
      },
    };
  }

  async unreadCount(userId: string) {
    const r = await this.db.query(
      `SELECT count(DISTINCT m.thread_id)::int AS n FROM social_thread_messages m
         JOIN social_thread_members me ON me.thread_id = m.thread_id AND me.user_id = $1 AND NOT me.is_request
         JOIN social_threads t ON t.id = m.thread_id AND t.box IN ('chat','deal')
        WHERE coalesce(m.sender_id::text,'') <> $1::text AND (me.last_read_at IS NULL OR m.created_at > me.last_read_at)`,
      [userId],
    );
    return r.rows[0].n as number;
  }

  /* ---------------- Messages ---------------- */

  async messages(threadId: string, userId: string) {
    const t = await this.member(threadId, userId);
    const [described] = await this.describe([t], userId);
    const r = await this.db.query(`SELECT * FROM social_thread_messages WHERE thread_id = $1 ORDER BY created_at ASC LIMIT 500`, [threadId]);
    // Contacts are masked in Shopping chats and in messages from people you don't know.
    const knows = t.box === 'chat' && !t.is_support ? !t.is_request : true;
    const maskOn = t.box === 'deal' || !knows;
    const productIds = r.rows.filter((m) => m.kind === 'product').map((m) => m.payload?.product_id);
    const productRows = productIds.length ? await this.db.query(`SELECT * FROM social_products WHERE id = ANY($1::uuid[])`, [productIds]) : { rows: [] };
    const cards = new Map((await this.listings.cards(productRows.rows, userId)).map((c) => [c.id, c]));
    await this.db.query(`UPDATE social_thread_members SET last_read_at = now() WHERE thread_id = $1 AND user_id = $2`, [threadId, userId]);
    const otherRead = await this.db.query(
      `SELECT max(last_read_at) AS at FROM social_thread_members WHERE thread_id = $1 AND user_id <> $2`,
      [threadId, userId],
    );
    const product = t.product_id ? (await this.listings.cards([await this.listings.getRow(t.product_id)], userId))[0] : null;
    const seller = t.seller_id ? await this.people.ensure(t.seller_id) : null;
    const hasOrder = Boolean(described.order_id);
    return {
      thread: {
        ...described,
        product_card: product,
        can_write: !(t.box === 'deal' && seller?.no_listing_messages && t.buyer_id === userId && !hasOrder && !t.swap_offer_id),
        name_hidden_note: t.box === 'deal' && t.seller_id === userId && t.seller_hidden,
      },
      other_read_at: otherRead.rows[0]?.at || null,
      messages: r.rows.map((m) => {
        const mine = m.sender_id === userId;
        const flags = m.kind === 'text' ? contactFlags(m.body || '') : null;
        const hasContact = Boolean(flags && (flags.phone || flags.iban || flags.email));
        return {
          id: m.id,
          mine,
          system: !m.sender_id,
          kind: m.kind,
          body: m.body,
          masked: !mine && maskOn && hasContact ? maskContacts(m.body || '') : null,
          offsite_warning: !mine && Boolean(flags?.offsite || (flags?.iban && t.box === 'deal')),
          payload: m.kind === 'product' ? { ...m.payload, card: cards.get(m.payload?.product_id) || null } : m.payload,
          created_at: m.created_at,
        };
      }),
    };
  }

  async send(threadId: string, userId: string, body: any) {
    const t = await this.member(threadId, userId);
    if (t.is_support && body.kind !== 'text') throw new BadRequestException('Only text to support.');
    const kind = ['text', 'product'].includes(body.kind) ? body.kind : 'text';
    const text = String(body.body || '').trim();
    if (kind === 'text' && !text) throw new BadRequestException('Write a message.');
    if (t.box === 'deal' && t.buyer_id === userId) {
      const seller = await this.people.ensure(t.seller_id);
      const order = await this.db.query(`SELECT 1 FROM social_orders WHERE product_id = $1 AND buyer_id = $2 LIMIT 1`, [t.product_id, userId]);
      if (seller.no_listing_messages && !order.rows[0] && !t.swap_offer_id) {
        throw new ForbiddenException('This seller doesn’t take messages; ask a public question instead.');
      }
    }
    let payload: Row | null = null;
    if (kind === 'product') {
      const p = await this.listings.getRow(body.product_id);
      if (p.seller_id === userId && p.show_name === false) throw new BadRequestException('Listings with your name hidden can’t be shared as a card.');
      payload = { product_id: p.id };
    }
    const r = await this.db.query(
      `INSERT INTO social_thread_messages (thread_id, sender_id, body, kind, payload) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [threadId, userId, text.slice(0, 4000) || null, kind, payload ? JSON.stringify(payload) : null],
    );
    await this.db.query(`UPDATE social_threads SET last_message_at = now() WHERE id = $1`, [threadId]);
    await this.db.query(`UPDATE social_thread_members SET last_read_at = now(), archived = false WHERE thread_id = $1 AND user_id = $2`, [threadId, userId]);
    // Replying to a request accepts it.
    await this.db.query(`UPDATE social_thread_members SET is_request = false WHERE thread_id = $1 AND user_id = $2`, [threadId, userId]);
    return r.rows[0];
  }

  async systemMessage(threadId: string, body: string, kind = 'system', payload: Row | null = null) {
    await this.db.query(`INSERT INTO social_thread_messages (thread_id, sender_id, body, kind, payload) VALUES ($1, NULL, $2, $3, $4)`, [
      threadId,
      body,
      kind,
      payload ? JSON.stringify(payload) : null,
    ]);
    await this.db.query(`UPDATE social_threads SET last_message_at = now() WHERE id = $1`, [threadId]);
  }

  async answerRequest(threadId: string, userId: string, accept: boolean) {
    await this.member(threadId, userId);
    if (accept) await this.db.query(`UPDATE social_thread_members SET is_request = false WHERE thread_id = $1 AND user_id = $2`, [threadId, userId]);
    else await this.db.query(`DELETE FROM social_thread_members WHERE thread_id = $1 AND user_id = $2`, [threadId, userId]);
    return { ok: true };
  }

  async report(threadId: string, userId: string, reason: string) {
    await this.member(threadId, userId);
    await this.db.query(`INSERT INTO social_reports (reporter_id, entity_type, entity_id, reason) VALUES ($1, 'thread', $2, $3)`, [
      userId,
      threadId,
      String(reason || 'offsite_payment').slice(0, 200),
    ]);
    return { ok: true };
  }

  /* ---------------- Price offers ---------------- */

  async makeOffer(userId: string, productId: string, amount: number) {
    const product = await this.listings.getRow(productId);
    if (!product.allow_offers) throw new BadRequestException('This listing doesn’t take offers.');
    if (product.status !== 'active') throw new BadRequestException('This listing isn’t on sale.');
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 20) throw new BadRequestException('Offer at least ₺20.');
    if (value >= num(product.price)) throw new BadRequestException('Offer less than the price, or just buy it.');
    // Offers are allowed even for sellers who don't take messages.
    const { id: threadId } = await this.openDeal(userId, productId, { allowWhenClosed: true });
    await this.db.query(`UPDATE social_price_offers SET status = 'replaced' WHERE product_id = $1 AND buyer_id = $2 AND status = 'pending'`, [
      productId,
      userId,
    ]);
    const r = await this.db.query(
      `INSERT INTO social_price_offers (product_id, buyer_id, seller_id, amount, thread_id) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [productId, userId, product.seller_id, value, threadId],
    );
    await this.db.query(
      `INSERT INTO social_thread_messages (thread_id, sender_id, body, kind, payload) VALUES ($1, $2, NULL, 'offer', $3)`,
      [threadId, userId, JSON.stringify({ offer_id: r.rows[0].id, amount: value, status: 'pending' })],
    );
    await this.db.query(`UPDATE social_threads SET last_message_at = now() WHERE id = $1`, [threadId]);
    await this.people.notify(product.seller_id, 'price_offer', userId, 'product', productId, { title: product.title, amount: value, anonymous: true });
    return { thread_id: threadId, offer: r.rows[0] };
  }

  async answerOffer(userId: string, offerId: string, action: 'accept' | 'decline') {
    const r = await this.db.query(`SELECT * FROM social_price_offers WHERE id = $1`, [offerId]);
    const o = r.rows[0];
    if (!o) throw new NotFoundException('Offer not found');
    if (o.seller_id !== userId) throw new ForbiddenException('Only the seller can answer.');
    if (o.status !== 'pending') throw new BadRequestException('This offer was already answered.');
    const status = action === 'accept' ? 'accepted' : 'declined';
    await this.db.query(`UPDATE social_price_offers SET status = $2 WHERE id = $1`, [offerId, status]);
    await this.db.query(
      `UPDATE social_thread_messages SET payload = jsonb_set(payload, '{status}', to_jsonb($2::text)) WHERE kind = 'offer' AND payload->>'offer_id' = $1`,
      [offerId, status],
    );
    if (o.thread_id) {
      await this.systemMessage(
        o.thread_id,
        status === 'accepted' ? `Teklif kabul edildi: ₺${num(o.amount)}. Alıcı bu fiyattan satın alabilir.` : 'Teklif reddedildi.',
      );
    }
    await this.people.notify(o.buyer_id, status === 'accepted' ? 'offer_accepted' : 'offer_declined', userId, 'product', o.product_id, {
      amount: num(o.amount),
      anonymous: true,
    });
    return { ok: true, status };
  }

  /** Buyers waiting for the seller's reply for more than 30 minutes. */
  async waitingBuyers(userId: string) {
    const r = await this.db.query(
      `SELECT t.id, t.product_id, p.title FROM social_threads t
         JOIN social_products p ON p.id = t.product_id
         JOIN LATERAL (SELECT sender_id, created_at FROM social_thread_messages m WHERE m.thread_id = t.id ORDER BY created_at DESC LIMIT 1) last ON true
        WHERE t.box = 'deal' AND t.seller_id = $1 AND last.sender_id = t.buyer_id AND last.created_at < now() - interval '30 minutes'`,
      [userId],
    );
    return r.rows;
  }
}

import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomInt } from 'crypto';
import { DbService } from '../db/db.service';
import { num } from '../common/images';
import { CONDITIONS, ListingsService } from './listings.service';
import { MessagesService } from './messages.service';
import { PeopleService } from './people.service';

type Row = Record<string, any>;
type Wants = { any?: boolean; categories?: string[]; types?: string[]; sizes?: string[]; min?: number | null; max?: number | null; min_condition?: string | null };

const DAILY_LIMIT = 5;
const MAX_OFFERED = 5;
/** Offers nobody answers expire after this many days. */
const OFFER_EXPIRY_DAYS = 7;
const DISPUTE_REASONS = ['not_received', 'not_as_described', 'damaged', 'wrong_item', 'other'];

@Injectable()
export class SwapService {
  constructor(
    private db: DbService,
    private people: PeopleService,
    private listings: ListingsService,
    private messages: MessagesService,
  ) {}

  /** Does an item satisfy what the listing owner accepts in return? */
  fit(item: Row, wants: Wants | null | undefined): { ok: boolean; reason: string | null } {
    if (!wants || wants.any) return { ok: true, reason: null };
    if (wants.categories?.length && !wants.categories.includes(item.category)) return { ok: false, reason: `only:${wants.categories.join(', ')}` };
    if (wants.types?.length && item.type_name && !wants.types.includes(item.type_name)) return { ok: false, reason: `only:${wants.types.join(', ')}` };
    if (wants.sizes?.length && item.size && !wants.sizes.includes(String(item.size))) return { ok: false, reason: `size:${wants.sizes.join(', ')}` };
    const value = num(item.swap_value ?? item.price);
    if (wants.min && value < wants.min) return { ok: false, reason: `min:${wants.min}` };
    if (wants.max && value > wants.max) return { ok: false, reason: `max:${wants.max}` };
    if (wants.min_condition && item.condition) {
      if (CONDITIONS.indexOf(item.condition) > CONDITIONS.indexOf(wants.min_condition)) return { ok: false, reason: `condition:${wants.min_condition}` };
    }
    return { ok: true, reason: null };
  }

  private async myParts(userId: string) {
    const r = await this.db.query(
      `SELECT * FROM social_products WHERE seller_id = $1 AND status = 'active' AND is_exchangeable = true ORDER BY created_at DESC`,
      [userId],
    );
    return r.rows;
  }

  /* ---------------- Browse ---------------- */

  async browse(viewerId: string | null, q: Record<string, any>) {
    const viewer = viewerId ? await this.people.ensure(viewerId) : null;
    const r = await this.db.query(
      `SELECT p.* FROM social_products p JOIN social_profiles pr ON pr.id = p.seller_id
        WHERE p.status = 'active' AND p.is_exchangeable = true AND coalesce(pr.swap_open, true)
          AND (pr.vacation_until IS NULL OR pr.vacation_until < current_date)
        ORDER BY p.created_at DESC LIMIT 400`,
    );
    let rows = r.rows.filter((x) => x.seller_id !== viewerId);
    if (q.category) rows = rows.filter((x) => x.category === q.category);
    if (q.type) rows = rows.filter((x) => x.type_name === q.type);
    if (q.size) rows = rows.filter((x) => String(x.size) === String(q.size));
    if (q.q) {
      const needle = String(q.q).toLocaleLowerCase('tr-TR').trim();
      rows = rows.filter((x) => [x.title, x.brand, x.type_name, x.category].some((v) => String(v || '').toLocaleLowerCase('tr-TR').includes(needle)));
    }
    if (q.min) rows = rows.filter((x) => num(x.swap_value ?? x.price) >= Number(q.min));
    if (q.max) rows = rows.filter((x) => num(x.swap_value ?? x.price) <= Number(q.max));
    const parts = viewerId ? await this.myParts(viewerId) : [];
    const give = q.give ? parts.filter((p) => p.id === q.give) : parts;
    let cards = await this.listings.cards(rows, viewerId, { viewer });
    if (q.nearby === '1') cards = cards.filter((c) => c.place?.km != null && c.place.km <= 10);
    const items = cards.map((c) => {
      const row = rows.find((x) => x.id === c.id)!;
      // "Accepts yours" means something only when the owner set rules, or the viewer picked one item.
      const explicit = Boolean(row.swap_wants && row.swap_wants.any === false);
      const matching = q.give || explicit ? give.filter((p) => this.fit(p, row.swap_wants).ok) : [];
      return { ...c, accepts_mine: matching.map((p) => ({ id: p.id, title: p.title, image: p.image_urls?.[0] || null })) };
    });
    const sort = q.sort || 'fit';
    if (sort === 'value_asc') items.sort((a, b) => a.swap_value - b.swap_value);
    if (sort === 'value_desc') items.sort((a, b) => b.swap_value - a.swap_value);
    const matches = items.filter((i) => i.accepts_mine.length);
    const others = items.filter((i) => !i.accepts_mine.length);
    return {
      my_parts: await this.listings.cards(parts, viewerId, { viewer }),
      matches: sort === 'fit' ? matches : [],
      others: sort === 'fit' ? others : items,
      total: items.length,
      prefs: viewer ? { open: (viewer as any).swap_open !== false, who: (viewer as any).swap_who || 'all' } : null,
    };
  }

  /* ---------------- Offers ---------------- */

  async offerForm(userId: string, listingId: string) {
    const listing = await this.listings.getRow(listingId);
    const [card] = await this.listings.cards([listing], userId);
    const owner = await this.people.ensure(listing.seller_id);
    const block = await this.blockReason(userId, listing, owner);
    const parts = await this.db.query(
      `SELECT p.*, EXISTS (SELECT 1 FROM social_swap_offers o WHERE o.status = 'pending' AND p.id = ANY(o.offered_ids) AND o.from_user = $1) AS in_other_offer
         FROM social_products p WHERE p.seller_id = $1 AND p.status IN ('active','kept') ORDER BY p.is_exchangeable DESC, p.created_at DESC`,
      [userId],
    );
    const cards = await this.listings.cards(parts.rows, userId);
    return {
      listing: card,
      wants: listing.swap_wants || { any: true },
      block,
      parts: cards
        .map((c, i) => ({ ...c, fit: this.fit(parts.rows[i], listing.swap_wants), in_other_offer: parts.rows[i].in_other_offer }))
        .sort((a, b) => Number(b.fit.ok) - Number(a.fit.ok)),
    };
  }

  private async blockReason(userId: string, listing: Row, owner: Row) {
    if (listing.seller_id === userId) return 'own';
    if (!listing.is_exchangeable || listing.status !== 'active') return 'closed';
    if (owner.swap_open === false) return 'closed';
    if (owner.swap_who === 'followers' && (await this.people.followState(userId, owner.id)) !== 'approved') return 'followers_only';
    const pending = await this.db.query(`SELECT 1 FROM social_swap_offers WHERE listing_id = $1 AND from_user = $2 AND status IN ('pending','countered')`, [
      listing.id,
      userId,
    ]);
    if (pending.rows[0]) return 'pending_exists';
    const today = await this.db.query(
      `SELECT count(*)::int AS n FROM social_swap_offers WHERE from_user = $1 AND created_at > date_trunc('day', now()) AND parent_id IS NULL`,
      [userId],
    );
    if (today.rows[0].n >= DAILY_LIMIT) return 'daily_limit';
    return null;
  }

  async createOffer(userId: string, body: any) {
    const listing = await this.listings.getRow(String(body.listing_id || ''));
    const owner = await this.people.ensure(listing.seller_id);
    const block = await this.blockReason(userId, listing, owner);
    if (block) throw new BadRequestException({ statusCode: 400, message: 'You can’t offer on this listing right now.', code: block });
    const ids: string[] = (Array.isArray(body.offered_ids) ? body.offered_ids : []).slice(0, MAX_OFFERED);
    if (!ids.length) throw new BadRequestException('Choose at least one item to offer.');
    const parts = await this.db.query(`SELECT * FROM social_products WHERE id = ANY($1::uuid[]) AND seller_id = $2 AND status IN ('active','kept')`, [
      ids,
      userId,
    ]);
    if (parts.rows.length !== ids.length) throw new BadRequestException('Some of those items aren’t yours to offer.');
    for (const p of parts.rows) {
      const f = this.fit(p, listing.swap_wants);
      if (!f.ok) throw new BadRequestException(`“${p.title}” doesn’t match what the owner accepts.`);
    }
    const cash = Math.max(0, Math.round(Number(body.cash_diff) || 0));
    const { id: threadId } = await this.messages.openDeal(userId, listing.id, { allowWhenClosed: true, swapOfferId: undefined });
    const r = await this.db.query(
      `INSERT INTO social_swap_offers (listing_id, from_user, to_user, offered_ids, cash_diff, note, thread_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [listing.id, userId, listing.seller_id, ids, cash, body.note ? String(body.note).slice(0, 300) : null, threadId],
    );
    await this.db.query(`UPDATE social_threads SET swap_offer_id = $2 WHERE id = $1`, [threadId, r.rows[0].id]);
    await this.messages.systemMessage(threadId, `⇄ Takas teklifi: ${parts.rows.length} parça${cash ? ` + ₺${cash}` : ''}`, 'swap', { offer_id: r.rows[0].id });
    await this.people.notify(listing.seller_id, 'swap_offer', userId, 'swap', r.rows[0].id, { title: listing.title, anonymous: true });
    return this.offer(userId, r.rows[0].id);
  }

  private async getOffer(id: string) {
    const r = await this.db.query(`SELECT * FROM social_swap_offers WHERE id = $1`, [id]);
    if (!r.rows[0]) throw new NotFoundException('Offer not found');
    return r.rows[0];
  }

  private async mapOffers(rows: Row[], userId: string) {
    if (!rows.length) return [];
    const productIds = [...new Set(rows.flatMap((o) => [o.listing_id, ...(o.offered_ids || [])]))];
    const prows = await this.db.query(`SELECT * FROM social_products WHERE id = ANY($1::uuid[])`, [productIds]);
    const cards = new Map((await this.listings.cards(prows.rows, userId)).map((c) => [c.id, c]));
    const people = await this.people.byIds(rows.flatMap((o) => [o.from_user, o.to_user]));
    const disputes = await this.db.query(
      `SELECT DISTINCT ON (offer_id) id, offer_id, status FROM social_swap_disputes WHERE offer_id = ANY($1::uuid[]) ORDER BY offer_id, created_at DESC`,
      [rows.map((o) => o.id)],
    );
    const disputeByOffer = new Map(disputes.rows.map((d) => [d.offer_id, { id: d.id, status: d.status }]));
    return rows.map((o) => {
      const incoming = o.to_user === userId;
      const other = people.get(incoming ? o.from_user : o.to_user);
      const listing = cards.get(o.listing_id);
      const offered = (o.offered_ids || []).map((id: string) => cards.get(id)).filter(Boolean);
      // "Yours" is always on the left: the listing when it's incoming, the offered items when outgoing.
      const otherHidden = incoming ? false : Boolean(listing?.seller_hidden);
      return {
        id: o.id,
        direction: incoming ? 'in' : 'out',
        status: o.status,
        listing,
        offered,
        accepted_id: o.accepted_id,
        cash_diff: num(o.cash_diff),
        note: o.note,
        other: otherHidden
          ? { hidden: true, rating: other ? Number(other.rating_avg || 0) : null }
          : { hidden: false, username: other?.username, display_name: other?.display_name, avatar_url: other?.avatar_url, rating: other ? Number(other.rating_avg || 0) : null },
        ship: o.ship || {},
        my_side: incoming ? 'owner' : 'offerer',
        thread_id: o.thread_id,
        dispute: disputeByOffer.get(o.id) ?? null,
        expires_at: ['pending', 'countered'].includes(o.status)
          ? new Date(new Date(o.updated_at).getTime() + OFFER_EXPIRY_DAYS * 86400_000).toISOString()
          : null,
        created_at: o.created_at,
        updated_at: o.updated_at,
      };
    });
  }

  /* ---------------- Disputes ---------------- */

  /** Either side of an accepted (or finished) swap can open a dispute: not received, not as described… */
  async openDispute(userId: string, offerId: string, body: any) {
    const o = await this.getOffer(offerId);
    if (o.from_user !== userId && o.to_user !== userId) throw new ForbiddenException('Not your swap.');
    if (!['accepted', 'shipping', 'completed'].includes(o.status)) throw new BadRequestException('You can open a dispute only on an accepted swap.');
    const reason = DISPUTE_REASONS.includes(body?.reason) ? body.reason : 'other';
    const text = String(body?.body || '').trim().slice(0, 1000);
    if (text.length < 10) throw new BadRequestException('Tell us what went wrong (at least 10 characters).');
    const open = await this.db.query(`SELECT id FROM social_swap_disputes WHERE offer_id = $1 AND status IN ('open','escalated') LIMIT 1`, [offerId]);
    if (open.rows[0]) throw new BadRequestException('There is already an open dispute for this swap.');
    const d = (
      await this.db.query(`INSERT INTO social_swap_disputes (offer_id, opened_by, reason) VALUES ($1, $2, $3) RETURNING id`, [offerId, userId, reason])
    ).rows[0];
    await this.addDisputeMessage(d.id, userId, false, text, body?.image_urls);
    const other = o.from_user === userId ? o.to_user : o.from_user;
    await this.people.notify(other, 'swap_dispute', userId, 'swap', offerId, { dispute_id: d.id, anonymous: true });
    if (o.thread_id) await this.messages.systemMessage(o.thread_id, '⚠ Bu takas için sorun bildirildi. Destek ekibi inceleyecek.', 'swap', { offer_id: offerId });
    return this.dispute(userId, d.id);
  }

  private async addDisputeMessage(disputeId: string, authorId: string | null, isStaff: boolean, body: string, images?: unknown) {
    const urls = (Array.isArray(images) ? images : []).filter((u) => typeof u === 'string' && /^https?:\/\//.test(u)).slice(0, 6);
    if (!body && !urls.length) throw new BadRequestException('Write a message or add a photo.');
    await this.db.query(
      `INSERT INTO social_swap_dispute_messages (dispute_id, author_id, is_staff, body, image_urls) VALUES ($1, $2, $3, $4, $5)`,
      [disputeId, authorId, isStaff, body || null, urls],
    );
    await this.db.query(`UPDATE social_swap_disputes SET updated_at = now() WHERE id = $1`, [disputeId]);
  }

  /** One dispute with its messages; for the two sides of the swap or for staff. */
  async dispute(userId: string | null, id: string, staff = false) {
    const d = (await this.db.query(`SELECT * FROM social_swap_disputes WHERE id = $1`, [id])).rows[0];
    if (!d) throw new NotFoundException('Dispute not found');
    const o = await this.getOffer(d.offer_id);
    if (!staff && o.from_user !== userId && o.to_user !== userId) throw new ForbiddenException('Not your dispute.');
    const msgs = await this.db.query(`SELECT * FROM social_swap_dispute_messages WHERE dispute_id = $1 ORDER BY created_at`, [id]);
    const people = await this.people.byIds([o.from_user, o.to_user, ...msgs.rows.map((m) => m.author_id)]);
    const label = (pid: string | null, isStaff: boolean) => {
      if (isStaff) return { role: 'staff', name: 'Gedikpascha Destek' };
      if (pid === userId) return { role: 'me', name: null };
      // Users never learn the other side's name if it was hidden on the listing; staff always see it.
      const p = pid ? people.get(pid) : null;
      return { role: pid === o.to_user ? 'owner' : 'offerer', name: staff ? p?.username ?? null : null };
    };
    return {
      id: d.id,
      offer_id: d.offer_id,
      reason: d.reason,
      status: d.status,
      resolution: d.resolution,
      opened_by_me: d.opened_by === userId,
      created_at: d.created_at,
      updated_at: d.updated_at,
      offer: staff ? { owner: people.get(o.to_user)?.username, offerer: people.get(o.from_user)?.username, status: o.status, cash_diff: num(o.cash_diff) } : (await this.mapOffers([o], userId!))[0],
      messages: msgs.rows.map((m) => ({ id: m.id, body: m.body, image_urls: m.image_urls || [], at: m.created_at, author: label(m.author_id, m.is_staff) })),
    };
  }

  async myDisputes(userId: string) {
    const r = await this.db.query(
      `SELECT d.id FROM social_swap_disputes d JOIN social_swap_offers o ON o.id = d.offer_id
        WHERE o.from_user = $1 OR o.to_user = $1 ORDER BY d.updated_at DESC LIMIT 50`,
      [userId],
    );
    return Promise.all(r.rows.map((x) => this.dispute(userId, x.id)));
  }

  async postDisputeMessage(userId: string, id: string, body: any) {
    const d = await this.dispute(userId, id);
    if (!['open', 'escalated'].includes(d.status)) throw new BadRequestException('This dispute is closed.');
    await this.addDisputeMessage(id, userId, false, String(body?.body || '').trim().slice(0, 1000), body?.image_urls);
    return this.dispute(userId, id);
  }

  /* ---- Moderation (admin) ---- */

  async adminDisputes(status?: string) {
    const r = await this.db.query(
      `SELECT d.*, (SELECT count(*)::int FROM social_swap_dispute_messages m WHERE m.dispute_id = d.id) AS message_count
         FROM social_swap_disputes d
        WHERE ($1::text IS NULL OR d.status = $1)
        ORDER BY (d.status = 'escalated') DESC, (d.status = 'open') DESC, d.updated_at DESC LIMIT 200`,
      [status && status !== 'all' ? status : null],
    );
    const offers = await this.db.query(`SELECT id, from_user, to_user, listing_id FROM social_swap_offers WHERE id = ANY($1::uuid[])`, [r.rows.map((d) => d.offer_id)]);
    const byOffer = new Map(offers.rows.map((o) => [o.id, o]));
    const people = await this.people.byIds(offers.rows.flatMap((o) => [o.from_user, o.to_user]));
    const counts = await this.db.query(`SELECT status, count(*)::int AS n FROM social_swap_disputes GROUP BY status`);
    return {
      disputes: r.rows.map((d) => {
        const o = byOffer.get(d.offer_id);
        return {
          id: d.id,
          offer_id: d.offer_id,
          reason: d.reason,
          status: d.status,
          resolution: d.resolution,
          message_count: d.message_count,
          owner: o ? people.get(o.to_user)?.username ?? null : null,
          offerer: o ? people.get(o.from_user)?.username ?? null : null,
          opened_by: o ? (d.opened_by === o.to_user ? 'owner' : 'offerer') : null,
          created_at: d.created_at,
          updated_at: d.updated_at,
        };
      }),
      statusCounts: Object.fromEntries(counts.rows.map((c) => [c.status, c.n])),
    };
  }

  async adminDisputeMessage(id: string, body: any) {
    await this.dispute(null, id, true);
    await this.addDisputeMessage(id, null, true, String(body?.body || '').trim().slice(0, 1000), body?.image_urls);
    return this.dispute(null, id, true);
  }

  /** Resolve, escalate or reopen; both sides are told. */
  async adminSetDisputeStatus(id: string, status: string, resolution?: string) {
    if (!['open', 'escalated', 'resolved'].includes(status)) throw new BadRequestException('Status must be open, escalated or resolved.');
    const d = (await this.db.query(`SELECT * FROM social_swap_disputes WHERE id = $1`, [id])).rows[0];
    if (!d) throw new NotFoundException('Dispute not found');
    if (status === 'resolved' && !String(resolution || '').trim()) throw new BadRequestException('Write how it was resolved.');
    await this.db.query(
      `UPDATE social_swap_disputes SET status = $2, resolution = coalesce($3, resolution), updated_at = now() WHERE id = $1`,
      [id, status, resolution ? String(resolution).slice(0, 1000) : null],
    );
    const o = await this.getOffer(d.offer_id);
    const note = status === 'resolved' ? `Çözüldü: ${String(resolution).slice(0, 300)}` : status === 'escalated' ? 'Üst ekibe aktarıldı.' : 'Yeniden açıldı.';
    await this.addDisputeMessage(id, null, true, note);
    for (const u of [o.from_user, o.to_user]) await this.people.notify(u, 'swap_dispute_update', null, 'swap', o.id, { dispute_id: id, status });
    return this.dispute(null, id, true);
  }

  async offer(userId: string, id: string) {
    const o = await this.getOffer(id);
    if (o.from_user !== userId && o.to_user !== userId) throw new ForbiddenException('Not your offer.');
    return (await this.mapOffers([o], userId))[0];
  }

  /** Pending / countered offers nobody answered expire. */
  private async expireOld() {
    await this.db.query(
      `UPDATE social_swap_offers SET status = 'expired', updated_at = now()
        WHERE status IN ('pending','countered') AND updated_at < now() - interval '${OFFER_EXPIRY_DAYS} days'`,
    );
  }

  async offers(userId: string, listingId?: string) {
    await this.expireOld();
    const r = await this.db.query(
      `SELECT * FROM social_swap_offers WHERE (from_user = $1 OR to_user = $1) AND ($2::uuid IS NULL OR listing_id = $2) ORDER BY updated_at DESC LIMIT 200`,
      [userId, listingId || null],
    );
    const all = await this.mapOffers(r.rows, userId);
    const active = ['pending', 'countered', 'accepted', 'shipping'];
    return {
      incoming: all.filter((o) => o.direction === 'in' && active.includes(o.status)),
      outgoing: all.filter((o) => o.direction === 'out' && active.includes(o.status)),
      history: all.filter((o) => !active.includes(o.status)),
    };
  }

  async act(userId: string, id: string, body: any) {
    const o = await this.getOffer(id);
    const isOwner = o.to_user === userId;
    const isOfferer = o.from_user === userId;
    if (!isOwner && !isOfferer) throw new ForbiddenException('Not your offer.');
    const action = String(body.action || '');
    const listing = await this.listings.getRow(o.listing_id);

    switch (action) {
      case 'accept': {
        // Owner accepts a pending offer, or the offerer accepts a counter-offer.
        if (!((isOwner && o.status === 'pending') || (isOfferer && o.status === 'countered'))) throw new BadRequestException('Not possible now.');
        const pick = o.status === 'countered' ? o.accepted_id : String(body.item_id || o.offered_ids[0]);
        if (!o.offered_ids.includes(pick)) throw new BadRequestException('Pick one of the offered items.');
        const both = await this.db.query(`SELECT id, status FROM social_products WHERE id = ANY($1::uuid[])`, [[o.listing_id, pick]]);
        if (both.rows.some((x) => !['active', 'kept'].includes(x.status))) throw new BadRequestException('One of the items is no longer available.');
        await this.db.query(`UPDATE social_swap_offers SET status = 'accepted', accepted_id = $2, ship = $3, updated_at = now() WHERE id = $1`, [
          id,
          pick,
          JSON.stringify({ owner: {}, offerer: {} }),
        ]);
        await this.db.query(`UPDATE social_products SET status = 'swapping', updated_at = now() WHERE id = ANY($1::uuid[])`, [[o.listing_id, pick]]);
        // Other offers involving these items are declined automatically.
        const others = await this.db.query(
          `UPDATE social_swap_offers SET status = 'auto_declined', updated_at = now()
            WHERE id <> $1 AND status IN ('pending','countered') AND (listing_id = ANY($2::uuid[]) OR offered_ids && $2::uuid[]) RETURNING from_user, listing_id`,
          [id, [o.listing_id, pick]],
        );
        for (const x of others.rows) await this.people.notify(x.from_user, 'swap_auto_declined', null, 'swap', null, { title: listing.title });
        await this.people.notify(isOwner ? o.from_user : o.to_user, 'swap_accepted', userId, 'swap', id, { title: listing.title, anonymous: true });
        if (o.thread_id) await this.messages.systemMessage(o.thread_id, '✅ Takas kabul edildi. İki taraf da kargo kodunu alıp parçasını gönderir.', 'swap', { offer_id: id });
        break;
      }
      case 'decline': {
        if (!((isOwner && o.status === 'pending') || (isOfferer && o.status === 'countered'))) throw new BadRequestException('Not possible now.');
        await this.db.query(`UPDATE social_swap_offers SET status = 'declined', updated_at = now() WHERE id = $1`, [id]);
        await this.people.notify(isOwner ? o.from_user : o.to_user, 'swap_declined', userId, 'swap', id, { title: listing.title, anonymous: true });
        break;
      }
      case 'withdraw': {
        if (!isOfferer || !['pending', 'countered'].includes(o.status)) throw new BadRequestException('Not possible now.');
        await this.db.query(`UPDATE social_swap_offers SET status = 'withdrawn', updated_at = now() WHERE id = $1`, [id]);
        break;
      }
      case 'counter': {
        if (!isOwner || o.status !== 'pending') throw new BadRequestException('Not possible now.');
        const pick = String(body.item_id || o.offered_ids[0]);
        if (!o.offered_ids.includes(pick)) throw new BadRequestException('Pick one of the offered items.');
        const cash = Math.max(0, Math.round(Number(body.cash_diff) || 0));
        await this.db.query(
          `UPDATE social_swap_offers SET status = 'countered', accepted_id = $2, cash_diff = $3, note = coalesce($4, note), updated_at = now() WHERE id = $1`,
          [id, pick, cash, body.note ? String(body.note).slice(0, 300) : null],
        );
        await this.people.notify(o.from_user, 'swap_counter', userId, 'swap', id, { title: listing.title, cash, anonymous: true });
        if (o.thread_id) await this.messages.systemMessage(o.thread_id, `↺ Karşı teklif: ₺${cash} fark`, 'swap', { offer_id: id });
        break;
      }
      case 'get_code':
      case 'shipped':
      case 'received': {
        if (!['accepted', 'shipping'].includes(o.status)) throw new BadRequestException('Not possible now.');
        const side = isOwner ? 'owner' : 'offerer';
        const otherSide = isOwner ? 'offerer' : 'owner';
        const ship = o.ship || { owner: {}, offerer: {} };
        if (action === 'get_code') ship[side].code = ship[side].code || `TKS-${randomInt(100000, 999999)}`;
        if (action === 'shipped') {
          if (!ship[side].code) throw new BadRequestException('Get your cargo code first.');
          ship[side].shipped_at = new Date().toISOString();
          await this.people.notify(isOwner ? o.from_user : o.to_user, 'swap_shipped', userId, 'swap', id, { title: listing.title, anonymous: true });
        }
        if (action === 'received') {
          if (!ship[otherSide].shipped_at) throw new BadRequestException('The other side hasn’t shipped yet.');
          ship[side].received_at = new Date().toISOString();
        }
        const done = ship.owner.received_at && ship.offerer.received_at;
        await this.db.query(`UPDATE social_swap_offers SET ship = $2, status = $3, updated_at = now() WHERE id = $1`, [
          id,
          JSON.stringify(ship),
          done ? 'completed' : 'shipping',
        ]);
        if (done) await this.finish({ ...o, ship });
        break;
      }
      case 'cancel': {
        if (o.status !== 'accepted') throw new BadRequestException('After shipping a swap can’t be cancelled.');
        await this.db.query(`UPDATE social_swap_offers SET status = 'cancelled', updated_at = now() WHERE id = $1`, [id]);
        await this.db.query(`UPDATE social_products SET status = 'active', updated_at = now() WHERE id = ANY($1::uuid[]) AND status = 'swapping'`, [
          [o.listing_id, o.accepted_id],
        ]);
        await this.people.notify(isOwner ? o.from_user : o.to_user, 'swap_cancelled', userId, 'swap', id, { title: listing.title, anonymous: true });
        break;
      }
      default:
        throw new BadRequestException('Unknown action');
    }
    return this.offer(userId, id);
  }

  /** Both items change hands: each lands in the other person's Items. */
  private async finish(o: Row) {
    await this.db.query(`UPDATE social_products SET status = 'swapped', updated_at = now() WHERE id = ANY($1::uuid[])`, [[o.listing_id, o.accepted_id]]);
    const copy = `INSERT INTO social_products (seller_id, title, brand, category, type_name, size, color, condition, price, image_urls, status, item_state,
                    listing_type, currency, quantity, available_quantity, show_name)
                  SELECT $1, title, brand, category, type_name, size, color, condition, price, image_urls, 'kept', 'sale', 'closet', 'TRY', 1, 1, true
                    FROM social_products WHERE id = $2`;
    await this.db.query(copy, [o.from_user, o.listing_id]);
    await this.db.query(copy, [o.to_user, o.accepted_id]);
    for (const uid of [o.from_user, o.to_user]) await this.people.notify(uid, 'swap_completed', null, 'swap', o.id, {});
  }

  async setPrefs(userId: string, body: any) {
    const sets: string[] = [];
    const params: unknown[] = [userId];
    if (typeof body.open === 'boolean') {
      params.push(body.open);
      sets.push(`swap_open = $${params.length}`);
    }
    if (['all', 'followers'].includes(body.who)) {
      params.push(body.who);
      sets.push(`swap_who = $${params.length}`);
    }
    if (sets.length) await this.db.query(`UPDATE social_profiles SET ${sets.join(', ')} WHERE id = $1`, params);
    const p = (await this.db.query(`SELECT swap_open, swap_who FROM social_profiles WHERE id = $1`, [userId])).rows[0];
    return { open: p.swap_open !== false, who: p.swap_who || 'all' };
  }

  /** Put an item up for swap with the owner's conditions. */
  async list(userId: string, body: any) {
    const id = String(body.product_id || '');
    const row = await this.listings.getRow(id);
    if (row.seller_id !== userId) throw new ForbiddenException('Not your item.');
    const value = Number(body.swap_value ?? row.price);
    if (!Number.isFinite(value) || value < 20) throw new BadRequestException('Set a price of at least ₺20.');
    const wants: Wants = body.wants && typeof body.wants === 'object' ? body.wants : { any: true };
    const state = body.also_sell === false ? 'swap' : row.item_state === 'swap' ? 'swap' : 'sale_swap';
    await this.db.query(
      `UPDATE social_products SET is_exchangeable = true, swap_value = $2, swap_wants = $3, item_state = $4, price = coalesce(price, $2),
              status = CASE WHEN status IN ('kept','active') THEN 'active' ELSE status END, published_at = coalesce(published_at, now()), updated_at = now()
        WHERE id = $1`,
      [id, value, JSON.stringify(wants), state],
    );
    return (await this.listings.cards([await this.listings.getRow(id)], userId))[0];
  }

  async unlist(userId: string, id: string) {
    const row = await this.listings.getRow(id);
    if (row.seller_id !== userId) throw new ForbiddenException('Not your item.');
    await this.db.query(
      `UPDATE social_products SET is_exchangeable = false, item_state = 'sale', status = CASE WHEN item_state = 'swap' THEN 'kept' ELSE status END WHERE id = $1`,
      [id],
    );
    await this.db.query(`UPDATE social_swap_offers SET status = 'cancelled', updated_at = now() WHERE listing_id = $1 AND status IN ('pending','countered')`, [id]);
    return { ok: true };
  }
}

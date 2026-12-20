import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DbService } from '../db/db.service';
import { num, rewriteUrl } from '../common/images';
import { PeopleService, Profile, publicPerson } from './people.service';
import { COMMISSION_RATE, contactFlags, fold, FREE_SHIPPING_FROM, SHIPPING_FEE, shortName } from './social.util';

export const CATEGORIES = ['Giyim', 'Ayakkabı', 'Çanta', 'Aksesuar', 'Teknoloji', 'Ev & Yaşam', 'Hobi', 'Bisiklet', 'Motosiklet'];
export const CONDITIONS = ['Yeni, etiketli', 'Çok iyi', 'İyi', 'Kullanılmış'];

/** Category → groups → types. One tree for the shop filter, listing form, Items and Swap. */
export const TYPE_TREE: Record<string, [string, string[]][]> = {
  Giyim: [
    ['Üst giyim', ['Tişört & atlet', 'Gömlek & bluz', 'Sweatshirt & hoodie', 'Kazak & Hırka']],
    ['Dış giyim', ['Ceket', 'Mont & Kaban', 'Trençkot', 'Blazer', 'Yelek']],
    ['Alt giyim', ['Jean', 'Pantolon', 'Şort', 'Etek']],
    ['Elbise & tulum', ['Elbise', 'Tulum']],
    ['Takım', ['Takım']],
    ['Eşofman', ['Eşofman']],
    ['Mayo & bikini', ['Mayo & bikini']],
  ],
  Ayakkabı: [
    ['Spor ayakkabı', ['Sneaker', 'Koşu ayakkabısı', 'Basketbol ayakkabısı', 'Outdoor & yürüyüş']],
    ['Bot & çizme', ['Bot', 'Çizme']],
    ['Topuklu', ['Topuklu']],
    ['Düz ayakkabı', ['Loafer & makosen', 'Klasik ayakkabı', 'Babet', 'Espadril']],
    ['Sandalet & terlik', ['Sandalet', 'Terlik']],
  ],
  Çanta: [['Çanta', ['Omuz çantası', 'Sırt çantası', 'Bel çantası', 'El çantası', 'Cüzdan']]],
  Aksesuar: [['Aksesuar', ['Gözlük', 'Saat', 'Takı', 'Şapka', 'Kemer', 'Atkı & şal']]],
  Teknoloji: [['Teknoloji', ['Telefon', 'Kulaklık', 'Bilgisayar', 'Tablet', 'Akıllı saat', 'Oyun konsolu', 'Kamera']]],
  'Ev & Yaşam': [['Ev & Yaşam', ['Mobilya', 'Dekorasyon', 'Mutfak', 'Aydınlatma']]],
  Hobi: [['Hobi', ['Kitap', 'Müzik aleti', 'Spor ekipmanı', 'Kamp', 'Koleksiyon']]],
  Bisiklet: [['Bisiklet', ['Şehir bisikleti', 'Dağ bisikleti', 'Yol bisikleti', 'Çocuk bisikleti']]],
  Motosiklet: [['Motosiklet', ['Scooter', 'Naked', 'Touring', 'Kask & ekipman']]],
};

const SIZE_CLOTHES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const SIZE_SHOES = Array.from({ length: 11 }, (_, i) => String(35 + i));

type Row = Record<string, any>;

@Injectable()
export class ListingsService {
  constructor(
    private db: DbService,
    private people: PeopleService,
  ) {}

  taxonomy() {
    return {
      categories: CATEGORIES,
      conditions: CONDITIONS,
      type_tree: TYPE_TREE,
      sizes: { Giyim: SIZE_CLOTHES, Ayakkabı: SIZE_SHOES },
      genders: ['Kadın', 'Erkek', 'Unisex', 'Çocuk'],
      locations: this.people.locations(),
      commission_rate: COMMISSION_RATE,
      shipping_fee: SHIPPING_FEE,
      free_shipping_from: FREE_SHIPPING_FROM,
    };
  }

  /* ---------------- Cards ---------------- */

  private async legacyMedia(ids: string[]) {
    if (!ids.length) return new Map<string, string[]>();
    const rows = await this.db.query(
      `SELECT product_id, media_url FROM social_product_media WHERE product_id = ANY($1::uuid[]) ORDER BY is_primary DESC NULLS LAST, display_order NULLS LAST`,
      [ids],
    );
    const map = new Map<string, string[]>();
    for (const r of rows.rows) map.set(r.product_id, [...(map.get(r.product_id) ?? []), r.media_url]);
    return map;
  }

  /** Viewer-aware listing cards. Applies the hidden-seller rules in one place. */
  async cards(rows: Row[], viewerId: string | null, opts: { viewer?: Profile | null } = {}) {
    if (!rows.length) return [];
    const ids = rows.map((r) => r.id);
    const sellers = await this.people.byIds(rows.map((r) => r.seller_id));
    const visible = await this.people.visibleSellerSet(viewerId, [...sellers.values()]);
    const viewer = opts.viewer !== undefined ? opts.viewer : viewerId ? (await this.people.byIds([viewerId])).get(viewerId) : null;
    const [media, favs] = await Promise.all([
      this.legacyMedia(rows.filter((r) => !r.image_urls?.length).map((r) => r.id)),
      viewerId
        ? this.db.query(`SELECT product_id FROM social_favourites WHERE user_id = $1 AND product_id = ANY($2::uuid[])`, [viewerId, ids])
        : Promise.resolve({ rows: [] as Row[] }),
    ]);
    const favSet = new Set(favs.rows.map((r) => r.product_id));
    const today = new Date(new Date().toDateString());
    return rows.map((r) => {
      const seller = sellers.get(r.seller_id);
      const nameVisible = Boolean(seller && r.show_name !== false && visible.has(r.seller_id)) || r.seller_id === viewerId;
      const images = (r.image_urls?.length ? r.image_urls : media.get(r.id) ?? []).map((u: string) => rewriteUrl(u));
      const price = num(r.price);
      const compare = r.compare_at_price ? num(r.compare_at_price) : null;
      return {
        id: r.id,
        title: r.title,
        brand: r.brand,
        category: r.category,
        type_name: r.type_name,
        gender: r.gender,
        size: r.size,
        color: r.color,
        condition: r.condition,
        price,
        compare_at_price: compare && compare > price ? compare : null,
        discount_pct: compare && compare > price ? Math.round((1 - price / compare) * 100) : 0,
        images,
        status: r.status,
        item_state: r.item_state,
        for_sale: r.item_state !== 'swap',
        is_exchangeable: r.is_exchangeable === true,
        swap_value: r.swap_value ? num(r.swap_value) : price,
        swap_wants: r.swap_wants || null,
        allow_offers: r.allow_offers === true,
        hand_delivery: r.hand_delivery === true && !seller?.no_listing_messages,
        ships_today: r.ships_today === true,
        is_new_stock: r.is_new_stock === true,
        seller_hidden: !nameVisible,
        seller: nameVisible ? publicPerson(seller) : null,
        seller_rating: seller ? { avg: Number(seller.rating_avg || 0), count: seller.rating_count || 0, sales: seller.sales_count || 0 } : null,
        seller_takes_messages: seller ? !seller.no_listing_messages : true,
        on_vacation: Boolean(seller?.vacation_until && new Date(seller.vacation_until) >= today),
        place: this.people.placeLabel(viewer?.district, r.district || seller?.district, nameVisible),
        favourited: favSet.has(r.id),
        is_mine: Boolean(viewerId && r.seller_id === viewerId),
        show_name: r.show_name !== false,
        likes_count: num(r.likes_count),
        views_count: num(r.views_count),
        created_at: r.published_at || r.created_at,
      };
    });
  }

  /* ---------------- Shop search ---------------- */

  private matchesText(r: Row, seller: Profile | undefined, nameVisible: boolean, words: string[]) {
    const hay = fold(
      [r.title, r.brand, r.category, r.type_name, r.color, r.condition, r.gender, r.description?.slice(0, 200)].filter(Boolean).join(' '),
    );
    const sizeWord = fold(String(r.size || ''));
    const sellerHay = nameVisible && seller ? fold(`${seller.username} ${seller.display_name || ''}`) : '';
    return words.every((w) => {
      const alias = w === 'bayan' ? 'kadin' : w === 'bay' ? 'erkek' : w;
      if (alias.length <= 2 || /^\d+$/.test(alias)) {
        // Short words ("m", "42") only match whole words so "m" doesn't hit every title.
        if (sizeWord === alias) return true;
        return new RegExp(`(^|\\s)${alias}(\\s|$)`).test(hay);
      }
      return hay.includes(alias) || (sellerHay && sellerHay.includes(alias)) || (r.gender === 'Unisex' && (alias === 'kadin' || alias === 'erkek'));
    });
  }

  async search(viewerId: string | null, q: Record<string, any>) {
    const viewer = viewerId ? await this.people.ensure(viewerId) : null;
    const params: unknown[] = [];
    let where = `p.status = 'active'`;
    if (q.mode === 'swap') where += ` AND p.is_exchangeable = true`;
    else where += ` AND coalesce(p.item_state,'sale') <> 'swap'`;
    if (q.category) {
      params.push(q.category);
      where += ` AND p.category = $${params.length}`;
    }
    const rows = await this.db.query(
      `SELECT p.* FROM social_products p WHERE ${where} ORDER BY coalesce(p.published_at, p.created_at) DESC LIMIT 600`,
      params,
    );
    const sellers = await this.people.byIds(rows.rows.map((r) => r.seller_id));
    const visible = await this.people.visibleSellerSet(viewerId, [...sellers.values()]);
    const following = await this.people.followingIds(viewerId);
    const words = fold(String(q.q || '').trim())
      .replace(/\bno\b/g, '')
      .split(/\s+/)
      .filter(Boolean);
    const list = (v: unknown) => (Array.isArray(v) ? v : typeof v === 'string' && v ? v.split(',') : []) as string[];
    const types = list(q.type);
    const sizes = list(q.size);
    const brands = list(q.brand);
    const colors = list(q.color);
    const conditions = list(q.condition);
    const genders = list(q.gender);
    const deals = list(q.deals);
    const minPrice = q.min ? Number(q.min) : null;
    const maxPrice = q.max ? Number(q.max) : null;
    const minRating = q.rating ? Number(q.rating) : null;

    const scored: { r: Row; km: number | null; nameVisible: boolean }[] = [];
    for (const r of rows.rows) {
      const seller = sellers.get(r.seller_id);
      const nameVisible = (r.show_name !== false && visible.has(r.seller_id)) || r.seller_id === viewerId;
      if (words.length && !this.matchesText(r, seller, nameVisible, words)) continue;
      if (types.length && !types.includes(r.type_name)) continue;
      if (sizes.length && !sizes.includes(String(r.size))) continue;
      if (brands.length && !brands.includes(r.brand)) continue;
      if (colors.length && !colors.includes(r.color)) continue;
      if (conditions.length && !conditions.includes(r.condition)) continue;
      if (genders.length && !(genders.includes(r.gender) || (r.gender === 'Unisex' && genders.some((g) => g === 'Kadın' || g === 'Erkek'))))
        continue;
      const price = num(r.price);
      if (minPrice != null && price < minPrice) continue;
      if (maxPrice != null && price > maxPrice) continue;
      if (deals.includes('offers') && !r.allow_offers) continue;
      if (deals.includes('swap') && !r.is_exchangeable) continue;
      if (deals.includes('discount') && !(r.compare_at_price && num(r.compare_at_price) > price)) continue;
      if (deals.includes('ships_today') && !r.ships_today) continue;
      if (q.verified === '1' && !(seller?.is_verified && nameVisible)) continue;
      if (q.following === '1' && !(following.has(r.seller_id) && nameVisible)) continue;
      if (minRating != null && Number(seller?.rating_avg || 0) < minRating) continue;
      const place = this.people.placeLabel(viewer?.district, r.district || seller?.district, nameVisible);
      if (q.nearby === '1' && !(place?.km != null && place.km <= 10)) continue;
      if (q.my_city === '1' && !(viewer?.city && place?.city === viewer.city)) continue;
      if (q.hand === '1' && !(r.hand_delivery && !seller?.no_listing_messages && place?.same_city)) continue;
      if (q.city && place?.city !== q.city) continue;
      scored.push({ r, km: place?.km ?? null, nameVisible });
    }

    const sort = q.sort || 'recommended';
    if (sort === 'price_asc') scored.sort((a, b) => num(a.r.price) - num(b.r.price));
    else if (sort === 'price_desc') scored.sort((a, b) => num(b.r.price) - num(a.r.price));
    else if (sort === 'nearest') scored.sort((a, b) => (a.km ?? 9999) - (b.km ?? 9999));
    else if (sort === 'popular') scored.sort((a, b) => num(b.r.likes_count) + num(b.r.views_count) / 10 - (num(a.r.likes_count) + num(a.r.views_count) / 10));
    else if (sort === 'recommended')
      scored.sort((a, b) => {
        const fa = following.has(a.r.seller_id) ? 1 : 0;
        const fb = following.has(b.r.seller_id) ? 1 : 0;
        return fb - fa;
      });

    // Facets from the category-filtered set (before attribute filters) so options stay discoverable.
    const facetBase = rows.rows;
    const count = (key: string) => {
      const m = new Map<string, number>();
      for (const r of facetBase) if (r[key]) m.set(String(r[key]), (m.get(String(r[key])) ?? 0) + 1);
      return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([value, n]) => ({ value, count: n }));
    };
    const prices = facetBase.map((r) => num(r.price)).filter((x) => x > 0);

    const limit = Math.min(60, Math.max(1, Number(q.limit) || 40));
    const offset = Math.max(0, Number(q.offset) || 0);
    const page = scored.slice(offset, offset + limit).map((x) => x.r);
    return {
      total: scored.length,
      items: await this.cards(page, viewerId, { viewer }),
      next_offset: offset + limit < scored.length ? offset + limit : null,
      facets: {
        type: count('type_name'),
        size: count('size'),
        brand: count('brand'),
        color: count('color'),
        condition: count('condition'),
        gender: count('gender'),
        price_range: prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : null,
        categories: await this.categoryCounts(q.mode === 'swap'),
      },
      viewer_district: viewer?.district ?? null,
    };
  }

  private async categoryCounts(swap: boolean) {
    const r = await this.db.query(
      `SELECT category, count(*)::int AS n FROM social_products
        WHERE status = 'active' AND ${swap ? 'is_exchangeable = true' : "coalesce(item_state,'sale') <> 'swap'"} GROUP BY category`,
    );
    const m = new Map(r.rows.map((x) => [x.category, x.n]));
    return CATEGORIES.map((c) => ({ value: c, count: (m.get(c) as number) ?? 0 }));
  }

  /* ---------------- Product page ---------------- */

  async getRow(id: string) {
    const r = await this.db.query(`SELECT * FROM social_products WHERE id = $1`, [id]);
    if (!r.rows[0]) throw new NotFoundException('Listing not found');
    return r.rows[0];
  }

  async detail(id: string, viewerId: string | null) {
    const row = await this.getRow(id);
    if (row.status === 'removed') throw new NotFoundException('Listing not found');
    if ((row.status === 'draft' || row.status === 'kept') && row.seller_id !== viewerId) throw new NotFoundException('Listing not found');
    const viewer = viewerId ? await this.people.ensure(viewerId) : null;
    const [card] = await this.cards([row], viewerId, { viewer });
    const seller = await this.people.ensure(row.seller_id);
    if (viewerId !== row.seller_id) {
      await this.db.query(`UPDATE social_products SET views_count = coalesce(views_count,0) + 1 WHERE id = $1`, [id]);
    }

    let sellerBlock: any = null;
    if (!card.seller_hidden) {
      const page = await this.people.profilePage(seller.username, viewerId);
      sellerBlock = page;
    }

    const more = await this.db.query(
      `SELECT * FROM social_products WHERE seller_id = $1 AND id <> $2 AND status = 'active' ORDER BY created_at DESC LIMIT 24`,
      [row.seller_id, id],
    );
    // Hidden listings only show the seller's other hidden listings, so the
    // strip can't be used to work out who the seller is.
    let moreCards = await this.cards(more.rows, viewerId, { viewer });
    moreCards = moreCards.filter((c) => c.seller_hidden === card.seller_hidden).slice(0, 8);

    const similar = await this.db.query(
      `SELECT * FROM social_products WHERE category = $1 AND id <> $2 AND seller_id <> $3 AND status = 'active'
        ORDER BY (type_name = $4) DESC, created_at DESC LIMIT 8`,
      [row.category, id, row.seller_id, row.type_name],
    );

    const myOrder = viewerId
      ? (
          await this.db.query(
            `SELECT id, status, order_no FROM social_orders WHERE product_id = $1 AND buyer_id = $2 ORDER BY created_at DESC LIMIT 1`,
            [id, viewerId],
          )
        ).rows[0] || null
      : null;

    const stats =
      viewerId === row.seller_id
        ? (
            await this.db.query(
              `SELECT coalesce(p.views_count,0)::int AS views,
                      (SELECT count(*) FROM social_favourites f WHERE f.product_id = p.id)::int AS favourites,
                      (SELECT count(*) FROM social_price_offers o WHERE o.product_id = p.id)::int AS offers,
                      (SELECT count(*) FROM social_threads t WHERE t.product_id = p.id)::int AS chats
                 FROM social_products p WHERE p.id = $1`,
              [id],
            )
          ).rows[0]
        : null;

    const price = num(row.price);
    const shipping = price >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
    const eta = new Date();
    eta.setDate(eta.getDate() + (row.ships_today ? 2 : 3));
    const handPossible =
      card.hand_delivery && Boolean(card.place?.same_city) && viewerId !== row.seller_id;

    return {
      ...card,
      description: row.description,
      seller_profile: sellerBlock,
      seller_reply_minutes: seller.reply_minutes,
      questions: await this.questions(id, viewerId),
      more_from_seller: moreCards,
      more_from_seller_hidden: card.seller_hidden,
      similar: await this.cards(similar.rows, viewerId, { viewer }),
      my_order: myOrder,
      owner_stats: stats,
      delivery: {
        shipping_fee: shipping,
        free_shipping_from: FREE_SHIPPING_FROM,
        eta: eta.toISOString(),
        hand_delivery_possible: handPossible,
        return_days: 14,
      },
      can_message: viewerId !== row.seller_id && !seller.no_listing_messages,
      commission: { rate: COMMISSION_RATE },
    };
  }

  /* ---------------- Questions ---------------- */

  async questions(productId: string, viewerId: string | null) {
    const product = await this.getRow(productId);
    const rows = await this.db.query(`SELECT * FROM social_questions WHERE product_id = $1 ORDER BY created_at DESC`, [productId]);
    const askers = await this.people.byIds(rows.rows.map((r) => r.asker_id));
    const seller = (await this.people.byIds([product.seller_id])).get(product.seller_id);
    const nameVisible = seller
      ? await this.people.sellerNameVisible(viewerId, seller, product.show_name !== false)
      : false;
    const isSeller = viewerId === product.seller_id;
    return rows.rows
      // Hidden questions (by the seller or moderators) are seen only by the seller.
      .filter((q) => !q.hidden || isSeller)
      .filter((q) => q.answer || isSeller || q.asker_id === viewerId)
      .sort((a, b) => {
        // The seller sees unanswered questions first.
        if (isSeller && !a.answer !== !b.answer) return a.answer ? 1 : -1;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      })
      .map((q) => ({
        id: q.id,
        body: q.body,
        asker: q.asker_id === viewerId ? { me: true, name: null } : { me: false, name: shortName(askers.get(q.asker_id)?.display_name) },
        answer: q.answer,
        answered_at: q.answered_at,
        answerer: isSeller ? { me: true, name: null } : { me: false, name: nameVisible && seller ? `@${seller.username}` : null },
        answer_edited: Boolean(q.answer_edited_at),
        created_at: q.created_at,
        pending: !q.answer,
        hidden: isSeller ? Boolean(q.hidden) : undefined,
        can_report: Boolean(viewerId) && !isSeller && q.asker_id !== viewerId,
      }));
  }

  /** Anyone can report an inappropriate question once; three reports hide it until a moderator looks. */
  async reportQuestion(questionId: string, userId: string, reason?: string) {
    const q = (await this.db.query(`SELECT id, asker_id, product_id FROM social_questions WHERE id = $1`, [questionId])).rows[0];
    if (!q) throw new NotFoundException('Question not found');
    if (q.asker_id === userId) throw new BadRequestException('You can’t report your own question.');
    await this.db.query(
      `INSERT INTO social_question_reports (question_id, user_id, reason) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
      [questionId, userId, reason ? String(reason).slice(0, 200) : null],
    );
    const n = (await this.db.query(`SELECT count(*)::int AS n FROM social_question_reports WHERE question_id = $1`, [questionId])).rows[0].n;
    if (n >= 3) await this.db.query(`UPDATE social_questions SET hidden = true, hidden_by = 'reports' WHERE id = $1 AND NOT hidden`, [questionId]);
    return { reported: true };
  }

  /** The seller hides (or shows again) a question on their own listing. */
  async hideQuestion(questionId: string, userId: string, hidden: boolean) {
    const q = (
      await this.db.query(
        `SELECT q.id, q.product_id, q.hidden_by, p.seller_id FROM social_questions q JOIN social_products p ON p.id = q.product_id WHERE q.id = $1`,
        [questionId],
      )
    ).rows[0];
    if (!q) throw new NotFoundException('Question not found');
    if (q.seller_id !== userId) throw new ForbiddenException('Only the seller can hide questions.');
    if (!hidden && q.hidden_by === 'moderator') throw new ForbiddenException('Our team hid this question.');
    await this.db.query(`UPDATE social_questions SET hidden = $2, hidden_by = $3 WHERE id = $1`, [questionId, hidden, hidden ? 'seller' : null]);
    return this.questions(q.product_id, userId);
  }

  private assertClean(text: string) {
    const f = contactFlags(text);
    if (f.phone || f.iban || f.email) throw new BadRequestException('Phone numbers, IBANs and email addresses can’t be shared here.');
    if (f.offsite) throw new BadRequestException('Payments outside the site can’t be arranged here.');
  }

  async ask(productId: string, userId: string, body: string) {
    const text = String(body || '').trim();
    if (text.length < 3) throw new BadRequestException('Write your question.');
    if (text.length > 300) throw new BadRequestException('Keep it under 300 characters.');
    this.assertClean(text);
    const product = await this.getRow(productId);
    if (product.seller_id === userId) throw new BadRequestException('You can’t ask on your own listing.');
    if (product.status !== 'active') throw new BadRequestException('This item is no longer on sale.');
    await this.people.ensure(userId);
    await this.db.query(`INSERT INTO social_questions (product_id, asker_id, body) VALUES ($1, $2, $3)`, [productId, userId, text]);
    await this.people.notify(product.seller_id, 'question', userId, 'product', productId, { title: product.title, anonymous: true });
    return this.questions(productId, userId);
  }

  async answer(questionId: string, userId: string, body: string) {
    const text = String(body || '').trim();
    if (!text) throw new BadRequestException('Write your answer.');
    if (text.length > 300) throw new BadRequestException('Keep it under 300 characters.');
    this.assertClean(text);
    const q = await this.db.query(
      `SELECT q.*, p.seller_id, p.title FROM social_questions q JOIN social_products p ON p.id = q.product_id WHERE q.id = $1`,
      [questionId],
    );
    const row = q.rows[0];
    if (!row) throw new NotFoundException('Question not found');
    if (row.seller_id !== userId) throw new ForbiddenException('Only the seller can answer.');
    if (row.answer) {
      // Editing an existing answer: keep the original time, mark it edited, don't notify again.
      await this.db.query(`UPDATE social_questions SET answer = $2, answer_edited_at = now() WHERE id = $1`, [questionId, text]);
      return this.questions(row.product_id, userId);
    }
    await this.db.query(`UPDATE social_questions SET answer = $2, answered_at = now() WHERE id = $1`, [questionId, text]);
    await this.people.notify(row.asker_id, 'question_answered', userId, 'product', row.product_id, {
      title: row.title,
      anonymous: true,
    });
    return this.questions(row.product_id, userId);
  }

  /* ---------------- Favourites, saved searches, wait list ---------------- */

  async toggleFavourite(userId: string, productId: string) {
    const del = await this.db.query(`DELETE FROM social_favourites WHERE user_id = $1 AND product_id = $2 RETURNING 1`, [userId, productId]);
    if (del.rows[0]) {
      await this.db.query(`UPDATE social_products SET likes_count = greatest(0, coalesce(likes_count,0) - 1) WHERE id = $1`, [productId]);
      return { favourited: false };
    }
    await this.db.query(`INSERT INTO social_favourites (user_id, product_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [userId, productId]);
    await this.db.query(`UPDATE social_products SET likes_count = coalesce(likes_count,0) + 1 WHERE id = $1`, [productId]);
    return { favourited: true };
  }

  async favourites(userId: string) {
    const r = await this.db.query(
      `SELECT p.* FROM social_favourites f JOIN social_products p ON p.id = f.product_id
        WHERE f.user_id = $1 AND p.status <> 'removed' ORDER BY f.created_at DESC`,
      [userId],
    );
    return this.cards(r.rows, userId);
  }

  async savedSearches(userId: string) {
    const r = await this.db.query(`SELECT * FROM social_saved_searches WHERE user_id = $1 ORDER BY created_at DESC`, [userId]);
    return r.rows;
  }

  async saveSearch(userId: string, label: string, query: Record<string, unknown>) {
    const r = await this.db.query(
      `INSERT INTO social_saved_searches (user_id, label, query) VALUES ($1, $2, $3) RETURNING *`,
      [userId, String(label || 'Arama').slice(0, 80), JSON.stringify(query || {})],
    );
    return r.rows[0];
  }

  async deleteSearch(userId: string, id: string) {
    await this.db.query(`DELETE FROM social_saved_searches WHERE id = $1 AND user_id = $2`, [id, userId]);
    return { ok: true };
  }

  async toggleWait(userId: string, productId: string) {
    const del = await this.db.query(`DELETE FROM social_wait_list WHERE user_id = $1 AND product_id = $2 RETURNING 1`, [userId, productId]);
    if (del.rows[0]) return { waiting: false };
    await this.db.query(`INSERT INTO social_wait_list (user_id, product_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [userId, productId]);
    return { waiting: true };
  }

  /* ---------------- Create / edit / Items ---------------- */

  private clean(body: any, partial: boolean) {
    const out: Record<string, unknown> = {};
    const text = (k: string, max: number) => {
      if (body[k] === undefined) return;
      out[k] = body[k] === null ? null : String(body[k]).trim().slice(0, max);
    };
    text('title', 90);
    text('description', 2000);
    text('brand', 60);
    text('size', 12);
    text('color', 30);
    text('type_name', 60);
    if (body.category !== undefined) {
      if (!CATEGORIES.includes(body.category)) throw new BadRequestException('Choose a category.');
      out.category = body.category;
    }
    if (body.condition !== undefined) {
      if (!CONDITIONS.includes(body.condition)) throw new BadRequestException('Choose the condition.');
      out.condition = body.condition;
    }
    if (body.gender !== undefined) out.gender = body.gender || null;
    if (body.price !== undefined) {
      const p = Number(body.price);
      if (!Number.isFinite(p) || p < 20) throw new BadRequestException('Price must be at least ₺20.');
      out.price = Math.round(p * 100) / 100;
    }
    if (body.compare_at_price !== undefined) out.compare_at_price = body.compare_at_price ? Number(body.compare_at_price) : null;
    for (const k of ['allow_offers', 'is_exchangeable', 'show_name', 'hand_delivery', 'ships_today']) {
      if (typeof body[k] === 'boolean') out[k] = body[k];
    }
    if (Array.isArray(body.image_urls)) out.image_urls = body.image_urls.filter((u: unknown) => typeof u === 'string').slice(0, 8);
    if (body.swap_wants !== undefined) out.swap_wants = body.swap_wants ? JSON.stringify(body.swap_wants) : null;
    if (body.swap_value !== undefined) out.swap_value = body.swap_value ? Number(body.swap_value) : null;
    if (body.item_state !== undefined) {
      if (!['sale', 'swap', 'sale_swap'].includes(body.item_state)) throw new BadRequestException('Unknown state');
      out.item_state = body.item_state;
    }
    if (!partial) {
      for (const k of ['title', 'category', 'condition', 'price']) {
        if (out[k] === undefined || out[k] === null || out[k] === '') throw new BadRequestException(`Missing: ${k}`);
      }
      if (!(out.image_urls as string[] | undefined)?.length) throw new BadRequestException('Add at least one photo.');
    }
    return out;
  }

  async create(userId: string, body: any) {
    const me = await this.people.ensure(userId);
    const draft = body.status === 'draft' || body.status === 'kept';
    const data = this.clean(body, draft);
    if (data.hand_delivery === true) {
      if (me.no_listing_messages) throw new BadRequestException('Hand delivery is off while “Don’t take messages about my listings” is on.');
      if (!me.district) throw new BadRequestException('Set your neighbourhood in Settings to offer hand delivery.');
    }
    if (data.show_name === undefined) data.show_name = me.sales_visibility !== 'none';
    if (data.item_state === undefined) data.item_state = data.is_exchangeable ? 'sale_swap' : 'sale';
    if (data.item_state === 'swap' || data.item_state === 'sale_swap') data.is_exchangeable = true;
    const cols = Object.keys(data);
    const vals = Object.values(data);
    const status = draft ? body.status : 'active';
    const res = await this.db.query(
      `INSERT INTO social_products (seller_id, status, district, listing_type, currency, quantity, available_quantity, published_at, ${cols.join(', ')})
       VALUES ($1, $2, $3, 'closet', 'TRY', 1, 1, ${status === 'active' ? 'now()' : 'NULL'}, ${cols.map((_, i) => `$${i + 4}`).join(', ')})
       RETURNING *`,
      [userId, status, me.district, ...vals],
    );
    const row = res.rows[0];
    if (status === 'active' && row.show_name !== false && me.sales_visibility !== 'none') {
      // Followers hear about new listings only when the seller's name is on it.
      const f = await this.db.query(`SELECT follower_id FROM social_follows WHERE following_id = $1 AND status = 'approved' LIMIT 500`, [userId]);
      for (const x of f.rows) await this.people.notify(x.follower_id, 'new_listing', userId, 'product', row.id, { title: row.title });
    }
    return (await this.cards([row], userId))[0];
  }

  async update(userId: string, id: string, body: any) {
    const row = await this.getRow(id);
    if (row.seller_id !== userId) throw new ForbiddenException('Not your listing.');
    const me = await this.people.ensure(userId);
    const data = this.clean(body, true);
    if (data.hand_delivery === true && me.no_listing_messages) {
      throw new BadRequestException('Hand delivery is off while “Don’t take messages about my listings” is on.');
    }
    if (data.item_state === 'swap' || data.item_state === 'sale_swap') data.is_exchangeable = true;
    if (data.item_state === 'sale') data.is_exchangeable = false;
    let publish = false;
    if (body.status && ['active', 'kept', 'draft', 'removed'].includes(body.status)) {
      data.status = body.status;
      publish = body.status === 'active' && row.status !== 'active';
    }
    if (publish) {
      const merged = { ...row, ...data };
      if (!merged.title || !merged.category || !merged.condition || !merged.price || !(merged.image_urls || []).length) {
        throw new BadRequestException('Add a photo, title, category, condition and price before publishing.');
      }
    }
    const cols = Object.keys(data);
    if (cols.length) {
      await this.db.query(
        `UPDATE social_products SET ${cols.map((c, i) => `${c} = $${i + 2}`).join(', ')}, updated_at = now()${publish ? ', published_at = now()' : ''} WHERE id = $1`,
        [id, ...Object.values(data)],
      );
    }
    const fresh = await this.getRow(id);
    if (publish) {
      const waiting = await this.db.query(`SELECT user_id FROM social_wait_list WHERE product_id = $1`, [id]);
      for (const w of waiting.rows) await this.people.notify(w.user_id, 'wait_on_sale', userId, 'product', id, { title: fresh.title });
      await this.db.query(`DELETE FROM social_wait_list WHERE product_id = $1`, [id]);
    }
    // Price drop: tell people who favourited it.
    if (data.price !== undefined && num(data.price) < num(row.price)) {
      const favs = await this.db.query(`SELECT user_id FROM social_favourites WHERE product_id = $1`, [id]);
      for (const f of favs.rows)
        await this.people.notify(f.user_id, 'price_drop', userId, 'product', id, {
          title: fresh.title,
          price: num(data.price),
          old_price: num(row.price),
          anonymous: fresh.show_name === false,
        });
    }
    return (await this.cards([fresh], userId))[0];
  }

  async remove(userId: string, id: string) {
    const row = await this.getRow(id);
    if (row.seller_id !== userId) throw new ForbiddenException('Not your listing.');
    await this.db.query(`UPDATE social_products SET status = 'removed', updated_at = now() WHERE id = $1`, [id]);
    return { ok: true };
  }

  /** "Items" (Eşyam): everything the user owns, with its state. */
  async items(userId: string) {
    const r = await this.db.query(
      `SELECT p.*,
              (SELECT count(*) FROM social_wait_list w WHERE w.product_id = p.id)::int AS waiting,
              (SELECT count(*) FROM social_favourites f WHERE f.product_id = p.id)::int AS favs
         FROM social_products p WHERE p.seller_id = $1 AND p.status <> 'removed'
        ORDER BY p.created_at DESC`,
      [userId],
    );
    const cards = await this.cards(r.rows, userId);
    return cards.map((c, i) => {
      const row = r.rows[i];
      let state: string = 'kept';
      if (row.status === 'draft') state = 'missing_info';
      else if (row.status === 'sold') state = 'sold';
      else if (row.status === 'swapping') state = 'swapping';
      else if (row.status === 'swapped') state = 'swapped';
      else if (row.status === 'active') state = row.item_state === 'swap' ? 'swap' : row.item_state === 'sale_swap' ? 'sale_swap' : 'sale';
      return { ...c, state, waiting_count: row.waiting, favourites_count: row.favs, from_order: Boolean(row.from_order_id) };
    });
  }

  /** What a visitor sees in a profile's "Items" tab: on sale / in swap, and only listings showing the seller's name to them. */
  async profileItems(sellerId: string, viewerId: string | null) {
    const r = await this.db.query(
      `SELECT * FROM social_products WHERE seller_id = $1 AND status = 'active' ORDER BY created_at DESC LIMIT 120`,
      [sellerId],
    );
    const cards = await this.cards(r.rows, viewerId);
    return cards.filter((c) => !c.seller_hidden);
  }

  /** Suggested price from similar active and sold listings. */
  async priceHint(category: string, type?: string) {
    const r = await this.db.query(
      `SELECT price FROM social_products WHERE category = $1 AND ($2::text IS NULL OR type_name = $2) AND price > 0 LIMIT 200`,
      [category, type || null],
    );
    const prices = r.rows.map((x) => num(x.price)).sort((a, b) => a - b);
    if (prices.length < 2) return null;
    const pick = (q: number) => prices[Math.min(prices.length - 1, Math.floor(q * prices.length))];
    return { low: pick(0.25), mid: pick(0.5), high: pick(0.8), sample: prices.length };
  }
}

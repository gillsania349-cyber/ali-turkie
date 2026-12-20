// Seeds the social section with the demo content from the v47 HTML templates
// (backend/scripts/seed-data/social-demo-data.js, copied from the v47 social template).
//
// Usage (from backend/):  node scripts/seed-social-demo.mjs
// Safe to re-run: demo rows are deleted and recreated. Real users' data is untouched.
// Demo login: elif.demo@gedikpascha.test / Demo1234!
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const root = path.resolve(process.cwd(), '..');
for (const line of fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)) {
  const t = line.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i > 0 && !process.env[t.slice(0, i).trim()]) process.env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}

const dataFile = path.join(root, 'backend/scripts/seed-data/social-demo-data.js');
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(dataFile, 'utf8'), ctx);
const D = ctx.window.GP_DATA;

const local = /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL || '');
const db = new pg.Client({ connectionString: process.env.DATABASE_URL, ...(local ? {} : { ssl: { rejectUnauthorized: false } }) });
await db.connect();
const q = (text, params = []) => db.query(text, params);

const id = (key) => {
  const h = crypto.createHash('md5').update(`gp-social-demo:${key}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const ago = (hours) => new Date(Date.now() - hours * 3600_000).toISOString();
const ahead = (hours) => new Date(Date.now() + hours * 3600_000).toISOString();
const U = (photo, w = 900) => `https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&w=${w}&q=70`;
const districtOf = (city) => (city || '').split(',')[0].trim() || null;
const cityOf = (district) =>
  ({ Çankaya: 'Ankara', Alsancak: 'İzmir', Karşıyaka: 'İzmir', Nilüfer: 'Bursa' })[district] || 'İstanbul';

/* ---------------- Demo account (Elif) ---------------- */

const ELIF_EMAIL = 'elif.demo@gedikpascha.test';
let me = (await q(`SELECT id FROM local_accounts WHERE lower(email) = $1`, [ELIF_EMAIL])).rows[0];
if (!me) {
  const hash = await bcrypt.hash('Demo1234!', 10);
  me = (
    await q(`INSERT INTO local_accounts (email, password_hash, full_name, account_status) VALUES ($1, $2, 'Elif Yılmaz', 'approved') RETURNING id`, [
      ELIF_EMAIL,
      hash,
    ])
  ).rows[0];
}
const ME = me.id;

const userIds = Object.fromEntries(D.users.map((u) => [u.id, id(u.id)]));
userIds.me = ME;
const tutorIds = Object.fromEntries(D.tutors.map((t) => [t.id, id(`tutor:${t.id}`)]));
const demoIds = [...Object.values(userIds), ...Object.values(tutorIds)];
const otherDemo = demoIds.filter((x) => x !== ME);

/* ---------------- Clean previous demo rows ---------------- */

await q('BEGIN');
const productIdsRes = await q(`SELECT id FROM social_products WHERE seller_id = ANY($1::uuid[])`, [demoIds]);
const productIds = productIdsRes.rows.map((r) => r.id);
const postIdsRes = await q(`SELECT id FROM social_posts WHERE user_id = ANY($1::uuid[])`, [demoIds]);
const postIds = postIdsRes.rows.map((r) => r.id);
const threadIdsRes = await q(`SELECT DISTINCT thread_id FROM social_thread_members WHERE user_id = ANY($1::uuid[])`, [demoIds]);
const threadIds = threadIdsRes.rows.map((r) => r.thread_id);
await q(`DELETE FROM social_thread_messages WHERE thread_id = ANY($1::uuid[])`, [threadIds]);
await q(`DELETE FROM social_thread_members WHERE thread_id = ANY($1::uuid[])`, [threadIds]);
await q(`DELETE FROM social_threads WHERE id = ANY($1::uuid[])`, [threadIds]);
await q(`DELETE FROM social_post_media WHERE post_id = ANY($1::uuid[])`, [postIds]);
await q(`DELETE FROM social_comments WHERE content_id = ANY($1::uuid[]) OR user_id = ANY($2::uuid[])`, [postIds, demoIds]);
await q(`DELETE FROM social_likes WHERE content_id = ANY($1::uuid[]) OR user_id = ANY($2::uuid[])`, [postIds, demoIds]);
await q(`DELETE FROM social_saves WHERE user_id = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_posts WHERE id = ANY($1::uuid[])`, [postIds]);
await q(`DELETE FROM social_story_views WHERE viewer_id = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_stories WHERE user_id = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_questions WHERE product_id = ANY($1::uuid[]) OR asker_id = ANY($2::uuid[])`, [productIds, demoIds]);
await q(`DELETE FROM social_favourites WHERE user_id = ANY($1::uuid[]) OR product_id = ANY($2::uuid[])`, [demoIds, productIds]);
await q(`DELETE FROM social_wait_list WHERE user_id = ANY($1::uuid[]) OR product_id = ANY($2::uuid[])`, [demoIds, productIds]);
await q(`DELETE FROM social_cart WHERE user_id = ANY($1::uuid[]) OR product_id = ANY($2::uuid[])`, [demoIds, productIds]);
await q(`DELETE FROM social_price_offers WHERE buyer_id = ANY($1::uuid[]) OR seller_id = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_orders WHERE buyer_id = ANY($1::uuid[]) OR seller_id = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_swap_offers WHERE from_user = ANY($1::uuid[]) OR to_user = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_saved_searches WHERE user_id = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_notifications2 WHERE user_id = ANY($1::uuid[]) OR actor_id = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_follows WHERE follower_id = ANY($1::uuid[]) OR following_id = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_sales_viewers WHERE owner_id = ANY($1::uuid[]) OR viewer_id = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_tutor_reviews WHERE tutor_id = ANY($1::uuid[]) OR student_id = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_lesson_requests WHERE tutor_id = ANY($1::uuid[]) OR student_id = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_tutors WHERE id = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_learn_wallets WHERE user_id = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_phone_claims WHERE user_id = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_live_sessions WHERE host_id = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_payouts WHERE user_id = ANY($1::uuid[])`, [demoIds]);
await q(`DELETE FROM social_products WHERE id = ANY($1::uuid[])`, [productIds]);
await q(`DELETE FROM social_profiles WHERE id = ANY($1::uuid[])`, [otherDemo]);

/* ---------------- Profiles ---------------- */

const meta = D.profileMeta || {};
async function profile(pid, u, extra = {}) {
  const district = districtOf(u.city);
  await q(
    `INSERT INTO social_profiles (id, username, display_name, avatar_url, bio, label, city, district, is_verified, is_personal,
                                  rating_avg, rating_count, sales_count, followers_seed, reply_minutes, is_demo, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,true,$16)
     ON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username, display_name = EXCLUDED.display_name, avatar_url = EXCLUDED.avatar_url,
       bio = EXCLUDED.bio, label = EXCLUDED.label, city = EXCLUDED.city, district = EXCLUDED.district, is_verified = EXCLUDED.is_verified,
       is_personal = EXCLUDED.is_personal, rating_avg = EXCLUDED.rating_avg, rating_count = EXCLUDED.rating_count, sales_count = EXCLUDED.sales_count,
       followers_seed = EXCLUDED.followers_seed, reply_minutes = EXCLUDED.reply_minutes, is_demo = true`,
    [
      pid,
      u.handle,
      u.name,
      u.avatar ? U(u.avatar, 300) : null,
      u.bio,
      extra.label ?? null,
      cityOf(district),
      district,
      Boolean(u.verified),
      Boolean(u.personal),
      u.rating || 0,
      u.rating ? Math.round((u.sales || 0) * 0.4) + 3 : 0,
      u.sales || 0,
      u.followers || 0,
      extra.reply ?? null,
      new Date(`${u.joined || 2024}-03-01`).toISOString(),
    ],
  );
}
const replyMin = (s) => (s ? (/dk/.test(s) ? parseInt(s, 10) : parseInt(s, 10) * 60) : null);
for (const u of D.users) await profile(userIds[u.id], u, { label: meta[u.id]?.label, reply: replyMin(meta[u.id]?.reply) });
await profile(ME, { ...D.me, sales: D.me.sales, rating: D.me.rating }, { reply: 60 });
await q(`UPDATE social_profiles SET phone = '+905321234567', phone_verified_at = now() WHERE id = $1`, [ME]);
// Ece and Zeynep show their sales only to people they choose; Emre doesn't take listing messages.
await q(`UPDATE social_profiles SET no_listing_messages = true WHERE id = $1`, [userIds.u6]);
await q(`UPDATE social_profiles SET is_private = true WHERE id = $1`, [userIds.u3]);

/* ---------------- Listings ---------------- */

const TYPE_RULES = [
  [/trençkot/i, 'Trençkot'], [/bomber|biker|denim ceket|ceket/i, 'Ceket'], [/kot pantolon|jean/i, 'Jean'], [/hoodie/i, 'Sweatshirt & hoodie'],
  [/elbise/i, 'Elbise'], [/kazak/i, 'Kazak & Hırka'], [/basketbol/i, 'Basketbol ayakkabısı'], [/koşu/i, 'Koşu ayakkabısı'],
  [/sneaker|canvas/i, 'Sneaker'], [/stiletto|topuklu/i, 'Topuklu'], [/bot/i, 'Bot'], [/loafer/i, 'Loafer & makosen'], [/sandalet/i, 'Sandalet'],
  [/babet/i, 'Babet'], [/sırt çanta/i, 'Sırt çantası'], [/omuz çanta|mini çanta|çanta/i, 'Omuz çantası'], [/kulaklık/i, 'Kulaklık'],
  [/gözlük/i, 'Gözlük'], [/saat/i, 'Saat'], [/scooter/i, 'Scooter'], [/naked/i, 'Naked'], [/bisiklet/i, 'Şehir bisikleti'],
];
const typeOf = (title) => TYPE_RULES.find(([re]) => re.test(title))?.[1] ?? null;
const catOf = (c) => (c === 'Elektronik' ? 'Teknoloji' : c);
const HAND_DISTRICTS = new Set(['Kadıköy', 'Beşiktaş', 'Karaköy', 'Acıbadem', 'Üsküdar']);

const P = {};
async function listing(key, row) {
  const pid = id(`p:${key}`);
  P[key] = pid;
  const seller = row.seller;
  const prof = (await q(`SELECT district, no_listing_messages FROM social_profiles WHERE id = $1`, [seller])).rows[0];
  await q(
    `INSERT INTO social_products (id, seller_id, title, description, brand, category, type_name, gender, size, color, condition, price, compare_at_price,
       image_urls, status, item_state, is_exchangeable, swap_value, swap_wants, allow_offers, show_name, hand_delivery, ships_today, district,
       likes_count, views_count, listing_type, source_type, currency, quantity, available_quantity, published_at, created_at, from_order_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,'closet','manual','TRY',1,1,$27,$27,NULL)`,
    [
      pid,
      seller,
      row.title,
      row.description ?? null,
      row.brand ?? null,
      catOf(row.category),
      row.type ?? typeOf(row.title),
      row.gender ?? 'Unisex',
      row.size ?? null,
      row.color ?? null,
      row.condition ?? 'Çok iyi',
      row.price,
      row.oldPrice ?? null,
      row.images,
      row.status ?? 'active',
      row.state ?? 'sale',
      Boolean(row.swap),
      row.swapValue ?? row.price,
      row.wants ? JSON.stringify(row.wants) : null,
      Boolean(row.offers),
      row.showName !== false,
      row.hand ?? (HAND_DISTRICTS.has(prof?.district) && !prof?.no_listing_messages),
      Boolean(row.shipsToday),
      prof?.district ?? null,
      row.likes ?? 0,
      row.views ?? 0,
      row.created ?? ago(Math.random() * 200 + 5),
    ],
  );
  return pid;
}

const wantsOf = (w) =>
  w ? { any: false, categories: (w.cats || []).map(catOf), types: w.types || [], sizes: w.sizes || [], min: w.min ?? null, max: w.max ?? null, min_condition: w.cond ?? null } : { any: true };

for (const p of D.products) {
  if (p.sameAs && p.id !== 'p20') continue; // skip "same item" duplicates except one hidden seller example
  await listing(p.id, {
    seller: userIds[p.sellerId],
    title: p.title,
    description: p.description,
    brand: p.brand,
    category: p.category,
    gender: p.gender,
    size: p.size,
    color: p.color,
    condition: p.condition,
    price: p.price,
    oldPrice: p.oldPrice,
    images: p.images,
    swap: p.swap,
    state: p.swap ? 'sale_swap' : 'sale',
    offers: p.offers,
    shipsToday: p.shipsToday,
    likes: p.likes,
    views: p.views,
    // Ece's listings sell with her name hidden (the template's example).
    showName: !(p.sellerId === 'u8' || p.hidden),
    created: ago((Date.now() - p.createdAt) / 3600_000 > 0 ? Math.min(400, (Date.now() - p.createdAt) / 3600_000) : 30),
  });
}
for (const s of D.swaps) {
  await listing(s.id, {
    seller: userIds[s.userId],
    title: s.title,
    category: s.category,
    type: s.type,
    size: s.size,
    condition: s.cond,
    price: s.value,
    images: [s.img],
    swap: true,
    state: 'swap',
    wants: wantsOf(s.want),
    showName: !s.hidden,
    created: ago(20 + Math.random() * 100),
  });
}
// Elif's own items ("Eşyam").
const closetStatus = { sale: ['active', 'sale'], swap: ['active', 'swap'], private: ['kept', 'sale'], sold: ['sold', 'sale'] };
for (const c of D.closet) {
  const [status, state] = closetStatus[c.status] || ['kept', 'sale'];
  await listing(c.id, {
    seller: ME,
    title: c.title,
    brand: c.brand,
    category: c.cat,
    type: c.type,
    size: c.size,
    condition: c.cond,
    price: c.price,
    images: [c.img],
    status,
    state,
    swap: c.status === 'swap',
    wants: c.status === 'swap' ? wantsOf(c.want) : null,
    showName: !c.hidden,
    hand: c.status === 'sale',
    created: ago(48 + Math.random() * 300),
  });
}
// Items offered by others in swap offers to Elif.
const extraOffer = D.offers.find((o) => o.id === 'o5');
for (const x of extraOffer?.theirsList || []) {
  await listing(x.id, { seller: userIds.u1, title: x.title, category: x.category, type: x.type, size: x.size || null, condition: x.cond, price: x.value, images: [x.img], status: 'kept', swap: false });
}

// "Notify me when it's for sale" on Elif's pink bag.
for (const u of ['u3', 'u5', 'u7', 'u8']) await q(`INSERT INTO social_wait_list (user_id, product_id) VALUES ($1, $2)`, [userIds[u], P.c3]);

/* ---------------- Follows ---------------- */

const follow = (a, b, status = 'approved') =>
  q(`INSERT INTO social_follows (id, follower_id, following_id, status, created_at) VALUES (gen_random_uuid(), $1, $2, $3, now()) ON CONFLICT DO NOTHING`, [a, b, status]);
for (const u of ['u2', 'u7', 'u9', 'u10', 'u1']) await follow(ME, userIds[u]);
for (const u of ['u5', 'u2', 'u7', 'u3', 'u9']) await follow(userIds[u], ME);
for (const a of D.users) for (const b of D.users) if (a.id !== b.id && Math.random() < 0.35) await follow(userIds[a.id], userIds[b.id]);

/* ---------------- Posts, reels, stories ---------------- */

const BG = { 'linear-gradient(135deg,#1f3b73,#5b3a8c)': 'plum' };
let postN = 0;
async function post(key, row) {
  const pid = id(`post:${key}`);
  await q(
    `INSERT INTO social_posts (id, user_id, caption, location_text, kind, text_bg, product_ids, reactions_count, comments_count, saves_count, shares_count,
       views_count, status, visibility, hide_likes, is_comments_enabled, published_at, created_at, hashtags)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,0,0,0,0,'published','everyone',$9,true,$10,$10,'[]')`,
    [pid, row.user, row.caption, row.location ?? null, row.kind, row.bg ?? null, row.products ?? [], row.likes ?? 0, Boolean(row.hideLikes), row.at],
  );
  for (let i = 0; i < (row.media || []).length; i++) {
    await q(`INSERT INTO social_post_media (post_id, url, media_type, sort_order) VALUES ($1,$2,'image',$3)`, [pid, row.media[i], i]);
  }
  for (const [u, text] of row.comments || []) {
    await q(`INSERT INTO social_comments (id, user_id, content_type, content_id, body, likes_count, created_at) VALUES (gen_random_uuid(),$1,'post',$2,$3,0,$4)`, [
      userIds[u] || ME,
      pid,
      text,
      row.at,
    ]);
  }
  await q(`UPDATE social_posts SET comments_count = $2 WHERE id = $1`, [pid, (row.comments || []).length]);
  postN++;
  return pid;
}
for (const p of D.posts) {
  const imgs = p.imgs || (p.img ? [p.img] : []);
  await post(p.id, {
    user: userIds[p.userId],
    caption: p.text || p.caption,
    location: p.location,
    kind: p.text ? 'text' : 'photo',
    bg: p.text ? BG[p.bg] || 'petrol' : null,
    media: imgs,
    products: (p.productIds || []).map((x) => P[x]).filter(Boolean),
    likes: p.likes,
    hideLikes: p.hideLikes,
    comments: p.comments,
    at: ago(Math.max(1, (Date.now() - p.time) / 3600_000) % 200 || 3),
  });
}
let reelN = 0;
for (const r of D.reels) {
  await post(r.id, {
    user: userIds[r.userId],
    caption: r.caption,
    kind: 'reel',
    media: [r.img],
    products: r.productId && P[r.productId] ? [P[r.productId]] : [],
    likes: r.likes,
    comments: (D.reelComments?.[r.id] || []).slice(0, 3),
    at: ago(2 + reelN++ * 7),
  });
}
// Elif's own posts.
await post('me1', { user: ME, caption: 'Üsküdar sahilinde pazar yürüyüşü 🌊 Ceket Eşyam’da, takasa açık. #vintage #takas', location: 'Üsküdar sahil', kind: 'photo', media: [U('1529139574466-a303027c1d8b', 1000)], products: [], likes: 86, at: ago(30) });
await post('me2', { user: ME, caption: 'Dolabımı sadeleştiriyorum ✨ Bu hafta 3 parça satışta.', kind: 'photo', media: [U('1445205170230-053b83016050', 1000)], products: [P.c4], likes: 54, at: ago(70) });

const storyUsers = ['u2', 'u7', 'u1', 'u4', 'u5', 'u9', 'u10'];
for (const [i, u] of storyUsers.entries()) {
  const prod = D.products.find((p) => p.sellerId === u && !p.sameAs);
  await q(`INSERT INTO social_stories (user_id, media_url, caption, product_id, created_at, expires_at) VALUES ($1,$2,$3,$4,$5, now() + interval '20 hours')`, [
    userIds[u],
    prod ? prod.images[0] : D.posts.find((p) => p.userId === u)?.imgs?.[0] || U('1501785888041-af3ef285b470'),
    prod ? 'Yeni geldi 👀' : null,
    prod ? P[prod.id] : null,
    ago(i + 1),
  ]);
}
await q(`INSERT INTO social_stories (user_id, media_url, caption, created_at, expires_at) VALUES ($1,$2,'Bugünkü kombin',$3, now() + interval '22 hours')`, [ME, U('1515886657613-9f3515b0c78f'), ago(1)]);

/* ---------------- Questions ---------------- */

for (const x of D.questions) {
  const pid = x.pid.startsWith('m_') ? P[x.pid.slice(2)] : P[x.pid];
  if (!pid) continue;
  const asked = ago(Math.max(2, (Date.now() - x.ts) / 3600_000) % 160 || 5);
  await q(`INSERT INTO social_questions (product_id, asker_id, body, answer, answered_at, created_at) VALUES ($1,$2,$3,$4,$5,$6)`, [
    pid,
    userIds[x.by],
    x.text,
    x.answer?.text ?? null,
    x.answer ? asked : null,
    asked,
  ]);
}

/* ---------------- Live ---------------- */

for (const [i, l] of D.lives.entries()) {
  await q(
    `INSERT INTO social_live_sessions (id, host_id, title, topic, cover_image_url, status, viewer_count, started_at, scheduled_at, created_at, updated_at)
     VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, now(), now())`,
    [
      userIds[l.hostId],
      l.title,
      l.topic,
      l.img,
      l.status === 'replay' ? 'ended' : l.status,
      l.viewers || 0,
      l.status === 'live' ? ago(0.5 + i) : null,
      l.status === 'scheduled' ? ahead(24 * (i - 1) + 9) : null,
    ],
  );
}

/* ---------------- Teachers ---------------- */

const tutorDistrict = (city) => {
  if (!city || city === 'Online') return null;
  const parts = city.split(',').map((s) => s.trim());
  return parts.find((x) => ['Kadıköy', 'Beşiktaş', 'Cihangir', 'Moda', 'Gedikpaşa', 'Şişli', 'Üsküdar', 'Ataşehir', 'Kuzguncuk'].includes(x)) || parts[0];
};
for (const t of D.tutors) {
  const tid = tutorIds[t.id];
  const district = tutorDistrict(t.city);
  await q(
    `INSERT INTO social_profiles (id, username, display_name, bio, city, district, is_verified, is_demo, is_personal)
     VALUES ($1,$2,$3,$4,$5,$6,$7,true,true)`,
    [tid, `hoca.${t.name.toLocaleLowerCase('tr-TR').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/\s+/g, '.')}`, t.name, null, district ? 'İstanbul' : null, district, Boolean(t.verified)],
  );
  const reply = t.resp ? (/dk/.test(t.resp) ? parseInt(t.resp, 10) : parseInt(t.resp, 10) * 60) : 120;
  await q(
    `INSERT INTO social_tutors (id, category, title, topics, bio, hourly_rate, online, in_person, first_free, age_groups, years, reply_minutes,
       rating_avg, rating_count, held_count, hue)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
    [tid, t.cat, t.title, t.topics, t.bio, t.price, Boolean(t.online), Boolean(t.inperson), Boolean(t.firstFree), t.ages || [], t.years || 0, reply, t.rating, t.reviews, t.reviews, t.hue || 200],
  );
  for (const [name, rating, body] of t.revs || []) {
    const sid = id(`student:${t.id}:${name}`);
    await q(`INSERT INTO social_profiles (id, username, display_name, is_demo) VALUES ($1,$2,$3,true) ON CONFLICT DO NOTHING`, [sid, `ogrenci.${sid.slice(0, 6)}`, name]);
    await q(`INSERT INTO social_tutor_reviews (tutor_id, student_id, rating, body, created_at) VALUES ($1,$2,$3,$4,$5)`, [tid, sid, rating, body, ago(100 + Math.random() * 600)]);
    demoIds.push(sid);
  }
}

// Elif as a student: one request with times offered, one scheduled, one declined (credit refunded).
await q(`INSERT INTO social_phone_claims (phone_hash, user_id, free_used) VALUES ($1, $2, 3) ON CONFLICT (phone_hash) DO UPDATE SET free_used = 3`, [
  crypto.createHash('sha256').update('gp-phone:+905321234567').digest('hex'),
  ME,
]);
await q(`INSERT INTO social_learn_wallets (user_id, contacted, paid_credits) VALUES ($1, $2, 0)`, [ME, [tutorIds.t1, tutorIds.t3, tutorIds.t7]]);
async function lesson(tutorKey, row) {
  const thread = (await q(`INSERT INTO social_threads (box, created_by) VALUES ('lesson', $1) RETURNING id`, [ME])).rows[0].id;
  for (const u of [ME, tutorIds[tutorKey]]) await q(`INSERT INTO social_thread_members (thread_id, user_id) VALUES ($1,$2)`, [thread, u]);
  for (const [who, body, h] of row.msgs || []) {
    await q(`INSERT INTO social_thread_messages (thread_id, sender_id, body, created_at) VALUES ($1,$2,$3,$4)`, [thread, who === 'me' ? ME : who === 'sys' ? null : tutorIds[tutorKey], body, ago(h)]);
  }
  await q(
    `INSERT INTO social_lesson_requests (student_id, tutor_id, for_whom, topic, level, mode, when_text, note, status, credit, credit_refunded, proposed_times,
       scheduled_at, decline_reason, replied_at, thread_id, created_at, updated_at)
     VALUES ($1,$2,'self',$3,$4,$5,$6,$7,$8,'free',$9,$10,$11,$12,$13,$14,$15,$15)`,
    [ME, tutorIds[tutorKey], row.topic, row.level, row.mode, row.when, row.note, row.status, Boolean(row.refunded), row.times || [], row.scheduled || null, row.reason || null, row.status === 'sent' ? null : ago(row.age - 1), thread, ago(row.age)],
  );
}
const nextDay = (days, hour) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};
await lesson('t1', { topic: 'Mat pilates', level: 'Yeni', mode: 'Online', when: 'Hafta içi akşam', note: 'Bel ağrım var, hafif başlamak istiyorum.', status: 'replied', times: [nextDay(3, 18), nextDay(4, 20), nextDay(5, 19)], age: 20, msgs: [['me', 'Bel ağrım var, hafif başlamak istiyorum.', 20], ['them', 'Merhaba Elif! İlk derste kısa bir değerlendirme yapalım; aşağıdaki saatlerden birini seçebilirsin.', 6]] });
await lesson('t3', { topic: 'Konuşma', level: 'Orta', mode: 'Online', when: 'Hafta sonu', note: 'IELTS speaking için pratik yapmak istiyorum.', status: 'scheduled', scheduled: nextDay(2, 19), age: 50, msgs: [['me', 'IELTS speaking için pratik yapmak istiyorum.', 50], ['them', 'Sure! Let’s meet on Saturday. I’ll share the link before the lesson.', 40]] });
await lesson('t7', { topic: 'Sunum', level: 'Başlangıç', mode: 'Yüz yüze', when: 'Hafta içi gündüz', note: 'İş sunumlarım için destek arıyorum.', status: 'declined', refunded: true, reason: 'Bu ay programım dolu.', age: 120, msgs: [['me', 'İş sunumlarım için destek arıyorum.', 120], ['sys', 'Hoca bu talebi kabul edemedi. Kullandığın hak geri verildi.', 100]] });
await q(`UPDATE social_phone_claims SET free_used = 2 WHERE user_id = $1`, [ME]);

/* ---------------- Swap offers ---------------- */

async function swapOffer(row) {
  const r = await q(
    `INSERT INTO social_swap_offers (listing_id, from_user, to_user, offered_ids, accepted_id, cash_diff, note, status, ship, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$10) RETURNING id`,
    [row.listing, row.from, row.to, row.offered, row.accepted ?? null, row.cash ?? 0, row.note ?? null, row.status, JSON.stringify(row.ship ?? {}), ago(row.age ?? 5)],
  );
  return r.rows[0].id;
}
await swapOffer({ listing: P.c2, from: userIds.u3, to: ME, offered: [P.s1], status: 'pending', age: 3 });
await swapOffer({ listing: P.c2, from: userIds.u1, to: ME, offered: [P.x5a, P.x5b, P.x5c], status: 'pending', age: 2, note: 'Üçünden birini seçebilirsin 🙂' });
await swapOffer({ listing: P.s2, from: ME, to: userIds.u8, offered: [P.c4], accepted: P.c4, cash: 300, status: 'countered', age: 26, note: 'Sneaker temiz görünüyor ama topuklular neredeyse hiç giyilmedi; ₺300 fark eklersen olur.' });

/* ---------------- Orders ---------------- */

const order = async (row) =>
  (
    await q(
      `INSERT INTO social_orders (order_no, buyer_id, seller_id, product_id, title, image_url, price, shipping_fee, discount, total, delivery, status,
         address, handover_code, meetup, seller_hidden, paid_at, shipped_at, tracking_no, completed_at, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,0,$9,$10,$11,$12,$13,$14,false,$15,$16,$17,$18,$15) RETURNING id`,
      [
        `GPS-DEMO-${Math.floor(1000 + Math.random() * 9000)}`,
        row.buyer,
        row.seller,
        row.product,
        row.title,
        row.image,
        row.price,
        row.shipping ?? 0,
        row.price + (row.shipping ?? 0),
        row.delivery,
        row.status,
        row.address ? JSON.stringify(row.address) : null,
        row.code ?? null,
        row.meetup ? JSON.stringify(row.meetup) : null,
        row.paid,
        row.shipped ?? null,
        row.tracking ?? null,
        row.completed ?? null,
      ],
    )
  ).rows[0].id;

const prodRow = async (key) => (await q(`SELECT * FROM social_products WHERE id = $1`, [P[key]])).rows[0];
const markSold = (key) => q(`UPDATE social_products SET status = 'sold' WHERE id = $1`, [P[key]]);
const addr = { full_name: 'Elif Yılmaz', phone: '05321234567', city: 'İstanbul', district: 'Üsküdar', line: 'Mimar Sinan Mah. Örnek Sok. No: 12 D: 4', country: 'TR' };

// Elif bought a loafer by hand delivery, meet-up agreed for tomorrow 18:00 at Karaköy İskelesi.
const loafer = await prodRow('p26');
await order({ buyer: ME, seller: loafer.seller_id, product: loafer.id, title: loafer.title, image: loafer.image_urls[0], price: Number(loafer.price), delivery: 'hand', status: 'paid', code: '4827', meetup: { place: 'Karaköy İskelesi', times: [nextDay(1, 18)], proposed_by: 'seller', status: 'agreed', time: nextDay(1, 18) }, paid: ago(10) });
await markSold('p26');
// Elif sold a hoodie by hand delivery; the buyer proposed two times.
const hoodie = await prodRow('p15');
await q(`UPDATE social_products SET seller_id = $2 WHERE id = $1`, [hoodie.id, ME]);
await order({ buyer: userIds.u5, seller: ME, product: hoodie.id, title: 'Gri oversize hoodie', image: hoodie.image_urls[0], price: Number(hoodie.price), delivery: 'hand', status: 'paid', code: '9031', meetup: { place: 'Üsküdar Marmaray çıkışı', times: [nextDay(1, 12), nextDay(1, 18)], proposed_by: 'buyer', status: 'proposed', time: null }, paid: ago(5) });
await markSold('p15');
// Elif sold stiletto heels by cargo: to ship.
const heels = await prodRow('p13');
await q(`UPDATE social_products SET seller_id = $2, show_name = true WHERE id = $1`, [heels.id, ME]);
await order({ buyer: userIds.u7, seller: ME, product: heels.id, title: 'Siyah stiletto', image: heels.image_urls[0], price: Number(heels.price), shipping: 49.9, delivery: 'cargo', status: 'paid', address: { ...addr, full_name: 'Selin Arı', district: 'Bakırköy', line: 'Zeytinlik Mah. No: 5' }, paid: ago(20) });
await markSold('p13');
// A completed sale (linen dress).
await order({ buyer: userIds.u10, seller: ME, product: P.c5, title: 'Keten elbise', image: (await prodRow('c5')).image_urls[0], price: 720, shipping: 49.9, delivery: 'cargo', status: 'completed', address: addr, paid: ago(200), shipped: ago(180), tracking: 'KRG-38472911', completed: ago(120) });
// Elif's cargo purchase on the way.
const bag = await prodRow('p3');
await order({ buyer: ME, seller: bag.seller_id, product: bag.id, title: bag.title, image: bag.image_urls[0], price: Number(bag.price), delivery: 'cargo', status: 'shipped', address: addr, paid: ago(40), shipped: ago(20), tracking: 'KRG-38472911' });
await markSold('p3');

/* ---------------- Threads ---------------- */

async function thread(row) {
  const t = (
    await q(
      `INSERT INTO social_threads (box, product_id, buyer_id, seller_id, seller_hidden, created_by, last_message_at, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$7) RETURNING id`,
      [row.box, row.product ?? null, row.buyer ?? null, row.seller ?? null, Boolean(row.hidden), row.buyer ?? ME, ago(row.msgs[row.msgs.length - 1][2])],
    )
  ).rows[0].id;
  await q(`INSERT INTO social_thread_members (thread_id, user_id, last_read_at, is_request) VALUES ($1,$2,$3,false)`, [t, ME, row.unread ? ago(999) : ago(0)]);
  await q(`INSERT INTO social_thread_members (thread_id, user_id, last_read_at, is_request) VALUES ($1,$2,$3,false)`, [t, row.other, ago(0)]);
  if (row.request) await q(`UPDATE social_thread_members SET is_request = true WHERE thread_id = $1 AND user_id = $2`, [t, ME]);
  for (const [who, body, h] of row.msgs) {
    await q(`INSERT INTO social_thread_messages (thread_id, sender_id, body, created_at) VALUES ($1,$2,$3,$4)`, [t, who === 'me' ? ME : row.other, body, ago(h)]);
  }
}
for (const t of D.threads) {
  const other = userIds[t.userId];
  const hours = [6, 4, 2];
  const msgs = t.msgs.map((m, i) => [m[0], m[1], hours[Math.max(0, hours.length - t.msgs.length + i)] + (t.unread ? 0 : 20)]);
  if (t.kind === 'dm') await thread({ box: 'chat', other, msgs, unread: t.unread, request: t.request });
  else if (t.side === 'buy' && P[t.productId]) {
    const p = await prodRow(t.productId);
    await thread({ box: 'deal', product: p.id, buyer: ME, seller: p.seller_id, other: p.seller_id, msgs, unread: t.unread });
  } else if (t.side === 'sell' && P[t.cid]) {
    await thread({ box: 'deal', product: P[t.cid], buyer: other, seller: ME, other, msgs, unread: t.unread, hidden: Boolean(t.anonMe) });
  }
}

/* ---------------- Notifications for Elif ---------------- */

const n = (type, actor, entityType, entityId, data, hours, read = false) =>
  q(`INSERT INTO social_notifications2 (user_id, type, actor_id, entity_type, entity_id, data, created_at, read_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [
    ME,
    type,
    actor,
    entityType,
    entityId,
    JSON.stringify(data),
    ago(hours),
    read ? ago(hours - 0.1) : null,
  ]);
await n('like', userIds.u2, 'post', id('post:me1'), {}, 0.5);
await n('swap_offer', userIds.u3, 'swap', null, { title: 'Siyah deri ceket', anonymous: true }, 3);
await n('live', userIds.u4, 'live', null, { title: 'Atölye satışı: deri çantalar' }, 4);
await n('follow', userIds.u5, 'profile', userIds.u5, {}, 26, true);
await n('order_shipped', userIds.u4, 'order', null, { title: 'Hakiki deri omuz çantası', tracking: 'KRG-38472911' }, 20, true);
await n('wait_count', null, 'product', P.c3, { title: 'Pembe mini çanta', count: 4 }, 8);
await n('price_drop', userIds.u1, 'product', P.p1, { title: 'Vintage denim ceket', price: 1250, old_price: 1600 }, 60, true);
await n('question', userIds.u5, 'product', P.c4, { title: 'Canvas sneaker', anonymous: true }, 7);

await q(`INSERT INTO social_favourites (user_id, product_id) VALUES ($1,$2),($1,$3),($1,$4)`, [ME, P.p1, P.p6, P.p9]);
await q(`INSERT INTO social_saved_searches (user_id, label, query) VALUES ($1, 'Ayakkabı · 39 · Sneaker', $2)`, [ME, JSON.stringify({ category: 'Ayakkabı', size: '39', type: 'Sneaker' })]);

await q('COMMIT');
console.log(`Seeded: ${D.users.length + 1} profiles, ${Object.keys(P).length} listings, ${postN} posts/reels, ${D.tutors.length} teachers.`);
console.log(`Demo login: ${ELIF_EMAIL} / Demo1234!`);
await db.end();

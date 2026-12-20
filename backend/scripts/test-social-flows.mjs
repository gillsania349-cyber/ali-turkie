// End-to-end checks of the social rules against the running API (http://localhost:5000).
// Usage (from backend/, after seed-social-demo.mjs):  node scripts/test-social-flows.mjs
// Creates two throwaway accounts (buyer/seller) and walks through the client's rules.
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const root = path.resolve(process.cwd(), '..');
for (const line of fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)) {
  const t = line.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i > 0 && !process.env[t.slice(0, i).trim()]) process.env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}
const API = process.env.API_URL || 'http://localhost:5000';
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();

let passed = 0;
let failed = 0;
const ok = (cond, label) => {
  if (cond) {
    passed++;
    console.log(`  ✓ ${label}`);
  } else {
    failed++;
    console.log(`  ✗ ${label}`);
  }
};

async function account(email, name) {
  let row = (await db.query(`SELECT id FROM local_accounts WHERE lower(email) = $1`, [email])).rows[0];
  if (!row) {
    row = (
      await db.query(`INSERT INTO local_accounts (email, password_hash, full_name, account_status) VALUES ($1, $2, $3, 'approved') RETURNING id`, [
        email,
        await bcrypt.hash('Test1234!', 8),
        name,
      ])
    ).rows[0];
  }
  const r = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'Test1234!' }) });
  const j = await r.json();
  return { id: row.id, token: j.access_token };
}

async function call(who, method, url, body) {
  const r = await fetch(`${API}${url}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(who ? { Authorization: `Bearer ${who.token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: r.status, data };
}

const seller = await account('flow.seller@gedikpascha.test', 'Sena Satıcı');
const buyer = await account('flow.buyer@gedikpascha.test', 'Bora Alıcı');
const other = await account('flow.other@gedikpascha.test', 'Oya Başka');
// Start clean for these accounts.
for (const u of [seller, buyer, other]) {
  await db.query(`DELETE FROM social_orders WHERE buyer_id = $1 OR seller_id = $1`, [u.id]);
  await db.query(`DELETE FROM social_questions WHERE asker_id = $1`, [u.id]);
  await db.query(`DELETE FROM social_products WHERE seller_id = $1`, [u.id]);
  await db.query(`DELETE FROM social_lesson_requests WHERE student_id = $1 OR tutor_id = $1`, [u.id]);
  await db.query(`DELETE FROM social_learn_wallets WHERE user_id = $1`, [u.id]);
  await db.query(`DELETE FROM social_phone_claims WHERE user_id = $1`, [u.id]);
  await db.query(`DELETE FROM social_tutors WHERE id = $1`, [u.id]);
  await db.query(`DELETE FROM social_follows WHERE follower_id = $1 OR following_id = $1`, [u.id]);
  await db.query(`UPDATE social_profiles SET phone = NULL, phone_verified_at = NULL, sales_visibility = 'profile', is_private = false WHERE id = $1`, [u.id]);
}
await call(seller, 'PATCH', '/social/me', { district: 'Kadıköy', sales_visibility: 'profile', no_listing_messages: false, is_private: false });
await call(buyer, 'PATCH', '/social/me', { district: 'Üsküdar' });
await call(other, 'PATCH', '/social/me', { district: 'Çankaya' });
const img = ['https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=800&q=70'];
const card = { number: '4111 1111 1111 1111', expiry: '12/30', cvc: '123' };

console.log('\nHand delivery');
const l1 = (await call(seller, 'POST', '/social/listings', { title: 'Test ceket', category: 'Giyim', condition: 'Çok iyi', price: 900, image_urls: img, hand_delivery: true })).data;
ok(l1?.hand_delivery === true, 'seller with a neighbourhood can offer hand delivery');
const asBuyer = (await call(buyer, 'GET', `/social/listings/${l1.id}`)).data;
ok(asBuyer.delivery.hand_delivery_possible === true, 'same-city buyer sees hand delivery as possible');
ok(asBuyer.place?.district === 'Kadıköy' && asBuyer.place?.km > 0, 'shows neighbourhood and approximate distance when the name is visible');
const asOther = (await call(other, 'GET', `/social/listings/${l1.id}`)).data;
ok(asOther.delivery.hand_delivery_possible === false, 'buyer in another city cannot choose hand delivery');
const badHand = await call(other, 'POST', '/social/checkout2', { product_ids: [l1.id], delivery: { [l1.id]: 'hand' }, card });
ok(badHand.status === 400, 'checkout rejects hand delivery across cities');
const co = await call(buyer, 'POST', '/social/checkout2', { product_ids: [l1.id], delivery: { [l1.id]: 'hand' }, card });
ok(co.status === 201 && co.data.orders[0].delivery === 'hand', 'buyer pays online for a hand-delivery order');
const order = co.data.orders[0];
ok(/^\d{4}$/.test(order.handover_code || ''), 'buyer sees a 4-digit handover code');
const sellerView = (await call(seller, 'GET', `/social/orders2/${order.id}`)).data;
ok(sellerView.handover_code === null, 'seller never sees the code');
ok((await call(buyer, 'GET', `/social/listings/${l1.id}`)).data.status === 'sold', 'listing is reserved after payment');
const t1 = new Date(Date.now() + 3600_000).toISOString();
const t2 = new Date(Date.now() + 2 * 3600_000).toISOString();
const prop = await call(seller, 'POST', `/social/orders2/${order.id}`, { action: 'propose_meetup', place: 'Kadıköy İskelesi', times: [t1, t2] });
ok(prop.status === 201 && prop.data.meetup.status === 'proposed', 'seller proposes a public place and times');
const tooLate = await call(seller, 'POST', `/social/orders2/${order.id}`, { action: 'propose_meetup', place: 'X', times: [new Date(Date.now() + 5 * 86400_000).toISOString()] });
ok(tooLate.status === 400, 'meet-up must be within 3 days of payment');
const ownAccept = await call(seller, 'POST', `/social/orders2/${order.id}`, { action: 'accept_meetup', time: t1 });
ok(ownAccept.status === 400, 'the proposer cannot accept their own proposal');
const acc = await call(buyer, 'POST', `/social/orders2/${order.id}`, { action: 'accept_meetup', time: t1 });
ok(acc.data?.meetup?.status === 'agreed', 'buyer accepts one of the times');
const cancelSameDay = await call(buyer, 'POST', `/social/orders2/${order.id}`, { action: 'cancel' });
ok(cancelSameDay.status === 400, '“Cancel order” is not offered on the meet-up day');
const wrong = await call(seller, 'POST', `/social/orders2/${order.id}`, { action: 'enter_code', code: '0000' === order.handover_code ? '1111' : '0000' });
ok(wrong.status === 400, 'a wrong code is rejected');
const right = await call(seller, 'POST', `/social/orders2/${order.id}`, { action: 'enter_code', code: order.handover_code });
ok(right.data?.status === 'completed', 'correct code completes the order and pays the seller');
const items = (await call(buyer, 'GET', '/social/items')).data;
ok(items.some((i) => i.title === 'Test ceket' && i.from_order), 'bought item lands in the buyer’s Items');

console.log('\nHand delivery: refunds and no-shows');
const l2 = (await call(seller, 'POST', '/social/listings', { title: 'Test bot', category: 'Ayakkabı', condition: 'İyi', price: 700, image_urls: img, hand_delivery: true })).data;
const o2 = (await call(buyer, 'POST', '/social/checkout2', { product_ids: [l2.id], delivery: { [l2.id]: 'hand' }, card })).data.orders[0];
const early = await call(buyer, 'POST', `/social/orders2/${o2.id}`, { action: 'cancel' });
ok(early.data?.status === 'cancelled' && early.data.refunded, 'buyer cancels before the meet-up day: full refund');
ok((await call(buyer, 'GET', `/social/listings/${l2.id}`)).data.status === 'active', 'listing goes back on sale');
const o3 = (await call(buyer, 'POST', '/social/checkout2', { product_ids: [l2.id], delivery: { [l2.id]: 'hand' }, card })).data.orders[0];
const past = new Date(Date.now() - 3600_000).toISOString();
await db.query(`UPDATE social_orders SET meetup = $2 WHERE id = $1`, [o3.id, JSON.stringify({ place: 'Kadıköy İskelesi', times: [past], proposed_by: 'seller', status: 'agreed', time: past })]);
const sNo = await call(buyer, 'POST', `/social/orders2/${o3.id}`, { action: 'seller_no_show' });
ok(sNo.data?.status === 'cancelled' && sNo.data.cancel_reason === 'seller_no_show', '“Seller didn’t show up” cancels and refunds right away');
const o4 = (await call(buyer, 'POST', '/social/checkout2', { product_ids: [l2.id], delivery: { [l2.id]: 'hand' }, card })).data.orders[0];
await db.query(`UPDATE social_orders SET meetup = $2 WHERE id = $1`, [o4.id, JSON.stringify({ place: 'Kadıköy İskelesi', times: [past], proposed_by: 'seller', status: 'agreed', time: past })]);
const bNo = await call(seller, 'POST', `/social/orders2/${o4.id}`, { action: 'buyer_no_show' });
ok(bNo.data?.status === 'cancelled' && bNo.data.cancel_reason === 'buyer_no_show', '“Buyer didn’t show up” cancels and refunds the buyer');
const o5 = (await call(buyer, 'POST', '/social/checkout2', { product_ids: [l2.id], delivery: { [l2.id]: 'hand' }, card })).data.orders[0];
await db.query(`UPDATE social_orders SET meetup = $2 WHERE id = $1`, [o5.id, JSON.stringify({ place: 'Kadıköy İskelesi', times: [past], proposed_by: 'seller', status: 'agreed', time: past })]);
const wont = await call(buyer, 'POST', `/social/orders2/${o5.id}`, { action: 'wont_take' });
ok(wont.data?.status === 'cancelled' && wont.data.cancel_reason === 'buyer_declined_item', '“I won’t take it” on the meet-up day refunds in full');
const o6 = (await call(buyer, 'POST', '/social/checkout2', { product_ids: [l2.id], delivery: { [l2.id]: 'hand' }, card })).data.orders[0];
await db.query(`UPDATE social_orders SET paid_at = now() - interval '3 days 1 hour' WHERE id = $1`, [o6.id]);
await new Promise((r) => setTimeout(r, 65_000));
const o6after = (await call(buyer, 'GET', `/social/orders2/${o6.id}`)).data;
ok(o6after.status === 'cancelled' && o6after.cancel_reason === 'code_timeout', '3-day rule: no code → cancelled and refunded automatically');
ok((await call(buyer, 'GET', `/social/listings/${l2.id}`)).data.status === 'active', '…and the listing goes back on sale');

console.log('\nPublic questions');
const ask1 = await call(buyer, 'POST', `/social/listings/${l2.id}/questions`, { body: 'Tabanı kaç cm?' });
ok(ask1.status === 201, 'buyer asks a public question');
const blocked = await call(buyer, 'POST', `/social/listings/${l2.id}/questions`, { body: 'Numaram 0532 123 45 67 ara' });
ok(blocked.status === 400, 'phone numbers are blocked in questions');
const iban = await call(buyer, 'POST', `/social/listings/${l2.id}/questions`, { body: 'IBAN TR33 0006 1005 1978 6457 8413 26 gönder' });
ok(iban.status === 400, 'IBANs are blocked in questions');
const otherSees = (await call(other, 'GET', `/social/listings/${l2.id}/questions`)).data;
ok(otherSees.length === 0, 'unanswered questions are hidden from other people');
const askerSees = (await call(buyer, 'GET', `/social/listings/${l2.id}/questions`)).data;
ok(askerSees[0]?.pending && askerSees[0]?.asker.me, 'the asker sees their own pending question');
const tasks = (await call(seller, 'GET', '/social/tasks')).data;
ok(tasks.tasks.some((x) => x.kind === 'questions'), 'seller gets “questions waiting” in pending tasks');
await call(seller, 'POST', `/social/questions/${askerSees[0].id}/answer`, { body: '28 cm.' });
const publicNow = (await call(other, 'GET', `/social/listings/${l2.id}/questions`)).data;
ok(publicNow.length === 1 && publicNow[0].asker.name === 'Bora A.', 'answered questions are public; asker shown as first name + initial');
const notif = (await call(buyer, 'GET', '/social/notifications2')).data;
ok(notif.some((n) => n.type === 'question_answered'), 'asker is notified when answered');

console.log('\nDon’t take messages about my listings');
await call(seller, 'PATCH', '/social/me', { no_listing_messages: true });
const dealBlocked = await call(buyer, 'POST', '/social/inbox/deal', { product_id: l2.id });
ok(dealBlocked.status === 403 && dealBlocked.data?.code === 'seller_no_messages', 'buyers can’t open a listing chat');
ok((await call(buyer, 'GET', `/social/listings/${l2.id}`)).data.hand_delivery === false, 'hand delivery is turned off for that seller');
await call(seller, 'PATCH', '/social/listings/' + l2.id, { allow_offers: true });
const offer = await call(buyer, 'POST', `/social/listings/${l2.id}/offer`, { amount: 600 });
ok(offer.status === 201, 'price offers still work'); if (offer.status !== 201) console.log('    offer response', offer.status, JSON.stringify(offer.data));
const handNew = await call(seller, 'POST', '/social/listings', { title: 'X', category: 'Giyim', condition: 'İyi', price: 100, image_urls: img, hand_delivery: true });
ok(handNew.status === 400, 'new listings can’t enable hand delivery while messages are off');
await call(seller, 'PATCH', '/social/me', { no_listing_messages: false });

console.log('\nHidden seller name');
const hidden = (await call(seller, 'POST', '/social/listings', { title: 'Gizli kazak', category: 'Giyim', condition: 'Çok iyi', price: 500, image_urls: img, show_name: false })).data;
const hv = (await call(buyer, 'GET', `/social/listings/${hidden.id}`)).data;
ok(hv.seller === null && hv.seller_hidden && hv.seller_rating, 'buyer sees “Seller ★ rating”, not the name');
ok(hv.place && hv.place.district === null && hv.place.km != null, 'hidden seller: approximate distance only, no neighbourhood');
const shop = (await call(buyer, 'GET', '/social/shop2?q=Gizli%20kazak')).data;
ok(shop.items.some((x) => x.id === hidden.id), 'hidden listing still appears in shop search');
const sellerUser = (await call(seller, 'GET', '/social/me')).data.username;
const byName = (await call(buyer, 'GET', `/social/shop2?q=${encodeURIComponent(sellerUser)}`)).data;
ok(!byName.items.some((x) => x.id === hidden.id), 'searching the seller’s username doesn’t reveal the hidden listing');
const profItems = (await call(buyer, 'GET', `/social/profiles/${sellerUser}/items`)).data;
ok(!profItems.items.some((x) => x.id === hidden.id), 'hidden listing is not in the profile’s Items tab');
await call(seller, 'PATCH', '/social/me', { sales_visibility: 'none' });
const vNone = (await call(buyer, 'GET', `/social/listings/${l2.id}`)).data;
ok(vNone.seller_hidden === true, '“No one” hides the name on every listing');
await call(seller, 'PATCH', '/social/me', { sales_visibility: 'chosen', sales_viewer_ids: [buyer.id] });
ok((await call(buyer, 'GET', `/social/listings/${l2.id}`)).data.seller_hidden === false, '“People I choose”: chosen buyer sees the name');
ok((await call(other, 'GET', `/social/listings/${l2.id}`)).data.seller_hidden === true, '“People I choose”: others don’t');
await call(seller, 'PATCH', '/social/me', { sales_visibility: 'profile', is_private: true });
ok((await call(other, 'GET', `/social/listings/${l2.id}`)).data.seller_hidden === true, 'private profile: non-followers don’t see the name');
await call(other, 'POST', `/social/follow/${seller.id}`);
await call(seller, 'POST', `/social/follow-requests/${other.id}`, { approve: true });
ok((await call(other, 'GET', `/social/listings/${l2.id}`)).data.seller_hidden === false, 'private profile: approved followers see the name');
await call(seller, 'PATCH', '/social/me', { is_private: false });

console.log('\nMessages: two inboxes and masking');
const deal = (await call(buyer, 'POST', '/social/inbox/deal', { product_id: l2.id })).data;
await call(seller, 'POST', `/social/inbox/${deal.id}`, { body: 'Bana 0532 418 77 90 numarasından ulaş' });
const th = (await call(buyer, 'GET', `/social/inbox/${deal.id}`)).data;
const msg = th.messages.find((m) => !m.mine && m.body?.includes('0532'));
ok(msg && msg.masked && !msg.masked.includes('418'), 'phone numbers are masked in Shopping chats');
const inbox = (await call(buyer, 'GET', '/social/inbox')).data;
ok(inbox.deals.some((x) => x.id === deal.id) && !inbox.chats.some((x) => x.id === deal.id), 'listing chats go to Shopping, not Chats');
const otherUser = (await call(other, 'GET', '/social/me')).data.username;
const chat = (await call(buyer, 'POST', '/social/inbox/chat', { username: otherUser })).data;
await call(buyer, 'POST', `/social/inbox/${chat.id}`, { body: 'Selam!' });
const otherInbox = (await call(other, 'GET', '/social/inbox')).data;
ok(otherInbox.requests.some((x) => x.id === chat.id), 'a message from a stranger lands in message requests');

console.log('\nLearn credits');
const tutorRes = await call(seller, 'POST', '/social/learn/tutor-profile', { category: 'akademik', title: 'Matematik dersleri', topics: ['Matematik'], online: true });
ok(tutorRes.status === 201, 'a user creates a teacher profile');
const meProfile = (await call(seller, 'GET', `/social/profiles/${sellerUser}`)).data;
ok(meProfile && !('tutor' in meProfile), 'the teacher profile is not part of the social profile');
const noPhone = await call(buyer, 'POST', '/social/learn/requests', { tutor_id: seller.id, topic: 'Matematik', level: 'Yeni', mode: 'Online', when_text: 'Hafta sonu' });
ok(noPhone.status === 400 && noPhone.data?.code === 'phone_required', 'free credits need a verified phone');
const send = (await call(buyer, 'POST', '/social/phone/send', { phone: '0533 111 22 33' })).data;
await call(buyer, 'POST', '/social/phone/verify', { code: send.dev_code });
const req1 = await call(buyer, 'POST', '/social/learn/requests', { tutor_id: seller.id, topic: 'Matematik', level: 'Yeni', mode: 'Online', when_text: 'Hafta sonu' });
ok(req1.data?.credit === 'free', 'first message to a new teacher uses a free credit');
let w = (await call(buyer, 'GET', '/social/learn/me')).data.wallet;
ok(w.free_left === 9, '9 of 10 free teachers left');
await call(seller, 'POST', `/social/learn/requests/${req1.data.id}/action`, { action: 'decline' });
w = (await call(buyer, 'GET', '/social/learn/me')).data.wallet;
ok(w.free_left === 10, 'credit comes back when the teacher declines');
// Same phone on another account: the free credits don't reset.
const send2 = (await call(other, 'POST', '/social/phone/send', { phone: '0533 111 22 33' })).data;
await call(other, 'POST', '/social/phone/verify', { code: send2.dev_code });
await db.query(`UPDATE social_phone_claims SET free_used = 10 WHERE user_id = $1`, [buyer.id]);
const w2 = (await call(other, 'GET', '/social/learn/me')).data.wallet;
ok(w2.free_left === 0, 'free credits are tied to the phone number, not the account');
const noCredits = await call(other, 'POST', '/social/learn/requests', { tutor_id: seller.id, topic: 'Matematik', level: 'Yeni', mode: 'Online', when_text: 'Hafta sonu' });
ok(noCredits.data?.code === 'no_credits', 'without credits, a new teacher needs a paid credit');
const bought = (await call(other, 'POST', '/social/learn/credits', { card })).data;
ok(bought.paid_credits === 10, '₺50 buys 10 credits');
const req2 = await call(other, 'POST', '/social/learn/requests', { tutor_id: seller.id, topic: 'Matematik', level: 'Yeni', mode: 'Online', when_text: 'Hafta sonu' });
ok(req2.data?.credit === 'paid', 'a paid credit is used for a new teacher');
await call(seller, 'POST', `/social/learn/requests/${req2.data.id}/action`, { action: 'propose_times', times: [new Date(Date.now() + 86400_000).toISOString()] });
const rq = (await call(other, 'GET', `/social/learn/requests/${req2.data.id}`)).data;
await call(other, 'POST', `/social/learn/requests/${req2.data.id}/action`, { action: 'pick_time', time: rq.proposed_times[0] });
await db.query(`UPDATE social_lesson_requests SET scheduled_at = now() - interval '2 hours' WHERE id = $1`, [req2.data.id]);
const early2 = await call(other, 'POST', `/social/learn/requests/${req2.data.id}/review`, { rating: 5 });
ok(early2.status === 400, 'no review before the lesson is confirmed');
await call(seller, 'POST', `/social/learn/requests/${req2.data.id}/action`, { action: 'answer', answer: 'student_no_show' });
let st = (await call(other, 'GET', `/social/learn/requests/${req2.data.id}`)).data;
ok(st.status === 'pending_objection' && st.objection_until, 'teacher reports a no-show: the student gets 72 hours to object');
await call(other, 'POST', `/social/learn/requests/${req2.data.id}/action`, { action: 'answer', answer: 'yes' });
st = (await call(other, 'GET', `/social/learn/requests/${req2.data.id}`)).data;
ok(st.status === 'disputed', 'the student objects: support reviews it');
const req3 = (await call(other, 'POST', '/social/learn/requests', { tutor_id: seller.id, topic: 'Matematik', level: 'Orta', mode: 'Online', when_text: 'Esnek' })).data;
ok(req3.credit === undefined || req3.credit === 'contacted' || req3.credit === null, 'later requests to the same teacher are free');
await call(seller, 'POST', `/social/learn/requests/${req3.id}/action`, { action: 'propose_times', times: [new Date(Date.now() + 86400_000).toISOString()] });
const rq3 = (await call(other, 'GET', `/social/learn/requests/${req3.id}`)).data;
await call(other, 'POST', `/social/learn/requests/${req3.id}/action`, { action: 'pick_time', time: rq3.proposed_times[0] });
await db.query(`UPDATE social_lesson_requests SET scheduled_at = now() - interval '2 hours' WHERE id = $1`, [req3.id]);
await call(other, 'POST', `/social/learn/requests/${req3.id}/action`, { action: 'answer', answer: 'yes' });
const rev = await call(other, 'POST', `/social/learn/requests/${req3.id}/review`, { rating: 5, body: 'Çok iyi' });
ok(rev.data?.status === 'held' && rev.data?.my_review === 5, 'after “Yes, it did” the student can review');

console.log('\nSwap');
const mine = (await call(buyer, 'POST', '/social/listings', { title: 'Takaslık sneaker', category: 'Ayakkabı', condition: 'Çok iyi', price: 800, image_urls: img })).data;
await call(buyer, 'POST', '/social/swap/list', { product_id: mine.id, swap_value: 800, wants: { any: true } });
const theirs = (await call(seller, 'POST', '/social/listings', { title: 'Takaslık çanta', category: 'Çanta', condition: 'İyi', price: 900, image_urls: img })).data;
await call(seller, 'POST', '/social/swap/list', { product_id: theirs.id, swap_value: 900, wants: { any: false, categories: ['Giyim'] } });
const misfit = await call(buyer, 'POST', '/social/swap/offers', { listing_id: theirs.id, offered_ids: [mine.id] });
ok(misfit.status === 400, 'an item that doesn’t match the owner’s rules can’t be offered');
await call(seller, 'POST', '/social/swap/list', { product_id: theirs.id, swap_value: 900, wants: { any: false, categories: ['Ayakkabı'] } });
const off = await call(buyer, 'POST', '/social/swap/offers', { listing_id: theirs.id, offered_ids: [mine.id], cash_diff: 100 });
ok(off.status === 201 && off.data.status === 'pending', 'matching offer is sent');
const accepted = await call(seller, 'POST', `/social/swap/offers/${off.data.id}`, { action: 'accept', item_id: mine.id });
ok(accepted.data?.status === 'accepted', 'owner accepts');
for (const [u, a] of [
  [seller, 'get_code'],
  [seller, 'shipped'],
  [buyer, 'get_code'],
  [buyer, 'shipped'],
  [seller, 'received'],
  [buyer, 'received'],
])
  await call(u, 'POST', `/social/swap/offers/${off.data.id}`, { action: a });
const done = (await call(buyer, 'GET', `/social/swap/offers/${off.data.id}`)).data;
ok(done.status === 'completed', 'both sides ship and confirm: swap completed');

console.log(`\n${passed} passed, ${failed} failed`);
await db.end();
process.exit(failed ? 1 : 0);

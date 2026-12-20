# Remaining features and missing backend

Last updated: 23 October 2026

This list covers what is **not built yet**: features whose screens exist but whose backend is missing or fake, and the new features the client confirmed from the social templates (`alihtml templates/socialsection/gedikpascha-social-v47`).

Status key: **No backend** = the screens exist but the server returns empty data or a fake "ok". **Not built** = no screens and no backend.

---

## 1. Payments (PayTR) — Built, waiting for PayTR account

Code is done (`backend/src/payments/`). It runs in demo mode until the PayTR keys are added. See `docs/paytr-setup.md`.

- [x] PayTR iFrame checkout for wholesale, retail, social, ad campaigns and Learn credits
- [x] PayTR callback (signature checked, idempotent) marks orders paid
- [x] Seller payouts: splits per brand, commission, 14-day hold, admin hold/release/approve
- [x] Refunds: buyer requests, admin approval, partial/full refunds through PayTR
- [x] Social cancellations (cancel, no-show, 3-day rule) refund through PayTR
- [ ] PayTR merchant account + keys, and callback URL set in the PayTR panel
- [ ] Automatic seller transfers: needs PayTR marketplace activation (until then payouts are approved in admin and sent by bank transfer)
- [ ] Wholesale/retail order totals are still sent by the browser; recalculate them on the server before going live

## 2. Delivery / shipping — Not built

- [ ] Cargo company integration (Yurtiçi, Aras, MNG, PTT…): create shipment, shipping label, tracking number.
- [ ] Automatic tracking status updates instead of sellers changing the status by hand.
- [ ] Shipping fee calculation at checkout.

## 3. Social section backend — No backend

Only the read pages have a backend (feed, explore, reels, live list, search, taxonomy). Every other social request falls into the placeholder route in `backend/src/social/social.controller.ts`, so nothing is saved:

- [ ] Create posts, stories (statuses) and reels; media upload
- [ ] Likes, comments, saves, shares, follows
- [ ] Profiles: view, edit, followers/following lists
- [ ] Messages (threads, direct messages)
- [ ] Notifications
- [ ] Social products / closet: add, edit, list, import from retail and wholesale
- [ ] Social cart, orders and checkout
- [ ] Saved searches
- [ ] Live stream details and live chat
- [ ] Social exchange (swap): listings, offers, transactions, shipping, delivery confirmation, disputes

## 4. Retail exchange backend — No backend

All screens exist (`app/retail/dashboard/exchanges/*`, `app/retail/swap`). Every `retail/exchanges/*` request returns empty data from `backend/src/stubs/stubs.controller.ts`.

- [ ] Exchange marketplace (exchangeable products)
- [ ] Create offer (specific products or "all my products" with a minimum value)
- [ ] Approve (with item picking) / reject / cancel
- [ ] Delivery status updates with tracking numbers
- [ ] Exchange addresses

## 5. New social features confirmed by the client — Not built

### 5.1 Learn (find a teacher)

The platform only helps people find a teacher. The lesson can be online or face to face, as the student and teacher choose. The platform does not take part in the lesson or its payment.

1. **First 10 teachers are free.** A student can message their first 10 different teachers for free. After that, 50 TL buys credits for 10 more new teachers (5 TL per teacher).
2. **When a credit is used.** Only when messaging a new teacher for the first time. Later messages with the same teacher are free and unlimited. Credits never expire.
3. **Credit refund.** If the teacher doesn't reply within 48 hours, or declines the request, the credit is given back.
4. **Phone verification.** The 10 free credits are tied to a verified phone number (so people can't open a new account to get them again). Teachers never see the number.
5. **Lesson fee.** The 50 TL only buys messaging credits. The student and the teacher agree on the lesson fee themselves; the platform doesn't handle that payment (no payment, refund or guarantee).
6. **After the lesson, both sides confirm.** When the lesson time has passed, the student is asked "Did the lesson happen?" with "Yes, it did" or "Teacher didn't show". The teacher gets "Lesson held" and "Student didn't show".
7. **If the student doesn't answer.** With no answer within 72 hours after the lesson ends, the lesson counts as held.
8. **No-show reports.** If the teacher reports "Student didn't show", the student has 72 hours to object. If the student reports "Teacher didn't show", the teacher is asked. If they disagree, the support team reviews it. A no-show report affects the reliability rate of the person who didn't show.
9. **Reviews.** The student can leave a review only after the lesson is confirmed as held.
10. **Teacher profile.** It doesn't appear on the person's social profile, only in Learn. The teacher can pause it.
11. **Search.** Suggestions while typing ("mat" → "Matematik"), a "Near me" filter and a "Nearest" sort.

Missing pieces: Learn page, teacher profiles, lesson requests page, credit wallet + 50 TL credit purchase (PayTR), SMS phone verification, 48 h / 72 h timers (scheduled jobs), support review queue for disputed no-shows.

### 5.2 Hand delivery (meet in person)

1. **Who can use it.** Only when buyer and seller are in the same city. Hand delivery is free.
2. **Payment.** The buyer pays through the site and the site holds the money. No cash at the meet-up.
3. **Setting up the meet-up.** Either side proposes a place and up to 3 time options; the other side accepts one. The place should be a busy public spot (e.g. "Üsküdar Marmaray exit"), not a home address. Both sides get a reminder 24 hours before.
4. **Handover code.** Only the buyer sees the 4-digit code (in My orders). The seller never sees it. The buyer checks the item and, if happy, tells the seller the code; when the seller enters it, the payment goes to the seller.
5. **3-day rule.** If no code is entered within 3 days of payment, the order is cancelled automatically, the buyer gets a full refund and the listing goes back on sale.
6. **Cancelling before the meet-up day.** The buyer can cancel with "Cancel order" and gets a full refund.
7. **On the meet-up day.** If the buyer doesn't like the item, they tap "I won't take it": full refund, and the listing goes back on sale.
8. **If the buyer doesn't come.** After the meet-up time, the seller can cancel with "Buyer didn't show up": full refund to the buyer, listing back on sale.
9. **If the seller doesn't come.** After the meet-up time, the buyer gets "Seller didn't show up": the order is cancelled and the buyer is refunded in full right away.
10. **Sellers who don't take messages** (see 5.3) can't offer hand delivery.
11. **Location.** If the seller shows their name, the listing shows the neighbourhood and an approximate distance. If the seller hides their name, it shows only an approximate distance (e.g. "~3 km"). The exact address is never shown.

Missing pieces: neighbourhood-level location on profiles and listings, distance calculation, meet-up proposals, handover code, refunds through PayTR, timers for the 3-day rule and 24 h reminder.

### 5.3 Public questions on product pages

- Q&A section under the product description. Everyone sees answered questions; an unanswered question is visible only to the person who asked and the seller.
- The asker is shown as "Ece Y." (first name + initial). The seller is shown by username, or "Seller" if their name is hidden.
- Phone numbers, IBANs, emails and off-site payment requests are blocked in questions and answers.
- The seller gets "N questions waiting for an answer" in their pending tasks; the asker is notified when answered.
- Seller setting "Don't take messages about my listings": buyers can't message about listings, only ask in Q&A. Offers, swap offers and post-purchase chats stay open. Hand delivery is turned off for that seller.

### 5.4 Hide seller name on listings

1. **Search.** Listings where the seller's name is hidden stay in the shop and in search like any other listing. They are hidden in only two places: on the seller's profile, and in searches for the seller's name or username.
2. **"Who can see my sales"** (Settings › Privacy) decides who sees the seller's name on their listings: "People who can see my profile" (everyone if the profile is public; only approved followers if it's private), "People I choose", or "No one".
3. **"Items" tab on the profile** follows the same rule: if the viewer can't see the seller's name on a listing, that listing doesn't appear in the tab.
4. **Location.** No neighbourhood, only an approximate distance (e.g. "~3 km").

### 5.5 Messages: two inboxes

- **Chats** (personal, linked to a person) and **Shopping** (one chat per listing, order or swap).
- A chat started from a listing, swap offer or order goes to Shopping; one started from a profile goes to Chats.
- Phone numbers, IBANs and emails are masked in Shopping chats and in messages from strangers ("0••• ••• •• 90 · Show"), with a one-line warning when revealed.
- Off-site payment requests show a short warning with "Report".

### 5.6 Other template features not yet in the site

- [ ] Account hub ("My account") with **Pending tasks** (ship an item, pick a meet-up time, answer questions, swap offers waiting) plus My orders, My sales, Earnings, Favourites, Saved searches
- [ ] "Items" (Eşyam) — everything a user owns: on sale, in swap, in a swap process, kept, sold; add by photo only
- [ ] Bundle discount (2 items 10%, 3+ items 15%), seller coupons
- [ ] Vacation mode
- [ ] "Notify me when it's for sale" on items that aren't for sale
- [ ] Guarantee page and Help centre
- [ ] KVKK: cookie bar, privacy notice, "Download my data", "Delete my account"
- [ ] Country rule: selling and swapping only for people living in Türkiye

## 6. Turkey-specific items to confirm with the client

- [ ] E-invoice (e-Fatura / e-Arşiv) for online sales
- [ ] SMS provider for phone verification (e.g. Netgsm, İleti Merkezi)
- [ ] KVKK texts reviewed by a lawyer

## 7. Already working (for reference)

- Login, signup, email verification, password reset, Google/Facebook login
- Wholesale and retail products, brands, carts, orders, favourites, reviews
- Seller dashboards, seller messages and notifications, redeem codes, bulk import
- Advertising campaigns (except real payment)
- Admin pages

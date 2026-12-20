import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash, randomInt } from 'crypto';
import { DbService } from '../db/db.service';
import { rewriteUrl } from '../common/images';
import { createProfileRow } from './social.schema';
import { distanceBetween, fold, locationOf, LOCATIONS } from './social.util';

/** Turkish ID number (TC kimlik no) checksum. */
export function validTckn(v: string) {
  if (!/^[1-9]\d{10}$/.test(v)) return false;
  const d = v.split('').map(Number);
  const odd = d[0] + d[2] + d[4] + d[6] + d[8];
  const even = d[1] + d[3] + d[5] + d[7];
  if ((((odd * 7 - even) % 10) + 10) % 10 !== d[9]) return false;
  return d.slice(0, 10).reduce((a, b) => a + b, 0) % 10 === d[10];
}

/** Turkish IBAN: TR + 24 digits, ISO 7064 mod-97 check. */
export function validTrIban(v: string) {
  if (!/^TR\d{24}$/.test(v)) return false;
  const rearranged = v.slice(4) + v.slice(0, 4);
  const digits = rearranged.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let rem = 0;
  for (const ch of digits) rem = (rem * 10 + Number(ch)) % 97;
  return rem === 1;
}

/** Notification switches in Settings › Notifications (missing keys mean the default). */
export const DEFAULT_NOTIF_PREFS = {
  swap_offers: true,
  price_drops: true,
  lives: true,
  marketing_email: false,
  shopping_messages: true,
  personal_messages: true,
};

export type Profile = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  label: string | null;
  city: string | null;
  district: string | null;
  is_private: boolean;
  is_verified: boolean;
  is_personal: boolean;
  sales_visibility: 'profile' | 'chosen' | 'none';
  no_listing_messages: boolean;
  vacation_until: string | null;
  notif_prefs?: Record<string, boolean> | null;
  message_policy?: string | null;
  country?: string | null;
  seller_legal_name?: string | null;
  seller_tckn?: string | null;
  seller_iban?: string | null;
  phone: string | null;
  phone_verified_at: string | null;
  reply_minutes: number | null;
  rating_avg: number;
  rating_count: number;
  sales_count: number;
  followers_seed: number;
  created_at: string;
};

export function publicPerson(p?: Profile | null) {
  if (!p) return null;
  return {
    id: p.id,
    username: p.username,
    display_name: p.display_name || p.username,
    avatar_url: rewriteUrl(p.avatar_url),
    is_verified: p.is_verified === true,
    district: p.district,
    city: p.city,
  };
}

@Injectable()
export class PeopleService {
  constructor(private db: DbService) {}

  /* ---------------- Profiles ---------------- */

  async ensure(userId: string): Promise<Profile> {
    const found = await this.db.query<Profile>(`SELECT * FROM social_profiles WHERE id = $1`, [userId]);
    if (found.rows[0]) return found.rows[0];
    const acc = await this.db.query(
      `SELECT id, full_name, email FROM local_accounts WHERE id = $1
       UNION ALL SELECT id, full_name, email FROM users WHERE id = $1 LIMIT 1`,
      [userId],
    );
    if (!acc.rows[0]) throw new NotFoundException('Account not found');
    return createProfileRow(this.db, acc.rows[0]);
  }

  /** Name and email PayTR needs for a payment. */
  async paymentContact(userId: string) {
    const p = await this.ensure(userId);
    const acc = await this.db.query(
      `SELECT full_name, email FROM local_accounts WHERE id = $1
       UNION ALL SELECT full_name, email FROM users WHERE id = $1 LIMIT 1`,
      [userId],
    );
    return { name: p.display_name || acc.rows[0]?.full_name || '', email: acc.rows[0]?.email || '' };
  }

  async byIds(ids: (string | null | undefined)[]) {
    const unique = [...new Set(ids.filter(Boolean))] as string[];
    if (!unique.length) return new Map<string, Profile>();
    const rows = await this.db.query<Profile>(`SELECT * FROM social_profiles WHERE id = ANY($1::uuid[])`, [unique]);
    return new Map(rows.rows.map((r) => [r.id, r]));
  }

  async byUsername(username: string) {
    const row = await this.db.query<Profile>(`SELECT * FROM social_profiles WHERE lower(username) = lower($1)`, [username]);
    if (!row.rows[0]) throw new NotFoundException('Profile not found');
    return row.rows[0];
  }

  async followState(viewerId: string | null, targetId: string): Promise<'none' | 'pending' | 'approved' | 'self'> {
    if (!viewerId) return 'none';
    if (viewerId === targetId) return 'self';
    const r = await this.db.query(`SELECT status FROM social_follows WHERE follower_id = $1 AND following_id = $2`, [
      viewerId,
      targetId,
    ]);
    return (r.rows[0]?.status as 'pending' | 'approved') || 'none';
  }

  async followingIds(viewerId: string | null) {
    if (!viewerId) return new Set<string>();
    const r = await this.db.query(`SELECT following_id FROM social_follows WHERE follower_id = $1 AND status = 'approved'`, [
      viewerId,
    ]);
    return new Set<string>(r.rows.map((x) => x.following_id));
  }

  async canSeeProfileContent(viewerId: string | null, target: Profile) {
    if (!target.is_private) return true;
    const state = await this.followState(viewerId, target.id);
    return state === 'self' || state === 'approved';
  }

  /**
   * Who sees the seller's name on a listing. The listing toggle can hide it
   * outright; otherwise the account-level "Who can see my sales" decides.
   */
  async sellerNameVisible(viewerId: string | null, seller: Profile, listingShowName: boolean) {
    if (viewerId && viewerId === seller.id) return true;
    if (!listingShowName) return false;
    if (seller.sales_visibility === 'none') return false;
    if (seller.sales_visibility === 'chosen') {
      if (!viewerId) return false;
      const r = await this.db.query(`SELECT 1 FROM social_sales_viewers WHERE owner_id = $1 AND viewer_id = $2`, [
        seller.id,
        viewerId,
      ]);
      return Boolean(r.rows[0]);
    }
    return this.canSeeProfileContent(viewerId, seller);
  }

  /** Batch version for lists: returns a set of seller ids whose name the viewer may see. */
  async visibleSellerSet(viewerId: string | null, sellers: Profile[]) {
    const out = new Set<string>();
    if (!sellers.length) return out;
    const ids = sellers.map((s) => s.id);
    const [follows, chosen] = await Promise.all([
      viewerId
        ? this.db.query(`SELECT following_id FROM social_follows WHERE follower_id = $1 AND status = 'approved' AND following_id = ANY($2::uuid[])`, [viewerId, ids])
        : Promise.resolve({ rows: [] as any[] }),
      viewerId
        ? this.db.query(`SELECT owner_id FROM social_sales_viewers WHERE viewer_id = $1 AND owner_id = ANY($2::uuid[])`, [viewerId, ids])
        : Promise.resolve({ rows: [] as any[] }),
    ]);
    const followSet = new Set(follows.rows.map((r: any) => r.following_id));
    const chosenSet = new Set(chosen.rows.map((r: any) => r.owner_id));
    for (const s of sellers) {
      if (viewerId === s.id) out.add(s.id);
      else if (s.sales_visibility === 'none') continue;
      else if (s.sales_visibility === 'chosen') {
        if (chosenSet.has(s.id)) out.add(s.id);
      } else if (!s.is_private || followSet.has(s.id)) out.add(s.id);
    }
    return out;
  }

  async counts(userId: string) {
    const r = await this.db.query(
      `SELECT
        (SELECT count(*) FROM social_posts WHERE user_id = $1 AND status IN ('published','active'))::int AS posts,
        (SELECT count(*) FROM social_follows WHERE following_id = $1 AND status = 'approved')::int AS followers,
        (SELECT count(*) FROM social_follows WHERE follower_id = $1 AND status = 'approved')::int AS following`,
      [userId],
    );
    return r.rows[0] as { posts: number; followers: number; following: number };
  }

  async profilePage(username: string, viewerId: string | null) {
    const p = await this.byUsername(username);
    const [counts, state, canSee] = await Promise.all([
      this.counts(p.id),
      this.followState(viewerId, p.id),
      this.canSeeProfileContent(viewerId, p),
    ]);
    let mutual: any[] = [];
    if (viewerId && viewerId !== p.id) {
      const m = await this.db.query(
        `SELECT f2.follower_id FROM social_follows f1
           JOIN social_follows f2 ON f2.follower_id = f1.following_id AND f2.following_id = $2 AND f2.status = 'approved'
          WHERE f1.follower_id = $1 AND f1.status = 'approved' LIMIT 3`,
        [viewerId, p.id],
      );
      const map = await this.byIds(m.rows.map((r) => r.follower_id));
      mutual = [...map.values()].map(publicPerson);
    }
    const followsYou = viewerId
      ? Boolean(
          (
            await this.db.query(`SELECT 1 FROM social_follows WHERE follower_id = $1 AND following_id = $2 AND status='approved'`, [
              p.id,
              viewerId,
            ])
          ).rows[0],
        )
      : false;
    return {
      ...publicPerson(p),
      bio: p.bio,
      label: p.label,
      is_private: p.is_private,
      is_personal: p.is_personal,
      rating_avg: Number(p.rating_avg || 0),
      rating_count: p.rating_count || 0,
      sales_count: p.sales_count || 0,
      reply_minutes: p.reply_minutes,
      joined: p.created_at,
      posts_count: counts.posts,
      followers_count: counts.followers + (p.followers_seed || 0),
      following_count: counts.following,
      follow_state: state,
      follows_you: followsYou,
      can_see_content: canSee,
      mutual_followers: mutual,
      is_me: state === 'self',
      on_vacation: Boolean(p.vacation_until && new Date(p.vacation_until) >= new Date(new Date().toDateString())),
    };
  }

  async me(userId: string) {
    const p = await this.ensure(userId);
    const counts = await this.counts(userId);
    const chosen = await this.db.query(`SELECT viewer_id FROM social_sales_viewers WHERE owner_id = $1`, [userId]);
    const chosenMap = await this.byIds(chosen.rows.map((r) => r.viewer_id));
    return {
      ...publicPerson(p),
      bio: p.bio,
      label: p.label,
      is_private: p.is_private,
      is_personal: p.is_personal,
      sales_visibility: p.sales_visibility,
      sales_viewers: [...chosenMap.values()].map(publicPerson),
      no_listing_messages: p.no_listing_messages,
      vacation_until: p.vacation_until,
      notif_prefs: { ...DEFAULT_NOTIF_PREFS, ...(p.notif_prefs && typeof p.notif_prefs === 'object' ? p.notif_prefs : {}) },
      message_policy: p.message_policy || 'requests',
      country: p.country || 'TR',
      // Never send the full ID number or IBAN back to the browser.
      seller_info: {
        legal_name: p.seller_legal_name || null,
        tckn_masked: p.seller_tckn ? `${p.seller_tckn.slice(0, 2)}••••••${p.seller_tckn.slice(-3)}` : null,
        iban_masked: p.seller_iban ? `TR•• •••• •••• •••• •••• ••${p.seller_iban.slice(-4, -2)} ${p.seller_iban.slice(-2)}` : null,
        complete: Boolean(p.seller_legal_name && p.seller_tckn && p.seller_iban),
      },
      phone_verified: Boolean(p.phone_verified_at),
      phone_masked: p.phone ? `+90 ••• ••• ${p.phone.slice(-4, -2)} ${p.phone.slice(-2)}` : null,
      rating_avg: Number(p.rating_avg || 0),
      rating_count: p.rating_count || 0,
      sales_count: p.sales_count || 0,
      posts_count: counts.posts,
      followers_count: counts.followers + (p.followers_seed || 0),
      following_count: counts.following,
    };
  }

  async updateMe(userId: string, body: any) {
    await this.ensure(userId);
    const sets: string[] = [];
    const params: unknown[] = [userId];
    const put = (col: string, val: unknown) => {
      params.push(val);
      sets.push(`${col} = $${params.length}`);
    };
    if (typeof body.display_name === 'string') put('display_name', body.display_name.trim().slice(0, 60));
    if (typeof body.bio === 'string') put('bio', body.bio.trim().slice(0, 300));
    if (typeof body.avatar_url === 'string') put('avatar_url', body.avatar_url);
    if (typeof body.username === 'string') {
      const u = body.username.trim().toLowerCase();
      if (!/^[a-z0-9._]{3,24}$/.test(u)) throw new BadRequestException('Username: 3–24 letters, numbers, dots or underscores.');
      const taken = await this.db.query(`SELECT 1 FROM social_profiles WHERE lower(username) = $1 AND id <> $2`, [u, userId]);
      if (taken.rows[0]) throw new BadRequestException('That username is taken.');
      put('username', u);
    }
    if (typeof body.district === 'string') {
      const loc = locationOf(body.district);
      if (!loc) throw new BadRequestException('Unknown neighbourhood.');
      put('district', loc.district);
      put('city', loc.city);
      put('lat', loc.lat);
      put('lng', loc.lng);
    }
    if (typeof body.is_private === 'boolean') put('is_private', body.is_private);
    if (typeof body.is_personal === 'boolean') put('is_personal', body.is_personal);
    if (['profile', 'chosen', 'none'].includes(body.sales_visibility)) put('sales_visibility', body.sales_visibility);
    if (typeof body.vacation_until === 'string' || body.vacation_until === null) put('vacation_until', body.vacation_until || null);
    if (body.notif_prefs && typeof body.notif_prefs === 'object') {
      // Only known switches, only booleans.
      const prefs: Record<string, boolean> = {};
      for (const k of Object.keys(DEFAULT_NOTIF_PREFS)) if (typeof body.notif_prefs[k] === 'boolean') prefs[k] = body.notif_prefs[k];
      const cur = await this.db.query(`SELECT notif_prefs FROM social_profiles WHERE id = $1`, [userId]);
      put('notif_prefs', JSON.stringify({ ...(cur.rows[0]?.notif_prefs || {}), ...prefs }));
    }
    if (['requests', 'following', 'none'].includes(body.message_policy)) put('message_policy', body.message_policy);
    if (typeof body.country === 'string' && /^[A-Z]{2}$/.test(body.country)) put('country', body.country);
    if (body.seller_info && typeof body.seller_info === 'object') {
      const s = body.seller_info;
      if (typeof s.legal_name === 'string') {
        const name = s.legal_name.trim().replace(/\s+/g, ' ').slice(0, 80);
        if (name.split(' ').length < 2) throw new BadRequestException('Enter your first and last name as on your ID.');
        put('seller_legal_name', name);
      }
      if (typeof s.tckn === 'string' && s.tckn.trim()) {
        const tckn = s.tckn.replace(/\D/g, '');
        if (!validTckn(tckn)) throw new BadRequestException('That ID number isn’t valid.');
        put('seller_tckn', tckn);
      }
      if (typeof s.iban === 'string' && s.iban.trim()) {
        const iban = s.iban.toUpperCase().replace(/[\s-]/g, '');
        if (!validTrIban(iban)) throw new BadRequestException('That IBAN isn’t valid. It should start with TR and have 26 characters.');
        put('seller_iban', iban);
      }
    }
    if (typeof body.no_listing_messages === 'boolean') {
      put('no_listing_messages', body.no_listing_messages);
      // Sellers who don't take messages can't offer hand delivery.
      if (body.no_listing_messages) {
        await this.db.query(`UPDATE social_products SET hand_delivery = false WHERE seller_id = $1`, [userId]);
      }
    }
    if (sets.length) {
      await this.db.query(`UPDATE social_profiles SET ${sets.join(', ')}, updated_at = now() WHERE id = $1`, params);
    }
    if (Array.isArray(body.sales_viewer_ids)) {
      await this.db.query(`DELETE FROM social_sales_viewers WHERE owner_id = $1`, [userId]);
      for (const id of body.sales_viewer_ids.slice(0, 200)) {
        await this.db.query(`INSERT INTO social_sales_viewers (owner_id, viewer_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [
          userId,
          id,
        ]);
      }
    }
    return this.me(userId);
  }

  async handDeliveryListingCount(userId: string) {
    const r = await this.db.query(
      `SELECT count(*)::int AS n FROM social_products WHERE seller_id = $1 AND hand_delivery = true AND status = 'active'`,
      [userId],
    );
    return r.rows[0].n as number;
  }

  /* ---------------- Follows ---------------- */

  async follow(userId: string, targetId: string) {
    if (userId === targetId) throw new BadRequestException('You cannot follow yourself.');
    await this.ensure(userId);
    const target = await this.ensure(targetId);
    const status = target.is_private ? 'pending' : 'approved';
    await this.db.query(
      `INSERT INTO social_follows (follower_id, following_id, status, created_at) VALUES ($1, $2, $3, now())
       ON CONFLICT (follower_id, following_id) DO NOTHING`,
      [userId, targetId, status],
    );
    await this.notify(targetId, status === 'pending' ? 'follow_request' : 'follow', userId, 'profile', userId);
    return { state: status };
  }

  async unfollow(userId: string, targetId: string) {
    await this.db.query(`DELETE FROM social_follows WHERE follower_id = $1 AND following_id = $2`, [userId, targetId]);
    return { state: 'none' };
  }

  async followRequests(userId: string) {
    const r = await this.db.query(
      `SELECT follower_id, created_at FROM social_follows WHERE following_id = $1 AND status = 'pending' ORDER BY created_at DESC`,
      [userId],
    );
    const map = await this.byIds(r.rows.map((x) => x.follower_id));
    return r.rows.map((x) => ({ ...publicPerson(map.get(x.follower_id)), requested_at: x.created_at }));
  }

  async answerFollowRequest(userId: string, followerId: string, approve: boolean) {
    if (approve) {
      await this.db.query(`UPDATE social_follows SET status = 'approved' WHERE follower_id = $1 AND following_id = $2`, [
        followerId,
        userId,
      ]);
      await this.notify(followerId, 'follow_approved', userId, 'profile', userId);
    } else {
      await this.db.query(`DELETE FROM social_follows WHERE follower_id = $1 AND following_id = $2 AND status = 'pending'`, [
        followerId,
        userId,
      ]);
    }
    return { ok: true };
  }

  async followList(username: string, kind: 'followers' | 'following', viewerId: string | null) {
    const p = await this.byUsername(username);
    if (!(await this.canSeeProfileContent(viewerId, p))) throw new ForbiddenException('This profile is private.');
    const col = kind === 'followers' ? 'follower_id' : 'following_id';
    const where = kind === 'followers' ? 'following_id' : 'follower_id';
    const r = await this.db.query(
      `SELECT ${col} AS id FROM social_follows WHERE ${where} = $1 AND status = 'approved' ORDER BY created_at DESC LIMIT 300`,
      [p.id],
    );
    const map = await this.byIds(r.rows.map((x) => x.id));
    const mine = await this.followingIds(viewerId);
    return r.rows
      .map((x) => map.get(x.id))
      .filter(Boolean)
      .map((x) => ({ ...publicPerson(x), is_following: mine.has(x!.id), is_me: x!.id === viewerId }));
  }

  async suggestions(viewerId: string | null, limit = 6) {
    const mine = await this.followingIds(viewerId);
    const r = await this.db.query<Profile>(
      `SELECT p.* FROM social_profiles p
        WHERE ($1::uuid IS NULL OR p.id <> $1)
          AND (EXISTS (SELECT 1 FROM social_posts x WHERE x.user_id = p.id AND x.status IN ('published','active'))
               OR EXISTS (SELECT 1 FROM social_products x WHERE x.seller_id = p.id AND x.status = 'active'))
        ORDER BY p.followers_seed DESC, p.is_verified DESC, p.created_at DESC LIMIT 40`,
      [viewerId],
    );
    const followsMe = viewerId
      ? new Set(
          (await this.db.query(`SELECT follower_id FROM social_follows WHERE following_id = $1 AND status='approved'`, [viewerId])).rows.map(
            (x) => x.follower_id,
          ),
        )
      : new Set<string>();
    return r.rows
      .filter((p) => !mine.has(p.id))
      .slice(0, limit)
      .map((p) => ({ ...publicPerson(p), follows_you: followsMe.has(p.id) }));
  }

  async searchPeople(q: string, viewerId: string | null, limit = 20) {
    const term = fold(q.trim().replace(/^@/, ''));
    if (!term) return [];
    const r = await this.db.query<Profile>(`SELECT * FROM social_profiles ORDER BY followers_seed DESC LIMIT 500`);
    const mine = await this.followingIds(viewerId);
    return r.rows
      .filter((p) => fold(p.username).includes(term) || fold(p.display_name || '').includes(term))
      .slice(0, limit)
      .map((p) => ({ ...publicPerson(p), is_following: mine.has(p.id), bio: p.bio }));
  }

  /* ---------------- Location ---------------- */

  locations() {
    return Object.entries(LOCATIONS).map(([district, v]) => ({ district, city: v[2], side: v[3] ?? null }));
  }

  /**
   * How a listing's place is shown to a viewer. Hidden sellers only show an
   * approximate distance; the exact address is never stored or shown.
   */
  placeLabel(viewerDistrict: string | null | undefined, sellerDistrict: string | null | undefined, nameVisible: boolean) {
    const loc = locationOf(sellerDistrict);
    if (!loc) return null;
    const d = distanceBetween(viewerDistrict, sellerDistrict);
    if (!d) return { district: nameVisible ? loc.district : null, city: loc.city, km: null, other_side: false, same_city: false };
    if (!d.sameCity) return { district: null, city: loc.city, km: null, other_side: false, same_city: false };
    return { district: nameVisible ? loc.district : null, city: loc.city, km: d.km, other_side: d.otherSide, same_city: true };
  }

  /* ---------------- Phone verification ---------------- */

  private phoneHash(phone: string) {
    return createHash('sha256').update(`gp-phone:${phone}`).digest('hex');
  }

  normalizePhone(raw: string) {
    const digits = String(raw || '').replace(/\D/g, '');
    const local = digits.startsWith('90') ? digits.slice(2) : digits.startsWith('0') ? digits.slice(1) : digits;
    if (!/^5\d{9}$/.test(local)) throw new BadRequestException('Enter a Turkish mobile number (5xx xxx xx xx).');
    return `+90${local}`;
  }

  async requestPhoneCode(userId: string, rawPhone: string) {
    const phone = this.normalizePhone(rawPhone);
    const code = String(randomInt(100000, 1000000));
    await this.db.query(`DELETE FROM social_phone_otps WHERE user_id = $1`, [userId]);
    await this.db.query(
      `INSERT INTO social_phone_otps (user_id, phone, code_hash, expires_at) VALUES ($1, $2, $3, now() + interval '10 minutes')`,
      [userId, phone, this.phoneHash(`${phone}:${code}`)],
    );
    // No SMS provider is configured yet. In development the code is returned
    // so the flow can be tested; in production plug an SMS gateway in here.
    const smsConfigured = Boolean(process.env.SMS_PROVIDER);
    if (!smsConfigured) console.log(`[social] phone code for ${phone}: ${code}`);
    return { sent: true, dev_code: smsConfigured || process.env.NODE_ENV === 'production' ? undefined : code };
  }

  async confirmPhoneCode(userId: string, code: string) {
    const r = await this.db.query(
      `SELECT * FROM social_phone_otps WHERE user_id = $1 AND expires_at > now() ORDER BY created_at DESC LIMIT 1`,
      [userId],
    );
    const row = r.rows[0];
    if (!row) throw new BadRequestException('The code expired. Send a new one.');
    if (row.attempts >= 5) throw new BadRequestException('Too many attempts. Send a new code.');
    if (row.code_hash !== this.phoneHash(`${row.phone}:${String(code).trim()}`)) {
      await this.db.query(`UPDATE social_phone_otps SET attempts = attempts + 1 WHERE id = $1`, [row.id]);
      throw new BadRequestException('Wrong code.');
    }
    const hash = this.phoneHash(row.phone);
    // The free Learn credits belong to the phone number, not the account.
    await this.db.query(
      `INSERT INTO social_phone_claims (phone_hash, user_id) VALUES ($1, $2) ON CONFLICT (phone_hash) DO NOTHING`,
      [hash, userId],
    );
    await this.db.query(`UPDATE social_profiles SET phone = $2, phone_verified_at = now() WHERE id = $1`, [userId, row.phone]);
    await this.db.query(`DELETE FROM social_phone_otps WHERE user_id = $1`, [userId]);
    return { verified: true };
  }

  async phoneHashFor(userId: string) {
    const p = await this.ensure(userId);
    return p.phone ? this.phoneHash(p.phone) : null;
  }

  /* ---------------- Notifications ---------------- */

  async notify(
    userId: string,
    type: string,
    actorId: string | null,
    entityType: string | null,
    entityId: string | null,
    data: Record<string, unknown> = {},
  ) {
    if (!userId || userId === actorId) return;
    // Respect the user's switches in Settings › Notifications.
    const pref = ({ swap_offer: 'swap_offers', price_drop: 'price_drops', live: 'lives' } as Record<string, string>)[type];
    if (pref) {
      const r = await this.db.query(`SELECT notif_prefs FROM social_profiles WHERE id = $1`, [userId]);
      if (r.rows[0]?.notif_prefs?.[pref] === false) return;
    }
    await this.db.query(
      `INSERT INTO social_notifications2 (user_id, type, actor_id, entity_type, entity_id, data) VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, type, actorId, entityType, entityId, JSON.stringify(data)],
    );
  }

  async notifications(userId: string, limit = 60) {
    const r = await this.db.query(
      `SELECT * FROM social_notifications2 WHERE user_id = $1 ORDER BY created_at DESC LIMIT ${Math.min(200, limit)}`,
      [userId],
    );
    const actors = await this.byIds(r.rows.map((x) => x.actor_id));
    const mine = await this.followingIds(userId);
    return r.rows.map((n) => {
      // Notifications about hidden-name activity never name the other person.
      const anonymous = n.data?.anonymous === true;
      return {
        id: n.id,
        type: n.type,
        actor: anonymous ? null : publicPerson(actors.get(n.actor_id)),
        actor_followed: n.actor_id ? mine.has(n.actor_id) : false,
        entity_type: n.entity_type,
        entity_id: n.entity_id,
        data: n.data || {},
        read: Boolean(n.read_at),
        created_at: n.created_at,
      };
    });
  }

  async markNotificationsRead(userId: string, id?: string) {
    if (id) await this.db.query(`UPDATE social_notifications2 SET read_at = now() WHERE user_id = $1 AND id = $2`, [userId, id]);
    else await this.db.query(`UPDATE social_notifications2 SET read_at = now() WHERE user_id = $1 AND read_at IS NULL`, [userId]);
    return { ok: true };
  }
}

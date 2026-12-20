import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DbService } from '../db/db.service';
import { num, rewriteUrl } from '../common/images';
import { ListingsService } from './listings.service';
import { PeopleService, Profile, publicPerson } from './people.service';
import { fold } from './social.util';

type Row = Record<string, any>;

const TEXT_BACKGROUNDS = ['ink', 'petrol', 'brass', 'brick', 'plum'];

@Injectable()
export class ContentService {
  constructor(
    private db: DbService,
    private people: PeopleService,
    private listings: ListingsService,
  ) {}

  /* ---------------- Visibility ---------------- */

  /** SQL filter: posts the viewer may see (public profiles, followed private ones, own). */
  private visibleWhere(viewerParam: string) {
    return `p.status IN ('published','active')
      AND (coalesce(p.kind,'photo') <> 'photo' OR EXISTS (SELECT 1 FROM social_post_media pm WHERE pm.post_id = p.id))
      AND (
      p.user_id = ${viewerParam}
      OR (
        NOT coalesce(pr.is_private, false)
        AND coalesce(p.visibility,'everyone') = 'everyone'
      )
      OR EXISTS (SELECT 1 FROM social_follows f WHERE f.follower_id = ${viewerParam} AND f.following_id = p.user_id AND f.status = 'approved')
    )`;
  }

  /* ---------------- Mapping ---------------- */

  async mapPosts(rows: Row[], viewerId: string | null) {
    if (!rows.length) return [];
    const ids = rows.map((r) => r.id);
    const [authors, media, likes, saves, comments, productRows] = await Promise.all([
      this.people.byIds(rows.map((r) => r.user_id)),
      this.db.query(`SELECT * FROM social_post_media WHERE post_id = ANY($1::uuid[]) ORDER BY sort_order`, [ids]),
      viewerId
        ? this.db.query(`SELECT content_id FROM social_likes WHERE user_id = $1 AND content_type = 'post' AND content_id = ANY($2::uuid[])`, [viewerId, ids])
        : Promise.resolve({ rows: [] as Row[] }),
      viewerId
        ? this.db.query(`SELECT content_id FROM social_saves WHERE user_id = $1 AND content_type = 'post' AND content_id = ANY($2::uuid[])`, [viewerId, ids])
        : Promise.resolve({ rows: [] as Row[] }),
      this.db.query(
        `SELECT * FROM (
           SELECT c.*, row_number() OVER (PARTITION BY c.content_id ORDER BY c.created_at DESC) AS rn
             FROM social_comments c WHERE c.content_type = 'post' AND c.content_id = ANY($1::uuid[])
         ) x WHERE rn <= 2 ORDER BY created_at`,
        [ids],
      ),
      this.db.query(
        `SELECT * FROM social_products WHERE id = ANY($1::uuid[]) AND status <> 'removed'`,
        [rows.flatMap((r) => r.product_ids || [])],
      ),
    ]);
    const commenters = await this.people.byIds(comments.rows.map((c) => c.user_id));
    const likeSet = new Set(likes.rows.map((r) => r.content_id));
    const saveSet = new Set(saves.rows.map((r) => r.content_id));
    const cards = await this.listings.cards(productRows.rows, viewerId);
    const cardMap = new Map(cards.map((c) => [c.id, c]));
    const mediaMap = new Map<string, Row[]>();
    for (const m of media.rows) mediaMap.set(m.post_id, [...(mediaMap.get(m.post_id) ?? []), m]);
    const commentMap = new Map<string, Row[]>();
    for (const c of comments.rows) commentMap.set(c.content_id, [...(commentMap.get(c.content_id) ?? []), c]);

    return rows.map((r) => {
      const author = authors.get(r.user_id);
      // A listing with the seller's name hidden is never shown as a tag.
      const products = (r.product_ids || []).map((id: string) => cardMap.get(id)).filter((c: any) => c && !c.seller_hidden);
      return {
        id: r.id,
        kind: r.kind || 'photo',
        author: publicPerson(author),
        caption: r.caption,
        location: r.location_text,
        hashtags: this.hashtags(r.caption, r.hashtags),
        text_bg: r.text_bg,
        media: (mediaMap.get(r.id) ?? []).map((m) => ({ url: rewriteUrl(m.url), type: m.media_type })),
        video_url: rewriteUrl(r.video_url),
        products,
        is_shopping: products.length > 0,
        likes_count: num(r.reactions_count),
        comments_count: num(r.comments_count),
        hide_likes: r.hide_likes === true,
        comments_enabled: r.is_comments_enabled !== false,
        visibility: r.visibility || 'everyone',
        is_pinned: r.is_pinned === true,
        liked: likeSet.has(r.id),
        saved: saveSet.has(r.id),
        is_mine: viewerId === r.user_id,
        comments_preview: (commentMap.get(r.id) ?? []).map((c) => ({
          id: c.id,
          body: c.body,
          author: publicPerson(commenters.get(c.user_id)),
        })),
        created_at: r.published_at || r.created_at,
      };
    });
  }

  private hashtags(caption?: string | null, stored?: unknown) {
    const fromCaption = (caption || '').match(/#[\p{L}\p{N}_]+/gu) || [];
    const fromStored = Array.isArray(stored) ? (stored as string[]) : [];
    return [...new Set([...fromCaption, ...fromStored].map((t) => (t.startsWith('#') ? t : `#${t}`).toLocaleLowerCase('tr-TR')))];
  }

  /* ---------------- Feed / explore ---------------- */

  async feed(viewerId: string | null, tab: string, before?: string, limit = 10) {
    const params: unknown[] = [viewerId];
    let extra = '';
    if (tab === 'following') {
      if (!viewerId) return { items: [], next: null };
      extra += ` AND (p.user_id = $1 OR EXISTS (SELECT 1 FROM social_follows f WHERE f.follower_id = $1 AND f.following_id = p.user_id AND f.status='approved'))`;
    }
    if (before) {
      params.push(before);
      extra += ` AND coalesce(p.published_at, p.created_at) < $${params.length}`;
    }
    const cap = Math.min(30, Math.max(1, limit));
    const r = await this.db.query(
      `SELECT p.* FROM social_posts p LEFT JOIN social_profiles pr ON pr.id = p.user_id
        WHERE ${this.visibleWhere('$1::uuid')} AND coalesce(p.kind,'photo') <> 'reel' ${extra}
        ORDER BY coalesce(p.published_at, p.created_at) DESC LIMIT ${cap + 1}`,
      params,
    );
    const rows = r.rows.slice(0, cap);
    const items = await this.mapPosts(rows, viewerId);
    return {
      items,
      next: r.rows.length > cap ? (rows[rows.length - 1].published_at || rows[rows.length - 1].created_at) : null,
    };
  }

  async explore(viewerId: string | null, filter: string, limit = 30, offset = 0) {
    const r = await this.db.query(
      `SELECT p.* FROM social_posts p LEFT JOIN social_profiles pr ON pr.id = p.user_id
        WHERE ${this.visibleWhere('$1::uuid')}
          AND ($2 = 'all' OR ($2 = 'shopping' AND cardinality(coalesce(p.product_ids,'{}')) > 0) OR ($2 = 'personal' AND cardinality(coalesce(p.product_ids,'{}')) = 0))
        ORDER BY coalesce(p.reactions_count,0) * 0.3 + extract(epoch from coalesce(p.published_at, p.created_at)) / 86400 DESC
        LIMIT ${Math.min(60, limit)} OFFSET ${Math.max(0, offset)}`,
      [viewerId, filter || 'all'],
    );
    return { items: await this.mapPosts(r.rows, viewerId) };
  }

  async post(id: string, viewerId: string | null) {
    const r = await this.db.query(
      `SELECT p.* FROM social_posts p LEFT JOIN social_profiles pr ON pr.id = p.user_id WHERE p.id = $2 AND ${this.visibleWhere('$1::uuid')}`,
      [viewerId, id],
    );
    if (!r.rows[0]) throw new NotFoundException('Post not found');
    const [post] = await this.mapPosts(r.rows, viewerId);
    return { ...post, comments: await this.comments(id) };
  }

  async userPosts(username: string, viewerId: string | null, kind: 'posts' | 'reels') {
    const p = await this.people.byUsername(username);
    if (!(await this.people.canSeeProfileContent(viewerId, p))) return { items: [], private: true };
    const r = await this.db.query(
      `SELECT p.* FROM social_posts p LEFT JOIN social_profiles pr ON pr.id = p.user_id
        WHERE p.user_id = $2 AND ${this.visibleWhere('$1::uuid')} AND (($3 = 'reels') = (coalesce(p.kind,'photo') = 'reel'))
        ORDER BY p.is_pinned DESC NULLS LAST, coalesce(p.published_at, p.created_at) DESC LIMIT 120`,
      [viewerId, p.id, kind],
    );
    return { items: await this.mapPosts(r.rows, viewerId), private: false };
  }

  async savedPosts(userId: string) {
    const r = await this.db.query(
      `SELECT p.* FROM social_saves s JOIN social_posts p ON p.id = s.content_id
        WHERE s.user_id = $1 AND s.content_type = 'post' AND p.status IN ('published','active') ORDER BY s.created_at DESC`,
      [userId],
    );
    return { items: await this.mapPosts(r.rows, userId) };
  }

  async reels(viewerId: string | null, filter: string, limit = 20, feed: 'for_you' | 'following' = 'for_you') {
    // "Following": only reels from accounts the viewer follows.
    const onlyFollowing =
      feed === 'following' && viewerId
        ? `AND EXISTS (SELECT 1 FROM social_follows f WHERE f.follower_id = $1::uuid AND f.following_id = p.user_id AND f.status = 'approved')`
        : '';
    const r = await this.db.query(
      `SELECT p.* FROM social_posts p LEFT JOIN social_profiles pr ON pr.id = p.user_id
        WHERE ${this.visibleWhere('$1::uuid')} AND p.kind = 'reel'
          AND ($2 = 'all' OR ($2 = 'shopping' AND cardinality(coalesce(p.product_ids,'{}')) > 0) OR ($2 = 'personal' AND cardinality(coalesce(p.product_ids,'{}')) = 0))
          ${onlyFollowing}
        ORDER BY coalesce(p.published_at, p.created_at) DESC LIMIT ${Math.min(40, limit)}`,
      [viewerId, filter || 'all'],
    );
    const items = await this.mapPosts(r.rows, viewerId);
    if (filter !== 'all') return { items };
    // Never two shopping reels in a row: each shopping reel is followed by up to two personal ones.
    const shop = items.filter((x) => x.is_shopping);
    const personal = items.filter((x) => !x.is_shopping);
    const out: typeof items = [];
    while (shop.length || personal.length) {
      if (personal.length) out.push(personal.shift()!);
      if (personal.length) out.push(personal.shift()!);
      if (shop.length) out.push(shop.shift()!);
    }
    return { items: out };
  }

  /* ---------------- Create ---------------- */

  async createPost(userId: string, body: any) {
    const me = await this.people.ensure(userId);
    const kind = ['photo', 'text', 'reel'].includes(body.kind) ? body.kind : 'photo';
    const caption = String(body.caption || '').trim().slice(0, 2200);
    const media: string[] = Array.isArray(body.media) ? body.media.filter((u: unknown) => typeof u === 'string').slice(0, 8) : [];
    if (kind === 'photo' && !media.length) throw new BadRequestException('Add at least one photo.');
    if (kind === 'text' && !caption) throw new BadRequestException('Write something.');
    if (kind === 'reel' && !body.video_url && !media.length) throw new BadRequestException('Add a video.');
    const productIds: string[] = Array.isArray(body.product_ids) ? body.product_ids.slice(0, 5) : [];
    if (productIds.length) {
      const own = await this.db.query(`SELECT id, seller_id, show_name, price FROM social_products WHERE id = ANY($1::uuid[])`, [productIds]);
      for (const p of own.rows) {
        if (p.seller_id === userId && p.show_name === false) {
          throw new BadRequestException('A listing with your name hidden can’t be tagged in your own post.');
        }
      }
    }
    const r = await this.db.query(
      `INSERT INTO social_posts (user_id, caption, location_text, kind, text_bg, visibility, hide_likes, is_comments_enabled, product_ids, video_url,
                                 status, reactions_count, comments_count, saves_count, shares_count, views_count, published_at, created_at, hashtags)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'published',0,0,0,0,0,now(),now(),$11) RETURNING *`,
      [
        userId,
        caption,
        body.location ? String(body.location).slice(0, 80) : null,
        kind,
        kind === 'text' ? (TEXT_BACKGROUNDS.includes(body.text_bg) ? body.text_bg : 'ink') : null,
        ['everyone', 'followers'].includes(body.visibility) ? body.visibility : 'everyone',
        body.hide_likes === true,
        body.comments_enabled !== false,
        productIds,
        body.video_url || null,
        JSON.stringify(this.hashtags(caption)),
      ],
    );
    const post = r.rows[0];
    for (let i = 0; i < media.length; i++) {
      await this.db.query(`INSERT INTO social_post_media (post_id, url, media_type, sort_order) VALUES ($1, $2, $3, $4)`, [
        post.id,
        media[i],
        /\.(mp4|mov|webm)(\?|$)/i.test(media[i]) ? 'video' : 'image',
        i,
      ]);
    }
    // Tag people mentioned with @username.
    const mentions = [...new Set((caption.match(/@([a-z0-9._]{3,24})/gi) || []).map((m) => m.slice(1).toLowerCase()))];
    for (const u of mentions.slice(0, 10)) {
      const t = await this.db.query(`SELECT id FROM social_profiles WHERE lower(username) = $1`, [u]);
      if (t.rows[0]) await this.people.notify(t.rows[0].id, 'mention', userId, 'post', post.id);
    }
    void me;
    return (await this.mapPosts([post], userId))[0];
  }

  async deletePost(userId: string, id: string) {
    const r = await this.db.query(`UPDATE social_posts SET status = 'deleted' WHERE id = $1 AND user_id = $2 RETURNING id`, [id, userId]);
    if (!r.rows[0]) throw new ForbiddenException('Not your post.');
    return { ok: true };
  }

  async pinPost(userId: string, id: string, pinned: boolean) {
    await this.db.query(`UPDATE social_posts SET is_pinned = $3 WHERE id = $1 AND user_id = $2`, [id, userId, pinned]);
    return { ok: true };
  }

  /* ---------------- Reactions ---------------- */

  async toggleLike(userId: string, postId: string) {
    const del = await this.db.query(
      `DELETE FROM social_likes WHERE user_id = $1 AND content_type = 'post' AND content_id = $2 RETURNING 1`,
      [userId, postId],
    );
    if (del.rows[0]) {
      const r = await this.db.query(
        `UPDATE social_posts SET reactions_count = greatest(0, coalesce(reactions_count,0) - 1) WHERE id = $1 RETURNING reactions_count`,
        [postId],
      );
      return { liked: false, likes_count: num(r.rows[0]?.reactions_count) };
    }
    await this.db.query(
      `INSERT INTO social_likes (user_id, content_type, content_id, created_at) VALUES ($1, 'post', $2, now()) ON CONFLICT DO NOTHING`,
      [userId, postId],
    );
    const r = await this.db.query(
      `UPDATE social_posts SET reactions_count = coalesce(reactions_count,0) + 1 WHERE id = $1 RETURNING reactions_count, user_id`,
      [postId],
    );
    if (r.rows[0]) await this.people.notify(r.rows[0].user_id, 'like', userId, 'post', postId);
    return { liked: true, likes_count: num(r.rows[0]?.reactions_count) };
  }

  async toggleSave(userId: string, postId: string) {
    const del = await this.db.query(
      `DELETE FROM social_saves WHERE user_id = $1 AND content_type = 'post' AND content_id = $2 RETURNING 1`,
      [userId, postId],
    );
    if (del.rows[0]) return { saved: false };
    await this.db.query(
      `INSERT INTO social_saves (user_id, content_type, content_id, created_at) VALUES ($1, 'post', $2, now()) ON CONFLICT DO NOTHING`,
      [userId, postId],
    );
    return { saved: true };
  }

  async comments(postId: string) {
    const r = await this.db.query(
      `SELECT * FROM social_comments WHERE content_type = 'post' AND content_id = $1 ORDER BY created_at ASC LIMIT 300`,
      [postId],
    );
    const authors = await this.people.byIds(r.rows.map((c) => c.user_id));
    return r.rows.map((c) => ({ id: c.id, body: c.body, author: publicPerson(authors.get(c.user_id)), created_at: c.created_at }));
  }

  async addComment(userId: string, postId: string, body: string) {
    const text = String(body || '').trim();
    if (!text) throw new BadRequestException('Write a comment.');
    const post = await this.db.query(`SELECT user_id, is_comments_enabled FROM social_posts WHERE id = $1`, [postId]);
    if (!post.rows[0]) throw new NotFoundException('Post not found');
    if (post.rows[0].is_comments_enabled === false) throw new ForbiddenException('Comments are off for this post.');
    await this.people.ensure(userId);
    await this.db.query(
      `INSERT INTO social_comments (user_id, content_type, content_id, body, likes_count, created_at) VALUES ($1, 'post', $2, $3, 0, now())`,
      [userId, postId, text.slice(0, 1000)],
    );
    await this.db.query(`UPDATE social_posts SET comments_count = coalesce(comments_count,0) + 1 WHERE id = $1`, [postId]);
    await this.people.notify(post.rows[0].user_id, 'comment', userId, 'post', postId, { text: text.slice(0, 80) });
    return this.comments(postId);
  }

  async deleteComment(userId: string, commentId: string) {
    const r = await this.db.query(
      `DELETE FROM social_comments c USING social_posts p
        WHERE c.id = $1 AND p.id = c.content_id AND (c.user_id = $2 OR p.user_id = $2) RETURNING c.content_id`,
      [commentId, userId],
    );
    if (r.rows[0]) {
      await this.db.query(`UPDATE social_posts SET comments_count = greatest(0, coalesce(comments_count,0) - 1) WHERE id = $1`, [
        r.rows[0].content_id,
      ]);
    }
    return { ok: true };
  }

  /* ---------------- Stories ---------------- */

  async stories(viewerId: string | null) {
    const r = await this.db.query(
      `SELECT s.* FROM social_stories s LEFT JOIN social_profiles pr ON pr.id = s.user_id
        WHERE s.expires_at > now() AND (
          s.user_id = $1::uuid OR NOT coalesce(pr.is_private,false)
          OR EXISTS (SELECT 1 FROM social_follows f WHERE f.follower_id = $1::uuid AND f.following_id = s.user_id AND f.status='approved'))
        ORDER BY s.created_at ASC LIMIT 300`,
      [viewerId],
    );
    const authors = await this.people.byIds(r.rows.map((s) => s.user_id));
    const seen = viewerId
      ? new Set(
          (
            await this.db.query(`SELECT story_id FROM social_story_views WHERE viewer_id = $1 AND story_id = ANY($2::uuid[])`, [
              viewerId,
              r.rows.map((s) => s.id),
            ])
          ).rows.map((x) => x.story_id),
        )
      : new Set<string>();
    const productRows = await this.db.query(`SELECT * FROM social_products WHERE id = ANY($1::uuid[])`, [
      r.rows.map((s) => s.product_id).filter(Boolean),
    ]);
    const cards = new Map((await this.listings.cards(productRows.rows, viewerId)).map((c) => [c.id, c]));
    // Likes and comments per story, and whether the viewer liked each one.
    const ids = r.rows.map((s) => s.id);
    const stats = new Map<string, { likes: number; comments: number; liked: boolean }>();
    if (ids.length) {
      const st = await this.db.query(
        `SELECT s.id,
                (SELECT count(*)::int FROM social_story_likes l WHERE l.story_id = s.id) AS likes,
                (SELECT count(*)::int FROM social_story_comments c WHERE c.story_id = s.id) AS comments,
                EXISTS (SELECT 1 FROM social_story_likes l WHERE l.story_id = s.id AND l.user_id = $2::uuid) AS liked
           FROM unnest($1::uuid[]) AS s(id)`,
        [ids, viewerId],
      );
      for (const x of st.rows) stats.set(x.id, { likes: num(x.likes), comments: num(x.comments), liked: Boolean(x.liked) });
    }
    const live = await this.db.query(`SELECT host_id FROM social_live_sessions WHERE status = 'live'`);
    const liveSet = new Set(live.rows.map((x) => x.host_id));
    const following = await this.people.followingIds(viewerId);
    const groups = new Map<string, any>();
    for (const s of r.rows) {
      const g = groups.get(s.user_id) ?? {
        user: publicPerson(authors.get(s.user_id)),
        is_me: s.user_id === viewerId,
        is_live: liveSet.has(s.user_id),
        followed: following.has(s.user_id),
        stories: [] as any[],
      };
      const card = s.product_id ? cards.get(s.product_id) : null;
      g.stories.push({
        id: s.id,
        media_url: rewriteUrl(s.media_url),
        caption: s.caption,
        product: card && !card.seller_hidden ? card : null,
        seen: seen.has(s.id),
        created_at: s.created_at,
        like_count: stats.get(s.id)?.likes ?? 0,
        comment_count: stats.get(s.id)?.comments ?? 0,
        liked: stats.get(s.id)?.liked ?? false,
      });
      groups.set(s.user_id, g);
    }
    const list = [...groups.values()].map((g) => ({ ...g, all_seen: g.stories.every((x: any) => x.seen) }));
    list.sort((a, b) => Number(b.is_me) - Number(a.is_me) || Number(b.is_live) - Number(a.is_live) || Number(a.all_seen) - Number(b.all_seen) || Number(b.followed) - Number(a.followed));
    return list;
  }

  async createStory(userId: string, body: any) {
    if (!body.media_url) throw new BadRequestException('Add a photo.');
    await this.people.ensure(userId);
    if (body.product_id) {
      const p = await this.db.query(`SELECT seller_id, show_name FROM social_products WHERE id = $1`, [body.product_id]);
      if (p.rows[0]?.seller_id === userId && p.rows[0]?.show_name === false) {
        throw new BadRequestException('A listing with your name hidden can’t be added to your story.');
      }
    }
    const r = await this.db.query(
      `INSERT INTO social_stories (user_id, media_url, caption, product_id) VALUES ($1, $2, $3, $4) RETURNING id`,
      [userId, body.media_url, body.caption ? String(body.caption).slice(0, 200) : null, body.product_id || null],
    );
    return { id: r.rows[0].id };
  }

  async seeStory(userId: string, storyId: string) {
    await this.db.query(`INSERT INTO social_story_views (story_id, viewer_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [storyId, userId]);
    return { ok: true };
  }

  /** A story the viewer is allowed to see (not expired, and public or followed), or a 404. */
  private async visibleStory(viewerId: string, storyId: string) {
    const r = await this.db.query(
      `SELECT s.id, s.user_id FROM social_stories s LEFT JOIN social_profiles pr ON pr.id = s.user_id
        WHERE s.id = $1 AND s.expires_at > now() AND (
          s.user_id = $2::uuid OR NOT coalesce(pr.is_private,false)
          OR EXISTS (SELECT 1 FROM social_follows f WHERE f.follower_id = $2::uuid AND f.following_id = s.user_id AND f.status='approved'))`,
      [storyId, viewerId],
    );
    if (!r.rows[0]) throw new NotFoundException('This story is no longer available.');
    return r.rows[0] as { id: string; user_id: string };
  }

  async likeStory(userId: string, storyId: string, like: boolean) {
    const story = await this.visibleStory(userId, storyId);
    await this.people.ensure(userId);
    if (like) {
      const ins = await this.db.query(
        `INSERT INTO social_story_likes (story_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING 1`,
        [storyId, userId],
      );
      if (ins.rows[0]) await this.people.notify(story.user_id, 'story_like', userId, 'story', storyId);
    } else {
      await this.db.query(`DELETE FROM social_story_likes WHERE story_id = $1 AND user_id = $2`, [storyId, userId]);
    }
    const c = await this.db.query(`SELECT count(*)::int AS n FROM social_story_likes WHERE story_id = $1`, [storyId]);
    return { liked: like, like_count: num(c.rows[0]?.n) };
  }

  async storyComments(viewerId: string | null, storyId: string) {
    if (viewerId) await this.visibleStory(viewerId, storyId);
    else {
      const pub = await this.db.query(
        `SELECT 1 FROM social_stories s LEFT JOIN social_profiles pr ON pr.id = s.user_id
          WHERE s.id = $1 AND s.expires_at > now() AND NOT coalesce(pr.is_private,false)`,
        [storyId],
      );
      if (!pub.rows[0]) throw new NotFoundException('This story is no longer available.');
    }
    const owner = await this.db.query(`SELECT user_id FROM social_stories WHERE id = $1`, [storyId]);
    const r = await this.db.query(
      `SELECT * FROM social_story_comments WHERE story_id = $1 ORDER BY created_at ASC LIMIT 300`,
      [storyId],
    );
    const authors = await this.people.byIds(r.rows.map((c) => c.user_id));
    const ownerId = owner.rows[0]?.user_id;
    return r.rows.map((c) => ({
      id: c.id,
      body: c.body,
      author: publicPerson(authors.get(c.user_id)),
      created_at: c.created_at,
      // The writer and the story's owner can remove a comment.
      can_delete: Boolean(viewerId && (c.user_id === viewerId || ownerId === viewerId)),
    }));
  }

  async commentStory(userId: string, storyId: string, body: string) {
    const text = String(body || '').trim();
    if (!text) throw new BadRequestException('Write a comment.');
    const story = await this.visibleStory(userId, storyId);
    await this.people.ensure(userId);
    await this.db.query(`INSERT INTO social_story_comments (story_id, user_id, body) VALUES ($1, $2, $3)`, [
      storyId,
      userId,
      text.slice(0, 500),
    ]);
    await this.people.notify(story.user_id, 'story_comment', userId, 'story', storyId, { text: text.slice(0, 80) });
    return this.storyComments(userId, storyId);
  }

  async deleteStoryComment(userId: string, commentId: string) {
    const r = await this.db.query(
      `DELETE FROM social_story_comments c USING social_stories s
        WHERE c.id = $1 AND s.id = c.story_id AND (c.user_id = $2 OR s.user_id = $2) RETURNING c.story_id`,
      [commentId, userId],
    );
    if (!r.rows[0]) throw new NotFoundException('Comment not found');
    return this.storyComments(userId, r.rows[0].story_id);
  }

  /* ---------------- Search / tags / places ---------------- */

  async search(viewerId: string | null, q: string) {
    const term = q.trim();
    if (!term) return { people: [], posts: [], tags: [], places: [], products: [] };
    const folded = fold(term.replace(/^[#@]/, ''));
    const posts = await this.db.query(
      `SELECT p.*, pr.username FROM social_posts p LEFT JOIN social_profiles pr ON pr.id = p.user_id
        WHERE ${this.visibleWhere('$1::uuid')} ORDER BY coalesce(p.published_at, p.created_at) DESC LIMIT 400`,
      [viewerId],
    );
    const matchPosts = posts.rows.filter((p) =>
      fold(`${p.caption || ''} ${p.location_text || ''} ${p.username || ''}`).includes(folded),
    );
    const tagCounts = new Map<string, number>();
    const placeCounts = new Map<string, number>();
    for (const p of posts.rows) {
      for (const t of this.hashtags(p.caption, p.hashtags)) if (fold(t).includes(folded)) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
      if (p.location_text && fold(p.location_text).includes(folded)) placeCounts.set(p.location_text, (placeCounts.get(p.location_text) ?? 0) + 1);
    }
    const shop = await this.listings.search(viewerId, { q: term, limit: 8 });
    return {
      people: await this.people.searchPeople(term, viewerId, 12),
      posts: await this.mapPosts(matchPosts.slice(0, 30), viewerId),
      tags: [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([tag, count]) => ({ tag, count })),
      places: [...placeCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([place, count]) => ({ place, count })),
      products: shop.items,
      products_total: shop.total,
    };
  }

  async tag(viewerId: string | null, tag: string, sort: 'top' | 'recent') {
    const t = (tag.startsWith('#') ? tag : `#${tag}`).toLocaleLowerCase('tr-TR');
    const r = await this.db.query(
      `SELECT p.* FROM social_posts p LEFT JOIN social_profiles pr ON pr.id = p.user_id
        WHERE ${this.visibleWhere('$1::uuid')} AND (p.caption ILIKE $2 OR p.hashtags::text ILIKE $2)
        ORDER BY ${sort === 'top' ? 'coalesce(p.reactions_count,0) DESC,' : ''} coalesce(p.published_at, p.created_at) DESC LIMIT 90`,
      [viewerId, `%${t}%`],
    );
    const items = (await this.mapPosts(r.rows, viewerId)).filter((p) => p.hashtags.includes(t));
    return { tag: t, count: items.length, items };
  }

  async place(viewerId: string | null, place: string) {
    const r = await this.db.query(
      `SELECT p.* FROM social_posts p LEFT JOIN social_profiles pr ON pr.id = p.user_id
        WHERE ${this.visibleWhere('$1::uuid')} AND p.location_text ILIKE $2
        ORDER BY coalesce(p.published_at, p.created_at) DESC LIMIT 90`,
      [viewerId, place],
    );
    return { place, count: r.rows.length, items: await this.mapPosts(r.rows, viewerId) };
  }

  /** Places people post from most often (Explore › Places). */
  async popularPlaces(limit = 20) {
    const r = await this.db.query(
      `SELECT location_text AS place, count(*)::int AS count
         FROM social_posts
        WHERE status IN ('published','active') AND coalesce(trim(location_text), '') <> ''
        GROUP BY location_text ORDER BY count DESC, max(created_at) DESC LIMIT $1`,
      [limit],
    );
    return r.rows;
  }

  async trendingTags(limit = 10) {
    const r = await this.db.query(
      `SELECT caption, hashtags FROM social_posts WHERE status IN ('published','active') ORDER BY created_at DESC LIMIT 300`,
    );
    const counts = new Map<string, number>();
    for (const p of r.rows) for (const t of this.hashtags(p.caption, p.hashtags)) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([tag, count]) => ({ tag, count }));
  }

  /* ---------------- Live ---------------- */

  async lives(viewerId: string | null) {
    // Live and upcoming first, then the most recent finished ones for "Watch again".
    const r = await this.db.query(
      `(SELECT * FROM social_live_sessions WHERE status IN ('live','scheduled')
         ORDER BY (status = 'live') DESC, coalesce(started_at, scheduled_at::timestamptz, created_at) ASC LIMIT 30)
       UNION ALL
       (SELECT * FROM social_live_sessions WHERE status = 'ended'
         ORDER BY coalesce(ended_at, started_at, created_at) DESC LIMIT 6)`,
    );
    const hostIds = [...new Set(r.rows.map((x) => x.host_id))];
    const hosts = await this.people.byIds(hostIds);
    // What each host has on sale (shown in the live): count + first thumbnails.
    const prods = hostIds.length
      ? await this.db.query(
          `SELECT seller_id, count(*)::int AS n,
                  (array_agg(image_urls[1] ORDER BY likes_count DESC NULLS LAST) FILTER (WHERE cardinality(image_urls) > 0))[1:3] AS thumbs
             FROM social_products
            WHERE seller_id = ANY($1) AND status = 'active' AND show_name = true
            GROUP BY seller_id`,
          [hostIds],
        )
      : { rows: [] as any[] };
    const byHost = new Map(prods.rows.map((p) => [p.seller_id, p]));
    const reminded = viewerId
      ? new Set(
          (await this.db.query(`SELECT session_id FROM social_live_reminders WHERE user_id = $1`, [viewerId])).rows.map((x) => x.session_id),
        )
      : new Set<string>();
    return r.rows.map((x) => {
      const p = byHost.get(x.host_id);
      return {
        id: x.id,
        title: x.title,
        topic: x.topic,
        status: x.status,
        cover_url: rewriteUrl(x.cover_image_url),
        viewers: num(x.viewer_count),
        scheduled_at: x.scheduled_at,
        started_at: x.started_at,
        host: publicPerson(hosts.get(x.host_id)),
        is_mine: viewerId === x.host_id,
        reminded: reminded.has(x.id),
        product_count: num(p?.n),
        product_thumbs: ((p?.thumbs as string[] | null) ?? []).filter(Boolean).map((u) => rewriteUrl(u)),
      };
    });
  }

  async live(id: string, viewerId: string | null) {
    const r = await this.db.query(`SELECT * FROM social_live_sessions WHERE id = $1`, [id]);
    const x = r.rows[0];
    if (!x) throw new NotFoundException('Live not found');
    const host = await this.people.ensure(x.host_id);
    const listings = await this.db.query(
      `SELECT * FROM social_products WHERE seller_id = $1 AND status = 'active' AND show_name = true ORDER BY likes_count DESC NULLS LAST LIMIT 12`,
      [x.host_id],
    );
    const reminded = viewerId
      ? Boolean((await this.db.query(`SELECT 1 FROM social_live_reminders WHERE user_id = $1 AND session_id = $2`, [viewerId, id])).rows[0])
      : false;
    return {
      id: x.id,
      title: x.title,
      topic: x.topic,
      status: x.status,
      cover_url: rewriteUrl(x.cover_image_url),
      viewers: num(x.viewer_count),
      scheduled_at: x.scheduled_at,
      started_at: x.started_at,
      host: publicPerson(host),
      is_mine: viewerId === x.host_id,
      reminded,
      products: await this.listings.cards(listings.rows, viewerId),
      messages: await this.liveMessages(id),
    };
  }

  async liveMessages(id: string) {
    const r = await this.db.query(
      `SELECT * FROM (SELECT * FROM social_live_messages WHERE session_id = $1 ORDER BY created_at DESC LIMIT 80) x ORDER BY created_at ASC`,
      [id],
    );
    const people = await this.people.byIds(r.rows.map((m) => m.user_id));
    return r.rows.map((m) => ({ id: m.id, body: m.body, author: publicPerson(people.get(m.user_id)), created_at: m.created_at }));
  }

  async postLiveMessage(userId: string, id: string, body: string) {
    const text = String(body || '').trim();
    if (!text) throw new BadRequestException('Write a message.');
    const s = await this.db.query(`SELECT status FROM social_live_sessions WHERE id = $1`, [id]);
    if (s.rows[0]?.status !== 'live') throw new BadRequestException('Chat opens when the live starts.');
    await this.people.ensure(userId);
    await this.db.query(`INSERT INTO social_live_messages (session_id, user_id, body, created_at, updated_at) VALUES ($1, $2, $3, now(), now())`, [
      id,
      userId,
      text.slice(0, 300),
    ]);
    return this.liveMessages(id);
  }

  async toggleReminder(userId: string, id: string) {
    const del = await this.db.query(`DELETE FROM social_live_reminders WHERE user_id = $1 AND session_id = $2 RETURNING 1`, [userId, id]);
    if (del.rows[0]) return { reminded: false };
    await this.db.query(`INSERT INTO social_live_reminders (user_id, session_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [userId, id]);
    return { reminded: true };
  }

  async setLiveStatus(userId: string, id: string, status: 'live' | 'ended') {
    const r = await this.db.query(
      `UPDATE social_live_sessions SET status = $3, started_at = CASE WHEN $3 = 'live' THEN now() ELSE started_at END,
              ended_at = CASE WHEN $3 = 'ended' THEN now() ELSE ended_at END, updated_at = now()
        WHERE id = $1 AND host_id = $2 RETURNING title`,
      [id, userId, status],
    );
    if (!r.rows[0]) throw new ForbiddenException('Not your live.');
    if (status === 'live') {
      const notify = await this.db.query(
        `SELECT user_id FROM social_live_reminders WHERE session_id = $1
         UNION SELECT follower_id FROM social_follows WHERE following_id = $2 AND status = 'approved'`,
        [id, userId],
      );
      for (const n of notify.rows) await this.people.notify(n.user_id, 'live', userId, 'live', id, { title: r.rows[0].title });
    }
    return { ok: true };
  }

  async scheduleLive(userId: string, body: any) {
    const title = String(body.title || '').trim();
    if (!title) throw new BadRequestException('Give your live a title.');
    const when = body.scheduled_at ? new Date(body.scheduled_at) : null;
    if (when && Number.isNaN(when.getTime())) throw new BadRequestException('Pick a valid time.');
    const r = await this.db.query(
      `INSERT INTO social_live_sessions (id, host_id, title, topic, cover_image_url, status, viewer_count, scheduled_at, created_at, updated_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, 'scheduled', 0, $5, now(), now()) RETURNING id`,
      [userId, title.slice(0, 80), body.topic || null, body.cover_url || null, when ? when.toISOString() : null],
    );
    return { id: r.rows[0].id };
  }
}

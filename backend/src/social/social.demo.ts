import { Logger } from '@nestjs/common';
import { DbService } from '../db/db.service';

/**
 * Demo stories so the Social feed's story row is never empty.
 *
 * A few showcase profiles (fixed ids, no login account behind them) each keep a couple of
 * fashion stories with some likes and comments from the other demo profiles. Stories expire
 * after 24 hours, so they are re-created on start-up and then checked every hour.
 * Set SOCIAL_DEMO_STORIES=off to turn this off.
 */

const img = (id: string, w = 900) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;

const PROFILES = [
  { id: '00000000-0000-4000-8000-00000000d501', username: 'selin.style', name: 'Selin Arı', city: 'İstanbul', avatar: '1494790108377-be9c29b29330' },
  { id: '00000000-0000-4000-8000-00000000d502', username: 'mert.sneakers', name: 'Mert Kaya', city: 'İzmir', avatar: '1500648767791-00dcc994a43e' },
  { id: '00000000-0000-4000-8000-00000000d503', username: 'deniz.vintage', name: 'Deniz Yılmaz', city: 'Ankara', avatar: '1534528741775-53994a69daeb' },
  { id: '00000000-0000-4000-8000-00000000d504', username: 'can.demir', name: 'Can Demir', city: 'Bursa', avatar: '1506794778202-cad84cf45f1d' },
  { id: '00000000-0000-4000-8000-00000000d505', username: 'ayse.closet', name: 'Ayşe Koç', city: 'Antalya', avatar: '1438761681033-6461ffad8d80' },
  { id: '00000000-0000-4000-8000-00000000d506', username: 'ece.moda', name: 'Ece Şahin', city: 'İstanbul', avatar: '1517841905240-472988babdf9' },
] as const;

/** Each profile's stories: photo and the text on it. */
const STORIES: Record<string, Array<{ photo: string; caption: string | null }>> = {
  'selin.style': [
    { photo: '1483985988355-763728e1935b', caption: 'Weekend shopping haul 🛍️' },
    { photo: '1529139574466-a303027c1d8b', caption: 'Today’s look' },
  ],
  'mert.sneakers': [
    { photo: '1542291026-7eec264c27ff', caption: 'Just in · size 42 🔥' },
    { photo: '1525507119028-ed4c629a60a3', caption: null },
  ],
  'deniz.vintage': [{ photo: '1490481651871-ab68de25d43d', caption: 'New vintage rack, open to swaps' }],
  'can.demir': [{ photo: '1551028719-00167b16eac5', caption: 'Leather jacket, barely worn' }],
  'ayse.closet': [
    { photo: '1445205170230-053b83016050', caption: 'Closet clean-out ✨' },
    { photo: '1556821840-3a63f95609a7', caption: null },
  ],
  'ece.moda': [{ photo: '1515886657613-9f3515b0c78f', caption: 'Spring colours are here 🌸' }],
};

const COMMENTS = ['Love this! 😍', 'Where is it from?', 'Is it still available?', 'Great find 👏', 'Size?', 'So nice 🔥', 'Open to swap?'];

const logger = new Logger('SocialDemo');
const DEMO_IDS = PROFILES.map((p) => p.id);
let timer: NodeJS.Timeout | null = null;

export async function seedDemoStories(db: DbService) {
  if (String(process.env.SOCIAL_DEMO_STORIES || '').toLowerCase() === 'off') return;
  try {
    await ensureProfiles(db);
    await refreshStories(db);
  } catch (error) {
    logger.error('Demo stories seed failed', error instanceof Error ? error.stack : error);
  }
  // Keep them alive while the server runs: stories expire after 24 hours.
  if (!timer) {
    timer = setInterval(() => void refreshStories(db).catch((e) => logger.warn(`Demo story refresh failed: ${e}`)), 60 * 60 * 1000);
    timer.unref?.();
  }
}

async function ensureProfiles(db: DbService) {
  for (const p of PROFILES) {
    // A taken username (a real user picked it) just skips that demo profile.
    await db.query(
      `INSERT INTO social_profiles (id, username, display_name, avatar_url, bio, city)
       VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`,
      [p.id, p.username, p.name, img(p.avatar, 300), 'Gedikpascha demo profile', p.city],
    );
  }
}

/** Re-creates the stories of every demo profile that has none left for the next couple of hours. */
async function refreshStories(db: DbService) {
  const present = await db.query(`SELECT id, username FROM social_profiles WHERE id = ANY($1::uuid[])`, [DEMO_IDS]);
  const fresh = await db.query(
    `SELECT DISTINCT user_id FROM social_stories WHERE user_id = ANY($1::uuid[]) AND expires_at > now() + interval '2 hours'`,
    [DEMO_IDS],
  );
  const alive = new Set(fresh.rows.map((r) => r.user_id));
  let made = 0;
  for (const [i, prof] of present.rows.entries()) {
    if (alive.has(prof.id)) continue;
    const list = STORIES[prof.username] ?? [];
    if (!list.length) continue;
    // Clear the old ones (and what hung off them) before posting new ones.
    const old = await db.query(`DELETE FROM social_stories WHERE user_id = $1 RETURNING id`, [prof.id]);
    const oldIds = old.rows.map((r) => r.id);
    if (oldIds.length) {
      await db.query(`DELETE FROM social_story_likes WHERE story_id = ANY($1::uuid[])`, [oldIds]);
      await db.query(`DELETE FROM social_story_comments WHERE story_id = ANY($1::uuid[])`, [oldIds]);
      await db.query(`DELETE FROM social_story_views WHERE story_id = ANY($1::uuid[])`, [oldIds]);
    }
    for (const [k, s] of list.entries()) {
      // Posted a little while ago, staggered so the "1h / 3h" labels look natural.
      const hoursAgo = 1 + ((i * 2 + k) % 5);
      const r = await db.query(
        `INSERT INTO social_stories (user_id, media_url, caption, created_at, expires_at)
         VALUES ($1, $2, $3, now() - make_interval(hours => $4), now() - make_interval(hours => $4) + interval '24 hours')
         RETURNING id`,
        [prof.id, img(s.photo), s.caption, hoursAgo],
      );
      const storyId = r.rows[0].id;
      made++;
      // A few likes and comments from the other demo profiles.
      const others = present.rows.filter((o) => o.id !== prof.id);
      for (const [n, o] of others.entries()) {
        if ((n + k + i) % 2 === 0) {
          await db.query(`INSERT INTO social_story_likes (story_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [storyId, o.id]);
        }
        if ((n + k + i) % 3 === 0) {
          await db.query(
            `INSERT INTO social_story_comments (story_id, user_id, body, created_at)
             VALUES ($1, $2, $3, now() - make_interval(mins => $4))`,
            [storyId, o.id, COMMENTS[(n + k + i) % COMMENTS.length], 5 + n * 7],
          );
        }
      }
    }
  }
  if (made) logger.log(`Demo stories refreshed (${made} stories)`);
}

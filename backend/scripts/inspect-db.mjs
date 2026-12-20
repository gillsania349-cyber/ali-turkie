import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const envPath = path.resolve(process.cwd(), '../.env');
for (const line of fs.readFileSync(envPath, 'utf8').split(/\n/)) {
  const t = line.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i < 0) continue;
  const k = t.slice(0, i).trim();
  if (!process.env[k]) process.env[k] = t.slice(i + 1).trim();
}

const client = new pg.Client({
  host: process.env.NEW_SUPABASE_POOLER_HOST || 'aws-0-ap-northeast-1.pooler.supabase.com',
  port: Number(process.env.NEW_SUPABASE_DB_PORT || 5432),
  user: 'postgres.bvnyoxmzirzqykbuzhnq',
  password: process.env.NEW_SUPABASE_DB_PASSWORD,
  database: 'postgres',
  ssl: { rejectUnauthorized: false },
});

await client.connect();
const r = await client.query(`
  SELECT count(*)::int AS n FROM retail_products p
  WHERE p.status = 'active' AND p.name NOT ILIKE 'Demo%'
  AND EXISTS (
    SELECT 1 FROM retail_product_images img
    WHERE img.product_id = p.id AND img.image_url NOT ILIKE '%placehold.co%'
  )
`);
console.log('retail_listable', r.rows[0].n);
for (const t of ['social_post_media', 'social_products', 'social_reels', 'users', 'social_live_sessions']) {
  const r = await client.query(
    `SELECT column_name FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position`,
    [t],
  );
  console.log(t, r.rows.map((x) => x.column_name).join(', ') || 'MISSING');
}
await client.end();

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
const post = await client.query(`SELECT * FROM social_posts LIMIT 1`);
console.log('post keys', Object.keys(post.rows[0] || {}));
const media = await client.query(`SELECT * FROM social_product_media LIMIT 1`);
console.log('product media sample', media.rows[0]);
const reel = await client.query(`SELECT * FROM social_reels LIMIT 1`);
console.log('reel keys', Object.keys(reel.rows[0] || {}));
const prod = await client.query(`SELECT id, title, status, listing_type FROM social_products LIMIT 3`);
console.log('products', prod.rows);
await client.end();

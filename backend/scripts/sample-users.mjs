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
const u = await client.query(`SELECT id, full_name, email, avatar_url FROM users LIMIT 2`);
console.log('users', u.rows);
const lt = await client.query(
  `SELECT listing_type, count(*)::int AS n FROM social_products GROUP BY listing_type`,
);
console.log('listing types', lt.rows);
await client.end();

import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const email = process.argv[2];
if (!email) {
  console.error('Usage: node scripts/set-admin.mjs email');
  process.exit(1);
}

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
const found = await client.query(
  `SELECT id, email, is_admin FROM local_accounts WHERE lower(email) = lower($1)`,
  [email],
);
if (!found.rows[0]) {
  console.log('NOT_FOUND');
} else {
  const updated = await client.query(
    `UPDATE local_accounts SET is_admin = true WHERE lower(email) = lower($1) RETURNING id, email, is_admin`,
    [email],
  );
  console.log(JSON.stringify(updated.rows[0]));
}
await client.end();

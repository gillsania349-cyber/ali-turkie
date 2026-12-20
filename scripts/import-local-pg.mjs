#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const require = createRequire(path.join(ROOT, 'backend', 'package.json'));
const pg = require('pg');
const DUMP = path.join(ROOT, 'data-export', 'supabase-migration');
const DATABASE_URL =
  process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:5433/pacha';

const summary = JSON.parse(fs.readFileSync(path.join(DUMP, 'summary.json'), 'utf8'));
let schema = fs.readFileSync(path.join(DUMP, 'schema.sql'), 'utf8');
schema = schema
  .split(/\r?\n/)
  .filter(
    (l) =>
      !/ROW LEVEL SECURITY|CREATE POLICY|TO anon|TO service_role|TO authenticated/i.test(l),
  )
  .join('\n');

function quoteIdent(name) {
  if (/^[a-z_][a-z0-9_]*$/.test(name)) return name;
  return `"${name.replace(/"/g, '""')}"`;
}

function sqlLiteral(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'NULL';
  if (typeof value === 'object') {
    return `'${JSON.stringify(value).replace(/'/g, "''")}'::jsonb`;
  }
  return `'${String(value).replace(/'/g, "''")}'`;
}

function inferPgType(values) {
  const nonNull = values.filter((v) => v !== null && v !== undefined);
  if (nonNull.length === 0) return 'text';
  if (nonNull.every((v) => typeof v === 'boolean')) return 'boolean';
  if (nonNull.every((v) => typeof v === 'number' && Number.isInteger(v))) return 'bigint';
  if (nonNull.every((v) => typeof v === 'number')) return 'double precision';
  if (nonNull.every((v) => typeof v === 'object')) return 'jsonb';
  if (
    nonNull.every(
      (v) =>
        typeof v === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v),
    )
  ) {
    return 'uuid';
  }
  if (nonNull.every((v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v))) {
    return 'timestamptz';
  }
  return 'text';
}

async function ensureColumns(client, table, rows) {
  const cols = new Map();
  for (const row of rows) {
    for (const [k, v] of Object.entries(row)) {
      if (!cols.has(k)) cols.set(k, []);
      cols.get(k).push(v);
    }
  }
  for (const [name, values] of cols) {
    const type = name === 'id' ? 'uuid' : inferPgType(values);
    await client.query(
      `ALTER TABLE public.${quoteIdent(table)} ADD COLUMN IF NOT EXISTS ${quoteIdent(name)} ${type}`,
    );
  }
}

const order = [
  'categories',
  'subcategories',
  'users',
  'wholesale_brands',
  'retail_brands',
  'wholesale_products',
  'wholesale_product_images',
  'wholesale_product_variations',
  'wholesale_product_pack_sizes',
  'retail_products',
  'retail_product_images',
  'retail_product_variations',
  'retail_product_inventory',
  'wholesale_orders',
  'wholesale_order_items',
  'retail_orders',
  'retail_order_items',
  'payment_transactions',
  'social_products',
  'social_product_media',
  'social_product_variations',
  'social_posts',
  'social_comments',
  'social_likes',
  'social_follows',
  'social_saves',
  'social_shares',
  'social_views',
  'social_reels',
  'social_live_sessions',
  'social_live_messages',
  'social_notifications',
  'social_messages',
];

const client = new pg.Client({ connectionString: DATABASE_URL });
await client.connect();
console.log('Connected', DATABASE_URL.replace(/:[^:@/]+@/, ':***@'));

try {
  await client.query('BEGIN');
  await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public; CREATE EXTENSION IF NOT EXISTS pgcrypto;');
  await client.query(schema);
  console.log('Schema applied');

  const names = Object.keys(summary.tables).filter((t) =>
    ['ok', 'rebuilt_from_export'].includes(summary.tables[t].status),
  );
  const ordered = [
    ...order.filter((t) => names.includes(t)),
    ...names.filter((t) => !order.includes(t)),
  ];

  for (const table of ordered) {
    const rows = JSON.parse(fs.readFileSync(path.join(DUMP, `${table}.json`), 'utf8'));
    if (!rows.length) {
      console.log(`skip ${table}`);
      continue;
    }
    await ensureColumns(client, table, rows);
    const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    const colList = cols.map(quoteIdent).join(', ');
    let inserted = 0;
    for (let i = 0; i < rows.length; i += 50) {
      const batch = rows.slice(i, i + 50);
      const values = batch
        .map(
          (row) =>
            `(${cols
              .map((c) => sqlLiteral(row[c]))
              .join(',')})`,
        )
        .join(',\n');
      await client.query(
        `INSERT INTO public.${table} (${colList}) VALUES ${values} ON CONFLICT (id) DO NOTHING`,
      );
      inserted += batch.length;
    }
    console.log(`import ${table}: ${inserted}`);
  }

  await client.query('COMMIT');
  const counts = await client.query(`
    SELECT
      (SELECT count(*)::int FROM wholesale_products) AS wholesale_products,
      (SELECT count(*)::int FROM retail_products) AS retail_products,
      (SELECT count(*)::int FROM categories) AS categories
  `);
  console.log('counts', counts.rows[0]);
  console.log('Import complete');
} catch (err) {
  await client.query('ROLLBACK');
  console.error(err);
  process.exitCode = 1;
} finally {
  await client.end();
}

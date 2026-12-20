#!/usr/bin/env node
/**
 * Migrate public schema data from old Gedikpascha Supabase → new project.
 *
 * Usage:
 *   node scripts/migrate-supabase.mjs export
 *   node scripts/migrate-supabase.mjs import
 *
 * Env for import:
 *   NEW_SUPABASE_DB_PASSWORD  (required) — from Dashboard → Project Settings → Database
 *   Or NEW_SUPABASE_DB_URL    full postgres connection string
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DUMP_DIR = path.join(ROOT, 'data-export', 'supabase-migration');

/** Keys come from the environment (.env), never from the code. */
function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} in your environment (.env) before running this script.`);
  return value;
}

const OLD = {
  url: process.env.OLD_SUPABASE_URL || 'https://iwsayftvjfvgkbszmnpn.supabase.co',
  key:
    requireEnv('OLD_SUPABASE_ANON_KEY'),
};

const NEW = {
  url: process.env.NEW_SUPABASE_URL || 'https://bvnyoxmzirzqykbuzhnq.supabase.co',
  anon:
    requireEnv('NEW_SUPABASE_ANON_KEY'),
  service:
    requireEnv('NEW_SUPABASE_SERVICE_ROLE_KEY'),
  ref: 'bvnyoxmzirzqykbuzhnq',
  poolerHost: process.env.NEW_SUPABASE_POOLER_HOST || 'aws-0-ap-northeast-1.pooler.supabase.com',
};

/** Tables known on the old project (discovered via REST). */
const TABLES = [
  'categories',
  'subcategories',
  'users',
  'wholesale_products',
  'wholesale_product_images',
  'wholesale_product_variations',
  'wholesale_product_pack_sizes',
  'wholesale_orders',
  'wholesale_order_items',
  'retail_orders',
  'retail_order_items',
  'payment_transactions',
  'social_posts',
  'social_products',
  'social_product_media',
  'social_product_variations',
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

/** RLS-blocked for anon — rebuild from API data-export. */
const REBUILD_FROM_EXPORT = [
  'wholesale_brands',
  'retail_brands',
  'retail_products',
  'retail_product_images',
  'retail_product_variations',
  'retail_product_inventory',
];

const PAGE = 1000;

function headers(key) {
  return { apikey: key, Authorization: `Bearer ${key}`, Prefer: 'count=exact' };
}

async function fetchAllRows(table) {
  const all = [];
  let from = 0;
  for (;;) {
    const to = from + PAGE - 1;
    const res = await fetch(`${OLD.url}/rest/v1/${table}?select=*&order=id.asc`, {
      headers: { ...headers(OLD.key), Range: `${from}-${to}` },
    });
    if (res.status === 404) return { status: 404, rows: [] };
    if (res.status === 401 || res.status === 403) {
      const body = await res.text();
      return { status: res.status, rows: [], error: body };
    }
    if (!res.ok) {
      throw new Error(`${table}: HTTP ${res.status} ${await res.text()}`);
    }
    const rows = await res.json();
    all.push(...rows);
    if (rows.length < PAGE) break;
    from += PAGE;
  }
  return { status: 200, rows: all };
}

function snakeBrand(b) {
  return {
    id: b.id,
    user_id: b.userId ?? b.user_id ?? null,
    brand_name: b.brandName ?? b.brand_name ?? null,
    display_name: b.displayName ?? b.display_name ?? null,
    description: b.description ?? null,
    country: b.country ?? null,
    contact_email: b.contactEmail ?? b.contact_email ?? null,
    phone: b.phone ?? null,
    website: b.website ?? null,
    logo_url: b.logoUrl ?? b.logo_url ?? null,
    cover_image_url: b.coverImageUrl ?? b.cover_image_url ?? null,
    category: b.category ?? null,
    category_name: b.categoryName ?? b.category_name ?? null,
    status: b.status ?? null,
    rejection_reason: b.rejectionReason ?? b.rejection_reason ?? null,
    total_followers: b.totalFollowers ?? b.total_followers ?? b.followersCount ?? null,
    total_products: b.totalProducts ?? b.total_products ?? null,
    created_at: b.createdAt ?? b.created_at ?? null,
    updated_at: b.updatedAt ?? b.updated_at ?? null,
  };
}

async function rebuildFromExport() {
  const out = {};

  const wholesaleBrands = JSON.parse(
    await fs.readFile(path.join(ROOT, 'data-export/wholesale/brands/index.json'), 'utf8'),
  );
  out.wholesale_brands = (wholesaleBrands.brands || wholesaleBrands || []).map(snakeBrand);

  const retailBrands = JSON.parse(
    await fs.readFile(path.join(ROOT, 'data-export/retail/brands/index.json'), 'utf8'),
  );
  out.retail_brands = (retailBrands.brands || retailBrands || []).map(snakeBrand);

  const retailIndex = JSON.parse(
    await fs.readFile(path.join(ROOT, 'data-export/retail/products/index.json'), 'utf8'),
  );
  const products = retailIndex.products || retailIndex || [];
  const retail_products = [];
  const retail_product_images = [];
  const retail_product_variations = [];
  const retail_product_inventory = [];

  const slugDir = path.join(ROOT, 'data-export/retail/products/by-slug');
  let detailFiles = [];
  try {
    detailFiles = await fs.readdir(slugDir);
  } catch {
    detailFiles = [];
  }

  const byId = new Map();
  for (const file of detailFiles.filter((f) => f.endsWith('.json'))) {
    const detail = JSON.parse(await fs.readFile(path.join(slugDir, file), 'utf8'));
    const p = detail.product || detail;
    if (p?.id) byId.set(p.id, p);
  }

  for (const summary of products) {
    const p = byId.get(summary.id) || summary;
    const {
      retail_brands: _rb,
      retail_product_images: imgs,
      retail_product_variations: vars,
      retail_product_inventory: inv,
      related_products: _rel,
      images: _images,
      variations: _variations,
      ...row
    } = p;

    // Keep only scalar / json columns
    const clean = {};
    for (const [k, v] of Object.entries(row)) {
      if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
        // nested object that's not a known array relation — keep as jsonb later
        if (k === 'product_details' || k === 'shipping_info' || k === 'size_chart') {
          clean[k] = v;
        }
      } else if (!Array.isArray(v) || k === 'meta_keywords') {
        clean[k] = v;
      }
    }
    retail_products.push(clean);

    for (const img of imgs || p.retail_product_images || []) {
      retail_product_images.push({
        id: img.id,
        product_id: img.product_id || p.id,
        image_url: img.image_url || img.url,
        alt_text: img.alt_text ?? null,
        is_primary: img.is_primary ?? false,
        display_order: img.display_order ?? img.sort_order ?? 0,
        created_at: img.created_at ?? null,
        updated_at: img.updated_at ?? null,
      });
    }

    for (const v of vars || p.retail_product_variations || []) {
      retail_product_variations.push({
        ...v,
        product_id: v.product_id || p.id,
      });
    }

    for (const i of inv || p.retail_product_inventory || []) {
      retail_product_inventory.push({
        ...i,
        product_id: i.product_id || p.id,
      });
    }
  }

  out.retail_products = retail_products;
  out.retail_product_images = retail_product_images;
  out.retail_product_variations = retail_product_variations;
  out.retail_product_inventory = retail_product_inventory;
  return out;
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
  if (
    nonNull.every(
      (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v),
    )
  ) {
    return 'timestamptz';
  }
  return 'text';
}

function buildCreateTableSql(table, rows) {
  const cols = new Map();
  for (const row of rows) {
    for (const [k, v] of Object.entries(row)) {
      if (!cols.has(k)) cols.set(k, []);
      cols.get(k).push(v);
    }
  }
  if (cols.size === 0) {
    return `CREATE TABLE IF NOT EXISTS public.${table} (id uuid PRIMARY KEY DEFAULT gen_random_uuid());`;
  }

  const parts = [];
  for (const [name, values] of cols) {
    let type = inferPgType(values);
    if (name === 'id' && type === 'uuid') {
      parts.unshift(`id uuid PRIMARY KEY`);
      continue;
    }
    if (name === 'id') {
      parts.unshift(`id ${type} PRIMARY KEY`);
      continue;
    }
    parts.push(`${quoteIdent(name)} ${type}`);
  }
  return `CREATE TABLE IF NOT EXISTS public.${table} (\n  ${parts.join(',\n  ')}\n);`;
}

function quoteIdent(name) {
  if (/^[a-z_][a-z0-9_]*$/.test(name)) return name;
  return `"${name.replace(/"/g, '""')}"`;
}

function sqlLiteral(value, typeHint) {
  if (value === null || value === undefined) return 'NULL';
  if (typeHint === 'jsonb' || (typeof value === 'object' && value !== null)) {
    return `${pgClientEscape(JSON.stringify(value))}::jsonb`;
  }
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'NULL';
  return pgClientEscape(String(value));
}

function pgClientEscape(s) {
  return `'${s.replace(/'/g, "''")}'`;
}

async function cmdExport() {
  await fs.mkdir(DUMP_DIR, { recursive: true });
  const summary = { exportedAt: new Date().toISOString(), tables: {} };

  for (const table of TABLES) {
    process.stdout.write(`export ${table}... `);
    const { status, rows, error } = await fetchAllRows(table);
    if (status === 401 || status === 403) {
      console.log(`blocked (${status})`);
      summary.tables[table] = { status: 'blocked', error };
      continue;
    }
    await fs.writeFile(path.join(DUMP_DIR, `${table}.json`), JSON.stringify(rows, null, 2));
    summary.tables[table] = { status: 'ok', count: rows.length };
    console.log(`${rows.length} rows`);
  }

  console.log('\nRebuilding RLS-blocked tables from data-export...');
  const rebuilt = await rebuildFromExport();
  for (const table of REBUILD_FROM_EXPORT) {
    const rows = rebuilt[table] || [];
    await fs.writeFile(path.join(DUMP_DIR, `${table}.json`), JSON.stringify(rows, null, 2));
    summary.tables[table] = { status: 'rebuilt_from_export', count: rows.length };
    console.log(`  ${table}: ${rows.length} rows`);
  }

  // Schema SQL
  const allTables = [...TABLES, ...REBUILD_FROM_EXPORT];
  const ddl = [
    '-- Auto-generated schema for Gedikpascha Supabase migration',
    'CREATE EXTENSION IF NOT EXISTS "pgcrypto";',
    '',
  ];
  for (const table of allTables) {
    try {
      const rows = JSON.parse(await fs.readFile(path.join(DUMP_DIR, `${table}.json`), 'utf8'));
      ddl.push(buildCreateTableSql(table, rows));
      ddl.push(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
      ddl.push(
        `DO $$ BEGIN CREATE POLICY "allow_read_anon_${table}" ON public.${table} FOR SELECT TO anon, authenticated USING (true); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
      );
      ddl.push(
        `DO $$ BEGIN CREATE POLICY "allow_all_service_${table}" ON public.${table} FOR ALL TO service_role USING (true) WITH CHECK (true); EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
      );
      ddl.push('');
    } catch {
      /* skip missing */
    }
  }
  await fs.writeFile(path.join(DUMP_DIR, 'schema.sql'), ddl.join('\n'));
  await fs.writeFile(path.join(DUMP_DIR, 'summary.json'), JSON.stringify(summary, null, 2));
  console.log(`\nDump written to ${DUMP_DIR}`);
}

async function getDbClient() {
  if (process.env.NEW_SUPABASE_DB_URL) {
    return new pg.Client({
      connectionString: process.env.NEW_SUPABASE_DB_URL,
      ssl: { rejectUnauthorized: false },
    });
  }
  const password = process.env.NEW_SUPABASE_DB_PASSWORD;
  if (!password) {
    throw new Error(
      'Set NEW_SUPABASE_DB_PASSWORD (Dashboard → Project Settings → Database → Database password) or NEW_SUPABASE_DB_URL',
    );
  }
  return new pg.Client({
    host: NEW.poolerHost,
    port: 6543,
    user: `postgres.${NEW.ref}`,
    password,
    database: 'postgres',
    ssl: { rejectUnauthorized: false },
  });
}

async function cmdImport() {
  const summary = JSON.parse(await fs.readFile(path.join(DUMP_DIR, 'summary.json'), 'utf8'));
  const schema = await fs.readFile(path.join(DUMP_DIR, 'schema.sql'), 'utf8');
  const client = await getDbClient();
  await client.connect();
  console.log('Connected to new Supabase Postgres');

  try {
    await client.query('BEGIN');
    await client.query(schema);
    console.log('Schema applied');

    const tableNames = Object.keys(summary.tables).filter(
      (t) => summary.tables[t].status === 'ok' || summary.tables[t].status === 'rebuilt_from_export',
    );

    // Insert in dependency-friendly order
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

    const ordered = [
      ...order.filter((t) => tableNames.includes(t)),
      ...tableNames.filter((t) => !order.includes(t)),
    ];

    for (const table of ordered) {
      const rows = JSON.parse(await fs.readFile(path.join(DUMP_DIR, `${table}.json`), 'utf8'));
      if (!rows.length) {
        console.log(`skip ${table} (empty)`);
        continue;
      }
      const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
      const colList = cols.map(quoteIdent).join(', ');
      let inserted = 0;
      const batchSize = 50;
      for (let i = 0; i < rows.length; i += batchSize) {
        const batch = rows.slice(i, i + batchSize);
        const values = batch
          .map((row) => {
            const cells = cols.map((c) => {
              const v = row[c];
              if (v !== null && typeof v === 'object') return sqlLiteral(v, 'jsonb');
              return sqlLiteral(v);
            });
            return `(${cells.join(',')})`;
          })
          .join(',\n');
        const sql = `INSERT INTO public.${table} (${colList}) VALUES ${values} ON CONFLICT (id) DO NOTHING`;
        await client.query(sql);
        inserted += batch.length;
      }
      console.log(`import ${table}: ${inserted} rows`);
    }

    await client.query('COMMIT');
    console.log('\nImport complete.');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    await client.end();
  }

  // Point check via REST
  const res = await fetch(`${NEW.url}/rest/v1/categories?select=id&limit=1`, {
    headers: headers(NEW.service),
  });
  console.log('REST check categories:', res.status, await res.text());
}

const cmd = process.argv[2] || 'export';
if (cmd === 'export') {
  await cmdExport();
} else if (cmd === 'import') {
  await cmdImport();
} else {
  console.error('Usage: node scripts/migrate-supabase.mjs [export|import]');
  process.exit(1);
}

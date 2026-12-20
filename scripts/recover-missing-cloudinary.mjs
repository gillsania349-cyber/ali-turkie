import fs from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { v2 as cloudinary } from 'cloudinary';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOG_PATH = path.join(ROOT, 'data-export', 'cloudinary-upload-log.json');
const OUT_DIR = path.join(ROOT, 'data-export', 'images', 'recovered');

function loadEnv() {
  const raw = readFileSync(path.join(ROOT, '.env'), 'utf8');
  const get = (k) => {
    const m = raw.match(new RegExp('^' + k + '=(.*)$', 'm'));
    return m ? m[1].trim().replace(/^"|"$/g, '') : '';
  };
  return get;
}

function publicIdOf(url) {
  const match = url.split('?')[0].match(/\/v\d+\/(.+)$/i);
  if (!match) return '';
  return match[1].replace(/\.(jpg|jpeg|png|gif|webp|avif|svg)$/i, '');
}

const get = loadEnv();
cloudinary.config({
  cloud_name: get('CLOUDINARY_CLOUD_NAME'),
  api_key: get('CLOUDINARY_API_KEY'),
  api_secret: get('CLOUDINARY_API_SECRET'),
});

const client = new pg.Client({
  host: 'aws-0-ap-northeast-1.pooler.supabase.com',
  port: 5432,
  user: 'postgres.bvnyoxmzirzqykbuzhnq',
  password: get('NEW_SUPABASE_DB_PASSWORD'),
  database: 'postgres',
  ssl: { rejectUnauthorized: false },
});
await client.connect();
const rows = await client.query(`
  SELECT image_url FROM wholesale_product_images WHERE image_url LIKE '%res.cloudinary.com%'
  UNION
  SELECT image_url FROM retail_product_images WHERE image_url LIKE '%res.cloudinary.com%'
`);
await client.end();

const log = JSON.parse(await fs.readFile(LOG_PATH, 'utf8'));
log.uploaded = log.uploaded || {};
const seen = new Set();
const missing = [];
for (const row of rows.rows) {
  const publicId = publicIdOf(row.image_url);
  if (!publicId || log.uploaded[publicId] || seen.has(publicId)) continue;
  seen.add(publicId);
  missing.push({ url: row.image_url, publicId });
}
console.log('missing public ids', missing.length);
await fs.mkdir(OUT_DIR, { recursive: true });

let ok = 0;
let fail = 0;
for (const item of missing) {
  const ext = (item.url.split('?')[0].match(/\.(jpg|jpeg|png|gif|webp|avif)$/i) || [, 'jpg'])[1];
  const file = path.join(OUT_DIR, item.publicId.replace(/[\\/]/g, '__') + '.' + ext);
  try {
    const res = await fetch(item.url);
    if (!res.ok) throw new Error('download ' + res.status);
    await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
    const uploaded = await cloudinary.uploader.upload(file, {
      public_id: item.publicId,
      overwrite: true,
      resource_type: 'image',
      invalidate: true,
    });
    log.uploaded[item.publicId] = { oldUrl: item.url, newUrl: uploaded.secure_url, publicId: item.publicId, localPath: file };
    ok++;
    console.log('ok', ok, item.publicId);
  } catch (err) {
    fail++;
    console.log('fail', item.publicId, err.message);
  }
  if ((ok + fail) % 10 === 0) await fs.writeFile(LOG_PATH, JSON.stringify(log));
}
await fs.writeFile(LOG_PATH, JSON.stringify(log));
console.log('done ok', ok, 'fail', fail);

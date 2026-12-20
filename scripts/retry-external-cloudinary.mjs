import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v2 as cloudinary } from 'cloudinary';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function loadEnv() {
  const raw = await fs.readFile(path.join(ROOT, '.env'), 'utf8');
  for (const line of raw.split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i < 0) continue;
    process.env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
}

function publicIdFromLocal(localPath) {
  const normalized = localPath.replace(/\\/g, '/').replace(/^images\//, '');
  const withoutExt = normalized.replace(/\.(jpg|jpeg|png|gif|webp|avif|svg)$/i, '');
  return `gedikpascha/${withoutExt}`;
}

await loadEnv();
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const manifest = JSON.parse(await fs.readFile(path.join(ROOT, 'data-export/images/image-manifest.json'), 'utf8'));
const logPath = path.join(ROOT, 'data-export/cloudinary-upload-log.json');
const log = JSON.parse(await fs.readFile(logPath, 'utf8'));

const external = manifest.filter(
  (e) => e.status === 'downloaded' && !e.url.includes('res.cloudinary.com/dn1mb1pig'),
);

let ok = 0;
let fail = 0;

for (const entry of external) {
  const publicId = publicIdFromLocal(entry.localPath);
  if (log.uploaded[publicId]) continue;

  const localFile = path.join(ROOT, 'data-export', entry.localPath.replace(/\\/g, path.sep));
  try {
    const result = await cloudinary.uploader.upload(localFile, {
      public_id: publicId,
      overwrite: true,
      resource_type: 'auto',
    });
    log.uploaded[publicId] = {
      oldUrl: entry.url,
      newUrl: result.secure_url,
      publicId,
      localPath: entry.localPath,
    };
    log.urlMapping.push({
      oldUrl: entry.url,
      newUrl: result.secure_url,
      publicId,
      entityId: entry.entityId,
      category: entry.category,
    });
    ok++;
    console.log(`✓ ${publicId}`);
  } catch (err) {
    fail++;
    console.error(`✗ ${publicId}: ${err.message}`);
  }
}

await fs.writeFile(logPath, JSON.stringify(log, null, 2));
await fs.writeFile(path.join(ROOT, 'data-export/cloudinary-url-mapping.json'), JSON.stringify(log.urlMapping, null, 2));
console.log(JSON.stringify({ ok, fail, totalExternal: external.length }, null, 2));

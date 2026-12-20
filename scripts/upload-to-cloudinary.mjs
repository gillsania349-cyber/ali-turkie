#!/usr/bin/env node
/**
 * Upload exported images from data-export/images/ to a new Cloudinary account.
 * Preserves folder paths (public_id) from the old Cloudinary URLs.
 *
 * Usage: npm run upload:cloudinary
 * Env:   CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v2 as cloudinary } from 'cloudinary';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const EXPORT_DIR = path.join(ROOT, 'data-export');
const MANIFEST_PATH = path.join(EXPORT_DIR, 'images', 'image-manifest.json');
const UPLOAD_LOG_PATH = path.join(EXPORT_DIR, 'cloudinary-upload-log.json');
const URL_MAP_PATH = path.join(EXPORT_DIR, 'cloudinary-url-mapping.json');

const CONCURRENCY = Number(process.env.CLOUDINARY_UPLOAD_CONCURRENCY || 3);
const OLD_CLOUD = 'dn1mb1pig';

async function loadEnv() {
  const envPath = path.join(ROOT, '.env');
  try {
    const raw = await fs.readFile(envPath, 'utf8');
    for (const line of raw.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const value = trimmed.slice(eq + 1).trim();
      if (!process.env[key]) process.env[key] = value;
    }
  } catch {
    // ignore
  }
}

function extractPublicId(oldUrl, localPath, category) {
  const withoutQuery = oldUrl.split('?')[0];
  const v1Match = withoutQuery.match(/\/v1\/(.+)$/i);
  if (v1Match) {
    return v1Match[1].replace(/\.(jpg|jpeg|png|gif|webp|avif|svg)$/i, '');
  }
  const uploadMatch = withoutQuery.match(/\/upload\/(?:[^/]+\/)*v\d+\/(.+)$/i);
  if (uploadMatch) {
    return uploadMatch[1].replace(/\.(jpg|jpeg|png|gif|webp|avif|svg)$/i, '');
  }
  // External URLs (Pexels, Unsplash, etc.) — derive path from local export layout
  if (localPath) {
    const normalized = localPath.replace(/\\/g, '/').replace(/^images\//, '');
    const withoutExt = normalized.replace(/\.(jpg|jpeg|png|gif|webp|avif|svg)$/i, '');
    return `gedikpascha/${withoutExt}`;
  }
  return null;
}

function buildNewUrl(cloudName, publicId, format) {
  const ext = format || 'jpg';
  return `https://res.cloudinary.com/${cloudName}/image/upload/v1/${publicId}.${ext}`;
}

async function loadProgress() {
  try {
    const raw = await fs.readFile(UPLOAD_LOG_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return { uploaded: {}, failed: {}, urlMapping: [] };
  }
}

async function saveProgress(progress) {
  await fs.writeFile(UPLOAD_LOG_PATH, JSON.stringify(progress, null, 2), 'utf8');
  await fs.writeFile(URL_MAP_PATH, JSON.stringify(progress.urlMapping, null, 2), 'utf8');
}

async function uploadOne(entry, cloudName, progress) {
  const localFile = path.join(EXPORT_DIR, entry.localPath.replace(/\\/g, path.sep));
  const publicId = extractPublicId(entry.url, entry.localPath, entry.category);

  if (!publicId) {
    return { ...entry, status: 'failed', error: 'Could not parse public_id from URL' };
  }

  if (progress.uploaded[publicId]) {
    return {
      ...entry,
      status: 'skipped-existing',
      publicId,
      newUrl: progress.uploaded[publicId].newUrl,
    };
  }

  try {
    await fs.access(localFile);
  } catch {
    return { ...entry, status: 'failed', error: `Local file missing: ${localFile}`, publicId };
  }

  try {
    const result = await cloudinary.uploader.upload(localFile, {
      public_id: publicId,
      overwrite: true,
      resource_type: 'auto',
      invalidate: true,
    });

    const newUrl = result.secure_url;
    progress.uploaded[publicId] = {
      oldUrl: entry.url,
      newUrl,
      publicId,
      localPath: entry.localPath,
    };
    progress.urlMapping.push({
      oldUrl: entry.url,
      newUrl,
      publicId,
      entityId: entry.entityId,
      category: entry.category,
    });

    return { ...entry, status: 'uploaded', publicId, newUrl };
  } catch (err) {
    progress.failed[publicId] = { error: err.message, oldUrl: entry.url };
    return { ...entry, status: 'failed', publicId, error: err.message };
  }
}

async function main() {
  await loadEnv();

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    console.error('Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET in .env');
    process.exit(1);
  }

  if (apiKey === apiSecret) {
    console.warn('WARNING: API Key and API Secret appear identical — check your .env (secret is usually longer).');
  }

  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });

  console.log(`Uploading to Cloudinary cloud: ${cloudName}`);
  console.log(`Replacing old cloud: ${OLD_CLOUD}\n`);

  const manifest = JSON.parse(await fs.readFile(MANIFEST_PATH, 'utf8'));
  const progress = await loadProgress();
  const retryFailed = process.argv.includes('--retry-failed');
  const toUpload = manifest.filter((e) => {
    if (e.status !== 'downloaded') return false;
    if (!retryFailed) return true;
    const pid = extractPublicId(e.url, e.localPath, e.category);
    return pid && progress.failed[pid];
  });

  console.log(`Images to process: ${toUpload.length} (${Object.keys(progress.uploaded).length} already uploaded)\n`);

  let index = 0;
  let uploaded = 0;
  let failed = 0;
  let skipped = 0;

  async function worker() {
    while (index < toUpload.length) {
      const current = index++;
      const entry = toUpload[current];
      const result = await uploadOne(entry, cloudName, progress);

      if (result.status === 'uploaded') {
        uploaded++;
        console.log(`✓ [${uploaded + failed + skipped}/${toUpload.length}] ${result.publicId}`);
      } else if (result.status === 'skipped-existing') {
        skipped++;
      } else {
        failed++;
        console.error(`✗ ${result.publicId || entry.localPath}: ${result.error}`);
      }

      if ((uploaded + failed + skipped) % 25 === 0) {
        await saveProgress(progress);
      }
    }
  }

  const workers = Array.from({ length: Math.min(CONCURRENCY, toUpload.length) }, () => worker());
  await Promise.all(workers);
  await saveProgress(progress);

  const summary = {
    cloudName,
    oldCloud: OLD_CLOUD,
    total: toUpload.length,
    uploaded,
    skipped,
    failed,
    completedAt: new Date().toISOString(),
    mappingFile: 'data-export/cloudinary-url-mapping.json',
  };

  await fs.writeFile(
    path.join(EXPORT_DIR, 'cloudinary-upload-summary.json'),
    JSON.stringify(summary, null, 2),
    'utf8',
  );

  console.log('\nUpload complete!');
  console.log(JSON.stringify(summary, null, 2));

  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Upload failed:', err);
  process.exit(1);
});

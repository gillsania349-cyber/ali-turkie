#!/usr/bin/env node
/**
 * Export all catalog data from the backend API and download product/brand images
 * (Cloudinary, Supabase Storage, etc.) into ./data-export/
 *
 * Usage: node scripts/export-all-data.mjs
 * Env:   API_URL (default: https://gedikpascha-backend-dtvm.onrender.com)
 *        EXPORT_DIR (default: ./data-export)
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const API_URL = (process.env.API_URL || 'https://gedikpascha-backend-dtvm.onrender.com').replace(/\/$/, '');
const EXPORT_DIR = path.resolve(ROOT, process.env.EXPORT_DIR || 'data-export');
const PAGE_LIMIT = Number(process.env.EXPORT_PAGE_LIMIT || 100);
const IMAGE_CONCURRENCY = Number(process.env.EXPORT_IMAGE_CONCURRENCY || 5);
const FETCH_RETRIES = 3;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url, retries = FETCH_RETRIES) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(120_000),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      return await res.json();
    } catch (err) {
      if (attempt === retries) throw err;
      console.warn(`  retry ${attempt}/${retries} for ${url}: ${err.message}`);
      await sleep(1500 * attempt);
    }
  }
}

async function writeJson(relativePath, data) {
  const fullPath = path.join(EXPORT_DIR, relativePath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, JSON.stringify(data, null, 2), 'utf8');
}

async function paginateWholesaleProducts() {
  const all = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const data = await fetchJson(`${API_URL}/wholesale-products?page=${page}&limit=${PAGE_LIMIT}`);
    const products = data.products || [];
    all.push(...products);
    totalPages = data.pagination?.totalPages || 1;
    console.log(`  wholesale list page ${page}/${totalPages} (${products.length} items)`);
    page += 1;
  }

  return all;
}

async function paginateRetailProducts() {
  const all = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const data = await fetchJson(`${API_URL}/retail-products?page=${page}&limit=${PAGE_LIMIT}&status=active`);
    const products = data.products || [];
    all.push(...products);
    totalPages = data.pagination?.totalPages || 1;
    console.log(`  retail list page ${page}/${totalPages} (${products.length} items)`);
    page += 1;
  }

  return all;
}

async function paginateBrands(endpoint, label) {
  const all = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const data = await fetchJson(`${API_URL}${endpoint}?page=${page}&limit=${PAGE_LIMIT}`);
    const brands = data.brands || data.data || [];
    all.push(...brands);
    totalPages = data.pagination?.totalPages || (brands.length < PAGE_LIMIT ? page : page + 1);
    if (!data.pagination?.totalPages && brands.length < PAGE_LIMIT) break;
    console.log(`  ${label} page ${page} (${brands.length} items)`);
    page += 1;
    if (!data.pagination?.totalPages && brands.length === 0) break;
  }

  return all;
}

async function cursorPaginate(endpoint, label) {
  const all = [];
  const seenIds = new Set();
  const seenCursors = new Set();
  let cursor = null;
  let page = 1;
  const MAX_PAGES = Number(process.env.EXPORT_MAX_CURSOR_PAGES || 100);

  while (page <= MAX_PAGES) {
    const url = new URL(`${API_URL}${endpoint}`);
    url.searchParams.set('limit', String(PAGE_LIMIT));
    if (cursor) url.searchParams.set('cursor', cursor);

    const data = await fetchJson(url.toString());
    const results = data.results || data.products || [];
    const fresh = [];

    for (const item of results) {
      const id = item.id || item.slug;
      if (id && seenIds.has(id)) continue;
      if (id) seenIds.add(id);
      fresh.push(item);
    }

    all.push(...fresh);
    console.log(`  ${label} page ${page} (${results.length} fetched, ${fresh.length} new, ${all.length} total)`);

    const nextCursor = data.nextCursor || data.next_cursor || null;
    if (!nextCursor || results.length === 0 || fresh.length === 0) break;
    if (seenCursors.has(nextCursor)) {
      console.warn(`  ${label} stopped: repeated cursor`);
      break;
    }
    seenCursors.add(nextCursor);
    cursor = nextCursor;
    page += 1;
  }

  if (page > MAX_PAGES) {
    console.warn(`  ${label} stopped: reached max cursor pages (${MAX_PAGES})`);
  }

  return all;
}

function collectImageUrls(value, urls = new Set(), context = {}) {
  if (value == null) return urls;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^https?:\/\//i.test(trimmed) && /\.(jpg|jpeg|png|gif|webp|avif|svg)(\?|$)/i.test(trimmed)) {
      urls.add(trimmed);
    } else if (/^https?:\/\//i.test(trimmed) && /(cloudinary\.com|supabase\.co)/i.test(trimmed)) {
      urls.add(trimmed);
    }
    return urls;
  }

  if (Array.isArray(value)) {
    for (const item of value) collectImageUrls(item, urls, context);
    return urls;
  }

  if (typeof value === 'object') {
    for (const [key, val] of Object.entries(value)) {
      if (typeof val === 'string' && /url|image|logo|cover|avatar|media/i.test(key) && /^https?:\/\//i.test(val)) {
        urls.add(val);
      } else {
        collectImageUrls(val, urls, context);
      }
    }
  }

  return urls;
}

function urlToLocalPath(url, category, entityId, index) {
  try {
    const parsed = new URL(url.split('?')[0]);
    const extMatch = parsed.pathname.match(/\.(jpg|jpeg|png|gif|webp|avif|svg)$/i);
    const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
    const basename = path.basename(parsed.pathname).replace(/[^\w.-]/g, '_') || `image-${index}`;
    const safeId = String(entityId || 'unknown').replace(/[^\w.-]/g, '_');
    return path.join('images', category, safeId, `${String(index).padStart(2, '0')}-${basename}.${ext}`.replace(/\.(jpg|jpeg|png|gif|webp|avif|svg)\.\1$/i, '.$1'));
  } catch {
    return path.join('images', category, String(entityId || 'unknown'), `${index}.jpg`);
  }
}

async function downloadImage(url, relativePath) {
  const fullPath = path.join(EXPORT_DIR, relativePath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });

  try {
    await fs.access(fullPath);
    return { url, localPath: relativePath, status: 'skipped-existing' };
  } catch {
    // continue
  }

  for (let attempt = 1; attempt <= FETCH_RETRIES; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(120_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buffer = Buffer.from(await res.arrayBuffer());
      await fs.writeFile(fullPath, buffer);
      return { url, localPath: relativePath, status: 'downloaded', bytes: buffer.length };
    } catch (err) {
      if (attempt === FETCH_RETRIES) {
        return { url, localPath: relativePath, status: 'failed', error: err.message };
      }
      await sleep(1000 * attempt);
    }
  }
}

async function downloadImages(entries) {
  const manifest = [];
  let index = 0;

  async function worker() {
    while (index < entries.length) {
      const current = index;
      index += 1;
      const entry = entries[current];
      const result = await downloadImage(entry.url, entry.localPath);
      manifest.push({ ...entry, ...result });
      const icon = result.status === 'downloaded' ? '✓' : result.status === 'skipped-existing' ? '·' : '✗';
      console.log(`  ${icon} ${entry.localPath}`);
    }
  }

  const workers = Array.from({ length: Math.min(IMAGE_CONCURRENCY, entries.length) }, () => worker());
  await Promise.all(workers);
  return manifest;
}

function buildImageEntries(exportData) {
  const entries = [];
  const seen = new Set();

  const addFromRecord = (record, category, entityId) => {
    const urls = [...collectImageUrls(record)];
    urls.forEach((url, idx) => {
      const key = `${category}:${entityId}:${url}`;
      if (seen.has(key)) return;
      seen.add(key);
      entries.push({
        category,
        entityId,
        entityName: record.name || record.title || record.displayName || record.brandName || entityId,
        url,
        localPath: urlToLocalPath(url, category, entityId, idx + 1),
      });
    });
  };

  for (const product of exportData.wholesale.productsDetailed) {
    addFromRecord(product, 'wholesale', product.id || product.slug);
  }
  for (const product of exportData.retail.productsDetailed) {
    addFromRecord(product, 'retail', product.id || product.slug);
  }
  for (const product of exportData.social.productsDetailed) {
    addFromRecord(product, 'social', product.id || product.slug);
  }
  for (const brand of exportData.wholesale.brands) {
    addFromRecord(brand, 'wholesale-brands', brand.id || brand.brandName);
  }
  for (const brand of exportData.retail.brands) {
    addFromRecord(brand, 'retail-brands', brand.id || brand.brandName);
  }
  for (const category of exportData.taxonomy.categoriesAll || []) {
    addFromRecord(category, 'categories', category.id || category.slug);
    for (const sub of category.subcategories || []) {
      addFromRecord(sub, 'categories', sub.id || sub.slug);
    }
  }

  return entries;
}

async function main() {
  console.log(`Exporting catalog data from ${API_URL}`);
  console.log(`Output directory: ${EXPORT_DIR}\n`);

  await fs.mkdir(EXPORT_DIR, { recursive: true });

  const exportData = {
    manifest: {
      exportedAt: new Date().toISOString(),
      apiUrl: API_URL,
      note: 'Product catalog is served by the backend API. Supabase is used for social realtime only; all product data is included here via API export.',
    },
    taxonomy: {},
    wholesale: { brands: [], productsList: [], productsDetailed: [] },
    retail: { brands: [], productsList: [], productsDetailed: [] },
    social: { closetList: [], shopList: [], productsDetailed: [] },
  };

  console.log('Fetching taxonomy...');
  exportData.taxonomy.categoriesAll = await fetchJson(`${API_URL}/categories`);
  exportData.taxonomy.categoriesWholesale = await fetchJson(`${API_URL}/categories?scope=wholesale`);
  exportData.taxonomy.categoriesRetail = await fetchJson(`${API_URL}/categories?scope=retail`);
  exportData.taxonomy.categoriesSocial = await fetchJson(`${API_URL}/categories?scope=social`);
  try {
    exportData.taxonomy.socialTaxonomy = await fetchJson(`${API_URL}/social/taxonomy`);
  } catch (err) {
    console.warn(`  social taxonomy skipped: ${err.message}`);
    exportData.taxonomy.socialTaxonomy = null;
  }
  await writeJson('taxonomy/categories-all.json', exportData.taxonomy.categoriesAll);
  await writeJson('taxonomy/categories-wholesale.json', exportData.taxonomy.categoriesWholesale);
  await writeJson('taxonomy/categories-retail.json', exportData.taxonomy.categoriesRetail);
  await writeJson('taxonomy/categories-social.json', exportData.taxonomy.categoriesSocial);
  if (exportData.taxonomy.socialTaxonomy) {
    await writeJson('taxonomy/social-taxonomy.json', exportData.taxonomy.socialTaxonomy);
  }

  console.log('\nFetching wholesale brands...');
  exportData.wholesale.brands = await paginateBrands('/wholesale-brands/approved', 'wholesale brands');
  await writeJson('wholesale/brands/index.json', exportData.wholesale.brands);
  for (const brand of exportData.wholesale.brands) {
    const brandId = brand.id;
    if (!brandId) continue;
    try {
      const profile = await fetchJson(`${API_URL}/wholesale-brands/profile/${brandId}`);
      await writeJson(`wholesale/brands/${brandId}.json`, profile);
    } catch (err) {
      console.warn(`  brand profile ${brandId} skipped: ${err.message}`);
    }
  }

  console.log('\nFetching retail brands...');
  exportData.retail.brands = await paginateBrands('/retail-brands/approved', 'retail brands');
  await writeJson('retail/brands/index.json', exportData.retail.brands);
  for (const brand of exportData.retail.brands) {
    const brandId = brand.id;
    if (!brandId) continue;
    try {
      const profile = await fetchJson(`${API_URL}/retail-brands/profile/${brandId}`);
      await writeJson(`retail/brands/${brandId}.json`, profile);
    } catch (err) {
      console.warn(`  brand profile ${brandId} skipped: ${err.message}`);
    }
  }

  console.log('\nFetching wholesale products...');
  exportData.wholesale.productsList = await paginateWholesaleProducts();
  await writeJson('wholesale/products/index.json', exportData.wholesale.productsList);
  for (const product of exportData.wholesale.productsList) {
    const slug = product.slug;
    if (!slug) continue;
    try {
      const detail = await fetchJson(`${API_URL}/wholesale-products/slug/${encodeURIComponent(slug)}`);
      exportData.wholesale.productsDetailed.push(detail);
      await writeJson(`wholesale/products/by-slug/${slug}.json`, detail);
      console.log(`  ✓ wholesale detail: ${slug}`);
    } catch (err) {
      console.warn(`  wholesale detail ${slug} skipped: ${err.message}`);
    }
  }

  console.log('\nFetching retail products...');
  exportData.retail.productsList = await paginateRetailProducts();
  await writeJson('retail/products/index.json', exportData.retail.productsList);
  for (const product of exportData.retail.productsList) {
    const slug = product.slug;
    if (!slug) continue;
    try {
      const detail = await fetchJson(`${API_URL}/retail-products/slug/${encodeURIComponent(slug)}`);
      exportData.retail.productsDetailed.push(detail);
      await writeJson(`retail/products/by-slug/${slug}.json`, detail);
      console.log(`  ✓ retail detail: ${slug}`);
    } catch (err) {
      console.warn(`  retail detail ${slug} skipped: ${err.message}`);
    }
  }

  console.log('\nFetching social listings...');
  exportData.social.closetList = await cursorPaginate('/social/closet/search', 'social closet');
  exportData.social.shopList = await cursorPaginate('/social/shop/search', 'social shop');
  await writeJson('social/closet/index.json', exportData.social.closetList);
  await writeJson('social/shop/index.json', exportData.social.shopList);

  const socialIds = new Set();
  for (const item of [...exportData.social.closetList, ...exportData.social.shopList]) {
    if (item.id) socialIds.add(item.id);
  }

  for (const id of socialIds) {
    try {
      const detail = await fetchJson(`${API_URL}/social/products/${id}`);
      const product = detail.product || detail;
      exportData.social.productsDetailed.push(product);
      await writeJson(`social/products/by-id/${id}.json`, detail);
      console.log(`  ✓ social detail: ${id}`);
    } catch (err) {
      console.warn(`  social detail ${id} skipped: ${err.message}`);
    }
  }

  exportData.manifest.counts = {
    categories: Array.isArray(exportData.taxonomy.categoriesAll) ? exportData.taxonomy.categoriesAll.length : 0,
    wholesaleBrands: exportData.wholesale.brands.length,
    wholesaleProducts: exportData.wholesale.productsDetailed.length,
    retailBrands: exportData.retail.brands.length,
    retailProducts: exportData.retail.productsDetailed.length,
    socialClosetListings: exportData.social.closetList.length,
    socialShopListings: exportData.social.shopList.length,
    socialProductsDetailed: exportData.social.productsDetailed.length,
  };

  console.log('\nDownloading images...');
  const imageEntries = buildImageEntries(exportData);
  console.log(`  found ${imageEntries.length} unique image URLs`);
  const imageManifest = await downloadImages(imageEntries);
  await writeJson('images/image-manifest.json', imageManifest);

  const downloaded = imageManifest.filter((i) => i.status === 'downloaded').length;
  const failed = imageManifest.filter((i) => i.status === 'failed').length;
  exportData.manifest.images = { total: imageManifest.length, downloaded, failed, skipped: imageManifest.length - downloaded - failed };

  await writeJson('manifest.json', exportData.manifest);
  await writeJson('full-export-summary.json', {
    manifest: exportData.manifest,
    counts: exportData.manifest.counts,
    wholesaleProductSlugs: exportData.wholesale.productsList.map((p) => p.slug),
    retailProductSlugs: exportData.retail.productsList.map((p) => p.slug),
    socialProductIds: [...socialIds],
  });

  console.log('\nExport complete!');
  console.log(JSON.stringify(exportData.manifest, null, 2));
  console.log(`\nFiles saved to: ${EXPORT_DIR}`);
}

main().catch((err) => {
  console.error('\nExport failed:', err);
  process.exit(1);
});

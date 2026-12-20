import * as crypto from 'crypto';

export type ImportScope = 'wholesale' | 'retail';

export type TemplateField = {
  key: string;
  required: boolean;
  scopes: ImportScope[];
  description: string;
  example?: string;
};

/** Full catalog of import columns. Only `name` + `unit_price` are required. */
export const IMPORT_FIELD_DEFS: TemplateField[] = [
  { key: 'name', required: true, scopes: ['wholesale', 'retail'], description: 'Product name', example: 'Sample Shoe' },
  { key: 'unit_price', required: true, scopes: ['wholesale', 'retail'], description: 'Price per piece (₺)', example: '100' },
  { key: 'description', required: false, scopes: ['wholesale', 'retail'], description: 'Full description', example: 'Comfort wholesale sneaker' },
  { key: 'short_description', required: false, scopes: ['wholesale', 'retail'], description: 'Short summary', example: 'Everyday sneaker' },
  { key: 'category_slug', required: false, scopes: ['wholesale', 'retail'], description: 'Category slug or name', example: 'footwear' },
  { key: 'subcategory_slug', required: false, scopes: ['wholesale', 'retail'], description: 'Subcategory slug or name', example: 'sneakers' },
  { key: 'stock', required: false, scopes: ['wholesale', 'retail'], description: 'Stock quantity', example: '200' },
  { key: 'moq', required: false, scopes: ['wholesale', 'retail'], description: 'Minimum order quantity (pieces)', example: '50' },
  { key: 'sku', required: false, scopes: ['wholesale', 'retail'], description: 'SKU / product code', example: 'SKU-001' },
  { key: 'barcode', required: false, scopes: ['wholesale', 'retail'], description: 'Barcode', example: '8690000000001' },
  { key: 'model_code', required: false, scopes: ['wholesale'], description: 'Model code', example: 'MOD-42' },
  { key: 'sale_percentage', required: false, scopes: ['wholesale', 'retail'], description: 'Discount %', example: '10' },
  { key: 'retail_price', required: false, scopes: ['wholesale'], description: 'Suggested retail price (₺)', example: '199' },
  { key: 'compare_at_price', required: false, scopes: ['retail'], description: 'Compare-at / was price (₺)', example: '199' },
  { key: 'vat_rate', required: false, scopes: ['wholesale', 'retail'], description: 'VAT %', example: '20' },
  {
    key: 'image_url',
    required: false,
    scopes: ['wholesale', 'retail'],
    description: 'Main product image URL',
    example: 'https://example.com/main.jpg',
  },
  {
    key: 'other_image_urls',
    required: false,
    scopes: ['wholesale', 'retail'],
    description: 'Extra gallery images, separated by | or ;',
    example: 'https://example.com/a.jpg|https://example.com/b.jpg',
  },
  {
    key: 'colors',
    required: false,
    scopes: ['wholesale', 'retail'],
    description: 'Colors as Name or Name#hex, separated by | or ;',
    example: 'Black#000000|Red#EF4444|Navy Blue#1E3A8A',
  },
  {
    key: 'sizes',
    required: false,
    scopes: ['wholesale', 'retail'],
    description: 'Sizes separated by | , or ;',
    example: '40|42|43|44',
  },
  { key: 'pack_quantity', required: false, scopes: ['wholesale'], description: 'Pieces in 1 pack', example: '12' },
  { key: 'pack_price', required: false, scopes: ['wholesale'], description: 'Total pack price (₺)', example: '1200' },
  { key: 'status_hint', required: false, scopes: ['wholesale', 'retail'], description: 'Hint only (admin still reviews)', example: 'draft' },
  { key: 'condition', required: false, scopes: ['wholesale', 'retail'], description: 'new / used / refurbished', example: 'new' },
  { key: 'shipping_info', required: false, scopes: ['wholesale', 'retail'], description: 'Shipping notes', example: 'Ships in 2-3 days' },
  { key: 'is_shipping_free', required: false, scopes: ['wholesale', 'retail'], description: 'true or false', example: 'false' },
  { key: 'shipping_cost', required: false, scopes: ['wholesale', 'retail'], description: 'Shipping cost (₺)', example: '49' },
  { key: 'estimated_delivery_days', required: false, scopes: ['wholesale', 'retail'], description: 'Delivery days', example: '5' },
  { key: 'meta_title', required: false, scopes: ['wholesale', 'retail'], description: 'SEO title', example: 'Sample Shoe wholesale' },
  { key: 'meta_description', required: false, scopes: ['wholesale', 'retail'], description: 'SEO description', example: 'Buy Sample Shoe in bulk' },
  { key: 'meta_keywords', required: false, scopes: ['wholesale', 'retail'], description: 'SEO keywords', example: 'shoe,sneaker,wholesale' },
];

export function fieldDefsForScope(scope: ImportScope): TemplateField[] {
  return IMPORT_FIELD_DEFS.filter((f) => f.scopes.includes(scope));
}

export function templateColumns(scope: ImportScope): string[] {
  return fieldDefsForScope(scope).map((f) => f.key);
}

export function requiredTemplateColumns(scope: ImportScope): string[] {
  return fieldDefsForScope(scope).filter((f) => f.required).map((f) => f.key);
}

export function optionalTemplateColumns(scope: ImportScope): string[] {
  return fieldDefsForScope(scope).filter((f) => !f.required).map((f) => f.key);
}

function secretKey(): Buffer {
  const raw = process.env.IMPORT_API_KEY_SECRET || process.env.JWT_SECRET || 'gedikpascha-import-dev-secret';
  return crypto.createHash('sha256').update(raw).digest();
}

/** Encrypt seller API keys at rest (AES-256-GCM). */
export function encryptApiKey(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', secretKey(), iv);
  const enc = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${enc.toString('hex')}`;
}

export function decryptApiKey(payload: string): string {
  const [ivHex, tagHex, dataHex] = String(payload || '').split(':');
  if (!ivHex || !tagHex || !dataHex) throw new Error('Invalid encrypted key');
  const decipher = crypto.createDecipheriv('aes-256-gcm', secretKey(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const dec = Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]);
  return dec.toString('utf8');
}

export function maskApiKey(plainOrMasked: string): string {
  const s = String(plainOrMasked || '');
  if (s.length <= 4) return '****';
  return `****${s.slice(-4)}`;
}

export function normalizeHeader(h: string): string {
  return String(h || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

const FIELD_ALIASES: Record<string, string[]> = {
  name: ['name', 'product_name', 'title'],
  description: ['description', 'desc', 'details'],
  short_description: ['short_description', 'short_desc', 'summary'],
  category_slug: ['category_slug', 'category', 'category_name'],
  subcategory_slug: ['subcategory_slug', 'subcategory', 'sub_category'],
  unit_price: ['unit_price', 'price', 'wholesale_price', 'retail_price'],
  stock: ['stock', 'stock_quantity', 'qty', 'quantity'],
  moq: ['moq', 'min_order', 'min_order_quantity'],
  sku: ['sku', 'product_code', 'code'],
  barcode: ['barcode', 'ean', 'upc'],
  model_code: ['model_code', 'model'],
  sale_percentage: ['sale_percentage', 'discount', 'discount_percent'],
  retail_price: ['suggested_retail', 'msrp'],
  compare_at_price: ['compare_at_price', 'was_price', 'compare_price'],
  vat_rate: ['vat_rate', 'vat', 'tax_rate'],
  image_url: ['image_url', 'image', 'photo', 'photo_url', 'main_image'],
  other_image_urls: ['other_image_urls', 'gallery', 'images', 'extra_images', 'other_images'],
  colors: ['colors', 'colour', 'colours', 'color_list'],
  sizes: ['sizes', 'size_list'],
  status_hint: ['status_hint', 'status'],
  pack_quantity: ['pack_quantity', 'pack_qty', 'pieces_in_pack'],
  pack_price: ['pack_price', 'pack_total'],
  condition: ['condition'],
  shipping_info: ['shipping_info', 'shipping'],
  is_shipping_free: ['is_shipping_free', 'free_shipping'],
  shipping_cost: ['shipping_cost'],
  estimated_delivery_days: ['estimated_delivery_days', 'delivery_days'],
  meta_title: ['meta_title', 'seo_title'],
  meta_description: ['meta_description', 'seo_description'],
  meta_keywords: ['meta_keywords', 'seo_keywords'],
};

/** Map detected headers → template fields when names match (case/space insensitive). */
export function autoColumnMap(headers: string[], scope: ImportScope): Record<string, string> {
  const cols = templateColumns(scope);
  const map: Record<string, string> = {};
  const byNorm = new Map(headers.map((h) => [normalizeHeader(h), h]));
  for (const col of cols) {
    const candidates = FIELD_ALIASES[col] || [col];
    for (const c of candidates) {
      const hit = byNorm.get(normalizeHeader(c));
      if (hit) {
        map[col] = hit;
        break;
      }
    }
  }
  return map;
}

export function headersMatchTemplate(headers: string[], scope: ImportScope): boolean {
  const map = autoColumnMap(headers, scope);
  return Boolean(map.name && map.unit_price);
}

function isRequirementMarkerRow(row: Record<string, string>, headers: string[]): boolean {
  const values = headers.map((h) => normalizeHeader(row[h] || ''));
  if (!values.length) return false;
  const markers = new Set(['required', 'optional', 'requirement', 'required_or_optional']);
  return values.every((v) => !v || markers.has(v));
}

export function parseCsv(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => {
      const t = l.trim();
      return t.length > 0 && !t.startsWith('#');
    });
  if (!lines.length) return { headers: [], rows: [] };

  const parseLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = parseLine(lines[0]).map((h) => h.replace(/^"|"$/g, ''));
  const rows = lines.slice(1).map((line) => {
    const cells = parseLine(line);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h] = (cells[i] ?? '').replace(/^"|"$/g, '');
    });
    return row;
  });
  return {
    headers,
    rows: rows.filter((r) => !isRequirementMarkerRow(r, headers)),
  };
}

/** Filter out template marker rows from sheet JSON. */
export function filterDataRows(headers: string[], rows: Record<string, any>[]): Record<string, any>[] {
  return rows.filter((r) => {
    const asStr: Record<string, string> = {};
    for (const h of headers) asStr[h] = String(r[h] ?? '');
    return !isRequirementMarkerRow(asStr, headers);
  });
}

export function applyColumnMap(
  raw: Record<string, any>,
  columnMap: Record<string, string>,
): Record<string, any> {
  const normalized: Record<string, any> = {};
  for (const [field, sourceKey] of Object.entries(columnMap || {})) {
    if (!sourceKey) continue;
    const val = raw[sourceKey] ?? raw[normalizeHeader(sourceKey)];
    if (val === undefined || val === null || val === '') continue;
    normalized[field] = typeof val === 'string' ? val.trim() : val;
  }
  const allowed = new Set(IMPORT_FIELD_DEFS.map((f) => f.key));
  for (const [k, v] of Object.entries(raw || {})) {
    if (normalized[k] === undefined && v !== undefined && v !== null && v !== '') {
      const nk = normalizeHeader(k);
      if (allowed.has(nk)) {
        normalized[nk] = typeof v === 'string' ? v.trim() : v;
      }
    }
  }
  return normalized;
}

export function sampleRowForScope(scope: ImportScope): Record<string, string> {
  const sample: Record<string, string> = {};
  for (const f of fieldDefsForScope(scope)) {
    sample[f.key] = f.example || '';
  }
  return sample;
}

export function requirementRowForScope(scope: ImportScope): Record<string, string> {
  const row: Record<string, string> = {};
  for (const f of fieldDefsForScope(scope)) {
    row[f.key] = f.required ? 'REQUIRED' : 'OPTIONAL';
  }
  return row;
}

export function buildTemplateCsv(scope: ImportScope): string {
  const cols = templateColumns(scope);
  const req = requirementRowForScope(scope);
  const sample = sampleRowForScope(scope);
  const escape = (v: string) =>
    `${v}`.includes(',') || `${v}`.includes('"') || `${v}`.includes('\n')
      ? `"${`${v}`.replace(/"/g, '""')}"`
      : `${v}`;
  const notes = [
    '# Row 1 = column names. Row 2 = REQUIRED or OPTIONAL. Row 3+ = your products.',
    '# Only name and unit_price are required. Leave OPTIONAL columns empty if not needed.',
    '# colors: Name#hex separated by |  e.g. Black#000000|Red#EF4444',
    '# other_image_urls: URLs separated by | or ;',
    '# sizes: values separated by | or ,',
  ];
  return (
    `${notes.join('\n')}\n` +
    `${cols.join(',')}\n` +
    `${cols.map((c) => escape(req[c] || 'OPTIONAL')).join(',')}\n` +
    `${cols.map((c) => escape(sample[c] || '')).join(',')}\n`
  );
}

export function fieldGuideRows(scope: ImportScope): Array<Record<string, string>> {
  return fieldDefsForScope(scope).map((f) => ({
    column: f.key,
    required_or_optional: f.required ? 'REQUIRED' : 'OPTIONAL',
    description: f.description,
    example: f.example || '',
  }));
}

export function extractProductsFromApiPayload(data: any): any[] {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.products)) return data.products;
  if (data && Array.isArray(data.items)) return data.items;
  if (data && Array.isArray(data.data)) return data.data;
  if (data && typeof data === 'object') return [data];
  return [];
}

/** Split multi-value cells (colors, images, sizes). */
export function splitMulti(value: unknown): string[] {
  if (value == null) return [];
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  return String(value)
    .split(/[|;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseColorToken(token: string): { name: string; value: string } {
  const t = token.trim();
  const hash = t.lastIndexOf('#');
  if (hash > 0) {
    return { name: t.slice(0, hash).trim() || t, value: t.slice(hash).trim() || '#000000' };
  }
  return { name: t, value: '#000000' };
}

export const MAX_IMPORT_ROWS = 500;

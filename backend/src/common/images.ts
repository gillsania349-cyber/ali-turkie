export function rewriteUrl(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return url ?? null;
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloud) return url;
  return url.replace(
    /res\.cloudinary\.com\/[^/]+\//,
    `res.cloudinary.com/${cloud}/`,
  );
}

export function rewriteDeep<T>(value: T): T {
  if (typeof value === 'string') return rewriteUrl(value) as T;
  if (Array.isArray(value)) return value.map((item) => rewriteDeep(item)) as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (typeof val === 'string' && /url|image/i.test(key)) out[key] = rewriteUrl(val);
      else out[key] = rewriteDeep(val);
    }
    return out as T;
  }
  return value;
}

export function num(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/** Hostnames allowed in next.config.ts `images.remotePatterns`. */
const ALLOWED_IMAGE_HOSTS = new Set([
  'images.unsplash.com',
  'images.pexels.com',
  'randomuser.me',
  'res.cloudinary.com',
]);

function isAllowedRemoteHost(hostname: string): boolean {
  if (ALLOWED_IMAGE_HOSTS.has(hostname)) return true;
  return hostname.endsWith('.supabase.co');
}

/**
 * next/image throws at render time for unconfigured hosts (e.g. placehold.co).
 * Map those URLs to a local placeholder before passing to `<Image />`.
 */
export function resolveNextImageSrc(src: string | undefined | null): string {
  const fallback = '/placeholder-product.png';
  if (!src || !src.trim()) return fallback;

  const trimmed = src.trim();
  if (/placehold\.co/i.test(trimmed)) return fallback;

  if (trimmed.startsWith('/')) return trimmed;

  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return fallback;
    if (isAllowedRemoteHost(url.hostname)) return trimmed;
  } catch {
    return fallback;
  }

  return fallback;
}

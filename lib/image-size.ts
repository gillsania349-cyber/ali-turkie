/**
 * Asks the image host for a picture close to the size it is shown at. Product
 * photos are often stored at full camera resolution (5000px and more); decoding
 * those while scrolling makes the page freeze. URLs that already carry a size,
 * and hosts we don't know, are returned unchanged.
 */
export function sizedImageUrl(url: string | null | undefined, width = 800): string | undefined {
  if (!url) return undefined;
  try {
    const u = new URL(url);
    const host = u.hostname;
    if (host === 'images.pexels.com') {
      if (!u.searchParams.has('w') && !u.searchParams.has('h')) {
        u.searchParams.set('auto', 'compress');
        u.searchParams.set('cs', 'tinysrgb');
        u.searchParams.set('w', String(width));
      }
      return u.toString();
    }
    if (host === 'images.unsplash.com') {
      if (!u.searchParams.has('w')) {
        u.searchParams.set('w', String(width));
        if (!u.searchParams.has('auto')) u.searchParams.set('auto', 'format');
      }
      return u.toString();
    }
    if (host === 'res.cloudinary.com' && /\/image\/upload\//.test(u.pathname)) {
      // Only add a transformation when the URL has none yet (…/upload/v123/… or …/upload/folder/…).
      const [, rest] = u.pathname.split('/image/upload/');
      const first = rest.split('/')[0];
      if (!/(^|,)(w|h|c|f|q)_/.test(first)) {
        u.pathname = u.pathname.replace('/image/upload/', `/image/upload/w_${width},c_limit,f_auto,q_auto/`);
      }
      return u.toString();
    }
  } catch {
    /* not an absolute URL: leave it */
  }
  return url;
}

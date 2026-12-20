export interface SocialProductPathInput {
  id?: string | null;
  slug?: string | null;
}

export function getSocialProductPath(product: SocialProductPathInput): string {
  const slug = String(product.slug ?? '').trim();
  if (slug) {
    return `/social/product/${encodeURIComponent(slug)}`;
  }

  const id = String(product.id ?? '').trim();
  if (!id) {
    return '/social/shop';
  }

  return `/social/product/${encodeURIComponent(id)}`;
}

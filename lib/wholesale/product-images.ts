/** Primary image URL from a wholesale product row (API / Redux shapes). */
export function getWholesaleProductImageUrl(product: {
  images?: Array<{ image_url?: string; imageUrl?: string; is_primary?: boolean; isPrimary?: boolean }>;
}): string | undefined {
  const images = product.images ?? [];
  const primary =
    images.find((img) => img.is_primary || img.isPrimary) ?? images[0];
  const url = primary?.image_url ?? primary?.imageUrl;
  if (!url || !url.trim()) return undefined;
  if (/placehold\.co/i.test(url)) return undefined;
  return url;
}

export function isDemoWholesaleProductName(name?: string | null): boolean {
  if (!name) return false;
  return /^demo[\s,]/i.test(name.trim()) || name.trim().toLowerCase().startsWith('demo');
}

export function getRetailProductImageUrl(product: {
  retail_product_images?: Array<{ image_url?: string; is_primary?: boolean }>;
  images?: Array<{ image_url?: string; is_primary?: boolean }>;
}): string | undefined {
  const images = product.retail_product_images ?? product.images ?? [];
  const primary = images.find((img) => img.is_primary) ?? images[0];
  const url = primary?.image_url;
  if (!url || !url.trim()) return undefined;
  if (/placehold\.co/i.test(url)) return undefined;
  return url;
}

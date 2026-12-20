import type { DemoProduct } from '@/lib/retail/occasions';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export type ApiRetailProduct = {
  id: string;
  name?: string;
  slug?: string;
  description?: string;
  short_description?: string;
  retail_price?: number;
  sale_percentage?: number;
  stock_quantity?: number;
  total_sold?: number;
  rating?: number;
  review_count?: number;
  is_featured?: boolean;
  status?: string;
  created_at?: string;
  category_id?: string;
  subcategory_slug?: string | null;
  retail_product_images?: Array<{ image_url?: string; is_primary?: boolean }>;
  images?: Array<{ image_url?: string }>;
  retail_brands?: {
    id?: string;
    brand_name?: string;
    display_name?: string;
    brandName?: string;
    displayName?: string;
  } | null;
  categories?: { name?: string; slug?: string } | null;
  category?: { name?: string; slug?: string } | null;
};

/** Storefront sections (Footwear, Beauty, Clothing) from the catalogue's category slugs. */
const CATEGORY_MAP: Record<string, string> = {
  footwear: 'ayakkabi',
  'beauty-cosmetics': 'guzellik',
  beauty: 'guzellik',
  fashion: 'giyim',
  clothing: 'giyim',
};

/** Catalogue subcategory slug → storefront subcategory / gender. */
const SUB_MAP: Record<string, { sub?: string; gender?: string }> = {
  'sport-shoes-sneakers': { sub: 'sneaker' },
  sneakers: { sub: 'sneaker' },
  casual: { sub: 'gunluk' },
  classic: { sub: 'klasik' },
  boots: { sub: 'bot' },
  'ankle-boots': { sub: 'bot' },
  'outdoor-trekking': { sub: 'outdoor' },
  sandals: { sub: 'sandalet' },
  slippers: { sub: 'terlik' },
  'womens-footwear': { gender: 'kadin' },
  'mens-footwear': { gender: 'erkek' },
  'childrens-footwear': { gender: 'cocuk' },
  'makeup-cosmetics': { sub: 'makyaj' },
  makeup: { sub: 'makyaj' },
  'skincare-products': { sub: 'cilt-bakimi' },
  'skin-care': { sub: 'cilt-bakimi' },
  'hair-care': { sub: 'vucut-sac' },
  perfume: { sub: 'parfum' },
  'womens-clothing': { gender: 'kadin' },
  'mens-clothing': { gender: 'erkek' },
  bags: { sub: 'aksesuar' },
  'accessories-hat-belt-scarf': { sub: 'aksesuar' },
};

function inferCat(p: ApiRetailProduct): string {
  const slug = p.categories?.slug || p.category?.slug || '';
  if (CATEGORY_MAP[slug]) return CATEGORY_MAP[slug];
  // Other catalogue categories (electronics, home…) are listed under "other", never as shoes.
  return 'diger';
}

function primaryImage(p: ApiRetailProduct): string {
  const imgs = p.retail_product_images?.length ? p.retail_product_images : p.images || [];
  const primary = imgs.find((i) => (i as { is_primary?: boolean }).is_primary) || imgs[0];
  return primary?.image_url || '';
}

export function mapApiRetailProduct(p: ApiRetailProduct): DemoProduct {
  // retail_price is the list price; a sale takes sale_percentage off it.
  const list = Number(p.retail_price) || 0;
  const salePct = Number(p.sale_percentage) || 0;
  const price = salePct > 0 ? Math.round(list * (1 - salePct / 100) * 100) / 100 : list;
  const old = salePct > 0 ? list : null;
  const brand =
    p.retail_brands?.display_name || p.retail_brands?.displayName || p.retail_brands?.brand_name || p.retail_brands?.brandName || 'Brand';
  const img = primaryImage(p);
  const created = p.created_at ? new Date(p.created_at).getTime() : 0;
  const isNew = created > 0 && Date.now() - created < 1000 * 60 * 60 * 24 * 45;
  const sub = SUB_MAP[p.subcategory_slug || ''] ?? {};

  return {
    id: p.id,
    slug: p.slug || p.id,
    name: p.name || 'Product',
    brand,
    cat: inferCat(p),
    sub: sub.sub || 'all',
    gender: sub.gender,
    price,
    old,
    rating: Number(p.rating) || 0,
    reviews: Number(p.review_count) || 0,
    sold: Number(p.total_sold) || 0,
    stock: Number(p.stock_quantity) || 0,
    isNew: isNew || !!p.is_featured,
    colors: [{ key: 'default', imgs: img ? [img] : [] }],
    sizes: [],
    desc: p.short_description || p.description || undefined,
  };
}

/** Real retail products from the catalogue. Empty when the shop has none (no demo stand-ins). */
export async function fetchRetailCatalog(params: Record<string, string> = {}): Promise<DemoProduct[]> {
  const qs = new URLSearchParams({ limit: '100', page: '1', ...params });
  try {
    const res = await fetch(`${API_URL}/retail-products?${qs.toString()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`retail-products ${res.status}`);
    const data = await res.json();
    return ((data.products || []) as ApiRetailProduct[]).map(mapApiRetailProduct);
  } catch {
    return [];
  }
}

export async function fetchApprovedRetailBrands(): Promise<
  Array<{ id: string; name: string; blurb: string; href: string; mark: string; meta: string }>
> {
  try {
    const res = await fetch(`${API_URL}/retail-brands/approved?limit=12`, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    const brands = data.brands || data || [];
    if (!Array.isArray(brands)) return [];
    return brands.map((b: any) => {
      const name = b.displayName || b.display_name || b.brandName || b.brand_name || 'Brand';
      const id = b.id || name;
      return {
        id,
        name,
        blurb: b.description || 'Verified retail brand on Gedikpascha.',
        href: `/retail/brands/${id}`,
        mark: String(name).slice(0, 1).toUpperCase(),
        meta: 'Approved brand',
      };
    });
  } catch {
    return [];
  }
}

import { productImage, type DemoProduct } from './occasions';

export type GenderFilter = 'all' | 'kadin' | 'erkek' | 'cocuk' | 'unisex';

export type CategoryDef = {
  id: string;
  label: string;
  blurb: string;
  genders?: Array<{ id: GenderFilter; label: string }>;
  subs: Array<{ id: string; label: string }>;
};

export const MAIN_CATEGORIES: CategoryDef[] = [
  {
    id: 'ayakkabi',
    label: 'Footwear',
    blurb: 'Our biggest range — eleven styles from sneakers to tall boots, sizes 26 to 46.',
    genders: [
      { id: 'kadin', label: 'Women' },
      { id: 'erkek', label: 'Men' },
      { id: 'cocuk', label: 'Kids' },
    ],
    subs: [
      { id: 'sneaker', label: 'Sneakers' },
      { id: 'spor-kosu', label: 'Sports & Running' },
      { id: 'gunluk', label: 'Casual' },
      { id: 'klasik', label: 'Classic & Formal' },
      { id: 'loafer-babet', label: 'Loafers & Flats' },
      { id: 'topuklu', label: 'Heels' },
      { id: 'bot', label: 'Boots' },
      { id: 'cizme', label: 'Tall Boots' },
      { id: 'outdoor', label: 'Outdoor & Hiking' },
      { id: 'sandalet', label: 'Sandals' },
      { id: 'terlik', label: 'Slippers & Slides' },
    ],
  },
  {
    id: 'guzellik',
    label: 'Beauty',
    blurb: 'Makeup, skincare, hair and fragrance from verified beauty brands.',
    subs: [
      { id: 'makyaj', label: 'Makeup' },
      { id: 'cilt-bakimi', label: 'Skincare' },
      { id: 'vucut-sac', label: 'Body & Hair' },
      { id: 'parfum', label: 'Fragrance' },
    ],
  },
  {
    id: 'giyim',
    label: 'Clothing',
    blurb: 'Everyday basics, denim, dresses and leather bags.',
    genders: [
      { id: 'kadin', label: 'Women' },
      { id: 'erkek', label: 'Men' },
      { id: 'unisex', label: 'Unisex' },
    ],
    subs: [
      { id: 'ust-giyim', label: 'Tops' },
      { id: 'alt-giyim', label: 'Bottoms' },
      { id: 'elbise', label: 'Dresses' },
      { id: 'dis-giyim', label: 'Outerwear' },
      { id: 'aksesuar', label: 'Bags & Accessories' },
    ],
  },
];

type Catalog = DemoProduct[];

/* Helpers over the shop's real catalogue (see useRetailCatalog); every one takes the list it works on. */

function matchesGender(p: DemoProduct, gender: GenderFilter) {
  if (gender === 'all') return true;
  const g = p.gender || 'unisex';
  return g === gender;
}

export function productsInCategory(catalog: Catalog, catId: string, gender: GenderFilter = 'all') {
  return catalog.filter((p) => p.cat === catId && matchesGender(p, gender));
}

export function productsInSub(catalog: Catalog, catId: string, subId: string | null, gender: GenderFilter = 'all') {
  return productsInCategory(catalog, catId, gender).filter((p) => (subId ? p.sub === subId : true));
}

export function countCat(catalog: Catalog, catId: string, gender: GenderFilter = 'all') {
  return productsInCategory(catalog, catId, gender).length;
}

export function countSub(catalog: Catalog, catId: string, subId: string, gender: GenderFilter = 'all') {
  return productsInSub(catalog, catId, subId, gender).length;
}

export function countDeals(catalog: Catalog) {
  return catalog.filter((p) => p.old != null && p.old > p.price).length;
}

export function countNew(catalog: Catalog) {
  return catalog.filter((p) => p.isNew).length;
}

export function countBrands(catalog: Catalog) {
  return new Set(catalog.map((p) => p.brand)).size;
}

export function dealProducts(catalog: Catalog, limit = 10) {
  return catalog
    .filter((p) => p.old != null && p.old > p.price)
    .slice()
    .sort((a, b) => {
      const da = 1 - a.price / (a.old as number);
      const db = 1 - b.price / (b.old as number);
      return db - da || b.sold - a.sold;
    })
    .slice(0, limit);
}

export function newProducts(catalog: Catalog, limit = 10) {
  return catalog
    .filter((p) => p.isNew)
    .slice()
    .sort((a, b) => b.sold - a.sold)
    .slice(0, limit);
}

export function brandList(catalog: Catalog) {
  const map = new Map<string, { key: string; count: number; img: string }>();
  for (const p of catalog) {
    const cur = map.get(p.brand);
    if (!cur) map.set(p.brand, { key: p.brand, count: 1, img: productImage(p) });
    else cur.count += 1;
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

/** Photo for a category tile: its best seller, or null when the category is empty. */
export function subTileImage(catalog: Catalog, catId: string, subId: string | null): string | null {
  const list = productsInSub(catalog, catId, subId, 'all').sort((a, b) => b.sold - a.sold);
  return list[0] ? productImage(list[0]) : null;
}

export function bestsellers(catalog: Catalog, catId: string, subId: string | null, gender: GenderFilter, limit = 8) {
  return productsInSub(catalog, catId, subId, gender)
    .slice()
    .sort((a, b) => b.sold - a.sold || b.rating - a.rating)
    .slice(0, limit);
}

export function getCategory(id: string) {
  return MAIN_CATEGORIES.find((c) => c.id === id) || MAIN_CATEGORIES[0];
}

/**
 * Shown when the categories API is unreachable (local backend / DB down).
 * Replaced automatically once a real API response returns categories.
 */
export type FallbackSubcategory = {
  id: string;
  name: string;
  slug: string;
};

export type FallbackCategory = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  subcategories: FallbackSubcategory[];
};

const img = (id: string) =>
  `https://images.unsplash.com/${id}?w=600&q=80&auto=format&fit=crop`;

function subs(
  categorySlug: string,
  items: Array<[string, string]>,
): FallbackSubcategory[] {
  return items.map(([slug, name]) => ({
    id: `fallback-${categorySlug}-${slug}`,
    name,
    slug,
  }));
}

export const FALLBACK_WHOLESALE_CATEGORIES: FallbackCategory[] = [
  {
    id: 'fallback-fashion',
    name: 'Fashion',
    slug: 'fashion',
    imageUrl: img('photo-1441986300917-64674bd600d8'),
    subcategories: subs('fashion', [
      ['women', 'Women'],
      ['men', 'Men'],
      ['kids', 'Kids'],
      ['accessories', 'Accessories'],
    ]),
  },
  {
    id: 'fallback-footwear',
    name: 'Footwear',
    slug: 'footwear',
    imageUrl: img('photo-1542291026-7eec264c27ff'),
    subcategories: subs('footwear', [
      ['sneakers', 'Sneakers'],
      ['boots', 'Boots'],
      ['sandals', 'Sandals'],
      ['formal', 'Formal'],
    ]),
  },
  {
    id: 'fallback-electronics',
    name: 'Electronics',
    slug: 'electronics',
    imageUrl: img('photo-1498049794561-7780e7231661'),
    subcategories: subs('electronics', [
      ['phones', 'Phones'],
      ['computers', 'Computers'],
      ['audio', 'Audio'],
      ['accessories', 'Accessories'],
    ]),
  },
  {
    id: 'fallback-home',
    name: 'Home & Furniture',
    slug: 'home-furniture',
    imageUrl: img('photo-1586023492125-27b2c045efd7'),
    subcategories: subs('home-furniture', [
      ['living', 'Living room'],
      ['bedroom', 'Bedroom'],
      ['kitchen', 'Kitchen'],
      ['decor', 'Decor'],
    ]),
  },
  {
    id: 'fallback-beauty',
    name: 'Beauty',
    slug: 'beauty',
    imageUrl: img('photo-1596462502278-27bfdc403348'),
    subcategories: subs('beauty', [
      ['skincare', 'Skincare'],
      ['makeup', 'Makeup'],
      ['fragrance', 'Fragrance'],
      ['hair', 'Hair'],
    ]),
  },
  {
    id: 'fallback-sports',
    name: 'Sports & Outdoor',
    slug: 'sports-outdoor',
    imageUrl: img('photo-1517836357463-d25dfeac3438'),
    subcategories: subs('sports-outdoor', [
      ['apparel', 'Apparel'],
      ['equipment', 'Equipment'],
      ['outdoor', 'Outdoor'],
    ]),
  },
  {
    id: 'fallback-food',
    name: 'Food & Beverage',
    slug: 'food-beverage',
    imageUrl: img('photo-1542838132-92c53300491e'),
    subcategories: subs('food-beverage', [
      ['grocery', 'Grocery'],
      ['snacks', 'Snacks'],
      ['drinks', 'Drinks'],
    ]),
  },
  {
    id: 'fallback-baby',
    name: 'Baby & Toys',
    slug: 'baby-toys',
    imageUrl: img('photo-1515488042361-ee00e0ddd4e4'),
    subcategories: subs('baby-toys', [
      ['clothing', 'Clothing'],
      ['toys', 'Toys'],
      ['care', 'Care'],
    ]),
  },
];

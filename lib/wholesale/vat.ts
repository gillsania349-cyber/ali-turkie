/**
 * Turkish VAT (KDV) by product category.
 *
 * Since 10 July 2023 Türkiye uses 1% / 10% / 20% (Presidential Decision 7346, amending
 * BKK 2007/13033 lists I and II):
 *   - 1%  basic food (fresh produce, bread, flour, milk, eggs, meat, pulses…)
 *   - 10% clothing, textiles, footwear, bags, home textiles, baby clothing and nappies
 *   - 20% everything else (electronics, cosmetics, jewellery, toys, drinks, cleaning…)
 * Books and furniture are left on the general rate here because sources disagree; the seller
 * (or their accountant) can change the value on the form — it is only a suggestion.
 */
export type VatSuggestion = { rate: number; reason: string };

const REDUCED_TEXTILE = { rate: 10, reason: 'Clothing, textiles and bags — reduced KDV rate' };
const REDUCED_FOOTWEAR = { rate: 10, reason: 'Footwear — reduced KDV rate' };
const BASIC_FOOD = { rate: 1, reason: 'Basic food — 1% KDV' };
const GENERAL: VatSuggestion = { rate: 20, reason: 'General KDV rate' };
const LUXURY = { rate: 20, reason: 'Cosmetics, jewellery, watches and eyewear — general KDV rate' };

/** Subcategory slug patterns, checked first. */
const SUB_RULES: Array<{ match: RegExp; vat: VatSuggestion }> = [
  { match: /jewel|watch|eyewear|sunglass|makeup|cosmetic|skin|perfume|hair|groom|hygiene|dermo/, vat: LUXURY },
  { match: /toy|game|puzzle|educational|instrument|electronic|appliance|camera|computer|phone|tv-/, vat: GENERAL },
  { match: /beverage|drink|cleaning/, vat: GENERAL },
  { match: /fresh-produce|basic-food|breakfast|organic|snack/, vat: BASIC_FOOD },
  {
    match: /foot|shoe|sneaker|boot|sandal|slipper|slide|loafer|heel|trekking|occupational-safety/,
    vat: REDUCED_FOOTWEAR,
  },
  {
    match: /cloth|apparel|underwear|kids-baby|textile|rug|curtain|bag|hat-belt|scarf|diaper|nappy/,
    vat: REDUCED_TEXTILE,
  },
];

/** Category defaults, used when no subcategory rule matches. */
const CATEGORY_RULES: Array<{ match: RegExp; vat: VatSuggestion }> = [
  { match: /^footwear|shoe/, vat: REDUCED_FOOTWEAR },
  { match: /^fashion|cloth|apparel|textile/, vat: REDUCED_TEXTILE },
  { match: /beauty|cosmetic/, vat: LUXURY },
  { match: /^food/, vat: BASIC_FOOD },
];

function match(rules: Array<{ match: RegExp; vat: VatSuggestion }>, slug: string | undefined | null) {
  const s = String(slug || '').toLowerCase();
  if (!s) return null;
  return rules.find((r) => r.match.test(s))?.vat ?? null;
}

type CategoryLike = { id: string; slug: string; subcategories?: Array<{ id: string; slug: string }> };

/** VAT for the chosen category / subcategory (subcategory wins), or null when none is chosen. */
export function vatForCategory(
  categories: CategoryLike[],
  categoryId: string,
  subcategoryId?: string,
): VatSuggestion | null {
  const category = categories.find((c) => c.id === categoryId);
  if (!category) return null;
  const sub = subcategoryId ? category.subcategories?.find((s) => s.id === subcategoryId) : undefined;
  const bySub = sub ? match(SUB_RULES, sub.slug) : null;
  if (bySub) return { ...bySub };
  // A footwear / fashion subcategory with an unusual name still follows its category.
  return { ...(match(CATEGORY_RULES, category.slug) ?? GENERAL) };
}

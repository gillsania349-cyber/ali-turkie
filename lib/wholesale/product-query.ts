/**
 * Builds the query string for the public wholesale product listing.
 *
 * Extracted so the filter contract can be tested directly. The subtle rule
 * here is category handling: a category **slug** must win over a resolved id.
 * The listing page resolves slugs against the list of categories that HAVE
 * wholesale products, so a category with none resolves to nothing — and
 * sending no category at all reads to the API as "no filter", returning the
 * entire catalogue. Sending the slug lets the API resolve it and correctly
 * return an empty page.
 */
export interface WholesaleProductFilters {
  /** Category slug from the URL. Takes precedence over categoryId. */
  category?: string;
  subcategoryId?: string;
  filter?: string;
  priceMin?: number;
  priceMax?: number;
  minOrder?: number;
  brandIds?: string[];
  rating?: number;
  inStock?: boolean;
      freeShipping?: boolean;
      packMode?: string;
  colors?: string[];
  sizes?: string[];
  materials?: string[];
  gender?: string[];
  productType?: string[];
  style?: string[];
  features?: string[];
  dynamicFilters?: Record<string, string[]>;
}

const ALL = 'all';

export function buildWholesaleProductsQuery(
  page = 1,
  limit = 24,
  search?: string,
  categoryId?: string,
  sortBy?: string,
  filters?: WholesaleProductFilters,
): string {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search) params.append('search', search);
  if (categoryId && categoryId !== ALL) params.append('categoryId', categoryId);
  if (sortBy) params.append('sortBy', sortBy);

  if (filters) {
    if (filters.category && filters.category !== ALL) {
      params.append('category', filters.category);
    }
    if (filters.subcategoryId && filters.subcategoryId !== ALL) {
      params.append('subcategoryId', filters.subcategoryId);
    }
    if (filters.filter) params.append('filter', filters.filter);
    if (filters.priceMin !== undefined) {
      params.append('priceMin', String(filters.priceMin));
    }
    if (filters.priceMax !== undefined) {
      params.append('priceMax', String(filters.priceMax));
    }
    if (filters.minOrder !== undefined) {
      params.append('minOrder', String(filters.minOrder));
    }
    if (filters.brandIds?.length) {
      params.append('brandIds', filters.brandIds.join(','));
    }
    if (filters.rating !== undefined) {
      params.append('rating', String(filters.rating));
    }
    if (filters.inStock !== undefined) {
      params.append('inStock', String(filters.inStock));
    }
    if (filters.packMode && filters.packMode !== 'all') {
      params.append('packMode', filters.packMode);
    }
    if (filters.freeShipping !== undefined) {
      params.append('freeShipping', String(filters.freeShipping));
    }
    if (filters.colors?.length) params.append('colors', filters.colors.join(','));
    if (filters.sizes?.length) params.append('sizes', filters.sizes.join(','));
    if (filters.materials?.length) {
      params.append('materials', filters.materials.join(','));
    }
    if (filters.gender?.length) params.append('gender', filters.gender.join(','));
    if (filters.productType?.length) {
      params.append('productType', filters.productType.join(','));
    }
    if (filters.style?.length) params.append('style', filters.style.join(','));
    if (filters.features?.length) {
      params.append('features', filters.features.join(','));
    }
    if (
      filters.dynamicFilters &&
      Object.keys(filters.dynamicFilters).length > 0
    ) {
      params.append('filters', JSON.stringify(filters.dynamicFilters));
    }
  }

  return params.toString();
}

/**
 * True when the request carries a category constraint the API can act on.
 *
 * Guards the bug this module exists for: if a category was chosen in the UI but
 * neither a slug nor an id reaches the API, the response is the unfiltered
 * catalogue rather than an empty page.
 */
export function hasCategoryConstraint(
  categoryId?: string,
  filters?: WholesaleProductFilters,
): boolean {
  const idSet = Boolean(categoryId && categoryId !== ALL);
  const slugSet = Boolean(filters?.category && filters.category !== ALL);
  return idSet || slugSet;
}

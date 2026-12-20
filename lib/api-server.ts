// Server-side API functions for SSR
// Use the same API URL as client-side, but ensure it's properly configured
// Backend should be on a different port than Next.js (3000)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || 'http://localhost:5000';

interface ApiResponse<T = any> {
  data?: T;
  brands?: T[];
  total?: number;
  page?: number;
  limit?: number;
  error?: string;
  message?: string;
}

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    cache: 'no-store', // Always fetch fresh data for SSR
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Failed to fetch');
    let error;
    try {
      error = JSON.parse(errorText);
    } catch {
      error = { message: errorText || `HTTP error! status: ${response.status}` };
    }
    throw new Error(error.message || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

export const serverApi = {
  getApprovedBrands: async (page = 1, limit = 20, search?: string): Promise<ApiResponse> => {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('limit', limit.toString());
    if (search) {
      params.append('search', search);
    }
    return fetchApi<ApiResponse>(`/wholesale-brands/approved?${params.toString()}`);
  },

  getBrandReviews: async (brandId: string, page = 1, limit = 10) => {
    return fetchApi(`/wholesale/reviews/brand/${brandId}?page=${page}&limit=${limit}`);
  },

  getBrandByName: async (brandName: string) => {
    return fetchApi(`/wholesale-brands/name/${brandName}`);
  },

  getBrandProductsByName: async (
    brandName: string,
    page = 1,
    limit = 20,
    opts: {
      filter?: string;
      search?: string;
      sortBy?: string;
      priceRange?: string;
      minOrder?: string;
      category?: string;
      colors?: string;
      sizes?: string;
      inStock?: string;
      packMode?: string;
      rating?: string;
    } = {},
  ) => {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('limit', limit.toString());
    if (opts.filter && opts.filter !== 'all') params.append('filter', opts.filter);
    if (opts.search?.trim()) params.append('search', opts.search.trim());
    if (opts.sortBy) params.append('sortBy', opts.sortBy);
    if (opts.priceRange && opts.priceRange !== 'all') params.append('priceRange', opts.priceRange);
    if (opts.minOrder && opts.minOrder !== 'all') params.append('minOrder', opts.minOrder);
    if (opts.category && opts.category !== 'all') params.append('category', opts.category);
    if (opts.colors?.trim()) params.append('colors', opts.colors.trim());
    if (opts.sizes?.trim()) params.append('sizes', opts.sizes.trim());
    if (opts.inStock === 'true') params.append('inStock', 'true');
    if (opts.packMode === 'flex' || opts.packMode === 'fixed') params.append('packMode', opts.packMode);
    if (opts.rating) params.append('rating', opts.rating);
    return fetchApi(`/wholesale-brands/name/${brandName}/products?${params.toString()}`);
  },

  getBrandCategoriesByName: async (brandName: string) => {
    return fetchApi(`/wholesale-brands/name/${brandName}/categories`);
  },
};


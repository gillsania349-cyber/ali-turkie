import { cookies } from 'next/headers';
import {
  SocialExploreResponse,
  SocialExploreFeedResponse,
  SocialCategoryFilterConfig,
  SocialFeatureFlagsResponse,
  SocialGlobalSearchResultVM,
  SocialFeedResponse,
  SocialFollowListResponse,
  SocialImportableRetailResponse,
  SocialLiveSessionDetailVM,
  SocialLiveSessionVM,
  SocialListingVM,
  SocialMessageVM,
  SocialNotificationVM,
  SocialProfileResponse,
  SocialProductDetailResponse,
  SocialReelsResponse,
  SocialSearchResponse,
  SocialSwapAddressVM,
  SocialSwapDisputeDetailVM,
  SocialSwapListingsQueryOptions,
  SocialSwapOpsQueueItemVM,
  SocialSwapListingResponse,
  SocialSwapListingVM,
  SocialSwapManagerFeedVM,
  SocialSummaryVM,
  SocialSavedSearchVM,
  SocialSwapTransactionVM,
  SocialTaxonomyCategory,
  SocialThreadVM,
  SocialUserSearchResponse,
} from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

function createCorrelationId(): string {
  return `srv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

interface SocialProductSearchOptions {
  q?: string;
  sort?: string;
  categoryId?: string;
  subcategoryId?: string;
  subSubcategoryId?: string;
  condition?: string | string[];
  brand?: string | string[];
  size?: string | string[];
  color?: string | string[];
  source?: string[];
  availability?: string[];
  rating?: string[];
  sellerType?: string[];
  seller?: string[];
  extras?: string[];
  location?: string;
  radius?: string;
  dynamicFilters?: Record<string, string[]>;
  minPrice?: number;
  maxPrice?: number;
  radiusKm?: number;
  lat?: number;
  lng?: number;
  limit?: number;
  cursor?: string;
}

function setCsvParam(
  params: URLSearchParams,
  key: string,
  value?: string | string[],
) {
  if (value === undefined || value === null) return;
  const values = Array.isArray(value) ? value : [value];
  const normalized = Array.from(
    new Set(
      values
        .map((entry) => String(entry ?? '').trim())
        .filter(Boolean),
    ),
  );
  if (!normalized.length) return;
  params.set(key, normalized.join(','));
}

async function socialServerFetch<T>(endpoint: string, init?: RequestInit): Promise<T | null> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get('access_token')?.value;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-social-correlation-id': createCorrelationId(),
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...init,
      headers,
      cache: 'no-store',
    });
  } catch {
    return null;
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      return null;
    }
    if (response.status >= 400 && response.status < 600) {
      return null;
    }
    throw new Error(`Failed to fetch ${endpoint}: ${response.status}`);
  }

  return response.json();
}

export const socialServerApi = {
  getFeed: (mode = 'all', limit?: number, cursor?: string, sort?: string) => {
    const params = new URLSearchParams();
    params.set('mode', mode);
    if (limit) params.set('limit', String(limit));
    if (cursor) params.set('cursor', cursor);
    if (sort) params.set('sort', sort);
    return socialServerFetch<SocialFeedResponse>(`/social/feed?${params.toString()}`);
  },
  getExplore: () => socialServerFetch<SocialExploreResponse>('/social/explore'),
  getFeatureFlags: () =>
    socialServerFetch<SocialFeatureFlagsResponse>('/social/feature-flags'),
  getSummary: () => socialServerFetch<SocialSummaryVM>('/social/summary'),
  getExploreFeed: (
    tab: 'all' | 'posts' | 'reels' | 'shop' = 'all',
    limit?: number,
    cursor?: string,
    q?: string,
    options?: {
      sort?: 'recommended' | 'newest' | 'price_low' | 'price_high' | 'most_liked';
      category?: string;
      priceMin?: number;
      priceMax?: number;
    },
  ) => {
    const params = new URLSearchParams();
    params.set('tab', tab);
    if (limit) params.set('limit', String(limit));
    if (cursor) params.set('cursor', cursor);
    if (q) params.set('q', q);
    if (options?.sort) params.set('sort', options.sort);
    if (options?.category) params.set('category', options.category);
    if (options?.priceMin !== undefined) params.set('price_min', String(options.priceMin));
    if (options?.priceMax !== undefined) params.set('price_max', String(options.priceMax));
    return socialServerFetch<SocialExploreFeedResponse>(
      `/social/explore/feed?${params.toString()}`,
    );
  },
  getReels: (limit?: number, cursor?: string) => {
    const params = new URLSearchParams();
    if (limit) params.set('limit', String(limit));
    if (cursor) params.set('cursor', cursor);
    const suffix = params.toString();
    return socialServerFetch<SocialReelsResponse>(`/social/reels${suffix ? `?${suffix}` : ''}`);
  },
  getLiveSessions: (status?: string, limit?: number) => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (limit) params.set('limit', String(limit));
    const query = params.toString();
    return socialServerFetch<SocialLiveSessionVM[]>(
      `/social/live${query ? `?${query}` : ''}`,
    );
  },
  getLiveSession: (sessionId: string, limit?: number) => {
    const params = new URLSearchParams();
    if (limit) params.set('limit', String(limit));
    return socialServerFetch<SocialLiveSessionDetailVM>(
      `/social/live/${encodeURIComponent(sessionId)}${params.toString() ? `?${params.toString()}` : ''}`,
    );
  },
  getCloset: (options?: SocialProductSearchOptions) => {
    const params = new URLSearchParams();
    if (options?.q) params.set('q', options.q);
    if (options?.sort) params.set('sort', options.sort);
    if (options?.categoryId) params.set('categoryId', options.categoryId);
    if (options?.subcategoryId) params.set('subcategoryId', options.subcategoryId);
    if (options?.subSubcategoryId) params.set('subSubcategoryId', options.subSubcategoryId);
    setCsvParam(params, 'condition', options?.condition);
    setCsvParam(params, 'brand', options?.brand);
    setCsvParam(params, 'size', options?.size);
    setCsvParam(params, 'color', options?.color);
    setCsvParam(params, 'source', options?.source);
    setCsvParam(params, 'availability', options?.availability);
    setCsvParam(params, 'rating', options?.rating);
    setCsvParam(params, 'sellerType', options?.sellerType);
    setCsvParam(params, 'seller', options?.seller);
    setCsvParam(params, 'extras', options?.extras);
    if (options?.location) params.set('location', options.location);
    if (options?.radius) params.set('radius', options.radius);
    if (
      options?.dynamicFilters &&
      Object.keys(options.dynamicFilters).length > 0
    ) {
      params.set('filters', JSON.stringify(options.dynamicFilters));
    }
    if (options?.minPrice !== undefined) params.set('minPrice', String(options.minPrice));
    if (options?.maxPrice !== undefined) params.set('maxPrice', String(options.maxPrice));
    if (options?.radiusKm !== undefined) params.set('radiusKm', String(options.radiusKm));
    if (options?.lat !== undefined) params.set('lat', String(options.lat));
    if (options?.lng !== undefined) params.set('lng', String(options.lng));
    if (options?.limit !== undefined) params.set('limit', String(options.limit));
    if (options?.cursor) params.set('cursor', options.cursor);
    const query = params.toString();
    return socialServerFetch<SocialSearchResponse>(`/social/closet/search${query ? `?${query}` : ''}`);
  },
  getShop: (options?: SocialProductSearchOptions) => {
    const params = new URLSearchParams();
    if (options?.q) params.set('q', options.q);
    if (options?.sort) params.set('sort', options.sort);
    if (options?.categoryId) params.set('categoryId', options.categoryId);
    if (options?.subcategoryId) params.set('subcategoryId', options.subcategoryId);
    if (options?.subSubcategoryId) params.set('subSubcategoryId', options.subSubcategoryId);
    setCsvParam(params, 'condition', options?.condition);
    setCsvParam(params, 'brand', options?.brand);
    setCsvParam(params, 'size', options?.size);
    setCsvParam(params, 'color', options?.color);
    setCsvParam(params, 'source', options?.source);
    setCsvParam(params, 'availability', options?.availability);
    setCsvParam(params, 'rating', options?.rating);
    setCsvParam(params, 'sellerType', options?.sellerType);
    setCsvParam(params, 'seller', options?.seller);
    setCsvParam(params, 'extras', options?.extras);
    if (options?.location) params.set('location', options.location);
    if (options?.radius) params.set('radius', options.radius);
    if (
      options?.dynamicFilters &&
      Object.keys(options.dynamicFilters).length > 0
    ) {
      params.set('filters', JSON.stringify(options.dynamicFilters));
    }
    if (options?.minPrice !== undefined) params.set('minPrice', String(options.minPrice));
    if (options?.maxPrice !== undefined) params.set('maxPrice', String(options.maxPrice));
    if (options?.radiusKm !== undefined) params.set('radiusKm', String(options.radiusKm));
    if (options?.lat !== undefined) params.set('lat', String(options.lat));
    if (options?.lng !== undefined) params.set('lng', String(options.lng));
    if (options?.limit !== undefined) params.set('limit', String(options.limit));
    if (options?.cursor) params.set('cursor', options.cursor);
    const query = params.toString();
    return socialServerFetch<SocialSearchResponse>(`/social/shop/search${query ? `?${query}` : ''}`);
  },
  getProfile: (username: string) =>
    socialServerFetch<SocialProfileResponse>(`/social/profiles/${encodeURIComponent(username)}`),
  getMyProfile: () => socialServerFetch<SocialProfileResponse>('/social/profiles/me'),
  getProfileFollowers: (username: string, q = '', limit = 20, cursor?: string) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    params.set('limit', String(limit));
    if (cursor) params.set('cursor', cursor);
    return socialServerFetch<SocialFollowListResponse>(
      `/social/profiles/${encodeURIComponent(username)}/followers${params.toString() ? `?${params.toString()}` : ''}`,
    );
  },
  getProfileFollowing: (username: string, q = '', limit = 20, cursor?: string) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    params.set('limit', String(limit));
    if (cursor) params.set('cursor', cursor);
    return socialServerFetch<SocialFollowListResponse>(
      `/social/profiles/${encodeURIComponent(username)}/following${params.toString() ? `?${params.toString()}` : ''}`,
    );
  },
  searchUsers: (q = '', limit = 20, cursor?: string) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    params.set('limit', String(limit));
    if (cursor) params.set('cursor', cursor);
    return socialServerFetch<SocialUserSearchResponse>(
      `/social/users/search${params.toString() ? `?${params.toString()}` : ''}`,
    );
  },
  searchGlobal: (params?: {
    q?: string;
    scope?: 'all' | 'users' | 'posts' | 'reels' | 'shop' | 'closet' | 'products' | 'exchange';
    cursor?: string;
    limit?: number;
    locale?: string;
  }) => {
    const query = new URLSearchParams();
    if (params?.q) query.set('q', params.q);
    if (params?.scope) query.set('scope', params.scope);
    if (params?.cursor) query.set('cursor', params.cursor);
    if (params?.limit !== undefined) query.set('limit', String(params.limit));
    if (params?.locale) query.set('locale', params.locale);
    return socialServerFetch<SocialGlobalSearchResultVM>(
      `/social/search/global${query.toString() ? `?${query.toString()}` : ''}`,
    );
  },
  getSavedSearches: () =>
    socialServerFetch<SocialSavedSearchVM[]>('/social/search/saved'),
  getPost: (postId: string) =>
    socialServerFetch<Record<string, unknown>>(
      `/social/posts/${encodeURIComponent(postId)}`,
    ),
  getProduct: (productIdOrSlug: string) =>
    socialServerFetch<SocialProductDetailResponse>(
      `/social/products/${encodeURIComponent(productIdOrSlug)}`,
    ),
  getMyProducts: () => socialServerFetch<SocialListingVM[]>('/social/products/my'),
  getImportableRetail: () => socialServerFetch<SocialImportableRetailResponse>('/social/products/importable-retail'),
  getSwapListings: (options?: SocialSwapListingsQueryOptions) => {
    const params = new URLSearchParams();
    if (options?.q) params.set('q', options.q);
    if (options?.status) params.set('status', options.status);
    if (options?.sort) params.set('sort', options.sort);
    if (options?.give) params.set('give', options.give);
    if (options?.want) params.set('want', options.want);
    if (options?.value) params.set('value', options.value);
    if (options?.type) params.set('type', options.type);
    if (options?.condition) params.set('condition', options.condition);
    if (options?.seller) params.set('seller', options.seller);
    if (options?.limit !== undefined) params.set('limit', String(options.limit));
    if (options?.locale) params.set('locale', options.locale);
    return socialServerFetch<SocialSwapListingVM[]>(
      `/social/exchange${params.toString() ? `?${params.toString()}` : ''}`,
    );
  },
  getSwapListing: (listingId: string) => socialServerFetch<SocialSwapListingResponse>(`/social/exchange/${listingId}`),
  getMySwapManager: () => socialServerFetch<SocialSwapManagerFeedVM>('/social/exchange/my'),
  getSwapDisputes: (options?: {
    status?: string;
    queue?: boolean;
    limit?: number;
    cursor?: string;
  }) => {
    const params = new URLSearchParams();
    if (options?.status) params.set('status', options.status);
    if (options?.queue !== undefined) params.set('queue', options.queue ? '1' : '0');
    if (options?.limit !== undefined) params.set('limit', String(options.limit));
    if (options?.cursor) params.set('cursor', options.cursor);
    return socialServerFetch<{ items: SocialSwapOpsQueueItemVM[]; nextCursor?: string | null }>(
      `/social/exchange/disputes${params.toString() ? `?${params.toString()}` : ''}`,
    );
  },
  getSwapDisputeDetail: (disputeId: string) =>
    socialServerFetch<SocialSwapDisputeDetailVM>(
      `/social/exchange/disputes/${encodeURIComponent(disputeId)}`,
    ),
  getSwapTransactions: () => socialServerFetch<SocialSwapTransactionVM[]>('/social/exchange/transactions'),
  getSwapTransaction: (transactionId: string) =>
    socialServerFetch<SocialSwapTransactionVM>(
      `/social/exchange/transactions/${encodeURIComponent(transactionId)}`,
    ),
  getSwapAddresses: () =>
    socialServerFetch<SocialSwapAddressVM[]>('/social/exchange/addresses'),
  // withProductsOnly=true (shop/closet filters) hides categories with no active
  // products; omit it for create/edit forms so sellers see all categories.
  getTaxonomy: (withProductsOnly = false) =>
    socialServerFetch<SocialTaxonomyCategory[]>(
      `/social/taxonomy${withProductsOnly ? '?withProducts=1' : ''}`,
    ),
  getCategoryFilters: (
    categoryId?: string,
    subcategoryId?: string,
    subSubcategoryId?: string,
  ) => {
    const params = new URLSearchParams();
    if (categoryId) params.set('categoryId', categoryId);
    if (subcategoryId) params.set('subcategoryId', subcategoryId);
    if (subSubcategoryId) params.set('subSubcategoryId', subSubcategoryId);
    return socialServerFetch<SocialCategoryFilterConfig[]>(
      `/social/category-filters${params.toString() ? `?${params.toString()}` : ''}`,
    );
  },
  getThreads: () => socialServerFetch<SocialThreadVM[]>('/social/messages/threads'),
  getThreadMessages: (threadId: string) =>
    socialServerFetch<SocialMessageVM[]>(`/social/messages/threads/${threadId}`),
  getNotifications: (filter = 'all') =>
    socialServerFetch<SocialNotificationVM[]>(`/social/notifications?filter=${encodeURIComponent(filter)}`),
};

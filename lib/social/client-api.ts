"use client";

import { tokenStorage } from "../auth";
import type {
  SocialCategoryFilterConfig,
  SocialLiveAccessVM,
  SocialLiveSessionDetailVM,
  SocialLiveSessionVM,
  SocialSummaryVM,
} from "./types";
import type {
  SocialFeatureFlagsResponse,
  SocialSwapListingsQueryOptions,
  SocialTelemetryBatch,
} from "./types";
import {
  createSocialCorrelationId,
  trackSocialEvent,
} from "@/lib/social-media/telemetry";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type SocialUploadKind =
  | "post_image"
  | "reel_media"
  | "reel_thumbnail"
  | "product_image"
  | "status_media"
  | "live_cover"
  | "social_avatar";

export interface SocialUploadResponse {
  kind: SocialUploadKind;
  bucket: string;
  path: string;
  url: string;
  mimeType: string;
  size: number;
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
        .map((entry) => String(entry ?? "").trim())
        .filter(Boolean),
    ),
  );
  if (!normalized.length) return;
  params.set(key, normalized.join(","));
}

function emitSocialAuthRequired(endpoint: string, method?: string) {
  if (typeof window === "undefined") return;

  const redirectPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  window.dispatchEvent(
    new CustomEvent("social:auth-required", {
      detail: {
        endpoint,
        method: method ?? "GET",
        redirectPath,
      },
    }),
  );
}

async function socialClientFetch<T>(
  endpoint: string,
  init?: RequestInit,
  options?: { suppressAuthPrompt?: boolean },
): Promise<T> {
  const accessToken = tokenStorage.getAccessToken();
  const correlationId = createSocialCorrelationId();
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), 15000);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers || {}),
        "x-social-correlation-id": correlationId,
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    });
  } catch (error) {
    trackSocialEvent({
      name: "social.api.error",
      route: endpoint,
      action: init?.method ?? "GET",
      status: "error",
      correlationId,
      retryable: true,
      metadata: { reason: "network" },
    });
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("Request timed out. Please try again.");
    }
    throw error;
  } finally {
    globalThis.clearTimeout(timeoutId);
  }

  if (!response.ok) {
    trackSocialEvent({
      name: "social.api.error",
      route: endpoint,
      action: init?.method ?? "GET",
      status: "error",
      correlationId,
      retryable: response.status >= 500 || response.status === 429,
      metadata: {
        httpStatus: response.status,
      },
    });
    if (response.status === 401 || response.status === 403) {
      if (!options?.suppressAuthPrompt) {
        emitSocialAuthRequired(endpoint, init?.method);
      }
      throw new Error("Authentication required");
    }
    const errorBody = await response.text().catch(() => "");
    throw new Error(errorBody || `Request failed: ${response.status}`);
  }

  return response.json();
}

function trackFunnel(name: string, metadata?: Record<string, unknown>) {
  trackSocialEvent({
    name,
    route:
      typeof window !== "undefined"
        ? `${window.location.pathname}${window.location.search}`
        : null,
    action: "user_action",
    status: "ok",
    metadata,
  });
}

export const socialClientApi = {
  uploadMedia: async (
    file: File,
    kind: SocialUploadKind,
  ): Promise<SocialUploadResponse> => {
    const accessToken = tokenStorage.getAccessToken();
    const formData = new FormData();
    formData.append("file", file);
    formData.append("kind", kind);

    const response = await fetch(`${API_BASE_URL}/social/uploads/media`, {
      method: "POST",
      headers: {
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: formData,
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "");
      throw new Error(errorBody || `Upload failed: ${response.status}`);
    }

    return response.json() as Promise<SocialUploadResponse>;
  },
  getFeed: (mode = "all", limit?: number, cursor?: string) => {
    const params = new URLSearchParams();
    params.set("mode", mode);
    if (limit) params.set("limit", String(limit));
    if (cursor) params.set("cursor", cursor);
    return socialClientFetch(`/social/feed?${params.toString()}`);
  },
  getExplore: () => socialClientFetch("/social/explore"),
  getFeatureFlags: () =>
    socialClientFetch<SocialFeatureFlagsResponse>("/social/feature-flags", undefined, {
      suppressAuthPrompt: true,
    }),
  getSummary: () =>
    socialClientFetch<SocialSummaryVM>("/social/summary", undefined, {
      suppressAuthPrompt: true,
    }),
  sendAnalyticsEvents: (payload: SocialTelemetryBatch) =>
    socialClientFetch<{ accepted: number; dropped: number }>("/social/analytics/events", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getExploreFeed: (
    tab: "all" | "posts" | "reels" | "shop" = "all",
    limit?: number,
    cursor?: string,
    q?: string,
    options?: {
      sort?: "recommended" | "newest" | "price_low" | "price_high" | "most_liked";
      category?: string;
      priceMin?: number;
      priceMax?: number;
    },
  ) => {
    const params = new URLSearchParams();
    params.set("tab", tab);
    if (limit) params.set("limit", String(limit));
    if (cursor) params.set("cursor", cursor);
    if (q) params.set("q", q);
    if (options?.sort) params.set("sort", options.sort);
    if (options?.category) params.set("category", options.category);
    if (options?.priceMin !== undefined) params.set("price_min", String(options.priceMin));
    if (options?.priceMax !== undefined) params.set("price_max", String(options.priceMax));
    return socialClientFetch(`/social/explore/feed?${params.toString()}`);
  },
  getReels: (limit?: number, cursor?: string) => {
    const params = new URLSearchParams();
    if (limit) params.set("limit", String(limit));
    if (cursor) params.set("cursor", cursor);
    const suffix = params.toString();
    return socialClientFetch(`/social/reels${suffix ? `?${suffix}` : ""}`);
  },
  getCloset: (options?: SocialProductSearchOptions) => {
    const params = new URLSearchParams();
    if (options?.q) params.set("q", options.q);
    if (options?.sort) params.set("sort", options.sort);
    if (options?.categoryId) params.set("categoryId", options.categoryId);
    if (options?.subcategoryId) params.set("subcategoryId", options.subcategoryId);
    if (options?.subSubcategoryId) params.set("subSubcategoryId", options.subSubcategoryId);
    setCsvParam(params, "condition", options?.condition);
    setCsvParam(params, "brand", options?.brand);
    setCsvParam(params, "size", options?.size);
    setCsvParam(params, "color", options?.color);
    setCsvParam(params, "source", options?.source);
    setCsvParam(params, "availability", options?.availability);
    setCsvParam(params, "rating", options?.rating);
    setCsvParam(params, "sellerType", options?.sellerType);
    setCsvParam(params, "seller", options?.seller);
    setCsvParam(params, "extras", options?.extras);
    if (options?.location) params.set("location", options.location);
    if (options?.radius) params.set("radius", options.radius);
    if (options?.dynamicFilters && Object.keys(options.dynamicFilters).length > 0) {
      params.set("filters", JSON.stringify(options.dynamicFilters));
    }
    if (options?.minPrice !== undefined) params.set("minPrice", String(options.minPrice));
    if (options?.maxPrice !== undefined) params.set("maxPrice", String(options.maxPrice));
    if (options?.radiusKm !== undefined) params.set("radiusKm", String(options.radiusKm));
    if (options?.lat !== undefined) params.set("lat", String(options.lat));
    if (options?.lng !== undefined) params.set("lng", String(options.lng));
    if (options?.limit !== undefined) params.set("limit", String(options.limit));
    if (options?.cursor) params.set("cursor", options.cursor);
    return socialClientFetch(
      `/social/closet/search${params.toString() ? `?${params.toString()}` : ""}`,
    );
  },
  getPost: (postId: string) =>
    socialClientFetch(`/social/posts/${encodeURIComponent(postId)}`),
  getReel: (reelId: string) =>
    socialClientFetch(`/social/reels/${encodeURIComponent(reelId)}`),
  getProduct: (productIdOrSlug: string) =>
    socialClientFetch(`/social/products/${encodeURIComponent(productIdOrSlug)}`),
  getStatuses: () => socialClientFetch("/social/statuses"),
  getStatusViewers: (statusId: string) =>
    socialClientFetch(`/social/statuses/${encodeURIComponent(statusId)}/viewers`),
  getThreads: () => socialClientFetch("/social/messages/threads"),
  getThreadMessages: (threadId: string) =>
    socialClientFetch(`/social/messages/threads/${threadId}`),
  getMyProfile: () => socialClientFetch("/social/profiles/me", undefined, { suppressAuthPrompt: true }),
  updateMyProfile: (payload: Record<string, unknown>) =>
    socialClientFetch("/social/profiles/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  followProfile: (username: string) =>
    socialClientFetch(`/social/profiles/${encodeURIComponent(username)}/follow`, {
      method: "POST",
    }),
  unfollowProfile: (username: string) =>
    socialClientFetch(`/social/profiles/${encodeURIComponent(username)}/follow`, {
      method: "DELETE",
    }),
  getProfileFollowers: (
    username: string,
    params?: { q?: string; limit?: number; cursor?: string },
  ) => {
    const query = new URLSearchParams();
    if (params?.q) query.set("q", params.q);
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.cursor) query.set("cursor", params.cursor);
    return socialClientFetch(
      `/social/profiles/${encodeURIComponent(username)}/followers${
        query.toString() ? `?${query.toString()}` : ""
      }`,
    );
  },
  getProfileFollowing: (
    username: string,
    params?: { q?: string; limit?: number; cursor?: string },
  ) => {
    const query = new URLSearchParams();
    if (params?.q) query.set("q", params.q);
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.cursor) query.set("cursor", params.cursor);
    return socialClientFetch(
      `/social/profiles/${encodeURIComponent(username)}/following${
        query.toString() ? `?${query.toString()}` : ""
      }`,
    );
  },
  searchUsers: (params?: { q?: string; limit?: number; cursor?: string }) => {
    const query = new URLSearchParams();
    if (params?.q) query.set("q", params.q);
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.cursor) query.set("cursor", params.cursor);
    return socialClientFetch(
      `/social/users/search${query.toString() ? `?${query.toString()}` : ""}`,
    );
  },
  searchGlobal: (params?: {
    q?: string;
    scope?: "all" | "users" | "posts" | "reels" | "shop" | "closet" | "products" | "exchange";
    cursor?: string;
    limit?: number;
    locale?: string;
  }) => {
    const query = new URLSearchParams();
    if (params?.q) query.set("q", params.q);
    if (params?.scope) query.set("scope", params.scope);
    if (params?.cursor) query.set("cursor", params.cursor);
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.locale) query.set("locale", params.locale);
    return socialClientFetch(
      `/social/search/global${query.toString() ? `?${query.toString()}` : ""}`,
    );
  },
  getSavedSearches: () => socialClientFetch("/social/search/saved"),
  createSavedSearch: (payload: {
    query: string;
    scope?: "all" | "users" | "posts" | "reels" | "shop" | "closet" | "products" | "exchange";
    filters?: Record<string, unknown>;
  }) =>
    socialClientFetch("/social/search/saved", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteSavedSearch: (searchId: string) =>
    socialClientFetch(`/social/search/saved/${encodeURIComponent(searchId)}`, {
      method: "DELETE",
    }),
  getSuggestedUsers: (params?: { limit?: number; cursor?: string }) => {
    const query = new URLSearchParams();
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.cursor) query.set("cursor", params.cursor);
    return socialClientFetch(
      `/social/users/suggested${query.toString() ? `?${query.toString()}` : ""}`,
    );
  },
  getCategoryFilters: (
    categoryId?: string,
    subcategoryId?: string,
    subSubcategoryId?: string,
  ) => {
    const query = new URLSearchParams();
    if (categoryId) query.set("categoryId", categoryId);
    if (subcategoryId) query.set("subcategoryId", subcategoryId);
    if (subSubcategoryId) query.set("subSubcategoryId", subSubcategoryId);
    return socialClientFetch<SocialCategoryFilterConfig[]>(
      `/social/category-filters${query.toString() ? `?${query.toString()}` : ""}`,
      undefined,
      { suppressAuthPrompt: true },
    );
  },
  getMyProducts: () => socialClientFetch("/social/products/my"),
  getOrders: () => socialClientFetch("/social/orders"),
  getOrderById: (orderId: string) =>
    socialClientFetch(`/social/orders/${orderId}`),
  createOrder: (payload: Record<string, unknown>) =>
    socialClientFetch("/social/orders", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateOrderStatus: (orderId: string, payload: Record<string, unknown>) =>
    socialClientFetch(`/social/orders/${orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  createPost: (payload: Record<string, unknown>) =>
    socialClientFetch("/social/posts", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updatePost: (postId: string, payload: Record<string, unknown>) =>
    socialClientFetch(`/social/posts/${postId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  publishPost: (postId: string) =>
    socialClientFetch(`/social/posts/${postId}/publish`, {
      method: "POST",
    }),
  createReel: (payload: Record<string, unknown>) =>
    socialClientFetch("/social/reels", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  createStatuses: (payload: Record<string, unknown>) =>
    socialClientFetch("/social/statuses", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  markStatusesViewed: (payload: { statusIds?: string[]; statusId?: string }) =>
    socialClientFetch("/social/statuses/view", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateReel: (reelId: string, payload: Record<string, unknown>) =>
    socialClientFetch(`/social/reels/${reelId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  publishReel: (reelId: string) =>
    socialClientFetch(`/social/reels/${reelId}/publish`, {
      method: "POST",
    }),
  createProduct: (payload: Record<string, unknown>) =>
    socialClientFetch("/social/products", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateProduct: (productId: string, payload: Record<string, unknown>) =>
    socialClientFetch(`/social/products/${encodeURIComponent(productId)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  importRetailProduct: (payload: Record<string, unknown>) =>
    socialClientFetch("/social/products/import-retail", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  // Ownership-based catalog imports (own wholesale / retail products).
  getImportableWholesaleCatalog: () =>
    socialClientFetch("/social/products/importable-wholesale"),
  getImportableRetailCatalog: () =>
    socialClientFetch("/social/products/importable-retail-catalog"),
  importWholesaleProduct: (payload: Record<string, unknown>) =>
    socialClientFetch("/social/products/import-wholesale", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  importRetailCatalogProduct: (payload: Record<string, unknown>) =>
    socialClientFetch("/social/products/import-retail-catalog", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  publishProduct: (productId: string) =>
    socialClientFetch(`/social/products/${productId}/publish`, {
      method: "POST",
    }),
  markSold: (productId: string) =>
    socialClientFetch(`/social/products/${productId}/mark-sold`, {
      method: "POST",
    }),
  likeContent: (contentType: "post" | "reel" | "product", contentId: string) =>
    socialClientFetch(`/social/${contentType}/${contentId}/likes`, {
      method: "POST",
    }),
  unlikeContent: (
    contentType: "post" | "reel" | "product",
    contentId: string,
  ) =>
    socialClientFetch(`/social/${contentType}/${contentId}/likes`, {
      method: "DELETE",
    }),
  saveContent: (contentType: "post" | "reel" | "product", contentId: string) =>
    socialClientFetch(`/social/${contentType}/${contentId}/saves`, {
      method: "POST",
    }),
  unsaveContent: (
    contentType: "post" | "reel" | "product",
    contentId: string,
  ) =>
    socialClientFetch(`/social/${contentType}/${contentId}/saves`, {
      method: "DELETE",
    }),
  shareContent: (
    contentType: "post" | "reel" | "product",
    contentId: string,
    payload?: { channel?: "copy_link" | "direct_message" | "native" },
  ) =>
    socialClientFetch(`/social/${contentType}/${contentId}/shares`, {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    }),
  getComments: (
    contentType: "post" | "reel" | "product",
    contentId: string,
    params?: { cursor?: string; limit?: number },
  ) => {
    const query = new URLSearchParams();
    if (params?.cursor) query.set("cursor", params.cursor);
    if (params?.limit) query.set("limit", String(params.limit));
    return socialClientFetch(
      `/social/${contentType}/${contentId}/comments${
        query.toString() ? `?${query.toString()}` : ""
      }`,
    );
  },
  createComment: (
    contentType: "post" | "reel" | "product",
    contentId: string,
    payload: { body: string; parentCommentId?: string },
  ) =>
    socialClientFetch(`/social/${contentType}/${contentId}/comments`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateComment: (commentId: string, payload: { body: string }) =>
    socialClientFetch(`/social/comments/${commentId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteComment: (commentId: string) =>
    socialClientFetch(`/social/comments/${commentId}`, {
      method: "DELETE",
    }),
  reportContent: (
    contentType: "post" | "reel" | "product",
    contentId: string,
    payload: { reason: string; details?: string },
  ) =>
    socialClientFetch(`/social/${contentType}/${contentId}/report`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  hideContent: (
    contentType: "post" | "reel" | "product",
    contentId: string,
    payload: { reason: "hide" | "not_interested"; expiresAt?: string | null },
  ) =>
    socialClientFetch(`/social/${contentType}/${contentId}/hide`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  unhideContent: (contentType: "post" | "reel" | "product", contentId: string) =>
    socialClientFetch(`/social/${contentType}/${contentId}/hide`, {
      method: "DELETE",
    }),
  updateContentStatus: (
    contentType: "post" | "reel" | "product",
    contentId: string,
    payload: { status: string },
  ) =>
    socialClientFetch(`/social/${contentType}/${contentId}/status`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  setPostCommentsEnabled: (postId: string, isCommentsEnabled: boolean) =>
    socialClientFetch(`/social/posts/${postId}/comments-enabled`, {
      method: "PATCH",
      body: JSON.stringify({ isCommentsEnabled }),
    }),
  deleteContent: (contentType: "post" | "reel" | "product", contentId: string) =>
    socialClientFetch(`/social/${contentType}/${contentId}`, {
      method: "DELETE",
    }),
  getLiveSessions: (params?: { status?: string; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.limit) query.set("limit", String(params.limit));
    return socialClientFetch<SocialLiveSessionVM[]>(
      `/social/live${query.toString() ? `?${query.toString()}` : ""}`,
    );
  },
  getLiveSession: (sessionId: string, limit?: number) => {
    const query = new URLSearchParams();
    if (limit) query.set("limit", String(limit));
    return socialClientFetch<SocialLiveSessionDetailVM>(
      `/social/live/${encodeURIComponent(sessionId)}${query.toString() ? `?${query.toString()}` : ""}`,
    );
  },
  createLiveSession: (payload: {
    title: string;
    topic?: string;
    /** ISO time the host plans to start. Nothing auto-starts. */
    scheduledAt?: string;
    coverImageUrl?: string;
    coverMediaPath?: string;
    playbackUrl?: string;
    playbackHlsUrl?: string;
  }) =>
    socialClientFetch<SocialLiveSessionDetailVM>("/social/live", {
      method: "POST",
      body: JSON.stringify(payload),
    }).then((response) => {
      trackFunnel("social.live.created", {
        title: payload.title,
        topic: payload.topic,
      });
      return response;
    }),
  uploadLiveCover: async (sessionId: string, file: File) => {
    const accessToken = tokenStorage.getAccessToken();
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(
      `${API_BASE_URL}/social/live/${encodeURIComponent(sessionId)}/cover`,
      {
        method: "POST",
        headers: {
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: formData,
      },
    );

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "");
      throw new Error(errorBody || `Live cover upload failed: ${response.status}`);
    }

    return response.json();
  },
  goLiveSession: (
    sessionId: string,
    payload?: { playbackUrl?: string; playbackHlsUrl?: string },
  ) =>
    socialClientFetch<SocialLiveSessionDetailVM & { live_access?: SocialLiveAccessVM }>(
      `/social/live/${encodeURIComponent(sessionId)}/go-live`,
      {
        method: "POST",
        body: JSON.stringify(payload ?? {}),
      },
    ).then((response) => {
      trackFunnel("social.live.started", { sessionId });
      return response;
    }),
  startLiveSession: (sessionId: string, payload?: { playbackUrl?: string }) =>
    socialClientFetch(`/social/live/${encodeURIComponent(sessionId)}/start`, {
      method: "PATCH",
      body: JSON.stringify(payload ?? {}),
    }),
  getLiveViewerToken: (sessionId: string) =>
    socialClientFetch<SocialLiveAccessVM>(
      `/social/live/${encodeURIComponent(sessionId)}/viewer-token`,
      {
        method: "POST",
      },
    ).then((response) => {
      trackFunnel("social.live.joined", { sessionId });
      return response;
    }),
  heartbeatLivePresence: (sessionId: string) =>
    socialClientFetch<{ heartbeat: boolean; viewer_count: number; viewer_count_active: number }>(
      `/social/live/${encodeURIComponent(sessionId)}/presence/heartbeat`,
      {
        method: "POST",
      },
    ),
  endLiveSession: (sessionId: string) =>
    socialClientFetch(`/social/live/${encodeURIComponent(sessionId)}/end`, {
      method: "PATCH",
    }).then((response) => {
      trackFunnel("social.live.ended", { sessionId });
      return response;
    }),
  joinLiveSession: (sessionId: string) =>
    socialClientFetch(`/social/live/${encodeURIComponent(sessionId)}/join`, {
      method: "POST",
    }),
  leaveLiveSession: (sessionId: string) =>
    socialClientFetch(`/social/live/${encodeURIComponent(sessionId)}/leave`, {
      method: "POST",
    }),
  sendLiveMessage: (sessionId: string, payload: { body: string }) =>
    socialClientFetch(`/social/live/${encodeURIComponent(sessionId)}/messages`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  sendLiveReaction: (sessionId: string, payload: { emoji: string }) =>
    socialClientFetch(`/social/live/${encodeURIComponent(sessionId)}/reactions`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  pinLiveProduct: (sessionId: string, productId: string) =>
    socialClientFetch(`/social/live/${encodeURIComponent(sessionId)}/pin-product`, {
      method: "POST",
      body: JSON.stringify({ productId }),
    }),
  unpinLiveProduct: (sessionId: string, productId: string) =>
    socialClientFetch(
      `/social/live/${encodeURIComponent(sessionId)}/pin-product/${encodeURIComponent(productId)}`,
      {
        method: "DELETE",
      },
    ),
  createSwapListing: (payload: Record<string, unknown>) =>
    socialClientFetch("/social/exchange", {
      method: "POST",
      body: JSON.stringify(payload),
    }).then((response) => {
      trackFunnel("social.exchange.listing_created", {
        listingTitle: payload.title,
        offeredProductId: payload.offeredProductId,
      });
      return response;
    }),
  getSwapListings: (options?: SocialSwapListingsQueryOptions) => {
    const query = new URLSearchParams();
    if (options?.q) query.set("q", options.q);
    if (options?.status) query.set("status", options.status);
    if (options?.sort) query.set("sort", options.sort);
    if (options?.give) query.set("give", options.give);
    if (options?.want) query.set("want", options.want);
    if (options?.value) query.set("value", options.value);
    if (options?.type) query.set("type", options.type);
    if (options?.condition) query.set("condition", options.condition);
    if (options?.seller) query.set("seller", options.seller);
    if (options?.limit !== undefined) query.set("limit", String(options.limit));
    if (options?.locale) query.set("locale", options.locale);
    return socialClientFetch(
      `/social/exchange${query.toString() ? `?${query.toString()}` : ""}`,
    );
  },
  getSwapListing: (listingId: string) =>
    socialClientFetch(`/social/exchange/${encodeURIComponent(listingId)}`),
  getMySwapManager: () => socialClientFetch("/social/exchange/my"),
  updateSwapListing: (listingId: string, payload: Record<string, unknown>) =>
    socialClientFetch(`/social/exchange/${listingId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  createSwapProposal: (listingId: string, payload: Record<string, unknown>) =>
    socialClientFetch(`/social/exchange/${listingId}/proposals`, {
      method: "POST",
      body: JSON.stringify(payload),
    }).then((response) => {
      trackFunnel("social.exchange.proposal_created", {
        listingId,
        offeredProductId: payload.offeredProductId,
      });
      return response;
    }),
  updateSwapProposalAction: (
    proposalId: string,
    action: "accept" | "decline" | "withdraw",
    // On accept: the offered items the listing owner is taking.
    // Omitted means "accept everything that was offered".
    selectedProductIds?: string[],
  ) =>
    socialClientFetch(`/social/exchange/proposals/${proposalId}`, {
      method: "PATCH",
      body: JSON.stringify(
        selectedProductIds?.length
          ? { action, selectedProductIds }
          : { action },
      ),
    }).then((response) => {
      trackFunnel(`social.exchange.proposal_${action}`, {
        proposalId,
      });
      return response;
    }),
  // selectedProductIds: which of the offered items the listing owner wants.
  // Omitted means "accept everything that was offered".
  acceptSwapProposal: (proposalId: string, selectedProductIds?: string[]) =>
    socialClientFetch(`/social/exchange/proposals/${proposalId}/accept`, {
      method: "POST",
      body: JSON.stringify(
        selectedProductIds?.length ? { selectedProductIds } : {},
      ),
    }),
  declineSwapProposal: (proposalId: string) =>
    socialClientFetch(`/social/exchange/proposals/${proposalId}/decline`, {
      method: "POST",
    }),
  getSwapTransactions: () => socialClientFetch(`/social/exchange/transactions`),
  getSwapTransaction: (transactionId: string) =>
    socialClientFetch(`/social/exchange/transactions/${transactionId}`),
  setSwapTransactionAddress: (transactionId: string, addressId: string) =>
    socialClientFetch(`/social/exchange/transactions/${transactionId}/address`, {
      method: "PATCH",
      body: JSON.stringify({ addressId }),
    }),
  addSwapShipment: (
    transactionId: string,
    payload: { carrier?: string; trackingNumber?: string },
  ) =>
    socialClientFetch(`/social/exchange/transactions/${transactionId}/shipments`, {
      method: "POST",
      body: JSON.stringify(payload),
    }).then((response) => {
      trackFunnel("social.exchange.shipment_marked", {
        transactionId,
      });
      return response;
    }),
  confirmSwapDelivery: (
    transactionId: string,
    payload: { notes?: string } = {},
  ) =>
    socialClientFetch(
      `/social/exchange/transactions/${transactionId}/confirm-delivery`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
    ).then((response) => {
      trackFunnel("social.exchange.delivery_confirmed", {
        transactionId,
      });
      return response;
    }),
  openSwapDispute: (
    transactionId: string,
    payload: { reason: string; details?: string },
  ) =>
    socialClientFetch(`/social/exchange/transactions/${transactionId}/disputes`, {
      method: "POST",
      body: JSON.stringify(payload),
    }).then((response) => {
      trackFunnel("social.exchange.dispute_opened", {
        transactionId,
        reason: payload.reason,
      });
      return response;
    }),
  getSwapDisputes: (params?: {
    status?: string;
    queue?: boolean;
    limit?: number;
    cursor?: string;
  }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.queue !== undefined) query.set("queue", params.queue ? "1" : "0");
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.cursor) query.set("cursor", params.cursor);
    return socialClientFetch(
      `/social/exchange/disputes${query.toString() ? `?${query.toString()}` : ""}`,
    );
  },
  getSwapDisputeDetail: (disputeId: string) =>
    socialClientFetch(`/social/exchange/disputes/${encodeURIComponent(disputeId)}`),
  createSwapDisputeMessage: (
    disputeId: string,
    payload: { body: string; isInternal?: boolean },
  ) =>
    socialClientFetch(`/social/exchange/disputes/${encodeURIComponent(disputeId)}/messages`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  createSwapDisputeEvidence: (
    disputeId: string,
    payload: { fileUrl: string; fileType?: string; note?: string; isInternal?: boolean },
  ) =>
    socialClientFetch(`/social/exchange/disputes/${encodeURIComponent(disputeId)}/evidence`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateSwapDispute: (
    disputeId: string,
    payload: {
      action: "resolve" | "escalate" | "reopen";
      resolutionNotes?: string;
      priority?: "low" | "normal" | "high" | "urgent";
    },
  ) =>
    socialClientFetch(`/social/exchange/disputes/${encodeURIComponent(disputeId)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  getSwapAddresses: () => socialClientFetch(`/social/exchange/addresses`),
  createSwapAddress: (payload: Record<string, unknown>) =>
    socialClientFetch(`/social/exchange/addresses`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateSwapAddress: (addressId: string, payload: Record<string, unknown>) =>
    socialClientFetch(`/social/exchange/addresses/${addressId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteSwapAddress: (addressId: string) =>
    socialClientFetch(`/social/exchange/addresses/${addressId}`, {
      method: "DELETE",
    }),
  createThread: (payload: Record<string, unknown>) =>
    socialClientFetch("/social/messages/threads", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getOrCreateDirectThread: (payload: { username?: string; userId?: string }) =>
    socialClientFetch("/social/messages/direct", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  markThreadRead: (threadId: string) =>
    socialClientFetch(`/social/messages/threads/${threadId}/read`, {
      method: "POST",
    }),
  sendMessage: (threadId: string, payload: Record<string, unknown>) =>
    socialClientFetch(`/social/messages/threads/${threadId}/messages`, {
      method: "POST",
      body: JSON.stringify(payload),
    }).then((response) => {
      trackFunnel("social.messages.message_sent", {
        threadId,
        messageType: payload.messageType ?? "text",
      });
      return response;
    }),
  markNotificationRead: (notificationId: string) =>
    socialClientFetch(`/social/notifications/${notificationId}/read`, {
      method: "POST",
    }),
  markAllNotificationsRead: () =>
    socialClientFetch("/social/notifications/read-all", {
      method: "POST",
    }),
};

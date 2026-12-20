import { socialServerApi } from "@/lib/social/server-api";
import { resolveSocialAvatar } from "@/lib/social/avatar";
import { normalizeSocialNotificationType } from "@/lib/social-media/notification-utils";
import type {
  SocialExploreFeedResponse,
  SocialFeedPostVM,
  SocialLiveMessageVM,
  SocialLiveSessionDetailVM,
  SocialLiveSessionVM,
  SocialListingVM,
  SocialNotificationVM,
  SocialReelVM,
  SocialSellerVM,
  SocialSwapListingVM,
  SocialThreadVM,
} from "@/lib/social/types";
import type { SocialPageSeed } from "@/lib/social-media/types";
import type {
  SocialConversation,
  SocialExchange,
  SocialNotification,
  SocialPost,
  SocialProduct,
  SocialReel,
  SocialUser,
} from "@/lib/social-media/types";

type WithSerializedTimestamp<T extends { timestamp: Date }> = Omit<
  T,
  "timestamp"
> & {
  timestamp: string;
};

export type SeedPost = WithSerializedTimestamp<SocialPost>;
export type SeedReel = WithSerializedTimestamp<SocialReel>;
export type SeedNotification = WithSerializedTimestamp<SocialNotification>;
export type SeedExchange = WithSerializedTimestamp<SocialExchange>;
export type SeedConversation = SocialConversation;
export type SeedProduct = SocialProduct;
export type SeedUser = SocialUser;
export interface SeedLiveSession {
  id: string;
  hostId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  title: string;
  topic: string;
  coverImageUrl: string;
  coverMediaPath?: string | null;
  status: "scheduled" | "live" | "ended" | string;
  /** When the host plans to start. Informational — nothing auto-starts. */
  scheduledAt?: string | null;
  playbackUrl: string | null;
  playbackHlsUrl?: string | null;
  replayUrl?: string | null;
  replayExpiresAt?: string | null;
  provider?: string | null;
  providerRoomId?: string | null;
  viewerCount: number;
  viewerCountActive?: number;
  startedAt?: string | null;
  endedAt?: string | null;
  statusChangedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  isHost: boolean;
}

export interface SeedLiveMessage {
  id: string;
  sessionId: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  body: string;
  createdAt?: string | null;
}

export interface SeedLiveDetail {
  session: SeedLiveSession;
  pinnedProducts: SeedProduct[];
  messages: SeedLiveMessage[];
}
export type SeedFeedItem =
  | ({ type: "product" } & SocialProduct)
  | ({ type: "post" } & SeedPost)
  | ({ type: "reel" } & SeedReel);
export type SeedExploreItem =
  | ({ contentType: "post" } & SeedPost)
  | ({ contentType: "reel" } & SeedReel)
  | ({ contentType: "product" } & SeedProduct);

export interface ShopSeedFilters {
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
  limit?: number;
}

interface SeedStateOptions {
  status?: SocialPageSeed<unknown>["status"];
  message?: string;
  retryable?: boolean;
}

type SafeFetchResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "null" | "exception"; error?: unknown };

const SAFE_TIMESTAMP_ISO = "1970-01-01T00:00:00.000Z";

const withoutCache = <T extends (...args: never[]) => unknown>(loader: T): T =>
  loader;

function createSeed<T>(data: T, options: SeedStateOptions = {}): SocialPageSeed<T> {
  return {
    generatedAt: new Date().toISOString(),
    data,
    status: options.status ?? "ok",
    message: options.message,
    retryable: options.retryable,
  };
}

function logLoaderFailure(scope: string, reason: string, error?: unknown): void {
  if (process.env.NODE_ENV === "test") return;
  const errorMessage =
    error instanceof Error ? error.message : String(error ?? "").trim();
  const payload = {
    scope,
    reason,
    status: "error",
    retryable: true,
    error: errorMessage || undefined,
    occurredAt: new Date().toISOString(),
  };
  console.warn(`[social-loader] ${JSON.stringify(payload)}`);
}

async function safeServerFetch<T>(
  scope: string,
  request: () => Promise<T | null>,
): Promise<SafeFetchResult<T>> {
  try {
    const response = await request();
    if (response === null || response === undefined) {
      logLoaderFailure(scope, "upstream returned null");
      return { ok: false, reason: "null" };
    }
    return { ok: true, data: response };
  } catch (error) {
    logLoaderFailure(scope, "upstream request failed", error);
    return { ok: false, reason: "exception", error };
  }
}

function parseTimestamp(value?: string | null): Date {
  if (!value) return new Date(SAFE_TIMESTAMP_ISO);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date(SAFE_TIMESTAMP_ISO) : date;
}

function toSeedUser(
  input: Partial<SocialUser> & {
    id?: string;
    username?: string;
    displayName?: string;
  },
): SeedUser {
  const username = input.username || "user";
  return {
    id: input.id || username,
    username,
    displayName: input.displayName || username,
    avatar: resolveSocialAvatar(input.avatar),
    bio: input.bio,
    followers: input.followers ?? 0,
    following: input.following ?? 0,
    isFollowing: Boolean(input.isFollowing),
    isVerified: input.isVerified ?? false,
    isOnline: input.isOnline ?? false,
  };
}

function productImage(product: SocialListingVM): string {
  const media = product.social_product_media?.[0]?.media_url;
  return (
    media ||
    "https://images.unsplash.com/photo-1445205170230-053b83016050?w=800"
  );
}

function postImage(post: SocialFeedPostVM): string {
  return (
    post.social_post_media?.[0]?.media_url ||
    "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800"
  );
}

function reelThumb(reel: SocialReelVM): string {
  return (
    reel.thumbnail_url ||
    reel.reel_url ||
    "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800"
  );
}

function mapPost(post: SocialFeedPostVM): SeedPost {
  const hashtags = Array.isArray(post.hashtags)
    ? post.hashtags.filter((tag): tag is string => typeof tag === "string")
    : [];

  return {
    id: post.id,
    type: "post",
    user: toSeedUser({
      id: post.user_id,
      username: post.username ?? undefined,
      displayName: post.display_name ?? post.username ?? undefined,
      avatar: post.avatar_url ?? undefined,
    }),
    image: postImage(post),
    images: (post.social_post_media ?? []).map((media) => media.media_url),
    caption: post.caption ?? "",
    likes: Number(post.reactions_count ?? 0),
    comments: Number(post.comment_count ?? post.comments_count ?? 0),
    shares: Number(post.share_count ?? post.shares_count ?? 0),
    timestamp: parseTimestamp(post.created_at).toISOString(),
    isLiked: Boolean(post.viewer_has_liked),
    isSaved: Boolean(post.viewer_has_saved),
    hashtags,
  };
}

function mapReel(reel: SocialReelVM): SeedReel {
  const taggedProductIds = Array.isArray(reel.tagged_product_ids)
    ? reel.tagged_product_ids
        .map((value) => String(value ?? '').trim())
        .filter(Boolean)
    : [];
  return {
    id: reel.id,
    type: "reel",
    user: toSeedUser({
      id: reel.user_id,
      username: reel.username ?? undefined,
      displayName: reel.display_name ?? reel.username ?? undefined,
      avatar: reel.avatar_url ?? undefined,
      isFollowing: Boolean(reel.is_following),
    }),
    thumbnail: reelThumb(reel),
    video: reel.reel_url ?? "",
    caption: reel.caption ?? "",
    likes: Number(reel.likes_count ?? 0),
    comments: Number(reel.comment_count ?? reel.comments_count ?? 0),
    views: Number(reel.views_count ?? 0),
    timestamp: parseTimestamp(reel.created_at).toISOString(),
    isLiked: Boolean(reel.viewer_has_liked),
    isSaved: Boolean(reel.viewer_has_saved),
    taggedProductIds,
  };
}

function mapProduct(product: SocialListingVM): SeedProduct {
  const images = (product.social_product_media ?? [])
    .map((media) => media.media_url)
    .filter(Boolean);
  const variations = (product.social_product_variations ?? []).map(
    (variation) => ({
      name: variation.variation_name,
      type:
        variation.variation_type === "color"
          ? ("color" as const)
          : ("text" as const),
      values: variation.variation_values ?? [],
      options: variation.variation_options ?? undefined,
    }),
  );

  const additionalDetails = Array.isArray(product.additional_details)
    ? product.additional_details
        .map((detail) => ({
          key: String(detail?.key ?? "").trim(),
          value: String(detail?.value ?? "").trim(),
        }))
        .filter((detail) => detail.key && detail.value)
    : [];

  return {
    id: product.id,
    slug: product.slug ?? undefined,
    type: "product",
    user: toSeedUser({
      id: product.user_id,
      username: product.username ?? undefined,
      displayName: product.display_name ?? product.username ?? undefined,
      avatar: product.avatar_url ?? undefined,
      followers: Number(product.followers_count ?? 0),
      following: Number(product.following_count ?? 0),
    }),
    image: productImage(product),
    images,
    title: product.title,
    description: product.description ?? undefined,
    brand: product.brand ?? undefined,
    sku: product.sku ?? undefined,
    price: Number(product.price ?? 0),
    currency: product.currency ?? undefined,
    category: product.category ?? "General",
    subcategory: product.subcategory ?? undefined,
    subSubcategory: product.sub_subcategory ?? undefined,
    condition: normalizeProductCondition(product.condition),
    isShopItem: product.listing_type === "shop",
    status: product.status ?? undefined,
    likes: Number(product.likes_count ?? 0),
    comments: Number(product.comment_count ?? 0),
    shares: Number(product.share_count ?? product.shares_count ?? 0),
    views: Number(product.views_count ?? 0),
    isLiked: Boolean(product.viewer_has_liked),
    isSaved: Boolean(product.viewer_has_saved),
    createdAt: product.created_at ?? undefined,
    isExchangeable: Boolean(product.is_exchangeable ?? true),
    size: product.size ?? undefined,
    color: product.color ?? undefined,
    quantity:
      typeof product.quantity === "number" ? product.quantity : undefined,
    availableQuantity:
      typeof product.available_quantity === "number"
        ? product.available_quantity
        : undefined,
    variations,
    shippingInfo: product.shipping_info ?? undefined,
    shippingMethod: product.shipping_method ?? undefined,
    shippingCost:
      typeof product.shipping_cost === "number"
        ? product.shipping_cost
        : undefined,
    handlingTimeDays:
      typeof product.handling_time_days === "number"
        ? product.handling_time_days
        : undefined,
    returnPolicy: product.return_policy ?? undefined,
    productDetails: product.product_details ?? undefined,
    additionalDetails,
  };
}

function mapExploreItems(
  response: SocialExploreFeedResponse | null,
): { items: SeedExploreItem[]; nextCursor: string | null } {
  if (!response) {
    return { items: [], nextCursor: null };
  }

  const items: SeedExploreItem[] = [];
  for (const row of response.items ?? []) {
    if (row.content_type === "post" && row.post) {
      items.push({ ...mapPost(row.post), contentType: "post" });
      continue;
    }
    if (row.content_type === "reel" && row.reel) {
      items.push({ ...mapReel(row.reel), contentType: "reel" });
      continue;
    }
    if (row.content_type === "product" && row.product) {
      items.push({ ...mapProduct(row.product), contentType: "product" });
    }
  }

  return {
    items,
    nextCursor: response.nextCursor ?? null,
  };
}

function normalizeProductCondition(
  condition: string | null | undefined,
): SeedProduct["condition"] {
  if (!condition) return "good";
  const normalized = condition.trim().toLowerCase();
  if (normalized === "new") return "new";
  if (normalized === "like-new" || normalized === "like new") return "like-new";
  if (normalized === "good") return "good";
  if (normalized === "fair") return "fair";
  return "good";
}

function getNotificationHref(metadata: Record<string, unknown>): string | undefined {
  const transactionId =
    String(metadata.transactionId ?? metadata.transaction_id ?? "").trim();
  if (transactionId) {
    return "/social/exchange?tab=myexchanges";
  }

  const listingId = String(metadata.listingId ?? metadata.listing_id ?? "").trim();
  if (listingId) {
    return `/social/exchange/${encodeURIComponent(listingId)}`;
  }

  const proposalId = String(metadata.proposalId ?? metadata.proposal_id ?? "").trim();
  if (proposalId) {
    return "/social/exchange?tab=myexchanges";
  }

  const threadId = String(metadata.threadId ?? metadata.thread_id ?? "").trim();
  if (threadId) {
    return `/social/messages?thread=${encodeURIComponent(threadId)}`;
  }

  return undefined;
}

function mapNotification(notification: SocialNotificationVM): SeedNotification {
  const metadata = (notification.metadata ?? {}) as Record<string, unknown>;
  const actor = (metadata.actor as Record<string, unknown> | undefined) ?? {};
  const actorUsername = (actor.username as string | undefined) || "system";
  const user = toSeedUser({
    id: (actor.user_id as string | undefined) ?? actorUsername,
    username: actorUsername,
    displayName: (actor.display_name as string | undefined) ?? actorUsername,
    avatar: (actor.avatar_url as string | undefined) ?? undefined,
  });

  return {
    id: notification.id,
    type: normalizeSocialNotificationType(notification.type),
    user,
    text: notification.body || notification.title || "Notification",
    timestamp: parseTimestamp(notification.created_at).toISOString(),
    read: Boolean(notification.is_read),
    postImage: (metadata.post_image as string | undefined) ?? undefined,
    productImage: (metadata.product_image as string | undefined) ?? undefined,
    href: getNotificationHref(metadata),
  };
}

function mapSwapListingToExchange(listing: SocialSwapListingVM): SeedExchange {
  const ownerUsername = listing.owner_username || "user";
  const withUser = toSeedUser({
    id: listing.owner_id ?? ownerUsername,
    username: ownerUsername,
    displayName: listing.owner_display_name ?? ownerUsername,
    avatar: listing.owner_avatar_url ?? undefined,
  });
  const offered = listing.social_products ? [mapProduct(listing.social_products)] : [];
  const status =
    listing.status === "accepted"
      ? "accepted"
      : listing.status === "closed"
        ? "completed"
        : listing.status === "cancelled"
          ? "declined"
          : "pending";

  return {
    id: listing.id,
    withUser,
    myItems: offered,
    theirItems: [],
    status,
    timestamp: parseTimestamp(listing.created_at).toISOString(),
  };
}

/** Backend may return a bare array or a wrapped object (`sessions` / `results` / `items`). */
function asLiveSessionsArray(data: unknown): SocialLiveSessionVM[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    for (const key of ["sessions", "results", "items", "data"] as const) {
      if (Array.isArray(obj[key])) return obj[key] as SocialLiveSessionVM[];
    }
  }
  return [];
}

function mapLiveSession(session: SocialLiveSessionVM): SeedLiveSession {
  const username =
    session.username ?? session.display_name ?? session.host_id ?? "host";
  const coverImage =
    (session.cover_image_url ?? "").trim() ||
    resolveSocialAvatar(session.avatar_url ?? undefined);
  return {
    id: session.id,
    hostId: session.host_id,
    username,
    displayName: session.display_name ?? username,
    avatarUrl: resolveSocialAvatar(session.avatar_url ?? undefined),
    title: session.title ?? session.topic ?? "Live session",
    topic: session.topic ?? session.title ?? "Live now",
    coverImageUrl: coverImage,
    coverMediaPath: session.cover_media_path ?? null,
    status: session.status ?? "live",
    scheduledAt: session.scheduled_at ?? null,
    playbackUrl: session.playback_hls_url ?? session.playback_url ?? null,
    playbackHlsUrl: session.playback_hls_url ?? null,
    replayUrl: session.replay_url ?? null,
    replayExpiresAt: session.replay_expires_at ?? null,
    provider: session.provider ?? null,
    providerRoomId: session.provider_room_id ?? null,
    viewerCount: Number(session.viewer_count_active ?? session.viewer_count ?? 0),
    viewerCountActive: Number(session.viewer_count_active ?? session.viewer_count ?? 0),
    startedAt: session.started_at ?? null,
    endedAt: session.ended_at ?? null,
    statusChangedAt: session.status_changed_at ?? null,
    createdAt: session.created_at ?? null,
    updatedAt: session.updated_at ?? null,
    isHost: Boolean(session.is_host),
  };
}

function mapLiveMessage(message: SocialLiveMessageVM): SeedLiveMessage {
  const username =
    message.username ?? message.display_name ?? message.user_id ?? "viewer";
  return {
    id: message.id,
    sessionId: message.session_id,
    userId: message.user_id,
    username,
    displayName: message.display_name ?? username,
    avatarUrl: resolveSocialAvatar(message.avatar_url ?? undefined),
    body: message.body,
    createdAt: message.created_at ?? null,
  };
}

export const getHomeFeedSeed = withoutCache(
  async (sort?: string): Promise<
    SocialPageSeed<{
      items: SeedFeedItem[];
      nextCursor: string | null;
      liveSessions: SeedLiveSession[];
    }>
  > => {
    const [feedResult, liveResult] = await Promise.all([
      safeServerFetch("home-feed", () =>
        socialServerApi.getFeed("all", 20, undefined, sort),
      ),
      safeServerFetch("home-live", () => socialServerApi.getLiveSessions("live", 8)),
    ]);
    if (!feedResult.ok) {
      return createSeed(
        { items: [], nextCursor: null, liveSessions: [] },
        {
          status: "error",
          message: "Home feed is unavailable right now.",
          retryable: true,
        },
      );
    }
    const feed = feedResult.data;

    const posts = (feed.posts ?? []).map(mapPost);
    const reels = (feed.reels ?? []).map(mapReel);
    const products = (feed.closet ?? []).map(mapProduct);

    const postsMap = new Map(posts.map((item) => [item.id, item]));
    const reelsMap = new Map(reels.map((item) => [item.id, item]));
    const productsMap = new Map(products.map((item) => [item.id, item]));

    const items: SeedFeedItem[] = [];
    if (Array.isArray(feed.ranked) && feed.ranked.length > 0) {
      for (const row of feed.ranked) {
        if (row.content_type === "post") {
          const item = postsMap.get(row.content_id);
          if (item) items.push(item);
        } else if (row.content_type === "reel") {
          const item = reelsMap.get(row.content_id);
          if (item) items.push(item);
        } else if (row.content_type === "product") {
          const item = productsMap.get(row.content_id);
          if (item) items.push(item);
        }
      }
    }

    if (items.length === 0) {
      const maxLen = Math.max(posts.length, reels.length, products.length);
      for (let i = 0; i < maxLen; i += 1) {
        if (posts[i]) items.push(posts[i]);
        if (i % 2 === 0 && reels[i]) items.push(reels[i]);
        if (products[i]) items.push(products[i]);
      }
    }

    const payload = {
      items: items.slice(0, 20),
      nextCursor: feed.nextCursor ?? null,
      liveSessions: asLiveSessionsArray(
        liveResult.ok ? liveResult.data : [],
      ).map(mapLiveSession),
    };

    if (payload.items.length === 0) {
      return createSeed(payload, {
        status: "empty",
        message: "No feed content available yet.",
      });
    }

    return createSeed(payload);
  },
);

export const getExploreSeed = withoutCache(
  async (options?: {
    query?: string;
    sort?: 'recommended' | 'newest' | 'price_low' | 'price_high' | 'most_liked';
    category?: string;
    priceMin?: number;
    priceMax?: number;
  }): Promise<
    SocialPageSeed<{
      all: { items: SeedExploreItem[]; nextCursor: string | null };
      posts: { items: SeedExploreItem[]; nextCursor: string | null };
      reels: { items: SeedExploreItem[]; nextCursor: string | null };
      shop: { items: SeedExploreItem[]; nextCursor: string | null };
      users: SeedUser[];
      topSellers: SocialSellerVM[];
      liveSessions: SeedLiveSession[];
    }>
  > => {
    const query = String(options?.query ?? '').trim();
    const exploreOptions = {
      sort: options?.sort,
      category: options?.category,
      priceMin: options?.priceMin,
      priceMax: options?.priceMax,
    };
    const [allFeedResult, postsFeedResult, reelsFeedResult, shopFeedResult, usersSearchResult, exploreSummaryResult, liveResult] =
      await Promise.all([
      safeServerFetch("explore-all", () =>
        socialServerApi.getExploreFeed("all", 20, undefined, query, exploreOptions),
      ),
      safeServerFetch("explore-posts", () =>
        socialServerApi.getExploreFeed("posts", 20, undefined, query, exploreOptions),
      ),
      safeServerFetch("explore-reels", () =>
        socialServerApi.getExploreFeed("reels", 20, undefined, query, exploreOptions),
      ),
      safeServerFetch("explore-shop", () =>
        socialServerApi.getExploreFeed("shop", 20, undefined, query, exploreOptions),
      ),
      safeServerFetch("explore-users", () =>
        socialServerApi.searchUsers(query, 24),
      ),
      safeServerFetch("explore-summary", () =>
        socialServerApi.getExplore(),
      ),
      safeServerFetch("explore-live", () =>
        socialServerApi.getLiveSessions("live", 12),
      ),
    ]);

    const allFeed = allFeedResult.ok ? allFeedResult.data : null;
    const postsFeed = postsFeedResult.ok ? postsFeedResult.data : null;
    const reelsFeed = reelsFeedResult.ok ? reelsFeedResult.data : null;
    const shopFeed = shopFeedResult.ok ? shopFeedResult.data : null;
    const usersSearch = usersSearchResult.ok ? usersSearchResult.data : null;
    const exploreSummary = exploreSummaryResult.ok ? exploreSummaryResult.data : null;
    const hasFailure =
      !allFeedResult.ok ||
      !postsFeedResult.ok ||
      !reelsFeedResult.ok ||
      !shopFeedResult.ok ||
      !usersSearchResult.ok;

    const searchedUsers =
      usersSearch?.items?.map((user) =>
        toSeedUser({
          id: user.user_id,
          username: user.username ?? undefined,
          displayName: user.display_name ?? user.username ?? undefined,
          avatar: user.avatar_url ?? undefined,
          followers: Number(user.followers_count ?? 0),
          following: Number(user.following_count ?? 0),
          isFollowing: Boolean(user.is_following),
        }),
      ) ?? [];

    const payload = {
      all: mapExploreItems(allFeed),
      posts: mapExploreItems(postsFeed),
      reels: mapExploreItems(reelsFeed),
      shop: mapExploreItems(shopFeed),
      users: searchedUsers,
      topSellers: exploreSummary?.topSellers ?? [],
      liveSessions: asLiveSessionsArray(
        liveResult.ok ? liveResult.data : [],
      ).map(mapLiveSession),
    };
    const totalItems =
      payload.all.items.length +
      payload.posts.items.length +
      payload.reels.items.length +
      payload.shop.items.length +
      payload.users.length +
      payload.liveSessions.length;

    if (hasFailure && totalItems === 0) {
      return createSeed(payload, {
        status: "error",
        message: "Explore data is unavailable right now.",
        retryable: true,
      });
    }

    if (totalItems === 0) {
      return createSeed(payload, {
        status: "empty",
        message: "No explore results available.",
      });
    }

    if (hasFailure) {
      return createSeed(payload, {
        status: "ok",
        message: "Some explore sections could not be loaded.",
      });
    }

    return createSeed(payload);
  },
);

export async function getReelsSeed(): Promise<SocialPageSeed<SeedReel[]>> {
  const responseResult = await safeServerFetch("reels", () =>
    socialServerApi.getReels(40),
  );
  if (!responseResult.ok) {
    return createSeed([], {
      status: "error",
      message: "Reels are unavailable right now.",
      retryable: true,
    });
  }
  const payload = (responseResult.data.reels ?? []).map(mapReel);
  if (payload.length === 0) {
    return createSeed(payload, { status: "empty", message: "No reels yet." });
  }
  return createSeed(payload);
}

export const getLiveSeed = withoutCache(
  async (status?: string): Promise<SocialPageSeed<SeedLiveSession[]>> => {
    const responseResult = await safeServerFetch("live-sessions", () =>
      socialServerApi.getLiveSessions(status, 30),
    );
    if (!responseResult.ok) {
      return createSeed([], {
        status: "error",
        message: "Live sessions are unavailable right now.",
        retryable: true,
      });
    }
    const payload = asLiveSessionsArray(responseResult.data).map(mapLiveSession);
    if (payload.length === 0) {
      return createSeed(payload, {
        status: "empty",
        message: "No live sessions available.",
      });
    }
    return createSeed(payload);
  },
);

export const getLiveDetailSeed = withoutCache(
  async (sessionId: string): Promise<SocialPageSeed<SeedLiveDetail>> => {
    const responseResult = await safeServerFetch("live-detail", () =>
      socialServerApi.getLiveSession(sessionId, 40),
    );
    if (!responseResult.ok) {
      return createSeed(
        {
          session: {
            id: sessionId,
            hostId: "host",
            username: "host",
            displayName: "Host",
            avatarUrl: resolveSocialAvatar(undefined),
            title: "Live session",
            topic: "Live now",
            coverImageUrl: resolveSocialAvatar(undefined),
            status: "scheduled",
            playbackUrl: null,
            viewerCount: 0,
            startedAt: null,
            endedAt: null,
            createdAt: null,
            updatedAt: null,
            isHost: false,
          },
          pinnedProducts: [],
          messages: [],
        },
        {
          status: "error",
          message: "Live session is unavailable right now.",
          retryable: true,
        },
      );
    }

    const response = responseResult.data as SocialLiveSessionDetailVM;
    const payload: SeedLiveDetail = {
      session: mapLiveSession(response.session),
      pinnedProducts: (response.pinnedProducts ?? []).map(mapProduct),
      messages: (response.messages ?? []).map(mapLiveMessage),
    };
    return createSeed(payload);
  },
);

export const getShopSeed = withoutCache(
  async (filters?: ShopSeedFilters): Promise<SocialPageSeed<SeedProduct[]>> => {
    const responseResult = await safeServerFetch("shop-search", () =>
      socialServerApi.getShop({
        q: filters?.q,
        sort: filters?.sort,
        categoryId: filters?.categoryId,
        subcategoryId: filters?.subcategoryId,
        subSubcategoryId: filters?.subSubcategoryId,
        condition: filters?.condition,
        brand: filters?.brand,
        size: filters?.size,
        color: filters?.color,
        source: filters?.source,
        availability: filters?.availability,
        rating: filters?.rating,
        sellerType: filters?.sellerType,
        seller: filters?.seller,
        extras: filters?.extras,
        location: filters?.location,
        radius: filters?.radius,
        dynamicFilters: filters?.dynamicFilters,
        minPrice: filters?.minPrice,
        maxPrice: filters?.maxPrice,
        limit: filters?.limit,
      }),
    );
    if (!responseResult.ok) {
      return createSeed([], {
        status: "error",
        message: "Shop products are unavailable right now.",
        retryable: true,
      });
    }

    const payload = (responseResult.data.results ?? [])
      .map(mapProduct)
      .filter((item) => item.isShopItem);
    if (payload.length === 0) {
      return createSeed(payload, {
        status: "empty",
        message: "No shop products matched your filters.",
      });
    }

    return createSeed(payload);
  },
);

export const getClosetSeed = withoutCache(
  async (filters?: ShopSeedFilters): Promise<SocialPageSeed<SeedProduct[]>> => {
    const responseResult = await safeServerFetch("closet-search", () =>
      socialServerApi.getCloset({
        q: filters?.q,
        sort: filters?.sort,
        categoryId: filters?.categoryId,
        subcategoryId: filters?.subcategoryId,
        subSubcategoryId: filters?.subSubcategoryId,
        condition: filters?.condition,
        brand: filters?.brand,
        size: filters?.size,
        color: filters?.color,
        source: filters?.source,
        availability: filters?.availability,
        rating: filters?.rating,
        sellerType: filters?.sellerType,
        seller: filters?.seller,
        extras: filters?.extras,
        location: filters?.location,
        radius: filters?.radius,
        dynamicFilters: filters?.dynamicFilters,
        minPrice: filters?.minPrice,
        maxPrice: filters?.maxPrice,
        limit: filters?.limit,
      }),
    );
    if (!responseResult.ok) {
      return createSeed([], {
        status: "error",
        message: "Closet products are unavailable right now.",
        retryable: true,
      });
    }

    const payload = (responseResult.data.results ?? [])
      .map(mapProduct)
      .filter((item) => !item.isShopItem);
    if (payload.length === 0) {
      return createSeed(payload, {
        status: "empty",
        message: "No closet products matched your filters.",
      });
    }

    return createSeed(payload);
  },
);

export async function getProfileSeed(username: string): Promise<
  SocialPageSeed<{
    user: SeedUser | null;
    posts: SeedPost[];
    reels: SeedReel[];
    products: SeedProduct[];
    profileMeta: {
      ratingAvg: number;
      salesCount: number;
      coverUrl: string | null;
      swapsCompleted: number;
      responseRate: number;
      responseTimeMinutes: number;
      isPrivate: boolean;
    };
    counts: {
      posts: number;
      reels: number;
      products: number;
      followers: number;
      following: number;
    };
    viewerRelationship: {
      isSelf: boolean;
      isFollowing: boolean;
      isFollowedBy: boolean;
    };
  }>
> {
  const responseResult = await safeServerFetch("profile", () =>
    socialServerApi.getProfile(username),
  );
  if (!responseResult.ok) {
    return createSeed(
      {
        user: null,
        posts: [],
        reels: [],
        products: [],
        profileMeta: {
          ratingAvg: 0,
          salesCount: 0,
          coverUrl: null,
          swapsCompleted: 0,
          responseRate: 0,
          responseTimeMinutes: 0,
          isPrivate: false,
        },
        counts: {
          posts: 0,
          reels: 0,
          products: 0,
          followers: 0,
          following: 0,
        },
        viewerRelationship: {
          isSelf: false,
          isFollowing: false,
          isFollowedBy: false,
        },
      },
      {
        status: "error",
        message: "Profile data is unavailable right now.",
        retryable: true,
      },
    );
  }

  const response = responseResult.data;
  if (!response.profile) {
    return createSeed({
      user: null,
      posts: [],
      reels: [],
      products: [],
      profileMeta: {
        ratingAvg: 0,
        salesCount: 0,
        coverUrl: null,
        swapsCompleted: 0,
        responseRate: 0,
        responseTimeMinutes: 0,
        isPrivate: false,
      },
      counts: {
        posts: 0,
        reels: 0,
        products: 0,
        followers: 0,
        following: 0,
      },
      viewerRelationship: {
        isSelf: false,
        isFollowing: false,
        isFollowedBy: false,
      },
    }, {
      status: "empty",
      message: "Profile not found.",
    });
  }

  const user = toSeedUser({
    id: response.profile.user_id,
    username: response.profile.username ?? undefined,
    displayName:
      response.profile.display_name ?? response.profile.username ?? undefined,
    avatar: response.profile.avatar_url ?? undefined,
    bio: response.profile.bio ?? undefined,
    followers: Number(response.profile.followers_count ?? 0),
    following: Number(response.profile.following_count ?? 0),
  });

  const payload = {
    user,
    posts: (response.posts ?? []).map(mapPost),
    reels: (response.reels ?? []).map(mapReel),
    products: (response.products ?? []).map(mapProduct),
    profileMeta: {
      coverUrl: (response.profile.cover_url ?? '').trim() || null,
      ratingAvg: Number(response.profile.rating_avg ?? 0),
      salesCount: Number(response.profile.sales_count ?? 0),
      swapsCompleted: Number(response.profile.swaps_completed ?? 0),
      responseRate: Number(response.profile.response_rate ?? 0),
      responseTimeMinutes: Number(response.profile.response_time_minutes ?? 0),
      isPrivate: Boolean(response.profile.is_private ?? false),
    },
    counts: {
      posts: Number(
        response.profile.counts?.posts ?? (response.posts ?? []).length,
      ),
      reels: Number(
        response.profile.counts?.reels ?? (response.reels ?? []).length,
      ),
      products: Number(
        response.profile.counts?.products ?? (response.products ?? []).length,
      ),
      followers: Number(
        response.profile.counts?.followers ??
          response.profile.followers_count ??
          0,
      ),
      following: Number(
        response.profile.counts?.following ??
          response.profile.following_count ??
          0,
      ),
    },
    viewerRelationship: {
      isSelf: Boolean(response.profile.viewerRelationship?.isSelf ?? false),
      isFollowing: Boolean(
        response.profile.viewerRelationship?.isFollowing ?? false,
      ),
      isFollowedBy: Boolean(
        response.profile.viewerRelationship?.isFollowedBy ?? false,
      ),
    },
  };
  return createSeed(payload);
}

export async function getProductSeed(productIdOrSlug: string): Promise<
  SocialPageSeed<{
    product: SeedProduct | null;
    similarProducts: SeedProduct[];
  }>
> {
  const responseResult = await safeServerFetch("product-detail", () =>
    socialServerApi.getProduct(productIdOrSlug),
  );
  if (!responseResult.ok) {
    return createSeed(
      {
        product: null,
        similarProducts: [],
      },
      {
        status: "error",
        message: "Product details are unavailable right now.",
        retryable: true,
      },
    );
  }
  const payload = {
    product: responseResult.data.product
      ? mapProduct(responseResult.data.product)
      : null,
    similarProducts: (responseResult.data.similarProducts ?? []).map(mapProduct),
  };
  if (!payload.product) {
    return createSeed(payload, {
      status: "empty",
      message: "Product not found.",
    });
  }
  return createSeed(payload);
}

export const getExchangeSeed = withoutCache(
  async (): Promise<SocialPageSeed<SeedExchange[]>> => {
    const listingsResult = await safeServerFetch("exchange-listings", () =>
      socialServerApi.getSwapListings(),
    );
    if (!listingsResult.ok) {
      return createSeed([], {
        status: "error",
        message: "Exchange marketplace is unavailable right now.",
        retryable: true,
      });
    }
    const listingRows = Array.isArray(listingsResult.data)
      ? listingsResult.data
      : [];
    const payload = listingRows.map(mapSwapListingToExchange);
    if (payload.length === 0) {
      return createSeed(payload, {
        status: "empty",
        message: "No exchange listings available.",
      });
    }
    return createSeed(payload);
  },
);

export const getNotificationsSeed = withoutCache(
  async (): Promise<SocialPageSeed<SeedNotification[]>> => {
    const notificationsResult = await safeServerFetch("notifications", () =>
      socialServerApi.getNotifications("all"),
    );
    if (!notificationsResult.ok) {
      return createSeed([], {
        status: "error",
        message: "Notifications are unavailable right now.",
        retryable: true,
      });
    }
    const notificationRows = Array.isArray(notificationsResult.data)
      ? notificationsResult.data
      : [];
    const payload = notificationRows.map(mapNotification);
    if (payload.length === 0) {
      return createSeed(payload, {
        status: "empty",
        message: "No notifications yet.",
      });
    }
    return createSeed(payload);
  },
);

export const getProductsWorkspaceSeed = withoutCache(
  async (): Promise<
    SocialPageSeed<{
      currentUser: SeedUser;
      products: SeedProduct[];
    }>
  > => {
    const [profileResult, productsResult] = await Promise.all([
      safeServerFetch("products-workspace-profile", () =>
        socialServerApi.getMyProfile(),
      ),
      safeServerFetch("products-workspace-products", () =>
        socialServerApi.getMyProducts(),
      ),
    ]);

    const fallback = toSeedUser({
      id: "me",
      username: "me",
      displayName: "My Profile",
    });

    const currentUser = profileResult.ok && profileResult.data.profile
      ? toSeedUser({
          id: profileResult.data.profile.user_id,
          username: profileResult.data.profile.username ?? undefined,
          displayName:
            profileResult.data.profile.display_name ??
            profileResult.data.profile.username ??
            undefined,
          avatar: profileResult.data.profile.avatar_url ?? undefined,
          bio: profileResult.data.profile.bio ?? undefined,
          followers: Number(profileResult.data.profile.followers_count ?? 0),
          following: Number(profileResult.data.profile.following_count ?? 0),
        })
      : fallback;

    const productRows =
      productsResult.ok && Array.isArray(productsResult.data)
        ? productsResult.data
        : [];
    const mappedProducts = productRows.map(mapProduct);
    if (!profileResult.ok && !productsResult.ok) {
      return createSeed(
        {
          currentUser,
          products: mappedProducts,
        },
        {
          status: "error",
          message: "Products workspace data is unavailable right now.",
          retryable: true,
        },
      );
    }

    return createSeed({
      currentUser,
      products: mappedProducts,
    }, mappedProducts.length === 0
      ? {
          status: "empty",
          message: "No products in your workspace yet.",
        }
      : undefined);
  },
);

function mapThreadToConversation(thread: SocialThreadVM): SeedConversation {
  const pseudoUser = toSeedUser({
    id: thread.counterpart_user_id ?? thread.id,
    username: thread.counterpart_username || thread.title || "conversation",
    displayName:
      thread.counterpart_display_name ||
      thread.counterpart_username ||
      thread.title ||
      "Conversation",
    avatar: thread.counterpart_avatar_url ?? undefined,
  });
  return {
    id: thread.id,
    user: pseudoUser,
    lastMessage: {
      id: `${thread.id}-last`,
      senderId: pseudoUser.id,
      text: thread.last_message_preview || "No messages yet",
      timestamp: parseTimestamp(thread.updated_at),
    },
    unread: Number(thread.unread_count ?? 0),
  };
}

export const getMessagesSeed = withoutCache(
  async (): Promise<SocialPageSeed<SeedConversation[]>> => {
    const threadsResult = await safeServerFetch("messages-threads", () =>
      socialServerApi.getThreads(),
    );
    if (!threadsResult.ok) {
      return createSeed([], {
        status: "error",
        message: "Messages are unavailable right now.",
        retryable: true,
      });
    }
    const threadRows = Array.isArray(threadsResult.data)
      ? threadsResult.data
      : [];
    const payload = threadRows.map(mapThreadToConversation);
    if (payload.length === 0) {
      return createSeed(payload, {
        status: "empty",
        message: "No conversations yet.",
      });
    }
    return createSeed(payload);
  },
);


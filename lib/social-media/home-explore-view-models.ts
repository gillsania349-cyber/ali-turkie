import type { HomeFeedItemVM } from '@/lib/social-media/home-feed-vm';
import type {
  SeedExploreItem,
  SeedPost,
  SeedProduct,
  SeedReel,
} from '@/lib/social-media/server-loaders';
import { resolveSocialAvatar } from '@/lib/social/avatar';
import type {
  SocialExploreFeedResponse,
  SocialFeedPostVM,
  SocialFeedResponse,
  SocialListingVM,
  SocialReelVM,
} from '@/lib/social/types';

const FALLBACK_POST_IMAGE =
  'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1200';
const FALLBACK_REEL_IMAGE =
  'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=1200';
const FALLBACK_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1445205170230-053b83016050?w=1200';
const SAFE_TIMESTAMP_ISO = '1970-01-01T00:00:00.000Z';

interface HomeRenderableBase {
  id: string;
  kind: 'post' | 'reel' | 'product';
  user: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
  };
  previewImageUrl: string | null;
  primaryText: string;
  secondaryText: string;
  likesCount: number;
  commentsCount: number;
  timestampIso: string;
}

export interface HomeRenderablePostVM extends HomeRenderableBase {
  kind: 'post';
}

export interface HomeRenderableReelVM extends HomeRenderableBase {
  kind: 'reel';
  viewsCount: number;
  reelUrl: string | null;
}

export interface HomeRenderableProductVM extends HomeRenderableBase {
  kind: 'product';
  slug?: string;
  price: number;
  condition: string;
  isShopItem: boolean;
  brand?: string;
  category?: string;
}

export type HomeRenderableFeedItemVM =
  | HomeRenderablePostVM
  | HomeRenderableReelVM
  | HomeRenderableProductVM;

export interface ExploreTileRenderableVM {
  id: string;
  kind: 'post' | 'reel' | 'product';
  title: string;
  caption: string;
  previewImageUrl: string;
  likesCount: number;
  commentsCount: number;
  viewsCount: number;
  timestampIso: string;
  price?: number;
  username: string;
  displayName: string;
  avatarUrl: string;
  isShopItem?: boolean;
  slug?: string;
  condition?: string;
  category?: string;
  isLiked?: boolean;
  isSaved?: boolean;
  taggedProductIds?: string[];
}

function safeIso(value?: string | null): string {
  const parsed = value ? new Date(value) : new Date(SAFE_TIMESTAMP_ISO);
  if (Number.isNaN(parsed.getTime())) return SAFE_TIMESTAMP_ISO;
  return parsed.toISOString();
}

function postToHomeRenderable(post: SeedPost): HomeRenderablePostVM {
  return {
    id: post.id,
    kind: 'post',
    user: {
      id: post.user.id,
      username: post.user.username,
      displayName: post.user.displayName,
      avatarUrl: resolveSocialAvatar(post.user.avatar),
    },
    previewImageUrl: post.image || FALLBACK_POST_IMAGE,
    primaryText: post.caption || 'New post',
    secondaryText: post.user.username,
    likesCount: Number(post.likes ?? 0),
    commentsCount: Number(post.comments ?? 0),
    timestampIso: safeIso(post.timestamp as unknown as string),
  };
}

function reelToHomeRenderable(reel: SeedReel): HomeRenderableReelVM {
  return {
    id: reel.id,
    kind: 'reel',
    user: {
      id: reel.user.id,
      username: reel.user.username,
      displayName: reel.user.displayName,
      avatarUrl: resolveSocialAvatar(reel.user.avatar),
    },
    previewImageUrl: reel.thumbnail || FALLBACK_REEL_IMAGE,
    primaryText: reel.caption || 'New reel',
    secondaryText: reel.user.username,
    likesCount: Number(reel.likes ?? 0),
    commentsCount: Number(reel.comments ?? 0),
    timestampIso: safeIso(reel.timestamp as unknown as string),
    viewsCount: Number(reel.views ?? 0),
    reelUrl: reel.video || null,
  };
}

function productToHomeRenderable(product: SeedProduct): HomeRenderableProductVM {
  return {
    id: product.id,
    kind: 'product',
    user: {
      id: product.user.id,
      username: product.user.username,
      displayName: product.user.displayName,
      avatarUrl: resolveSocialAvatar(product.user.avatar),
    },
    previewImageUrl: product.image || FALLBACK_PRODUCT_IMAGE,
    primaryText: product.title || 'Untitled product',
    secondaryText: product.brand || product.category || 'Product',
    likesCount: Number(product.likes ?? 0),
    commentsCount: Number(product.comments ?? 0),
    timestampIso: SAFE_TIMESTAMP_ISO,
    slug: product.slug,
    price: Number(product.price ?? 0),
    condition: String(product.condition ?? 'good'),
    isShopItem: Boolean(product.isShopItem),
    brand: product.brand,
    category: product.category,
  };
}

export function toHomeRenderableFeedItems(
  items: HomeFeedItemVM[],
): HomeRenderableFeedItemVM[] {
  return items.map((item) => {
    if (item.type === 'post') return postToHomeRenderable(item);
    if (item.type === 'reel') return reelToHomeRenderable(item);
    return productToHomeRenderable(item);
  });
}

function mapFeedPost(post: SocialFeedPostVM): SeedPost {
  const username = String(post.username ?? 'user').trim() || 'user';
  return {
    id: post.id,
    type: 'post',
    user: {
      id: post.user_id ?? post.id,
      username,
      displayName: post.display_name ?? username,
      avatar: resolveSocialAvatar(post.avatar_url),
      followers: 0,
      following: 0,
      isVerified: false,
      isOnline: false,
    },
    image: post.social_post_media?.[0]?.media_url ?? FALLBACK_POST_IMAGE,
    images: (post.social_post_media ?? []).map((media) => media.media_url),
    caption: post.caption ?? '',
    likes: Number(post.reactions_count ?? 0),
    comments: Number(post.comment_count ?? post.comments_count ?? 0),
    shares: Number(post.share_count ?? post.shares_count ?? 0),
    timestamp: safeIso(post.created_at),
    isLiked: Boolean(post.viewer_has_liked),
    isSaved: Boolean(post.viewer_has_saved),
    hashtags: [],
  };
}

function mapFeedReel(reel: SocialReelVM): SeedReel {
  const taggedProductIds = Array.isArray(reel.tagged_product_ids)
    ? reel.tagged_product_ids
        .map((value) => String(value ?? '').trim())
        .filter(Boolean)
    : [];
  const username = String(reel.username ?? 'creator').trim() || 'creator';
  return {
    id: reel.id,
    type: 'reel',
    user: {
      id: reel.user_id ?? reel.id,
      username,
      displayName: reel.display_name ?? username,
      avatar: resolveSocialAvatar(reel.avatar_url),
      followers: 0,
      following: 0,
      isVerified: false,
      isOnline: false,
    },
    thumbnail: reel.thumbnail_url || reel.reel_url || FALLBACK_REEL_IMAGE,
    video: reel.reel_url ?? '',
    caption: reel.caption ?? '',
    likes: Number(reel.likes_count ?? 0),
    comments: Number(reel.comment_count ?? reel.comments_count ?? 0),
    views: Number(reel.views_count ?? 0),
    timestamp: safeIso(reel.created_at),
    isLiked: Boolean(reel.viewer_has_liked),
    isSaved: Boolean(reel.viewer_has_saved),
    taggedProductIds,
  };
}

function mapFeedProduct(product: SocialListingVM): SeedProduct {
  const username = String(product.username ?? 'seller').trim() || 'seller';
  return {
    id: product.id,
    slug: product.slug ?? undefined,
    type: 'product',
    user: {
      id: product.user_id ?? product.id,
      username,
      displayName: product.display_name ?? username,
      avatar: resolveSocialAvatar(product.avatar_url),
      followers: 0,
      following: 0,
      isVerified: false,
      isOnline: false,
    },
    image: product.social_product_media?.[0]?.media_url ?? FALLBACK_PRODUCT_IMAGE,
    title: product.title,
    brand: product.brand ?? undefined,
    price: Number(product.price ?? 0),
    category: product.category ?? 'General',
    condition: (product.condition as SeedProduct['condition']) ?? 'good',
    isShopItem: product.listing_type === 'shop',
    likes: Number(product.likes_count ?? 0),
    comments: Number(product.comment_count ?? 0),
    isLiked: Boolean(product.viewer_has_liked),
    isSaved: Boolean(product.viewer_has_saved),
  };
}

export function mapHomeFeedResponse(
  response: SocialFeedResponse,
): HomeRenderableFeedItemVM[] {
  const posts = (response.posts ?? []).map(mapFeedPost);
  const reels = (response.reels ?? []).map(mapFeedReel);
  const products = (response.closet ?? []).map(mapFeedProduct);

  const byType = {
    post: new Map(posts.map((item) => [item.id, item])),
    reel: new Map(reels.map((item) => [item.id, item])),
    product: new Map(products.map((item) => [item.id, item])),
  };

  if (Array.isArray(response.ranked) && response.ranked.length > 0) {
    const ranked = response.ranked
      .map((row) => byType[row.content_type].get(row.content_id))
      .filter(Boolean) as Array<SeedPost | SeedReel | SeedProduct>;
    return toHomeRenderableFeedItems(ranked as HomeFeedItemVM[]);
  }

  return toHomeRenderableFeedItems([
    ...(posts as HomeFeedItemVM[]),
    ...(reels as HomeFeedItemVM[]),
    ...(products as HomeFeedItemVM[]),
  ]);
}

function postToExploreTile(post: SeedPost): ExploreTileRenderableVM {
  return {
    id: post.id,
    kind: 'post',
    title: post.user.displayName,
    caption: post.caption || 'Post',
    previewImageUrl: post.image || FALLBACK_POST_IMAGE,
    likesCount: Number(post.likes ?? 0),
    commentsCount: Number(post.comments ?? 0),
    viewsCount: 0,
    timestampIso: safeIso(post.timestamp as unknown as string),
    username: post.user.username,
    displayName: post.user.displayName,
    avatarUrl: resolveSocialAvatar(post.user.avatar),
    isLiked: Boolean(post.isLiked),
    isSaved: Boolean(post.isSaved),
  };
}

function reelToExploreTile(reel: SeedReel): ExploreTileRenderableVM {
  return {
    id: reel.id,
    kind: 'reel',
    title: reel.user.displayName,
    caption: reel.caption || 'Reel',
    previewImageUrl: reel.thumbnail || FALLBACK_REEL_IMAGE,
    likesCount: Number(reel.likes ?? 0),
    commentsCount: Number(reel.comments ?? 0),
    viewsCount: Number(reel.views ?? 0),
    timestampIso: safeIso(reel.timestamp as unknown as string),
    username: reel.user.username,
    displayName: reel.user.displayName,
    avatarUrl: resolveSocialAvatar(reel.user.avatar),
    isLiked: Boolean(reel.isLiked),
    isSaved: Boolean(reel.isSaved),
    taggedProductIds: reel.taggedProductIds ?? [],
  };
}

function productToExploreTile(product: SeedProduct): ExploreTileRenderableVM {
  return {
    id: product.id,
    kind: 'product',
    title: product.title || 'Product',
    caption: product.category || 'Product',
    previewImageUrl: product.image || FALLBACK_PRODUCT_IMAGE,
    likesCount: Number(product.likes ?? 0),
    commentsCount: Number(product.comments ?? 0),
    viewsCount: Number(product.views ?? 0),
    timestampIso: SAFE_TIMESTAMP_ISO,
    price: Number(product.price ?? 0),
    username: product.user.username,
    displayName: product.user.displayName,
    avatarUrl: resolveSocialAvatar(product.user.avatar),
    isShopItem: Boolean(product.isShopItem),
    slug: product.slug,
    condition: String(product.condition ?? 'good'),
    category: product.category,
    isLiked: Boolean(product.isLiked),
    isSaved: Boolean(product.isSaved),
  };
}

export function toExploreTileRenderableItems(
  items: SeedExploreItem[],
): ExploreTileRenderableVM[] {
  return items.map((item) => {
    if (item.contentType === 'post') return postToExploreTile(item);
    if (item.contentType === 'reel') return reelToExploreTile(item);
    return productToExploreTile(item);
  });
}

export function mapExploreFeedResponseToTiles(
  response: SocialExploreFeedResponse,
): ExploreTileRenderableVM[] {
  const normalized: SeedExploreItem[] = [];

  for (const row of response.items ?? []) {
    if (row.content_type === 'post' && row.post) {
      normalized.push({
        ...mapFeedPost(row.post),
        contentType: 'post',
      });
      continue;
    }
    if (row.content_type === 'reel' && row.reel) {
      normalized.push({
        ...mapFeedReel(row.reel),
        contentType: 'reel',
      });
      continue;
    }
    if (row.content_type === 'product' && row.product) {
      normalized.push({
        ...mapFeedProduct(row.product),
        contentType: 'product',
      });
    }
  }

  return toExploreTileRenderableItems(normalized);
}

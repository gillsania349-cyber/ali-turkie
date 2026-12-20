import { resolveSocialAvatar } from '@/lib/social/avatar';
import { normalizeSocialNotificationType } from '@/lib/social-media/notification-utils';
import type {
  SocialFollowListItemVM,
  SocialListingVM,
  SocialNotificationVM,
  SocialProfileResponse,
  SocialReelVM,
  SocialThreadVM,
} from '@/lib/social/types';

const FALLBACK_MEDIA =
  'https://images.unsplash.com/photo-1445205170230-053b83016050?w=1200';

function safeNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function safeString(value: unknown, fallback = ''): string {
  const normalized = String(value ?? '').trim();
  return normalized || fallback;
}

export function formatRelativeTime(value?: string | null): string {
  if (!value) return 'now';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'now';
  const now = Date.now();
  const diff = Math.max(0, now - date.getTime());
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

export interface SocialProfileDisplayVM {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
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
}

export function mapProfileDisplay(
  profile: SocialProfileResponse['profile'] | null | undefined,
): SocialProfileDisplayVM | null {
  if (!profile?.user_id) return null;
  return {
    id: profile.user_id,
    username: safeString(profile.username, 'user'),
    displayName: safeString(profile.display_name, safeString(profile.username, 'User')),
    avatarUrl: resolveSocialAvatar(profile.avatar_url),
    bio: safeString(profile.bio),
    counts: {
      posts: safeNumber(profile.counts?.posts),
      reels: safeNumber(profile.counts?.reels),
      products: safeNumber(profile.counts?.products),
      followers: safeNumber(profile.counts?.followers ?? profile.followers_count),
      following: safeNumber(profile.counts?.following ?? profile.following_count),
    },
    viewerRelationship: {
      isSelf: Boolean(profile.viewerRelationship?.isSelf),
      isFollowing: Boolean(profile.viewerRelationship?.isFollowing),
      isFollowedBy: Boolean(profile.viewerRelationship?.isFollowedBy),
    },
  };
}

export interface SocialThreadDisplayVM {
  id: string;
  counterpartId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  preview: string;
  unreadCount: number;
  updatedAt: string;
}

export function mapThreadDisplay(thread: SocialThreadVM): SocialThreadDisplayVM {
  const username = safeString(thread.counterpart_username || thread.title, 'conversation');
  return {
    id: thread.id,
    counterpartId: safeString(thread.counterpart_user_id, thread.id),
    username,
    displayName: safeString(thread.counterpart_display_name, username),
    avatarUrl: resolveSocialAvatar(thread.counterpart_avatar_url),
    preview: safeString(thread.last_message_preview, 'No messages yet'),
    unreadCount: safeNumber(thread.unread_count),
    updatedAt: formatRelativeTime(thread.updated_at),
  };
}

export interface SocialNotificationDisplayVM {
  id: string;
  type: ReturnType<typeof normalizeSocialNotificationType>;
  actorUsername: string;
  actorAvatarUrl: string;
  text: string;
  timestampLabel: string;
  isRead: boolean;
  previewImageUrl: string | null;
  href: string | null;
}

export function mapNotificationDisplay(
  notification: SocialNotificationVM,
): SocialNotificationDisplayVM {
  const metadata = (notification.metadata ?? {}) as Record<string, unknown>;
  const actor = (metadata.actor ?? {}) as Record<string, unknown>;
  const actorUsername = safeString(actor.username, 'system');
  const postImage = safeString(metadata.post_image, '');
  const productImage = safeString(metadata.product_image, '');
  return {
    id: notification.id,
    type: normalizeSocialNotificationType(notification.type),
    actorUsername,
    actorAvatarUrl: resolveSocialAvatar(actor.avatar_url as string | undefined),
    text: safeString(notification.body || notification.title, 'Notification'),
    timestampLabel: formatRelativeTime(notification.created_at),
    isRead: Boolean(notification.is_read),
    previewImageUrl: postImage || productImage || null,
    href: safeString(metadata.href, '') || null,
  };
}

export interface SocialReelDisplayVM {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  caption: string;
  thumbnailUrl: string;
  reelUrl: string;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  createdAtLabel: string;
}

export function mapReelDisplay(reel: SocialReelVM): SocialReelDisplayVM {
  const username = safeString(reel.username, 'creator');
  return {
    id: reel.id,
    username,
    displayName: safeString(reel.display_name, username),
    avatarUrl: resolveSocialAvatar(reel.avatar_url),
    caption: safeString(reel.caption),
    thumbnailUrl: safeString(reel.thumbnail_url || reel.reel_url, FALLBACK_MEDIA),
    reelUrl: safeString(reel.reel_url),
    viewsCount: safeNumber(reel.views_count),
    likesCount: safeNumber(reel.likes_count),
    commentsCount: safeNumber(reel.comments_count ?? reel.comment_count),
    createdAtLabel: formatRelativeTime(reel.created_at),
  };
}

export interface SocialWorkspaceProductVM {
  id: string;
  slug?: string;
  title: string;
  brand: string;
  category: string;
  condition: string;
  imageUrl: string;
  price: number;
  likes: number;
  views: number;
  isShopItem: boolean;
  availableQuantity: number;
}

export function mapWorkspaceProduct(product: SocialListingVM): SocialWorkspaceProductVM {
  const firstMedia =
    product.social_product_media?.find((media) => Boolean(media.media_url))?.media_url ?? null;
  return {
    id: product.id,
    slug: product.slug ?? undefined,
    title: safeString(product.title, 'Untitled Product'),
    brand: safeString(product.brand, 'No brand'),
    category: safeString(product.category, 'General'),
    condition: safeString(product.condition, 'good'),
    imageUrl: safeString(firstMedia, FALLBACK_MEDIA),
    price: safeNumber(product.price),
    likes: safeNumber(product.likes_count),
    views: safeNumber(product.views_count),
    isShopItem: safeString(product.listing_type) === 'shop',
    availableQuantity: safeNumber(product.available_quantity ?? product.quantity, 0),
  };
}

export interface SocialCartItemDisplayVM {
  id: string;
  title: string;
  brand: string;
  imageUrl: string;
  condition: string;
  unitPrice: number;
  quantity: number;
  availableQuantity: number;
}

export interface SocialCheckoutSummaryVM {
  itemCount: number;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
}

export function buildCheckoutSummary(
  items: SocialCartItemDisplayVM[],
  shipping = 10,
  taxRate = 0.08,
): SocialCheckoutSummaryVM {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const tax = subtotal * taxRate;
  return {
    itemCount: items.length,
    subtotal,
    shipping: items.length ? shipping : 0,
    tax,
    total: subtotal + (items.length ? shipping : 0) + tax,
  };
}

export function mapFollowListItemDisplay(row: SocialFollowListItemVM) {
  const username = safeString(row.username, 'user');
  return {
    id: row.user_id,
    username,
    displayName: safeString(row.display_name, username),
    avatarUrl: resolveSocialAvatar(row.avatar_url),
    isSelf: Boolean(row.is_self),
    isFollowing: Boolean(row.is_following),
  };
}

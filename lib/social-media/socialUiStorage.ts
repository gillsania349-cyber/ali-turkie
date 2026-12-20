import type { SocialProduct } from '@/lib/social-media/types';
import type { SocialUiState } from '@/store/slices/socialUiSlice';

const SOCIAL_UI_STORAGE_KEY = 'social-marketplace-storage-redux';

interface PersistedSocialUiState {
  likedPosts: string[];
  likedProducts: string[];
  savedPosts: string[];
  savedProducts: string[];
  viewedStories: string[];
  viewedReels: string[];
  readNotifications: string[];
  followedUsers: string[];
  cartItems: SocialProduct[];
  wishlist: SocialProduct[];
  reelViewerOpen: boolean;
  reelViewerId: string | null;
}

type HydratePayload = Partial<{
  likedPosts: Set<string>;
  likedProducts: Set<string>;
  savedPosts: Set<string>;
  savedProducts: Set<string>;
  viewedStories: Set<string>;
  viewedReels: Set<string>;
  readNotifications: Set<string>;
  followedUsers: Set<string>;
  cartItems: SocialProduct[];
  wishlist: SocialProduct[];
  reelViewerOpen: boolean;
  reelViewerId: string | null;
}>;

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadSocialUiState(): HydratePayload | null {
  if (!isBrowser()) {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(SOCIAL_UI_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<PersistedSocialUiState>;
    return {
      likedPosts: new Set(parsed.likedPosts ?? []),
      likedProducts: new Set(parsed.likedProducts ?? []),
      savedPosts: new Set(parsed.savedPosts ?? []),
      savedProducts: new Set(parsed.savedProducts ?? []),
      viewedStories: new Set(parsed.viewedStories ?? []),
      viewedReels: new Set(parsed.viewedReels ?? []),
      readNotifications: new Set(parsed.readNotifications ?? []),
      followedUsers: new Set(parsed.followedUsers ?? []),
      cartItems: parsed.cartItems ?? [],
      wishlist: parsed.wishlist ?? [],
      reelViewerOpen: parsed.reelViewerOpen ?? false,
      reelViewerId: parsed.reelViewerId ?? null,
    };
  } catch {
    return null;
  }
}

export function saveSocialUiState(state: SocialUiState): void {
  if (!isBrowser()) {
    return;
  }

  const payload: PersistedSocialUiState = {
    likedPosts: Array.from(state.likedPosts),
    likedProducts: Array.from(state.likedProducts),
    savedPosts: Array.from(state.savedPosts),
    savedProducts: Array.from(state.savedProducts),
    viewedStories: Array.from(state.viewedStories),
    viewedReels: Array.from(state.viewedReels),
    readNotifications: Array.from(state.readNotifications),
    followedUsers: Array.from(state.followedUsers),
    cartItems: state.cartItems,
    wishlist: state.wishlist,
    reelViewerOpen: state.reelViewerOpen,
    reelViewerId: state.reelViewerId,
  };

  try {
    window.localStorage.setItem(SOCIAL_UI_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore write failures (quota/private mode)
  }
}

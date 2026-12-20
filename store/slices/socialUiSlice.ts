import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { enableMapSet } from 'immer';
import type { SocialProduct } from '@/lib/social-media/types';
import type { RootState } from '@/store/store';

type IdSetInput = Set<string> | string[];

// Ensure Set support is available even if this slice is initialized before store setup.
enableMapSet();

export interface SocialUiState {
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
  isHydrated: boolean;
}

type HydrateSocialUiPayload = Partial<{
  likedPosts: IdSetInput;
  likedProducts: IdSetInput;
  savedPosts: IdSetInput;
  savedProducts: IdSetInput;
  viewedStories: IdSetInput;
  viewedReels: IdSetInput;
  readNotifications: IdSetInput;
  followedUsers: IdSetInput;
  cartItems: SocialProduct[];
  wishlist: SocialProduct[];
  reelViewerOpen: boolean;
  reelViewerId: string | null;
}>;

const initialState: SocialUiState = {
  likedPosts: new Set<string>(),
  likedProducts: new Set<string>(),
  savedPosts: new Set<string>(),
  savedProducts: new Set<string>(),
  viewedStories: new Set<string>(),
  viewedReels: new Set<string>(),
  readNotifications: new Set<string>(),
  followedUsers: new Set<string>(),
  cartItems: [],
  wishlist: [],
  reelViewerOpen: false,
  reelViewerId: null,
  isHydrated: false,
};

function toSet(input: IdSetInput | undefined, fallback: Set<string>): Set<string> {
  if (!input) {
    return new Set(fallback);
  }
  return input instanceof Set ? new Set(input) : new Set(input);
}

function toggleSetEntry(set: Set<string>, id: string): Set<string> {
  const next = new Set(set);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  return next;
}

/**
 * Builds the identity of a cart line: the same product added in two different
 * sizes/colours must live as two separate lines, otherwise the cart would show
 * one line with the wrong variation.
 */
export const buildSocialCartLineId = (
  productId: string,
  size?: string,
  color?: string,
): string => `${productId}::${size ?? ''}::${color ?? ''}`;

/**
 * Line key for an item already in the cart. Falls back to the bare product id
 * so carts saved before variations were tracked keep working.
 */
const lineKeyOf = (item: SocialProduct): string => item.cartLineId ?? item.id;

const socialUiSlice = createSlice({
  name: 'socialUi',
  initialState,
  reducers: {
    toggleLikePost: (state, action: PayloadAction<string>) => {
      state.likedPosts = toggleSetEntry(state.likedPosts, action.payload);
    },
    toggleLikeProduct: (state, action: PayloadAction<string>) => {
      state.likedProducts = toggleSetEntry(state.likedProducts, action.payload);
    },
    toggleSavePost: (state, action: PayloadAction<string>) => {
      state.savedPosts = toggleSetEntry(state.savedPosts, action.payload);
    },
    toggleSaveProduct: (state, action: PayloadAction<string>) => {
      state.savedProducts = toggleSetEntry(state.savedProducts, action.payload);
    },
    markStoryViewed: (state, action: PayloadAction<string>) => {
      if (state.viewedStories.has(action.payload)) {
        return;
      }
      state.viewedStories = new Set(state.viewedStories).add(action.payload);
    },
    markReelViewed: (state, action: PayloadAction<string>) => {
      if (state.viewedReels.has(action.payload)) {
        return;
      }
      state.viewedReels = new Set(state.viewedReels).add(action.payload);
    },
    markNotificationRead: (state, action: PayloadAction<string>) => {
      if (state.readNotifications.has(action.payload)) {
        return;
      }
      state.readNotifications = new Set(state.readNotifications).add(action.payload);
    },
    toggleFollowUser: (state, action: PayloadAction<string>) => {
      state.followedUsers = toggleSetEntry(state.followedUsers, action.payload);
    },
    addToSocialCart: (state, action: PayloadAction<SocialProduct>) => {
      const requestedQuantity = Math.max(
        1,
        Number(action.payload.cartQuantity ?? 1),
      );
      const maxQuantity =
        typeof action.payload.availableQuantity === 'number' &&
        Number.isFinite(action.payload.availableQuantity)
          ? Math.max(1, Math.floor(action.payload.availableQuantity))
          : null;
      const normalizedRequested = maxQuantity
        ? Math.min(requestedQuantity, maxQuantity)
        : requestedQuantity;

      const lineId = buildSocialCartLineId(
        action.payload.id,
        action.payload.size,
        action.payload.color,
      );

      const existing = state.cartItems.find((item) => lineKeyOf(item) === lineId);
      if (existing) {
        const baseQuantity = Math.max(1, Number(existing.cartQuantity ?? 1));
        const nextQuantity = maxQuantity
          ? Math.min(baseQuantity + normalizedRequested, maxQuantity)
          : baseQuantity + normalizedRequested;
        existing.cartQuantity = nextQuantity;
        return;
      }

      state.cartItems.push({
        ...action.payload,
        cartLineId: lineId,
        cartQuantity: normalizedRequested,
      });
    },
    setSocialCartItemQuantity: (
      state,
      action: PayloadAction<{ productId: string; quantity: number }>,
    ) => {
      const item = state.cartItems.find(
        (entry) => lineKeyOf(entry) === action.payload.productId,
      );
      if (!item) return;

      const requestedQuantity = Math.max(1, Math.floor(action.payload.quantity));
      const maxQuantity =
        typeof item.availableQuantity === 'number' &&
        Number.isFinite(item.availableQuantity)
          ? Math.max(1, Math.floor(item.availableQuantity))
          : null;
      item.cartQuantity = maxQuantity
        ? Math.min(requestedQuantity, maxQuantity)
        : requestedQuantity;
    },
    removeFromSocialCart: (state, action: PayloadAction<string>) => {
      state.cartItems = state.cartItems.filter(
        (item) => lineKeyOf(item) !== action.payload,
      );
    },
    clearSocialCart: (state) => {
      state.cartItems = [];
    },
    addToSocialWishlist: (state, action: PayloadAction<SocialProduct>) => {
      if (state.wishlist.some((item) => item.id === action.payload.id)) {
        return;
      }
      state.wishlist.push(action.payload);
    },
    removeFromSocialWishlist: (state, action: PayloadAction<string>) => {
      state.wishlist = state.wishlist.filter((item) => item.id !== action.payload);
    },
    openReelViewer: (state, action: PayloadAction<string>) => {
      state.reelViewerOpen = true;
      state.reelViewerId = action.payload;
    },
    closeReelViewer: (state) => {
      state.reelViewerOpen = false;
      state.reelViewerId = null;
    },
    hydrateSocialUiState: (state, action: PayloadAction<HydrateSocialUiPayload | undefined>) => {
      const payload = action.payload ?? {};

      state.likedPosts = toSet(payload.likedPosts, state.likedPosts);
      state.likedProducts = toSet(payload.likedProducts, state.likedProducts);
      state.savedPosts = toSet(payload.savedPosts, state.savedPosts);
      state.savedProducts = toSet(payload.savedProducts, state.savedProducts);
      state.viewedStories = toSet(payload.viewedStories, state.viewedStories);
      state.viewedReels = toSet(payload.viewedReels, state.viewedReels);
      state.readNotifications = toSet(payload.readNotifications, state.readNotifications);
      state.followedUsers = toSet(payload.followedUsers, state.followedUsers);
      state.cartItems = payload.cartItems ? [...payload.cartItems] : state.cartItems;
      state.wishlist = payload.wishlist ? [...payload.wishlist] : state.wishlist;
      state.reelViewerOpen = payload.reelViewerOpen ?? false;
      state.reelViewerId = payload.reelViewerId ?? null;
      state.isHydrated = true;
    },
  },
});

export const {
  toggleLikePost,
  toggleLikeProduct,
  toggleSavePost,
  toggleSaveProduct,
  markStoryViewed,
  markReelViewed,
  markNotificationRead,
  toggleFollowUser,
  addToSocialCart,
  setSocialCartItemQuantity,
  removeFromSocialCart,
  clearSocialCart,
  addToSocialWishlist,
  removeFromSocialWishlist,
  openReelViewer,
  closeReelViewer,
  hydrateSocialUiState,
} = socialUiSlice.actions;

export const selectSocialUi = (state: RootState) => state.socialUi;
export const selectSocialCartItems = (state: RootState) => state.socialUi.cartItems;
export const selectSocialLikedPosts = (state: RootState) => state.socialUi.likedPosts;
export const selectSocialLikedProducts = (state: RootState) => state.socialUi.likedProducts;
export const selectSocialSavedPosts = (state: RootState) => state.socialUi.savedPosts;
export const selectSocialSavedProducts = (state: RootState) => state.socialUi.savedProducts;
export const selectSocialFollowedUsers = (state: RootState) => state.socialUi.followedUsers;
export const selectSocialReadNotifications = (state: RootState) => state.socialUi.readNotifications;
export const selectSocialViewedStories = (state: RootState) => state.socialUi.viewedStories;
const selectSocialReelViewerOpen = (state: RootState) => state.socialUi.reelViewerOpen;
const selectSocialReelViewerId = (state: RootState) => state.socialUi.reelViewerId;
export const selectSocialReelViewerState = createSelector(
  [selectSocialReelViewerOpen, selectSocialReelViewerId],
  (reelViewerOpen, reelViewerId) => ({ reelViewerOpen, reelViewerId }),
);

export default socialUiSlice.reducer;

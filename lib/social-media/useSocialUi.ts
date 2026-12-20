'use client';

import { useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  addToSocialCart,
  addToSocialWishlist,
  closeReelViewer,
  clearSocialCart,
  markNotificationRead,
  markReelViewed,
  markStoryViewed,
  openReelViewer,
  removeFromSocialCart,
  removeFromSocialWishlist,
  setSocialCartItemQuantity,
  selectSocialUi,
  toggleFollowUser,
  toggleLikePost,
  toggleLikeProduct,
  toggleSavePost,
  toggleSaveProduct,
} from '@/store/slices/socialUiSlice';
import type { SocialProduct } from '@/lib/social-media/types';

export function useSocialUi() {
  const dispatch = useAppDispatch();
  const socialUi = useAppSelector(selectSocialUi);

  return useMemo(
    () => ({
      ...socialUi,
      toggleLikePost: (postId: string) => dispatch(toggleLikePost(postId)),
      toggleLikeProduct: (productId: string) => dispatch(toggleLikeProduct(productId)),
      toggleSavePost: (postId: string) => dispatch(toggleSavePost(postId)),
      toggleSaveProduct: (productId: string) => dispatch(toggleSaveProduct(productId)),
      markStoryViewed: (userId: string) => dispatch(markStoryViewed(userId)),
      markReelViewed: (reelId: string) => dispatch(markReelViewed(reelId)),
      markNotificationRead: (notificationId: string) =>
        dispatch(markNotificationRead(notificationId)),
      toggleFollowUser: (userId: string) => dispatch(toggleFollowUser(userId)),
      addToCart: (product: SocialProduct) => dispatch(addToSocialCart(product)),
      setCartItemQuantity: (productId: string, quantity: number) =>
        dispatch(setSocialCartItemQuantity({ productId, quantity })),
      removeFromCart: (productId: string) => dispatch(removeFromSocialCart(productId)),
      clearCart: () => dispatch(clearSocialCart()),
      addToWishlist: (product: SocialProduct) => dispatch(addToSocialWishlist(product)),
      removeFromWishlist: (productId: string) => dispatch(removeFromSocialWishlist(productId)),
      openReelViewer: (reelId: string) => dispatch(openReelViewer(reelId)),
      closeReelViewer: () => dispatch(closeReelViewer()),
    }),
    [dispatch, socialUi],
  );
}

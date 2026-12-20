'use client';

import { useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useAppDispatch } from '@/store/hooks';
import { addFavourite, fetchFavourites } from '@/store/slices/favouritesSlice';
import { takeGuestWishlist } from '@/lib/wholesale/wishlist';

/**
 * Signed-in buyers keep favourites on their account. On sign-in, anything saved as a guest
 * is moved to the account, then the account's favourites are loaded so every heart is right.
 */
export default function WholesaleFavouritesSync() {
  const { isAuthenticated } = useAuth();
  const dispatch = useAppDispatch();
  const synced = useRef(false);

  useEffect(() => {
    if (!isAuthenticated) {
      synced.current = false;
      return;
    }
    if (synced.current) return;
    synced.current = true;
    (async () => {
      for (const item of takeGuestWishlist()) {
        await dispatch(addFavourite(item.id));
      }
      await dispatch(fetchFavourites({ page: 1, limit: 200 }));
    })();
  }, [isAuthenticated, dispatch]);

  return null;
}

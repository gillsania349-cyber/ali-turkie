import { useEffect, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  checkFavouriteBatch,
  selectFavouritedIds,
  selectFavouritesIsInitialized,
  fetchFavouritesCount,
} from '@/store/slices/favouritesSlice';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Hook to check favourited status for a list of product IDs
 * Uses batch API call to avoid N+1 queries
 */
export function useCheckFavourites(productIds: string[]) {
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAuth();
  const favouritedIds = useAppSelector(selectFavouritedIds);

  useEffect(() => {
    if (!isAuthenticated || productIds.length === 0) return;

    // Filter out IDs we already know about
    const unknownIds = productIds.filter(id => !favouritedIds.has(id));

    // Only fetch if there are unknown IDs
    if (unknownIds.length > 0) {
      dispatch(checkFavouriteBatch(unknownIds));
    }
  }, [dispatch, isAuthenticated, productIds.join(',')]); // Use join to avoid reference comparison issues

  const isFavourited = useCallback(
    (productId: string) => favouritedIds.has(productId),
    [favouritedIds]
  );

  return { favouritedIds, isFavourited };
}

/**
 * Hook to initialize favourites count on app load
 */
export function useInitializeFavourites() {
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAuth();
  const isInitialized = useAppSelector(selectFavouritesIsInitialized);

  useEffect(() => {
    if (isAuthenticated && !isInitialized) {
      dispatch(fetchFavouritesCount());
    }
  }, [dispatch, isAuthenticated, isInitialized]);
}

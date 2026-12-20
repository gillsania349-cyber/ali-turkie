'use client';

import { useEffect, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  fetchPopularProducts,
  selectPopularProducts,
  selectPopularProductsInitialized,
  selectPopularProductsLoading,
  shouldFetchPopularProducts,
} from '@/store/slices/popularProductsSlice';
import { transformWholesaleProductForCard } from '@/lib/wholesale/product-card-mapper';
import { useCheckFavourites } from '@/hooks/useFavourites';
import ProductCard, { type ProductCardProps } from '@/components/ProductCard';
import { useUi } from '@/components/i18n/UiText';
import DragCarousel from '@/components/wholesale/ui/DragCarousel';

export default function WholesaleHomeSpotlight() {
  const ui = useUi();
  const dispatch = useAppDispatch();
  const products = useAppSelector(selectPopularProducts);
  const loading = useAppSelector(selectPopularProductsLoading);
  const initialized = useAppSelector(selectPopularProductsInitialized);
  const shouldFetch = useAppSelector(shouldFetchPopularProducts);

  useEffect(() => {
    if (shouldFetch) dispatch(fetchPopularProducts());
  }, [dispatch, shouldFetch]);

  const cards: ProductCardProps[] = useMemo(
    () =>
      products.slice(0, 12).map((product) => ({
        ...transformWholesaleProductForCard(product),
        showRecentOrders: true,
      })),
    [products],
  );

  const productIds = useMemo(() => cards.map((c) => String(c.id)), [cards]);
  useCheckFavourites(productIds);

  const showSkeletons = loading || !initialized;

  if (!showSkeletons && cards.length === 0) return null;

  return (
    <DragCarousel
      icon="sell"
      title={ui('Popular this week', 'Bu haftanın seçkileri')}
      subtitle={ui('What other businesses are ordering most', 'Diğer işletmelerin en çok sipariş ettikleri')}
      href="/wholesale/popular"
      moreLabel={ui('View all', 'Tümünü gör')}
      itemWidth="clamp(200px, calc((100% - 5 * 14px) / 6), 260px)"
    >
      {showSkeletons
        ? Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] ws-shimmer rounded-xl" />
          ))
        : cards.map((product) => <ProductCard key={product.id} {...product} />)}
    </DragCarousel>
  );
}

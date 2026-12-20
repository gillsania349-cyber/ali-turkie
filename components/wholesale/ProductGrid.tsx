'use client';

import { useMemo } from 'react';
import ProductCard, { ProductCardProps } from '@/components/ProductCard';
import LoadMoreButton from '@/components/wholesale/LoadMoreButton';
import { useCheckFavourites } from '@/hooks/useFavourites';
import { useUi } from '@/components/i18n/UiText';

export type CatalogLayout = '3' | '4' | '6' | 'list';

interface ProductGridProps {
  products: ProductCardProps[];
  hasMore?: boolean;
  /** Total matching the current filters, so the count can read "24 of 53". */
  totalProducts?: number;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
  /** What the shopper filtered by, named in the empty state. */
  emptyContext?: string;
  /** Clears every filter from the empty state. */
  onClearFilters?: () => void;
  /** Replaces the empty-state wording (e.g. "No sale products right now"). */
  emptyText?: { title: string; hint: string; action: string };
  layout?: CatalogLayout;
  onLayoutChange?: (layout: CatalogLayout) => void;
}

export default function ProductGrid({
  products,
  hasMore,
  totalProducts,
  isLoadingMore,
  onLoadMore,
  emptyContext,
  onClearFilters,
  emptyText,
  layout = '4',
  onLayoutChange,
}: ProductGridProps) {
  const ui = useUi();
  // Get product IDs for batch favourites check
  const productIds = useMemo(() => products.map((p) => String(p.id)), [products]);

  // Check favourited status for all products in one batch call
  useCheckFavourites(productIds);

  // A filter that matches nothing must say so. Rendering an empty grid reads
  // as a broken page, and it used to be unreachable anyway: an unresolvable
  // category dropped the filter and showed the whole catalogue instead.
  if (products.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white py-16 px-6 text-center">
        <svg
          className="mx-auto mb-4 h-12 w-12 text-gray-300"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
          />
        </svg>
        <p className="text-base font-medium text-[#0F172A]">
          {emptyText?.title ??
            (emptyContext ? `No products in ${emptyContext} yet` : 'No products match your filters')}
        </p>
        <p className="mx-auto mt-1 max-w-md text-sm text-[#64748B]">
          {emptyText?.hint ??
            (emptyContext
              ? 'Nothing has been listed here so far. Try another category or clear your filters.'
              : 'Try widening your filters to see more results.')}
        </p>
        {onClearFilters ? (
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-5 rounded-lg border-2 border-[#0F172A] px-5 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#FAFAFA]"
          >
            {emptyText?.action ?? 'Clear all filters'}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--ws-muted)]">
          <b className="text-[var(--ws-ink)]">{products.length}</b>
          {typeof totalProducts === 'number' && totalProducts > products.length
            ? ` / ${totalProducts}`
            : ''}{' '}
          {ui('products listed', 'ürün listeleniyor')}
        </p>
        {onLayoutChange ? (
          <div className="flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white p-1" role="group" aria-label={ui('Change layout', 'Görünümü değiştir')}>
            {([
              { id: '3' as const, label: ui('3 columns', '3 sütun'), cols: 3 },
              { id: '4' as const, label: ui('4 columns', '4 sütun'), cols: 4 },
              { id: '6' as const, label: ui('6 columns', '6 sütun'), cols: 6 },
              { id: 'list' as const, label: ui('List', 'Liste'), cols: 1 },
            ]).map((option) => (
              <button
                key={option.id}
                type="button"
                aria-label={option.label}
                aria-pressed={layout === option.id}
                onClick={() => onLayoutChange(option.id)}
                className={`flex h-8 w-8 items-center justify-center rounded-full ${layout === option.id ? 'bg-[#1A1A1F] text-white' : 'text-[#64748B] hover:bg-[#F3F3F3]'}`}
              >
                {option.id === 'list' ? (
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                    <rect x="4" y="5" width="16" height="2.2" rx="1" />
                    <rect x="4" y="11" width="16" height="2.2" rx="1" />
                    <rect x="4" y="17" width="16" height="2.2" rx="1" />
                  </svg>
                ) : (
                  <span className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${Math.min(option.cols, 3)}, 4px)` }}>
                    {Array.from({ length: option.cols === 6 ? 6 : option.cols }).map((_, index) => (
                      <span key={index} className="h-1 w-1 rounded-[1px] bg-current" />
                    ))}
                  </span>
                )}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className={`ws-prods cols-${layout}`}>
        {products.map((product) => (
          <ProductCard
            key={product.id}
            id={product.id}
            slug={product.slug}
            name={product.name}
            brand={product.brand}
            price={product.price}
            originalPrice={product.originalPrice}
            image={product.image}
            rating={product.rating}
            reviewCount={product.reviewCount}
            statusBadge={product.statusBadge}
            wholesaleB2B={product.wholesaleB2B}
            recentOrders={product.recentOrders}
            showRecentOrders={product.showRecentOrders}
            basePath="/wholesale"
          />
        ))}
      </div>

      {/* Load More Button (Optional) */}
      {hasMore && onLoadMore ? (
        <LoadMoreButton
          hasMore={hasMore}
          isLoading={Boolean(isLoadingMore)}
          onLoadMore={onLoadMore}
        />
      ) : null}
    </div>
  );
}


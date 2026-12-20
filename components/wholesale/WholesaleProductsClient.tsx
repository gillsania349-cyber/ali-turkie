'use client';

import ThemedSelect from '@/components/ui/ThemedSelect';
import { useEffect, useMemo, useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ProductFilters from '@/components/wholesale/ProductFilters';
import ProductGrid from '@/components/wholesale/ProductGrid';
import { ProductCardProps } from '@/components/ProductCard';
import type { AppDispatch } from '@/store/store';
import {
  fetchPublicProducts,
  selectPublicProducts,
  selectPublicPagination,
  selectPublicLoading,
  selectPublicError,
} from '@/store/slices/wholesaleProductsSlice';
import type { PublicListingParams } from '@/store/slices/wholesaleProductsSlice';
import { inferWholesaleB2BMeta } from '@/lib/wholesale/b2b-card';
import { sampleReviewStats } from '@/lib/wholesale/sample-reviews';
import WholesalePageHero from '@/components/wholesale/layout/WholesalePageHero';
import WholesaleTrustBand from '@/components/wholesale/layout/WholesaleTrustBand';
import { useUi } from '@/components/i18n/UiText';
import { useLocale } from '@/contexts/LocaleContext';
import WsIcon from '@/components/wholesale/WsIcon';

// Transform backend product to ProductCard format
function transformProduct(product: any): ProductCardProps {
  const primaryImage = product.images?.find((img: any) => img.is_primary) || product.images?.[0];
  const imageUrl = primaryImage?.image_url || '/placeholder-product.png';

  const price = product.wholesale_price || 0;
  const salePercentage = product.sale_percentage || 0;
  const finalPrice = salePercentage > 0 ? price * (1 - salePercentage / 100) : price;
  const originalPrice = salePercentage > 0 ? price : undefined;

  let statusBadge: ProductCardProps['statusBadge'] | undefined;
  if (salePercentage > 0) {
    statusBadge = { text: 'SALE', type: 'sale' };
  } else if (product.is_featured) {
    statusBadge = { text: 'FEATURED', type: 'best-seller' };
  }

  const sample = sampleReviewStats(product.id || product.slug || 'product');

  return {
    id: product.id,
    slug: product.slug,
    name: product.name || 'Unnamed Product',
    brand: product.brand_name || 'Unknown Brand',
    price: `₺${finalPrice.toFixed(2)}`,
    originalPrice: originalPrice ? `₺${originalPrice.toFixed(2)}` : undefined,
    image: imageUrl,
    rating: Number(product.rating) > 0 ? Number(product.rating) : sample.rating,
    reviewCount: Number(product.review_count) > 0 ? Number(product.review_count) : sample.reviewCount,
    reviewQuote: sample.quote,
    statusBadge,
    favoriteCount: product.favourites_count || 0,
    recentOrders: Number(product.recent_orders) || 0,
    category: product.category_name || '',
    wholesaleB2B: inferWholesaleB2BMeta(product),
  };
}

interface WholesaleProductsClientProps {
  categories: Array<{ id: string; name: string; slug: string }>;
  pageVariant?: 'catalog' | 'search';
  forcedFilter?: 'popular' | 'new-arrivals' | 'sale';
}

export default function WholesaleProductsClient({
  categories,
  pageVariant = 'catalog',
  forcedFilter,
}: WholesaleProductsClientProps) {
  const dispatch = useDispatch<AppDispatch>();
  const ui = useUi();
  const { locale } = useLocale();
  const searchParams = useSearchParams();
  const router = useRouter();

  const PAGE_SIZE = 24;
  // `page` in the URL means "how many pages are loaded", so a refresh or a
  // back-navigation restores everything that had been loaded, not just the
  // last slice.
  const page = parseInt(searchParams.get('page') || '1', 10);
  const [loadedPages, setLoadedPages] = useState(Math.max(1, page));
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const search = searchParams.get('search') || searchParams.get('q') || '';
  const categorySlug = searchParams.get('category') || '';
  const subcategoryId = searchParams.get('subcategoryId') || '';
  const sortBy = searchParams.get('sortBy') || '';
  const filter = forcedFilter || searchParams.get('filter') || '';
  const priceRange = searchParams.get('priceRange') || '';
  const minOrder = searchParams.get('minOrder') || '';
  const brandIds = searchParams.get('brandIds') || '';
  const rating = searchParams.get('rating') || '';
  const inStock = searchParams.get('inStock') || '';
  const packMode = searchParams.get('packMode') || '';
  const freeShipping = searchParams.get('freeShipping') || '';
  const colors = searchParams.get('colors') || '';
  const sizes = searchParams.get('sizes') || '';
  const dynamicFiltersStr = searchParams.get('dynamicFilters') || '';

  // The sidebar needs an id to mark the active category, but this list only
  // contains categories that HAVE wholesale products. A category with none
  // (reached from the navbar, which lists them all) resolves to '' here, so the
  // id must never be what filters the query — that silently returned the whole
  // catalogue. The slug is sent instead and resolved server-side.
  const categoryId = categorySlug ? categories.find((c) => c.slug === categorySlug)?.id || '' : '';
  const categoryLabel =
    categories.find((c) => c.slug === categorySlug)?.name ||
    (categorySlug
      ? categorySlug
          .split('-')
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join(' ')
      : '');

  const setQueryParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    const base = pageVariant === 'search' ? '/wholesale/search' : '/wholesale/products';
    router.push(`${base}?${next.toString()}`, { scroll: false });
  };

  const products = useSelector(selectPublicProducts);
  const pagination = useSelector(selectPublicPagination);
  const loading = useSelector(selectPublicLoading);
  const error = useSelector(selectPublicError);

  const totalProducts = pagination.total;
  const totalPages = pagination.totalPages;

  const params: PublicListingParams = useMemo(
    () => ({
      // One request covering all loaded pages, rather than refetching each.
      page: 1,
      limit: PAGE_SIZE * Math.max(1, page),
      search: search || undefined,
      category: categorySlug || undefined,
      subcategoryId: subcategoryId || undefined,
      sortBy: sortBy || undefined,
      filter: filter || undefined,
      priceRange: priceRange || undefined,
      minOrder: minOrder || undefined,
      brandIds: brandIds || undefined,
      rating: rating || undefined,
      inStock: inStock || undefined,
      packMode: packMode || undefined,
      freeShipping: freeShipping || undefined,
      colors: colors || undefined,
      sizes: sizes || undefined,
      dynamicFilters: dynamicFiltersStr || undefined,
    }),
    [
      page,
      search,
      categorySlug,
      subcategoryId,
      sortBy,
      filter,
      priceRange,
      minOrder,
      brandIds,
      rating,
      inStock,
      packMode,
      freeShipping,
      colors,
      sizes,
      dynamicFiltersStr,
    ]
  );

  // publicListing.loading starts false, so the very first render has neither
  // products nor a loading flag. Without tracking the first completed fetch,
  // the grid would paint "no products" before it had asked the API.
  const [hasFetchedOnce, setHasFetchedOnce] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve(dispatch(fetchPublicProducts(params))).finally(() => {
      if (active) setHasFetchedOnce(true);
    });
    return () => {
      active = false;
    };
  }, [dispatch, params]);

  // Changing any filter starts the list again from the first page.
  const filterSignature = `${search}|${categorySlug}|${subcategoryId}|${sortBy}|${filter}|${priceRange}|${minOrder}|${brandIds}|${rating}|${inStock}|${packMode}|${freeShipping}|${colors}|${sizes}|${dynamicFiltersStr}`;
  const previousFilterSignature = useRef(filterSignature);
  useEffect(() => {
    if (previousFilterSignature.current === filterSignature) return;
    previousFilterSignature.current = filterSignature;
    setLoadedPages(1);
  }, [filterSignature]);

  /**
   * Appends the next page beneath what is already shown. The URL's `page` is
   * updated with replaceState so a refresh restores the same amount without
   * triggering another fetch here.
   */
  const handleLoadMore = async () => {
    if (isLoadingMore || loadedPages >= totalPages) return;
    const nextPage = loadedPages + 1;
    setIsLoadingMore(true);
    try {
      await dispatch(
        fetchPublicProducts({
          ...params,
          page: nextPage,
          limit: PAGE_SIZE,
          append: true,
        }),
      ).unwrap();
      setLoadedPages(nextPage);
      if (typeof window !== 'undefined') {
        const next = new URLSearchParams(window.location.search);
        next.set('page', String(nextPage));
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}?${next.toString()}`,
        );
      }
    } catch {
      // The slice already surfaces the error state.
    } finally {
      setIsLoadingMore(false);
    }
  };

  const showRecentOrders = filter === 'popular' || sortBy === 'popular';
  const transformedProducts = useMemo(
    () => products.map((p) => ({ ...transformProduct(p), showRecentOrders })),
    [products, showRecentOrders]
  );

  // Memoised so the sidebar only sees a new value when the URL actually changes;
  // fresh arrays on every render made it reset its selection mid-navigation.
  const brandIdsArray = useMemo(() => (brandIds ? brandIds.split(',').filter(Boolean) : []), [brandIds]);
  const colorsArray = useMemo(() => (colors ? colors.split(',').filter(Boolean) : []), [colors]);
  const sizesArray = useMemo(() => (sizes ? sizes.split(',').filter(Boolean) : []), [sizes]);
  const dynamicFilters = useMemo<Record<string, string[]>>(() => {
    if (!dynamicFiltersStr) return {};
    try {
      return JSON.parse(dynamicFiltersStr);
    } catch {
      return {};
    }
  }, [dynamicFiltersStr]);

  const [filtersVisible, setFiltersVisible] = useState(true);
  const [layout, setLayout] = useState<'3' | '4' | '6' | 'list'>('4');
  const sidebarRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const scrollSignature = useRef(filterSignature);

  // A filter that returns fewer products makes the page much shorter; when the shopper
  // was scrolled down, the browser then dropped them at the footer. Bring the results
  // back into view instead (only when they are above the current scroll position).
  useEffect(() => {
    if (scrollSignature.current === filterSignature) return;
    scrollSignature.current = filterSignature;
    const el = resultsRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 150;
    if (window.scrollY > top + 8) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
    }
  }, [filterSignature]);
  const [sidebarHeight, setSidebarHeight] = useState<number | undefined>(undefined);

  // Measure sidebar content height for smooth animation
  useEffect(() => {
    if (sidebarRef.current) {
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          setSidebarHeight(entry.contentRect.height);
        }
      });
      observer.observe(sidebarRef.current);
      return () => observer.disconnect();
    }
  }, []);

  return (
    <div className="min-h-screen">
      <Navbar />

      {pageVariant === 'search' && search ? (
        <WholesalePageHero
          title={ui('Search results', 'Arama sonuçları')}
          crumbs={[
            { label: ui('Home', 'Anasayfa'), href: '/wholesale' },
            { label: ui('Search', 'Arama') },
          ]}
          subtitle={ui(
            `Wholesale products matching "${search}"`,
            `"${search}" için eşleşen toptan ürünler`,
          )}
        />
      ) : pageVariant === 'catalog' ? (
        <WholesalePageHero
          title={
            filter === 'popular'
              ? ui('Popular products', 'Popüler ürünler')
              : filter === 'new-arrivals'
                ? ui('New arrivals', 'Yeni gelenler')
                : filter === 'sale'
                  ? ui('Sale products', 'İndirimli ürünler')
                  : ui('All wholesale products', 'Tüm toptan ürünler')
          }
          crumbs={[
            { label: ui('Home', 'Anasayfa'), href: '/wholesale' },
            {
              label:
                filter === 'popular'
                  ? ui('Popular', 'Popüler')
                  : filter === 'new-arrivals'
                    ? ui('New arrivals', 'Yeni gelenler')
                    : filter === 'sale'
                      ? ui('Sale', 'İndirim')
                      : ui('Products', 'Ürünler'),
            },
          ]}
          subtitle={
            filter === 'popular'
              ? ui('The wholesale products buyers choose most', 'En çok tercih edilen toptan ürünler')
              : filter === 'new-arrivals'
                ? ui('Just added to the catalog', 'Kataloğa yeni eklenenler')
                : filter === 'sale'
                  ? ui('Discounted wholesale prices', 'İndirimli toptan fiyatlar')
                  : ui(
                      `Wholesale catalog${totalProducts > 0 ? ` (${totalProducts} products)` : ''}`,
                      `Toptan katalog${totalProducts > 0 ? ` (${totalProducts} ürün)` : ''}`,
                    )
          }
        />
      ) : null}

      <main className="wholesale-shell py-8 md:py-12">
        <div className="ws-plist-toolbar">
          <p className="ws-plist-count">
            {totalProducts > 0 ? (
              <>
                <b>{totalProducts.toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US')}</b>{' '}
                {ui('products', 'ürün')}
              </>
            ) : null}
          </p>

          <div className="ws-plist-seg" role="tablist" aria-label={ui('Buying mode', 'Alım şekli')}>
            {[
              { value: '', label: ui('All', 'Tümü'), icon: 'grid_view' },
              { value: 'flex', label: ui('Flexible choice', 'Esnek seçim'), icon: 'tune' },
              { value: 'fixed', label: ui('Fixed pack', 'Sabit koli'), icon: 'inventory_2' },
            ].map((mode) => (
              <button
                key={mode.value || 'all'}
                type="button"
                role="tab"
                aria-selected={packMode === mode.value}
                className={packMode === mode.value ? 'on' : ''}
                onClick={() => setQueryParam('packMode', mode.value)}
              >
                <WsIcon name={mode.icon} />
                {mode.label}
              </button>
            ))}
          </div>

          <ThemedSelect
            className="ws-plist-sort-wrap"
            triggerClassName="ws-plist-sort"
            prefix={ui('Sort', 'Sırala')}
            ariaLabel={ui('Sort products', 'Ürünleri sırala')}
            align="right"
            value={sortBy}
            onChange={(v) => setQueryParam('sortBy', v)}
            options={[
              { value: '', label: ui('Recommended', 'Önerilen') },
              { value: 'popular', label: ui('Most popular', 'En popüler') },
              { value: 'newest', label: ui('Newest first', 'En yeni') },
              { value: 'price-asc', label: ui('Price: low to high', 'Fiyat: artan') },
              { value: 'price-desc', label: ui('Price: high to low', 'Fiyat: azalan') },
              { value: 'rating', label: ui('Highest rated', 'En yüksek puan') },
            ]}
          />

          {/* Desktop toggle button */}
          <button
            onClick={() => setFiltersVisible(!filtersVisible)}
            className="ws-plist-filter-toggle hidden lg:flex items-center gap-2 flex-shrink-0"
          >
            <svg
              className="w-[18px] h-[18px]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z"
              />
            </svg>
            <span>{filtersVisible ? ui('Hide filters', 'Filtreleri gizle') : ui('Show filters', 'Filtreleri göster')}</span>
            <svg
              className={`w-4 h-4 transition-transform duration-300 ease-in-out ${
                filtersVisible ? 'rotate-0' : '-rotate-90'
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
          </button>
        </div>

        <div
          ref={resultsRef}
          className="flex flex-col lg:flex-row gap-6 lg:gap-8 lg:min-h-[min(var(--ws-filters-h),calc(100vh-10rem))] [overflow-anchor:none]"
          style={{ ["--ws-filters-h" as string]: filtersVisible && sidebarHeight ? `${sidebarHeight}px` : "0px" }}
        >
          {/* Desktop sidebar — animated width + height collapse */}
          <div
            className="hidden lg:block flex-shrink-0 transition-all duration-300 ease-in-out overflow-x-clip"
            style={{
              width: filtersVisible ? '288px' : '0px',
              opacity: filtersVisible ? 1 : 0,
            }}
          >
            <div className="lg:sticky lg:top-36 w-[288px] max-h-[calc(100vh-10rem)] overflow-y-auto overscroll-contain rounded-[18px] wsf-scroll">
              <div
                className="overflow-hidden transition-all duration-300 ease-in-out"
                style={{
                  maxHeight: filtersVisible ? "none" : "0px",
                }}
              >
                <div ref={sidebarRef}>
              <ProductFilters
                categories={categories}
                currentCategoryId={categoryId}
                currentSubcategoryId={subcategoryId}
                currentSortBy={sortBy}
                currentFilter={filter}
                currentPriceRange={priceRange}
                currentMinOrder={minOrder}
                currentBrandIds={brandIdsArray}
                currentRating={rating}
                currentInStock={inStock}
                currentPackMode={packMode || 'all'}
                currentFreeShipping={freeShipping}
                currentColors={colorsArray}
                currentSizes={sizesArray}
                currentDynamicFilters={dynamicFilters}
              />
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="lg:hidden mb-4">
              <ProductFilters
                categories={categories}
                currentCategoryId={categoryId}
                currentSubcategoryId={subcategoryId}
                currentSortBy={sortBy}
                currentFilter={filter}
                currentPriceRange={priceRange}
                currentMinOrder={minOrder}
                currentBrandIds={brandIdsArray}
                currentRating={rating}
                currentInStock={inStock}
                currentPackMode={packMode || 'all'}
                currentFreeShipping={freeShipping}
                currentColors={colorsArray}
                currentSizes={sizesArray}
                currentDynamicFilters={dynamicFilters}
                isMobile={true}
              />
            </div>

            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
                {error}
              </div>
            )}

            {(categorySlug || subcategoryId || brandIds || colors || sizes || Object.keys(dynamicFilters).length > 0) && (
              <div className="mb-4 flex flex-wrap gap-2">
                {categorySlug && categorySlug !== 'all' && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[var(--ws-acc)] text-white">
                    {categoryLabel || 'Category'}
                  </span>
                )}
                {colorsArray.map((color) => (
                  <span
                    key={color}
                    className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                  >
                    {color}
                  </span>
                ))}
                {sizesArray.map((size) => (
                  <span
                    key={size}
                    className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800"
                  >
                    Size: {size}
                  </span>
                ))}
                {Object.entries(dynamicFilters).map(([key, values]) =>
                  values.map((value) => (
                    <span
                      key={`${key}-${value}`}
                      className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[var(--gp-acc-soft,#f3e4ea)] text-[var(--gp-acc-dk,#5a1f37)]"
                    >
                      {value}
                    </span>
                  ))
                )}
              </div>
            )}

            {error && transformedProducts.length === 0 ? null : !hasFetchedOnce ||
              (loading && transformedProducts.length === 0) ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-72 ws-shimmer rounded-xl"
                  />
                ))}
              </div>
            ) : (
              <div className={`ws-plist-results${loading ? ' is-refreshing' : ''}`} aria-busy={loading}>
              <ProductGrid
                products={transformedProducts}
                hasMore={loadedPages < totalPages}
                totalProducts={totalProducts}
                isLoadingMore={isLoadingMore}
                onLoadMore={handleLoadMore}
                emptyContext={categoryLabel || undefined}
                emptyText={
                  filter === 'sale' && !categoryLabel
                    ? {
                        title: ui('No sale products right now', 'Şu an indirimli ürün yok'),
                        hint: ui(
                          'Discounts show up here as soon as suppliers start one. Browse the full catalogue meanwhile.',
                          'Tedarikçiler indirim başlattığında ürünler burada görünür. Bu arada tüm kataloğa göz atın.',
                        ),
                        action: ui('Browse all products', 'Tüm ürünlere göz at'),
                      }
                    : undefined
                }
                onClearFilters={() => router.push('/wholesale/products')}
                layout={layout}
                onLayoutChange={setLayout}
              />
              </div>
            )}

            {totalPages > 1 && !loading && (
              <div className="mt-8 text-center text-sm text-[#64748B]">
                Page {page} of {totalPages} ({totalProducts} products)
              </div>
            )}
          </div>
        </div>
      </main>

      <WholesaleTrustBand />
      <Footer />
    </div>
  );
}

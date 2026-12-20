'use client';

import { useEffect, useMemo } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation } from 'swiper/modules';
import ProductCard, { ProductCardProps } from '@/components/ProductCard';
import ProductCardSkeleton from './skeletons/ProductCardSkeleton';
import WholesaleSectionHeader from '@/components/wholesale/ui/WholesaleSectionHeader';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchPopularProducts, selectPopularProducts, selectPopularProductsLoading, selectPopularProductsInitialized, shouldFetchPopularProducts } from '@/store/slices/popularProductsSlice';
import { useCheckFavourites } from '@/hooks/useFavourites';
import { transformWholesaleProductForCard } from '@/lib/wholesale/product-card-mapper';
import 'swiper/css';
import 'swiper/css/navigation';

export default function PopularProducts() {
  const dispatch = useAppDispatch();
  const products = useAppSelector(selectPopularProducts);
  const loading = useAppSelector(selectPopularProductsLoading);
  const initialized = useAppSelector(selectPopularProductsInitialized);
  // `loading` starts false, so the first paint showed an empty strip
  // before the fetch began. Treat "not yet fetched" as loading too.
  const showSkeletons = loading || !initialized;
  const shouldFetch = useAppSelector(shouldFetchPopularProducts);

  // Get product IDs for batch favourites check
  const productIds = useMemo(() => products.map((p: any) => p.id), [products]);

  // Check favourited status for all products in one batch call
  useCheckFavourites(productIds);

  useEffect(() => {
    if (shouldFetch) {
      dispatch(fetchPopularProducts());
    }
  }, [dispatch, shouldFetch]);

  const transformedProducts: ProductCardProps[] = useMemo(
    () =>
      products.map((product) => ({
        ...transformWholesaleProductForCard(product),
        statusBadge: { text: 'Best Seller', type: 'best-seller' as const },
      })),
    [products],
  );

  return (
    <div className="py-8 md:py-10">
      <div className="wholesale-shell">
        <WholesaleSectionHeader title="Popular products" titleTr="Popüler ürünler" href="/wholesale/popular" />

        {/* Products Slider */}
        <div className="relative group">
          <Swiper
            modules={[Navigation]}
            spaceBetween={16}
            slidesPerView={2}
            slidesPerGroup={1}
            loop={true}
            navigation={{
              nextEl: '.popular-products-next',
              prevEl: '.popular-products-prev',
            }}
            breakpoints={{
              640: {
                slidesPerView: 3,
                spaceBetween: 16,
              },
              768: {
                slidesPerView: 4,
                spaceBetween: 16,
              },
              1024: {
                slidesPerView: 5,
                spaceBetween: 16,
              },
              1280: {
                slidesPerView: 6,
                spaceBetween: 16,
              },
            }}
            className="popular-products-swiper"
          >
            {showSkeletons ? (
              // Show skeleton loaders while loading
              Array.from({ length: 6 }).map((_, index) => (
                <SwiperSlide key={`skeleton-${index}`}>
                  <ProductCardSkeleton />
                </SwiperSlide>
              ))
            ) : transformedProducts.length > 0 ? (
              transformedProducts.map((product) => (
                <SwiperSlide key={product.id}>
                  <ProductCard {...product} />
                </SwiperSlide>
              ))
            ) : null}
          </Swiper>

          {/* Navigation Buttons - Show on Hover */}
          <button className="popular-products-prev absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-[#FAFAFA] transition-all opacity-0 group-hover:opacity-100 border border-gray-200 cursor-pointer">
            <svg className="w-5 h-5 text-[#0F172A]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button className="popular-products-next absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-[#FAFAFA] transition-all opacity-0 group-hover:opacity-100 border border-gray-200 cursor-pointer">
            <svg className="w-5 h-5 text-[#0F172A]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}


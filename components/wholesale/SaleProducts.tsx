'use client';

import { useEffect, useMemo } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation } from 'swiper/modules';
import ProductCard, { ProductCardProps } from '@/components/ProductCard';
import ProductCardSkeleton from './skeletons/ProductCardSkeleton';
import Link from 'next/link';
import WholesaleSectionHeader from '@/components/wholesale/ui/WholesaleSectionHeader';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchSaleProducts, selectSaleProducts, selectSaleProductsLoading, selectSaleProductsInitialized, shouldFetchSaleProducts } from '@/store/slices/saleProductsSlice';
import { useCheckFavourites } from '@/hooks/useFavourites';
import { transformWholesaleProductForCard } from '@/lib/wholesale/product-card-mapper';
import 'swiper/css';
import 'swiper/css/navigation';

export default function SaleProducts() {
  const dispatch = useAppDispatch();
  const products = useAppSelector(selectSaleProducts);
  const loading = useAppSelector(selectSaleProductsLoading);
  const initialized = useAppSelector(selectSaleProductsInitialized);
  // `loading` starts false, so the first paint showed an empty strip
  // before the fetch began. Treat "not yet fetched" as loading too.
  const showSkeletons = loading || !initialized;
  const shouldFetch = useAppSelector(shouldFetchSaleProducts);

  // Get product IDs for batch favourites check
  const productIds = useMemo(() => products.map((p: any) => p.id), [products]);

  // Check favourited status for all products in one batch call
  useCheckFavourites(productIds);

  useEffect(() => {
    if (shouldFetch) {
      dispatch(fetchSaleProducts());
    }
  }, [dispatch, shouldFetch]);

  const transformedProducts: ProductCardProps[] = useMemo(() => {
    return products.map((product: any) => {
      const card = transformWholesaleProductForCard(product);
      const salePercentage = product.sale_percentage || 0;
      return {
        ...card,
        statusBadge:
          salePercentage > 0
            ? ({ text: 'SALE', type: 'sale' } as ProductCardProps['statusBadge'])
            : undefined,
        promotionalText: salePercentage > 0 ? `${salePercentage}% OFF` : undefined,
      };
    });
  }, [products]);

  // No products at all: the slider and its arrows would render an empty strip
  // under the heading, so show a real message instead. Must key off
  // showSkeletons, otherwise this panel flashes before the fetch begins.
  const isEmpty = !showSkeletons && transformedProducts.length === 0;

  return (
    <div className="py-8 md:py-10">
      <div className="wholesale-shell">
        <WholesaleSectionHeader title="On sale" titleTr="İndirimli ürünler" href="/wholesale/sale" />

        {/* Products Slider */}
        {isEmpty ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#F1F5F9]">
              <svg
                className="h-6 w-6 text-[#64748B]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth={1.6}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7 7h.01M7 3h5a2 2 0 011.414.586l7 7a2 2 0 010 2.828l-5 5a2 2 0 01-2.828 0l-7-7A2 2 0 013 10V5a2 2 0 012-2z"
                />
              </svg>
            </div>
            <h3 className="mb-1 text-lg font-semibold text-[#0F172A]">
              No special offers right now
            </h3>
            <p className="mx-auto mb-5 max-w-md text-sm text-[#64748B]">
              Discounted products will appear here as soon as sellers put them on
              sale. In the meantime, browse the full wholesale catalog.
            </p>
            <Link
              href="/wholesale/products"
              className="inline-flex items-center gap-2 rounded-xl bg-[#18181B] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0F172A]"
            >
              Browse all products
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        ) : (
        <div className="relative group">
          <Swiper
            modules={[Navigation]}
            spaceBetween={16}
            slidesPerView={2}
            slidesPerGroup={1}
            loop={!showSkeletons && transformedProducts.length > 1}
            navigation={{
              nextEl: '.sale-products-next',
              prevEl: '.sale-products-prev',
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
            className="sale-products-swiper"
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
          <button className="sale-products-prev absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-[#FAFAFA] transition-all opacity-0 group-hover:opacity-100 border border-gray-200 cursor-pointer">
            <svg className="w-5 h-5 text-[#0F172A]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button className="sale-products-next absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-[#FAFAFA] transition-all opacity-0 group-hover:opacity-100 border border-gray-200 cursor-pointer">
            <svg className="w-5 h-5 text-[#0F172A]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
        )}
      </div>
    </div>
  );
}


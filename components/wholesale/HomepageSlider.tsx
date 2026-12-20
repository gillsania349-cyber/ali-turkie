'use client';

import { useEffect, useMemo } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation } from 'swiper/modules';
import Link from 'next/link';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  fetchPopularProducts,
  selectPopularProducts,
  selectPopularProductsLoading,
  selectPopularProductsInitialized,
  shouldFetchPopularProducts,
} from '@/store/slices/popularProductsSlice';
import { getWholesaleProductImageUrl } from '@/lib/wholesale/product-images';
import 'swiper/css';
import 'swiper/css/navigation';

export default function HomepageSlider() {
  const dispatch = useAppDispatch();
  const products = useAppSelector(selectPopularProducts);
  const loading = useAppSelector(selectPopularProductsLoading);
  const initialized = useAppSelector(selectPopularProductsInitialized);
  const shouldFetch = useAppSelector(shouldFetchPopularProducts);
  const showSkeletons = loading || !initialized;

  useEffect(() => {
    if (shouldFetch) {
      dispatch(fetchPopularProducts());
    }
  }, [dispatch, shouldFetch]);

  const slides = useMemo(() => {
    return products
      .map((product) => {
        const imageUrl = getWholesaleProductImageUrl(product);
        if (!imageUrl) return null;
        return {
          id: product.id,
          slug: product.slug,
          name: product.name,
          brand: (product as any).brand_name || product.wholesale_brands?.display_name || '',
          imageUrl,
        };
      })
      .filter(Boolean) as Array<{
      id: string;
      slug: string;
      name: string;
      brand: string;
      imageUrl: string;
    }>;
  }, [products]);

  return (
    <section className="relative w-full group wholesale-shell py-0">
      <div className="relative overflow-hidden rounded-lg min-h-[280px] sm:min-h-[360px] md:min-h-[420px]">
        <Swiper
          modules={[Autoplay, Navigation]}
          spaceBetween={0}
          slidesPerView={1}
          loop={slides.length > 1}
          autoplay={
            slides.length > 1
              ? { delay: 5000, disableOnInteraction: false }
              : false
          }
          navigation={{
            nextEl: '.homepage-slider-next',
            prevEl: '.homepage-slider-prev',
          }}
          className="w-full h-full"
        >
          {showSkeletons ? (
            <SwiperSlide>
              <div className="min-h-[280px] sm:min-h-[360px] md:min-h-[420px] ws-shimmer" />
            </SwiperSlide>
          ) : slides.length === 0 ? (
            <SwiperSlide>
              <div className="min-h-[280px] sm:min-h-[360px] md:min-h-[420px] bg-[var(--ws-acc)] flex items-center justify-center px-6 text-center">
                <div>
                  <h1 className="text-2xl md:text-4xl font-black text-white mb-3">
                    Gedikpaşa toptan
                  </h1>
                  <Link
                    href="/wholesale/products?category=footwear"
                    className="inline-block mt-2 text-white underline font-semibold"
                  >
                    Ayakkabıları keşfet
                  </Link>
                </div>
              </div>
            </SwiperSlide>
          ) : (
            slides.map((slide) => (
              <SwiperSlide key={slide.id}>
                <Link
                  href={`/wholesale/products/${slide.slug}`}
                  className="relative block min-h-[280px] sm:min-h-[360px] md:min-h-[420px]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={slide.imageUrl}
                    alt={slide.name}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[var(--ws-navy)]/85 via-[var(--ws-acc)]/40 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10 text-white">
                    {slide.brand ? (
                      <p className="text-sm font-semibold text-white/90 mb-1">{slide.brand}</p>
                    ) : null}
                    <h1 className="text-xl sm:text-3xl md:text-4xl font-black drop-shadow-md max-w-2xl">
                      {slide.name}
                    </h1>
                  </div>
                </Link>
              </SwiperSlide>
            ))
          )}
        </Swiper>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              className="homepage-slider-prev absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-40 w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded-full bg-white/90 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label="Previous slide"
            >
              <svg className="w-6 h-6 text-[var(--ws-ink)]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              className="homepage-slider-next absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-40 w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded-full bg-white/90 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label="Next slide"
            >
              <svg className="w-6 h-6 text-[var(--ws-ink)]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        )}
      </div>
    </section>
  );
}

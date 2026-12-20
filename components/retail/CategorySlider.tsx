'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation } from 'swiper/modules';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCategories, selectCategoriesFor, selectCategoriesLoadingFor, shouldFetchCategoriesFor } from '@/store/slices/categoriesSlice';
import 'swiper/css';
import 'swiper/css/navigation';
import CategoryTileImage from '@/components/ui/CategoryTileImage';
import { TranslatedText } from '@/components/i18n/TranslatedText';

export default function CategorySlider() {
  const dispatch = useAppDispatch();
  const categories = useAppSelector(selectCategoriesFor('retail'));
  const loading = useAppSelector(selectCategoriesLoadingFor('retail'));
  const shouldFetch = useAppSelector(shouldFetchCategoriesFor('retail'));

  useEffect(() => {
    if (shouldFetch) {
      dispatch(fetchCategories('retail'));
    }
  }, [dispatch, shouldFetch]);

  return (
    <div className="mb-16">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Shop by Category</h2>
        <Link href="/retail/categories" className="text-[var(--gp-acc,#7A2E4A)] hover:text-[var(--gp-acc,#7A2E4A)] font-medium text-sm">
          See All →
        </Link>
      </div>
      <div className="relative group">
        <Swiper
          modules={[Autoplay, Navigation]}
          spaceBetween={16}
          slidesPerView={2}
          slidesPerGroup={1}
          loop={true}
          autoplay={{
            delay: 3000,
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
          }}
          navigation={{
            nextEl: '.category-retail-next',
            prevEl: '.category-retail-prev',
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
              slidesPerView: 6,
              spaceBetween: 16,
            },
          }}
          className="category-retail-swiper"
        >
          {loading ? (
            // Show skeleton loaders while loading
            Array.from({ length: 6 }).map((_, index) => (
              <SwiperSlide key={`skeleton-${index}`}>
                <div className="bg-white rounded-2xl shadow-sm overflow-hidden border-2 border-gray-100 animate-pulse">
                  <div className="w-full aspect-square bg-gray-200"></div>
                  <div className="p-4 text-center">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto"></div>
                  </div>
                </div>
              </SwiperSlide>
            ))
          ) : categories.length > 0 ? (
            categories.map((category) => (
              <SwiperSlide key={category.id}>
                <Link href={`/retail/products?category=${category.slug}`}>
                  <div className="bg-white rounded-2xl shadow-sm overflow-hidden hover:shadow-lg transition-all cursor-pointer border-2 border-gray-100 hover:border-[var(--gp-acc,#7A2E4A)]">
                    <div className="w-full aspect-square">
                      <CategoryTileImage
                        src={category.imageUrl}
                        alt={category.name}
                      />
                    </div>
                    <div className="p-4 text-center">
                      <h3 className="font-semibold text-gray-900">
                        <TranslatedText text={category.name} />
                      </h3>
                    </div>
                  </div>
                </Link>
              </SwiperSlide>
            ))
          ) : (
            // Show empty state or skeleton if no categories
            Array.from({ length: 6 }).map((_, index) => (
              <SwiperSlide key={`empty-${index}`}>
                <div className="bg-white rounded-2xl shadow-sm overflow-hidden border-2 border-gray-100 animate-pulse">
                  <div className="w-full aspect-square bg-gray-200"></div>
                  <div className="p-4 text-center">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto"></div>
                  </div>
                </div>
              </SwiperSlide>
            ))
          )}
        </Swiper>
        
        {/* Custom Navigation Buttons */}
        <button
          className="category-retail-prev absolute left-0 top-1/2 z-10 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 transition-all opacity-0 group-hover:opacity-100 border border-gray-200 cursor-pointer"
          style={{ transform: 'translateY(-50%) translateX(-50%)' }}
          aria-label="Previous category"
        >
          <svg className="w-5 h-5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <button
          className="category-retail-next absolute right-0 top-1/2 z-10 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 transition-all opacity-0 group-hover:opacity-100 border border-gray-200 cursor-pointer"
          style={{ transform: 'translateY(-50%) translateX(50%)' }}
          aria-label="Next category"
        >
          <svg className="w-5 h-5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}

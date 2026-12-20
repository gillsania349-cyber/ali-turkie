'use client';

import { useRef } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import RetailProductCard from './RetailProductCard';

import 'swiper/css';
import 'swiper/css/navigation';

interface RelatedProductsProps {
  products: Array<{
    id: string;
    name: string;
    slug: string;
    retail_price: number;
    sale_percentage?: number;
    rating?: number;
    review_count?: number;
    retail_brands: {
      display_name: string;
    } | null;
    retail_product_images: Array<{
      image_url: string;
      is_primary: boolean;
    }>;
  }>;
}

export default function RelatedProducts({ products }: RelatedProductsProps) {
  const swiperRef = useRef<SwiperType | null>(null);

  // Transform products for RetailProductCard
  const transformedProducts = products.map((product) => {
    const primaryImage = product.retail_product_images?.find((img) => img.is_primary);
    const imageUrl = primaryImage?.image_url || product.retail_product_images?.[0]?.image_url || '/placeholder-product.png';
    
    const salePrice = product.sale_percentage 
      ? product.retail_price * (1 - product.sale_percentage / 100)
      : null;

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      brand: product.retail_brands?.display_name || '',
      brandId: '', // Not needed for display
      price: `₺${(salePrice || product.retail_price).toFixed(2)}`,
      originalPrice: salePrice ? `₺${product.retail_price.toFixed(2)}` : undefined,
      image: imageUrl,
      rating: Number(product.rating) || 0,
      reviewCount: Number(product.review_count) || 0,
      stockQuantity: 0, // Not needed for related products display
      status: 'active',
    };
  });

  if (transformedProducts.length === 0) {
    return null;
  }

  return (
    <div className="relative group">
      <h2 className="text-2xl font-bold text-[#0F172A] mb-6">You might also like</h2>
      <div className="relative">
        <Swiper
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
          }}
          modules={[Navigation]}
          spaceBetween={16}
          slidesPerView={2}
          slidesPerGroup={1}
          loop={transformedProducts.length > 4}
          loopAdditionalSlides={2}
          breakpoints={{
            640: {
              slidesPerView: 2,
              spaceBetween: 16,
            },
            1024: {
              slidesPerView: 4,
              spaceBetween: 16,
            },
          }}
          className="related-products-swiper"
        >
          {transformedProducts.map((product) => (
            <SwiperSlide key={product.id}>
              <RetailProductCard {...product} />
            </SwiperSlide>
          ))}
        </Swiper>
        
        {/* Custom Navigation Buttons */}
        {transformedProducts.length > 4 && (
          <>
            <button
              onClick={() => swiperRef.current?.slidePrev()}
              className="absolute left-0 top-1/2 -translate-y-1/2 z-20 w-12 h-12 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer bg-white rounded-full shadow-lg"
              aria-label="Previous product"
            >
              <svg className="w-6 h-6 text-[#18181B]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              onClick={() => swiperRef.current?.slideNext()}
              className="absolute right-0 top-1/2 -translate-y-1/2 z-20 w-12 h-12 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer bg-white rounded-full shadow-lg"
              aria-label="Next product"
            >
              <svg className="w-6 h-6 text-[#18181B]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        )}
      </div>
    </div>
  );
}

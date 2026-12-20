'use client';

import { useState, useEffect } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation } from 'swiper/modules';
import Link from 'next/link';
import RetailProductCard from './RetailProductCard';
import { resolveNextImageSrc } from '@/lib/next-image-src';
import { normalizeWholesaleProductList } from '@/lib/wholesale/product-list';
import {
  getWholesaleProductImageUrl,
  getRetailProductImageUrl,
  isDemoWholesaleProductName,
} from '@/lib/wholesale/product-images';
import 'swiper/css';
import 'swiper/css/navigation';

export default function FeaturedProducts() {
  const [isHovered, setIsHovered] = useState(false);
  const [featuredProducts, setFeaturedProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const mapRetailProduct = (product: any) => {
      const imageUrl = resolveNextImageSrc(getRetailProductImageUrl(product));
      const retailPrice = product.retail_price || 0;
      const salePercentage = product.sale_percentage || 0;
      const finalPrice = salePercentage > 0 ? retailPrice * (1 - salePercentage / 100) : retailPrice;
      const originalPrice = salePercentage > 0 ? retailPrice : undefined;

      let statusBadge: { text: string; type: 'sale' | 'best-seller' | 'new' } | undefined;
      if (salePercentage > 0) {
        statusBadge = { text: `${salePercentage}% OFF`, type: 'sale' };
      } else if (product.status === 'active') {
        statusBadge = { text: 'AVAILABLE', type: 'best-seller' };
      }

      return {
        id: product.id,
        slug: product.slug,
        name: product.name,
        brand: product.retail_brands?.display_name || product.brand_name || 'Brand',
        brandId: product.retail_brand_id || product.wholesale_brand_id,
        price: `₺${finalPrice.toFixed(2)}`,
        originalPrice: originalPrice ? `₺${originalPrice.toFixed(2)}` : undefined,
        image: imageUrl,
        rating: product.rating || 4.5,
        reviewCount: product.review_count || 0,
        statusBadge,
        stockQuantity: product.stock_quantity || 0,
        status: product.status || 'active',
      };
    };

    const mapWholesaleAsRetailPreview = (product: any) => {
      const wsImage = getWholesaleProductImageUrl(product);
      const imageUrl = resolveNextImageSrc(wsImage);
      const price = product.wholesale_price || 0;
      return {
        id: product.id,
        slug: product.slug,
        name: product.name,
        brand: product.brand_name || product.wholesale_brands?.display_name || 'Brand',
        brandId: product.wholesale_brand_id || '',
        price: `₺${Number(price).toFixed(2)}`,
        originalPrice: undefined,
        image: imageUrl,
        rating: product.rating || 4.5,
        reviewCount: product.review_count || 0,
        statusBadge: { text: 'Toptan', type: 'best-seller' as const },
        stockQuantity: product.stock_quantity || 0,
        status: 'active',
        detailPathPrefix: '/wholesale/products',
      };
    };

    const fetchFeaturedProducts = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
        let transformed: any[] = [];

        const res = await fetch(`${apiUrl}/retail-products?limit=48&sortBy=newest`, {
          cache: 'no-store',
        });

        if (res.ok) {
          const data = await res.json();
          if (data.products && Array.isArray(data.products)) {
            // Paid / admin Featured placements float first.
            const sorted = [...data.products].sort(
              (a: any, b: any) =>
                Number(!!b.is_featured || b.isFeatured) - Number(!!a.is_featured || a.isFeatured),
            );
            transformed = sorted
              .filter((product: any) => !isDemoWholesaleProductName(product.name))
              .map(mapRetailProduct)
              .filter((product: any) => product.image !== '/placeholder-product.png');
          }
        }

        if (transformed.length === 0) {
          const wsRes = await fetch(
            `${apiUrl}/wholesale-products?category=footwear&limit=12`,
            { cache: 'no-store' },
          );
          if (wsRes.ok) {
            const wsData = await wsRes.json();
            const list = normalizeWholesaleProductList(wsData?.products ?? wsData);
            transformed = list
              .filter(
                (p: any) =>
                  !isDemoWholesaleProductName(p.name) && Boolean(getWholesaleProductImageUrl(p)),
              )
              .map(mapWholesaleAsRetailPreview)
              .filter((p) => p.image !== '/placeholder-product.png');
          }
        }

        setFeaturedProducts(transformed.slice(0, 12));
      } catch (error) {
        console.error('[FeaturedProducts] Error fetching featured products:', error);
        setFeaturedProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchFeaturedProducts();
  }, []);

  const displayProducts = featuredProducts;

  return (
    <div className="mb-16">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Featured Products</h2>
        <Link
          href="/retail/products"
          className="flex items-center gap-2 text-sm font-medium text-[var(--gp-acc,#7A2E4A)] hover:text-[var(--gp-acc,#7A2E4A)] transition-colors"
        >
          <span>View All</span>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </Link>
      </div>

      {/* Products Slider */}
      {loading ? (
        // Loading Skeleton
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              {/* Image Skeleton */}
              <div className="aspect-square bg-gray-200" />
              {/* Content Skeleton */}
              <div className="p-4 space-y-3">
                <div className="h-3 bg-gray-200 rounded w-1/3" />
                <div className="h-4 bg-gray-200 rounded w-3/4" />
                <div className="flex items-center gap-2">
                  <div className="h-3 bg-gray-200 rounded w-20" />
                  <div className="h-3 bg-gray-200 rounded w-12" />
                </div>
                <div className="h-5 bg-gray-200 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : displayProducts.length === 0 ? (
        // Empty State
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <svg 
            className="w-16 h-16 text-gray-400 mx-auto mb-4" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" 
            />
          </svg>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Featured Products Yet</h3>
          <p className="text-sm text-gray-600 mb-6">
            Check back soon for exciting retail products from our sellers!
          </p>
          <Link 
            href="/retail/products"
            className="inline-flex items-center px-4 py-2 bg-[#18181B] !text-white rounded-lg text-sm font-medium hover:bg-black transition-colors"
          >
            Browse All Products
          </Link>
        </div>
      ) : (
        <div 
          className="relative"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <Swiper
            modules={[Autoplay, Navigation]}
            spaceBetween={24}
            slidesPerView={1}
            slidesPerGroup={1}
            loop={displayProducts.length > 1}
            loopAdditionalSlides={2}
            autoplay={{
              delay: 3000,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            navigation={{
              nextEl: '.featured-products-next',
              prevEl: '.featured-products-prev',
            }}
            breakpoints={{
              640: {
                slidesPerView: 2,
                spaceBetween: 24,
              },
              1024: {
                slidesPerView: 3,
                spaceBetween: 24,
              },
              1280: {
                slidesPerView: 4,
                spaceBetween: 24,
              },
            }}
            className="featured-products-swiper"
          >
            {displayProducts.map((product) => (
              <SwiperSlide key={product.id}>
                <div className="h-full">
                  <RetailProductCard {...product} />
                </div>
              </SwiperSlide>
            ))}
            </Swiper>

          {/* Navigation Buttons */}
          {!loading && displayProducts.length > 4 && (
            <>
              <button 
                className="featured-products-prev absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 transition-all border border-gray-200 cursor-pointer"
                style={{ 
                  opacity: isHovered ? 1 : 0,
                  transition: 'opacity 0.3s ease-in-out'
                }}
              >
                <svg className="w-5 h-5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button 
                className="featured-products-next absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 transition-all border border-gray-200 cursor-pointer"
                style={{ 
                  opacity: isHovered ? 1 : 0,
                  transition: 'opacity 0.3s ease-in-out'
                }}
              >
                <svg className="w-5 h-5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

'use client';

import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation } from 'swiper/modules';
import ProductCard, { ProductCardProps } from '@/components/ProductCard';
import Link from 'next/link';
import 'swiper/css';
import 'swiper/css/navigation';

export default function ExploreMoreProducts() {
  const products: ProductCardProps[] = [
    {
      id: 1,
      name: 'Premium Cotton T-Shirt',
      brand: 'Fashion Store',
      price: '₺450',
      originalPrice: '₺600',
      image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 4.5,
      reviewCount: 128,
      statusBadge: { text: 'SALE', type: 'sale' },
    },
    {
      id: 2,
      name: 'Luxury Home Textiles',
      brand: 'Home Brand',
      price: '₺299',
      image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 4.8,
      reviewCount: 89,
      statusBadge: { text: 'NEW', type: 'new' },
    },
    {
      id: 3,
      name: 'Designer Accessories',
      brand: 'Accessories Co',
      price: '₺199',
      originalPrice: '₺250',
      image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 4.2,
      reviewCount: 234,
      statusBadge: { text: 'SALE', type: 'sale' },
    },
    {
      id: 4,
      name: 'Beauty Essentials',
      brand: 'Beauty Pro',
      price: '₺89',
      image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 4.6,
      reviewCount: 567,
    },
    {
      id: 5,
      name: 'Organic Products',
      brand: 'Organic Life',
      price: '₺125',
      image: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 4.9,
      reviewCount: 345,
      statusBadge: { text: 'BEST SELLER', type: 'best-seller' },
    },
    {
      id: 6,
      name: 'Fashion Accessories',
      brand: 'Fashion Hub',
      price: '₺350',
      originalPrice: '₺450',
      image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 4.3,
      reviewCount: 198,
      statusBadge: { text: 'SALE', type: 'sale' },
    },
    {
      id: 7,
      name: 'Modern Furniture',
      brand: 'Furniture Plus',
      price: '₺1,299',
      image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 4.7,
      reviewCount: 92,
      statusBadge: { text: 'NEW', type: 'new' },
    },
    {
      id: 8,
      name: 'Sportswear Collection',
      brand: 'Sport Brand',
      price: '₺199',
      originalPrice: '₺299',
      image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 4.4,
      reviewCount: 267,
      statusBadge: { text: 'SALE', type: 'sale' },
    },
  ];

  return (
    <div className="bg-[#FAFAFA] py-8 md:py-12">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl md:text-3xl font-bold text-[#0F172A]">
            Explore More Products
          </h2>
          <Link
            href="/wholesale/products"
            className="flex items-center gap-2 text-sm font-medium text-[#18181B] hover:text-[#0F172A] transition-colors"
          >
            <span>See All</span>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>

        {/* Products Slider */}
        <div className="relative group">
          <Swiper
            modules={[Navigation]}
            spaceBetween={16}
            slidesPerView={2}
            slidesPerGroup={1}
            loop={true}
            loopAdditionalSlides={2}
            navigation={{
              nextEl: '.explore-products-next',
              prevEl: '.explore-products-prev',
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
            className="explore-products-swiper"
          >
            {products.map((product) => (
              <SwiperSlide key={product.id}>
                <ProductCard {...product} />
              </SwiperSlide>
            ))}
          </Swiper>

          {/* Navigation Buttons - Show on Hover */}
          <button className="explore-products-prev absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-[#FAFAFA] transition-all opacity-0 group-hover:opacity-100 border border-gray-200 cursor-pointer">
            <svg className="w-5 h-5 text-[#0F172A]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button className="explore-products-next absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-[#FAFAFA] transition-all opacity-0 group-hover:opacity-100 border border-gray-200 cursor-pointer">
            <svg className="w-5 h-5 text-[#0F172A]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}


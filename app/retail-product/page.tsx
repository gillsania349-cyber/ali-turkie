'use client';

import { useState, useRef } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Thumbs } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import ProductCard from '@/components/ProductCard';
import FeaturedProducts from '@/components/retail/FeaturedProducts';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/thumbs';

export default function RetailProductDetail() {
  const [selectedVariant, setSelectedVariant] = useState('size-m');
  const [selectedColor, setSelectedColor] = useState('taupe');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description');
  const [thumbsSwiper, setThumbsSwiper] = useState<any>(null);
  const mainSwiperRef = useRef<SwiperType | null>(null);

  const productImages = [
    'https://images.unsplash.com/photo-1445205170230-053b83016050?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
  ];

  const colors = [
    { id: 'taupe', name: 'Taupe', value: '#D4A574' },
    { id: 'yellow', name: 'Yellow', value: '#FCD34D' },
  ];

  const variants = [
    { id: 'size-s', label: 'S', available: true },
    { id: 'size-m', label: 'M', available: true },
    { id: 'size-l', label: 'L', available: true },
    { id: 'size-xl', label: 'XL', available: true },
  ];

  const reviews = [
    {
      id: 1,
      name: 'Aaron',
      rating: 5,
      date: '10/07/2025',
      grade: 5,
      quality: 5,
      comment: 'Unleash your fashion creativity. Amazing quality and perfect fit. Highly recommend this product to everyone looking for style and comfort.',
      verified: true,
    },
    {
      id: 2,
      name: 'Sarah Johnson',
      rating: 5,
      date: '2 days ago',
      comment: 'Amazing quality! The fabric is so soft and comfortable. Fits perfectly and looks exactly like the photos.',
      verified: true,
    },
    {
      id: 3,
      name: 'Michael Chen',
      rating: 4,
      date: '1 week ago',
      comment: 'Great product, fast shipping. The color is slightly different from the photo but still looks good.',
      verified: true,
    },
  ];

  const relatedProducts = [
    {
      id: 1,
      name: 'Core & James Diamond Wedding Band',
      brand: 'Core & James',
      price: '₺99.00',
      image: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 5.0,
      reviewCount: 43,
    },
    {
      id: 2,
      name: 'Crystal jewels Virgin Mary Pendant',
      brand: 'Crystal Jewels',
      price: '₺49.00',
      image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 4.8,
      reviewCount: 19,
    },
    {
      id: 3,
      name: 'Macy\'s Gold Diamond Bracelet',
      brand: 'Macy\'s',
      price: '₺55.00',
      image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 4.6,
      reviewCount: 208,
    },
    {
      id: 4,
      name: 'Radiant Rose Gold Filled Necklace',
      brand: 'Radiant',
      price: '₺55.25',
      originalPrice: '₺65.00',
      image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 5.0,
      reviewCount: 28,
    },
    {
      id: 5,
      name: 'Silver Chain Necklace with Pendant',
      brand: 'Silver Luxe',
      price: '₺75.00',
      image: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 4.7,
      reviewCount: 92,
    },
    {
      id: 6,
      name: 'Classic Gold Watch',
      brand: 'Timepiece Co.',
      price: '₺299.00',
      image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 4.9,
      reviewCount: 156,
    },
    {
      id: 7,
      name: 'Pearl Drop Earrings',
      brand: 'Elegance',
      price: '₺89.00',
      image: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 4.8,
      reviewCount: 67,
    },
    {
      id: 8,
      name: 'Diamond Tennis Bracelet',
      brand: 'Sparkle',
      price: '₺199.00',
      image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 5.0,
      reviewCount: 134,
    },
    {
      id: 9,
      name: 'Rose Gold Ring Set',
      brand: 'Radiant',
      price: '₺125.00',
      image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 4.6,
      reviewCount: 88,
    },
    {
      id: 10,
      name: 'Sterling Silver Cufflinks',
      brand: 'Classic Style',
      price: '₺65.00',
      image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
      rating: 4.7,
      reviewCount: 45,
    },
  ];

  const averageRating = 4.7;
  const totalReviews = 127;

  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white border-b border-gray-100">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex-shrink-0">
              <h1 className="text-xl font-semibold text-[#0F172A]">Gedikpascha</h1>
            </div>
            <div className="flex items-center gap-4">
              <button className="p-2 rounded-xl hover:bg-[#FAFAFA] transition-colors">
                <div className="w-8 h-8 rounded-full bg-[#18181B] flex items-center justify-center">
                  <span className="text-white text-sm font-medium">U</span>
                </div>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Breadcrumbs */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-2">
          <p className="text-sm text-[#64748B]">
            Home<span className="mx-1.5">›</span><span className="text-[#0F172A]">Premium Cotton T-Shirt</span>
          </p>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-8 lg:gap-10">
          {/* Image Gallery - Sticky */}
          <div className="lg:sticky lg:top-24 self-start space-y-3 group max-w-lg mx-auto lg:mx-0">
            {/* Main Image Swiper */}
            <div className="relative">
              <Swiper
                onSwiper={(swiper) => {
                  mainSwiperRef.current = swiper;
                }}
                modules={[Navigation, Thumbs]}
                spaceBetween={10}
                thumbs={{ swiper: thumbsSwiper }}
                className="main-swiper overflow-hidden"
              >
                {productImages.map((image, index) => (
                  <SwiperSlide key={index}>
                    <div className="aspect-square bg-gray-100">
                      <img
                        src={image}
                        alt={`Product image ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </SwiperSlide>
                ))}
              </Swiper>
              
              {/* Custom Navigation Buttons */}
              <button
                onClick={() => mainSwiperRef.current?.slidePrev()}
                className="absolute left-2 sm:left-4 md:left-6 top-1/2 -translate-y-1/2 z-20 w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer"
                aria-label="Previous image"
              >
                <svg className="w-6 h-6 sm:w-10 sm:h-10 md:w-12 md:h-12 text-white drop-shadow-lg" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                onClick={() => mainSwiperRef.current?.slideNext()}
                className="absolute right-2 sm:right-4 md:right-6 top-1/2 -translate-y-1/2 z-20 w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer"
                aria-label="Next image"
              >
                <svg className="w-6 h-6 sm:w-10 sm:h-10 md:w-12 md:h-12 text-white drop-shadow-lg" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>

            {/* Thumbnail Swiper */}
            <div>
              <Swiper
                onSwiper={setThumbsSwiper}
                modules={[Thumbs]}
                spaceBetween={8}
                slidesPerView={4}
                freeMode={true}
                watchSlidesProgress={true}
                className="thumbnail-swiper"
              >
                {productImages.map((image, index) => (
                  <SwiperSlide key={index}>
                    <div className="aspect-square bg-gray-100 overflow-hidden cursor-pointer border-2 border-transparent hover:border-[#18181B] transition-colors">
                      <img
                        src={image}
                        alt={`Thumbnail ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>
          </div>

          {/* Product Info Panel */}
          <div className="space-y-6">
            {/* Title */}
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] mb-4">
                Premium Cotton T-Shirt
              </h1>
              <div className="flex items-center gap-2 mb-4">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <svg
                      key={i}
                      className="w-5 h-5 text-yellow-400 fill-yellow-400"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                  ))}
                </div>
              </div>
            </div>

            {/* Product Information */}
            <div className="space-y-2 text-sm text-[#64748B]">
              <p><span className="font-medium text-[#0F172A]">Brand:</span> Fashion Store</p>
              <p><span className="font-medium text-[#0F172A]">Reference:</span> FSH_1234</p>
              <p><span className="font-medium text-[#0F172A]">Condition:</span> New</p>
            </div>

            {/* Description */}
            <div>
              <p className="text-sm text-[#64748B] leading-relaxed">
                High-quality organic cotton blend t-shirt. Soft, comfortable, and perfect for everyday wear. 
                Available in multiple sizes and colors. Made with sustainable materials and ethical manufacturing practices.
              </p>
            </div>

            {/* Price */}
            <div>
              <p className="text-4xl font-bold text-[#0F172A]">₺450</p>
            </div>

            {/* Color Selector */}
            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-3">
                Color: <span className="font-normal text-[#64748B] capitalize">{selectedColor}</span>
              </label>
              <div className="flex items-center gap-3">
                {colors.map((color) => (
                  <button
                    key={color.id}
                    onClick={() => setSelectedColor(color.id)}
                    className={`w-10 h-10 rounded-full border-2 transition-all ${
                      selectedColor === color.id
                        ? 'border-[#18181B] scale-110'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                    style={{ backgroundColor: color.value }}
                    aria-label={color.name}
                  />
                ))}
              </div>
            </div>

            {/* Size Selector */}
            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-3">
                Size: <span className="font-normal text-[#64748B]">{variants.find(v => v.id === selectedVariant)?.label}</span>
              </label>
              <div className="flex items-center gap-3">
                {variants.map((variant) => (
                  <button
                    key={variant.id}
                    onClick={() => setSelectedVariant(variant.id)}
                    className={`w-12 h-12 rounded-lg border-2 transition-all font-medium text-sm ${
                      selectedVariant === variant.id
                        ? 'border-[#18181B] bg-[#18181B] text-white'
                        : 'border-gray-200 bg-white text-[#0F172A] hover:border-gray-300'
                    }`}
                  >
                    {variant.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Delivery Info */}
            <div>
              <p className="text-sm text-[#64748B]">Delivered within 2-3 days</p>
            </div>

            {/* Quantity + Add to Cart */}
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-10 h-10 rounded-lg border border-gray-200 bg-white text-[#0F172A] font-medium hover:bg-[#FAFAFA] transition-colors"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    min={1}
                    className="w-16 h-10 px-2 rounded-lg border border-gray-200 bg-white text-[#0F172A] font-medium text-center focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                  />
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-10 h-10 rounded-lg border border-gray-200 bg-white text-[#0F172A] font-medium hover:bg-[#FAFAFA] transition-colors"
                  >
                    +
                  </button>
                </div>
                <button className="flex-1 h-11 bg-[#18181B] text-white rounded-xl font-medium hover:bg-[#0F172A] transition-colors">
                  ADD TO CART
                </button>
              </div>

              {/* Additional Actions */}
              <div className="flex items-center gap-4">
                <button className="flex items-center gap-2 text-sm font-medium text-[#0F172A] hover:text-[#64748B] transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  ADD TO COMPARE
                </button>
                <button className="flex items-center gap-2 text-sm font-medium text-[#0F172A] hover:text-[#64748B] transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  ADD TO WISHLIST
                </button>
              </div>
            </div>


            {/* Policy/Reassurance */}
            <div className="p-6 bg-[#FAFAFA] rounded-xl border border-gray-200">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-[#18181B] mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-[#0F172A] mb-1">Security policy</p>
                    <p className="text-xs text-[#64748B]">Secure payment and data protection</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-[#18181B] mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-[#0F172A] mb-1">Delivery policy</p>
                    <p className="text-xs text-[#64748B]">Fast and reliable shipping options</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-[#18181B] mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-[#0F172A] mb-1">Return policy</p>
                    <p className="text-xs text-[#64748B]">Easy returns within 30 days</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Methods */}
            <div>
              <p className="text-xs text-[#64748B] mb-2">Guarantee safe checkout</p>
              <div className="flex items-center gap-2 flex-wrap">
                {['Visa', 'MasterCard', 'PayPal', 'Amex'].map((method) => (
                  <div key={method} className="px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs font-medium text-[#64748B]">
                    {method}
                  </div>
                ))}
              </div>
            </div>

            {/* Seller Profile Card */}
            <div className="p-6 bg-white rounded-xl border border-gray-200">
              <div className="flex items-start gap-4 mb-4">
                <div className="w-16 h-16 rounded-xl bg-[#FAFAFA] flex items-center justify-center overflow-hidden flex-shrink-0">
                  <img
                    src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80"
                    alt="Seller"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-[#0F172A] mb-1">Fashion Store</h3>
                  <p className="text-sm text-[#64748B] mb-2">Istanbul, Turkey</p>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="text-[#64748B]">⭐ 4.8</span>
                    <span className="text-[#64748B]">12.5K followers</span>
                  </div>
                </div>
              </div>
              <button className="w-full h-10 border border-gray-200 rounded-xl font-medium text-[#0F172A] hover:bg-[#FAFAFA] transition-colors">
                View Seller Profile
              </button>
            </div>
          </div>
        </div>

        {/* Product Information Tabs */}
        <div className="mt-12">
          <div className="border-b border-gray-200">
            <div className="flex items-center gap-8">
              {[
                { id: 'description', label: 'Description' },
                { id: 'details', label: 'Product Details' },
                { id: 'shipping', label: 'Shipping' },
                { id: 'size-chart', label: 'Size Chart' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`pb-4 px-2 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-[#18181B] text-[#0F172A]'
                      : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 p-6 bg-white rounded-xl border border-gray-200">
            {activeTab === 'description' && (
              <div className="space-y-4">
                <p className="text-sm text-[#64748B] leading-relaxed">
                  Our Premium Cotton T-Shirt is crafted from the finest organic cotton blend, ensuring 
                  exceptional comfort and durability. This versatile piece is perfect for everyday wear, 
                  offering a perfect balance of style and functionality.
                </p>
                <ul className="space-y-2 text-sm text-[#64748B]">
                  <li className="flex items-start gap-2">
                    <span className="text-[#18181B] mt-1">•</span>
                    <span>100% organic cotton blend</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#18181B] mt-1">•</span>
                    <span>Machine washable</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#18181B] mt-1">•</span>
                    <span>Available in multiple sizes and colors</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#18181B] mt-1">•</span>
                    <span>Sustainable and ethically produced</span>
                  </li>
                </ul>
              </div>
            )}
            {activeTab === 'details' && (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-[#64748B]">Material</span>
                  <span className="text-[#0F172A] font-medium">100% Organic Cotton</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-[#64748B]">Care Instructions</span>
                  <span className="text-[#0F172A] font-medium">Machine Wash Cold</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-[#64748B]">Origin</span>
                  <span className="text-[#0F172A] font-medium">Turkey</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[#64748B]">SKU</span>
                  <span className="text-[#0F172A] font-medium">FSH-1234-{selectedColor.toUpperCase()}-{selectedVariant.split('-')[1].toUpperCase()}</span>
                </div>
              </div>
            )}
            {activeTab === 'shipping' && (
              <div className="space-y-4 text-sm text-[#64748B]">
                <p>We offer fast and reliable shipping options:</p>
                <ul className="space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="text-[#18181B] mt-1">•</span>
                    <span>Standard Shipping: 2-3 business days (₺25)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#18181B] mt-1">•</span>
                    <span>Express Shipping: 1-2 business days (₺50)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#18181B] mt-1">•</span>
                    <span>Free shipping on orders over ₺500</span>
                  </li>
                </ul>
              </div>
            )}
            {activeTab === 'size-chart' && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-medium text-[#0F172A]">Size</th>
                      <th className="text-left py-3 px-4 font-medium text-[#0F172A]">Chest (cm)</th>
                      <th className="text-left py-3 px-4 font-medium text-[#0F172A]">Length (cm)</th>
                      <th className="text-left py-3 px-4 font-medium text-[#0F172A]">Sleeve (cm)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { size: 'S', chest: '92', length: '68', sleeve: '20' },
                      { size: 'M', chest: '96', length: '70', sleeve: '21' },
                      { size: 'L', chest: '100', length: '72', sleeve: '22' },
                      { size: 'XL', chest: '104', length: '74', sleeve: '23' },
                    ].map((row) => (
                      <tr key={row.size} className="border-b border-gray-100">
                        <td className="py-3 px-4 font-medium text-[#0F172A]">{row.size}</td>
                        <td className="py-3 px-4 text-[#64748B]">{row.chest}</td>
                        <td className="py-3 px-4 text-[#64748B]">{row.length}</td>
                        <td className="py-3 px-4 text-[#64748B]">{row.sleeve}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Related Products */}
        <div className="mt-12 relative group">
          <h2 className="text-2xl font-bold text-[#0F172A] mb-6">You might also like</h2>
          <div className="relative -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8">
            <Swiper
              modules={[Navigation]}
              spaceBetween={16}
              slidesPerView={2}
              slidesPerGroup={1}
              loop={true}
              loopAdditionalSlides={2}
              navigation={{
                nextEl: '.related-products-swiper-button-next',
                prevEl: '.related-products-swiper-button-prev',
              }}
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
              {relatedProducts.map((product) => (
                <SwiperSlide key={product.id}>
                  <ProductCard
                    id={product.id}
                    name={product.name}
                    brand={product.brand}
                    price={product.price}
                    image={product.image}
                    rating={product.rating}
                    reviewCount={product.reviewCount}
                  />
                </SwiperSlide>
              ))}
            </Swiper>
            
            {/* Custom Navigation Buttons */}
            <button
              className="related-products-swiper-button-prev absolute left-4 sm:left-6 lg:left-8 top-1/2 -translate-y-1/2 z-20 w-12 h-12 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer bg-white rounded-full shadow-lg"
              aria-label="Previous product"
            >
              <svg className="w-6 h-6 text-[#18181B]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              className="related-products-swiper-button-next absolute right-4 sm:right-6 lg:right-8 top-1/2 -translate-y-1/2 z-20 w-12 h-12 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer bg-white rounded-full shadow-lg"
              aria-label="Next product"
            >
              <svg className="w-6 h-6 text-[#18181B]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>

        {/* Reviews Section */}
        <div className="mt-12">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-[#0F172A]">Reviews</h2>
          </div>

          <div className="space-y-6">
            {reviews.map((review) => (
              <div key={review.id} className="p-6 bg-white rounded-xl border border-gray-200">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#FAFAFA] flex items-center justify-center">
                      <span className="text-sm font-medium text-[#18181B]">
                        {review.name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-[#0F172A]">{review.name}</p>
                        {review.verified && (
                          <span className="px-2 py-0.5 bg-[#16A34A]/10 text-[#16A34A] rounded text-xs font-medium">
                            Verified Purchase
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#64748B]">{review.date}</p>
                    </div>
                  </div>
                </div>
                {review.grade && review.quality && (
                  <div className="flex items-center gap-6 mb-3">
                    <div>
                      <p className="text-xs text-[#64748B] mb-1">Grade</p>
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <svg
                            key={i}
                            className={`w-4 h-4 ${
                              i < review.grade! ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
                            }`}
                            fill="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                          </svg>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-[#64748B] mb-1">Quality</p>
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <svg
                            key={i}
                            className={`w-4 h-4 ${
                              i < review.quality! ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
                            }`}
                            fill="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                          </svg>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-1 mb-3">
                  {[...Array(5)].map((_, i) => (
                    <svg
                      key={i}
                      className={`w-4 h-4 ${
                        i < review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
                      }`}
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                  ))}
                </div>
                <p className="text-sm text-[#0F172A] leading-relaxed">{review.comment}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Featured Products Section */}
        <div className="mt-16">
          <FeaturedProducts />
        </div>
      </div>
    </div>
  );
}

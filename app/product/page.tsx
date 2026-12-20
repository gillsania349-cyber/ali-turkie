'use client';

import { useState, useRef } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Thumbs } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/thumbs';

export default function ProductDetail() {
  const [selectedVariant, setSelectedVariant] = useState('size-s');
  const [selectedPack, setSelectedPack] = useState('pack-12');
  const [quantity, setQuantity] = useState(12);
  const [thumbsSwiper, setThumbsSwiper] = useState<any>(null);
  const mainSwiperRef = useRef<SwiperType | null>(null);

  const productImages = [
    'https://images.unsplash.com/photo-1445205170230-053b83016050?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
  ];

  const variants = [
    { id: 'size-s', label: 'Small', available: true },
    { id: 'size-m', label: 'Medium', available: true },
    { id: 'size-l', label: 'Large', available: true },
    { id: 'size-xl', label: 'X-Large', available: false },
  ];

  const packs = [
    { id: 'pack-12', label: '12 pieces', price: '₺1,200', unitPrice: '₺100/piece' },
    { id: 'pack-24', label: '24 pieces', price: '₺2,160', unitPrice: '₺90/piece', popular: true },
    { id: 'pack-48', label: '48 pieces', price: '₺4,080', unitPrice: '₺85/piece', best: true },
  ];

  const selectedPackData = packs.find(p => p.id === selectedPack);

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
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

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Image Gallery */}
          <div className="space-y-4 group">
            {/* Main Image Swiper */}
            <div className="relative">
              <Swiper
                onSwiper={(swiper) => {
                  mainSwiperRef.current = swiper;
                }}
                modules={[Navigation, Thumbs]}
                spaceBetween={10}
                thumbs={{ swiper: thumbsSwiper }}
                className="main-swiper rounded-xl overflow-hidden"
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
                    <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden cursor-pointer border-2 border-transparent hover:border-[#18181B] transition-colors">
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
            {/* Seller Badge */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#FAFAFA] flex items-center justify-center overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&q=80"
                  alt="Seller"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <p className="text-sm text-[#64748B]">Sold by</p>
                <p className="text-sm font-medium text-[#0F172A]">Premium Textiles Co.</p>
              </div>
            </div>

            {/* Product Title */}
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] mb-2">
                Premium Cotton T-Shirt
              </h1>
              <p className="text-lg text-[#64748B]">
                High-quality organic cotton blend, perfect for wholesale
              </p>
            </div>

            {/* MOQ Badge */}
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-[#FAFAFA] border border-gray-200 rounded-lg text-sm font-medium text-[#0F172A]">
                MOQ: 12 pieces
              </span>
              <span className="text-sm text-[#64748B]">Minimum order quantity</span>
            </div>

            {/* Pack Selector */}
            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-3">
                Select Pack Size
              </label>
              <div className="grid grid-cols-3 gap-3">
                {packs.map((pack) => (
                  <button
                    key={pack.id}
                    onClick={() => setSelectedPack(pack.id)}
                    className={`p-4 rounded-xl border-2 transition-all text-left ${
                      selectedPack === pack.id
                        ? 'border-[#18181B] bg-white shadow-sm'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    {pack.popular && (
                      <span className="text-xs font-medium text-[#16A34A] mb-1 block">Popular</span>
                    )}
                    {pack.best && (
                      <span className="text-xs font-medium text-[#18181B] mb-1 block">Best Value</span>
                    )}
                    <p className="text-sm font-medium text-[#0F172A] mb-1">{pack.label}</p>
                    <p className="text-lg font-bold text-[#0F172A]">{pack.price}</p>
                    <p className="text-xs text-[#64748B]">{pack.unitPrice}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Variant Grid */}
            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-3">
                Size
              </label>
              <div className="grid grid-cols-4 gap-3">
                {variants.map((variant) => (
                  <button
                    key={variant.id}
                    onClick={() => variant.available && setSelectedVariant(variant.id)}
                    disabled={!variant.available}
                    className={`p-3 rounded-xl border-2 transition-all font-medium text-sm ${
                      selectedVariant === variant.id
                        ? 'border-[#18181B] bg-[#18181B] text-white'
                        : variant.available
                        ? 'border-gray-200 bg-white text-[#0F172A] hover:border-gray-300'
                        : 'border-gray-100 bg-gray-50 text-[#A3A3A3] cursor-not-allowed'
                    }`}
                  >
                    {variant.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity Input */}
            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-3">
                Quantity
              </label>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setQuantity(Math.max(12, quantity - 12))}
                  className="w-12 h-11 rounded-xl border border-gray-200 bg-white text-[#0F172A] font-medium hover:bg-[#FAFAFA] transition-colors"
                >
                  −
                </button>
                <input
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(12, parseInt(e.target.value) || 12))}
                  min={12}
                  step={12}
                  className="flex-1 h-11 px-4 rounded-xl border border-gray-200 bg-white text-[#0F172A] font-medium text-center focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                />
                <button
                  onClick={() => setQuantity(quantity + 12)}
                  className="w-12 h-11 rounded-xl border border-gray-200 bg-white text-[#0F172A] font-medium hover:bg-[#FAFAFA] transition-colors"
                >
                  +
                </button>
              </div>
              <p className="text-xs text-[#64748B] mt-2">
                Quantity must be in multiples of 12 (pack size)
              </p>
            </div>

            {/* Price Summary */}
            <div className="p-6 bg-white rounded-xl border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-[#64748B]">Unit Price</span>
                <span className="text-lg font-semibold text-[#0F172A]">
                  {selectedPackData?.unitPrice}
                </span>
              </div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-[#64748B]">Quantity</span>
                <span className="text-base font-medium text-[#0F172A]">{quantity} pieces</span>
              </div>
              <div className="pt-4 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <span className="text-base font-semibold text-[#0F172A]">Total</span>
                  <span className="text-2xl font-bold text-[#0F172A]">
                    ₺{((parseInt(selectedPackData?.price.replace(/[^\d]/g, '') || '0') / parseInt(selectedPackData?.label.split(' ')[0] || '1')) * quantity).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Primary CTA */}
            <button className="w-full h-11 bg-[#18181B] text-white rounded-xl font-medium hover:bg-[#0F172A] transition-colors">
              Add to Cart
            </button>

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
                  <h3 className="font-semibold text-[#0F172A] mb-1">Premium Textiles Co.</h3>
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
      </div>
    </div>
  );
}


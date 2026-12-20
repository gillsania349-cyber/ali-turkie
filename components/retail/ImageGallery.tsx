'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { Swiper, SwiperSlide } from 'swiper/react';
import { EffectFade, Navigation } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';

import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/effect-fade';

interface ImageGalleryProps {
  images: Array<{
    id: string;
    url: string;
    isPrimary: boolean;
  }>;
  productName: string;
  /**
   * Photo indices per colour. The arrows stay inside the colour of the photo on screen,
   * so a shopper who picked the grey shoe sees its other angles, not the next colour.
   */
  colourGroups?: number[][];
}

export default function ImageGallery({ images, productName, colourGroups = [] }: ImageGalleryProps) {
  const mainSwiperRef = useRef<SwiperType | null>(null);
  const touchX = useRef<number | null>(null);

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  // Three thumbnails and a "+N" box until the shopper asks for the rest.
  const [showAllThumbs, setShowAllThumbs] = useState(false);

  const productImages = images.length > 0 
    ? images.map(img => img.url)
    : ['/placeholder-product.png'];

  // The image set changes when a shopper picks a colour that links its own
  // photos. Swiper keeps its old active index, which would leave the shopper
  // on slide 3 of a 1-slide gallery (blank), so snap back to the first slide.
  const imagesKey = productImages.join('|');

  // Reset during render rather than in an effect: this is state derived from a
  // prop change, and doing it in an effect renders the stale slide first and
  // then immediately re-renders. React's documented pattern for this is to
  // adjust the state while rendering.
  const [renderedImagesKey, setRenderedImagesKey] = useState(imagesKey);
  if (renderedImagesKey !== imagesKey) {
    setRenderedImagesKey(imagesKey);
    setActiveSlideIndex(0);
    setShowAllThumbs(false);
  }

  // Swiper is an external system, so driving it back to the first slide is
  // exactly what an effect is for.
  useEffect(() => {
    const swiper = mainSwiperRef.current;
    if (swiper && !swiper.destroyed) {
      swiper.slideTo(0, 400);
      swiper.update();
    }
  }, [imagesKey]);

  // The photos the arrows move through: the colour group of the photo on screen.
  // Photos not linked to any colour move through all the unlinked ones.
  const stepSet = (() => {
    const total = productImages.length;
    const groups = colourGroups.map((g) => g.filter((i) => i < total)).filter((g) => g.length > 0);
    const own = groups.find((g) => g.includes(activeSlideIndex));
    if (own) return own;
    const linked = new Set(groups.flat());
    const rest = Array.from({ length: total }, (_, i) => i).filter((i) => !linked.has(i));
    return rest.length ? rest : Array.from({ length: total }, (_, i) => i);
  })();
  const step = (dir: 1 | -1) => {
    const pos = stepSet.indexOf(activeSlideIndex);
    const next = stepSet[(Math.max(0, pos) + dir + stepSet.length) % stepSet.length];
    mainSwiperRef.current?.slideTo(next);
  };

  return (
    <div className="gpd-gal self-start">
      {/* Main Image Swiper */}
      {/* No hover zoom: it made the arrows look like they zoomed instead of changing the photo. */}
      <div
        className="gpd-main"
        onTouchStart={(e) => {
          touchX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          // Swipes go through the same colour-aware step as the arrows.
          const start = touchX.current;
          touchX.current = null;
          const end = e.changedTouches[0]?.clientX;
          if (start == null || end == null || Math.abs(end - start) < 40) return;
          step(end < start ? 1 : -1);
        }}
      >
        <Swiper
          onSwiper={(swiper) => {
            mainSwiperRef.current = swiper;
          }}
          onSlideChange={(swiper) => setActiveSlideIndex(swiper.activeIndex)}
          modules={[Navigation, EffectFade]}
          effect="fade"
          fadeEffect={{ crossFade: true }}
          speed={400}
          spaceBetween={10}
          // Swiper's own drag would walk into the next colour; swipes are handled above.
          allowTouchMove={false}
          className="main-swiper h-full"
        >
          {productImages.map((image, index) => (
            <SwiperSlide key={index}>
              <div className="h-full bg-gray-100 relative overflow-hidden">
                <Image
                  src={image}
                  alt={`${productName} - Image ${index + 1}`}
                  fill
                  className="object-cover"
                  priority={index === 0}
                  sizes="(max-width: 860px) 100vw, 600px"
                />
              </div>
            </SwiperSlide>
          ))}
        </Swiper>

        {stepSet.length > 1 ? (
          <span className="gpd-cnt">
            {Math.max(0, stepSet.indexOf(activeSlideIndex)) + 1} / {stepSet.length}
          </span>
        ) : null}
        {/* Custom Navigation Buttons */}
        {stepSet.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 text-[#0F172A] shadow-md ring-1 ring-black/5 transition hover:bg-white hover:scale-105 cursor-pointer"
              aria-label="Previous image"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 text-[#0F172A] shadow-md ring-1 ring-black/5 transition hover:bg-white hover:scale-105 cursor-pointer"
              aria-label="Next image"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        )}
      </div>

      {/* Thumbnails */}
      {productImages.length > 1 && (
        <div className="gpd-th">
          {(showAllThumbs || productImages.length <= 4 ? productImages : productImages.slice(0, 3)).map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => mainSwiperRef.current?.slideTo(index)}
              aria-label={`Show image ${index + 1}`}
              className={index === activeSlideIndex ? 'on' : undefined}
            >
              <Image
                src={image}
                alt={`${productName} thumbnail ${index + 1}`}
                fill
                className="object-cover"
                sizes="160px"
                priority={index < 4}
              />
            </button>
          ))}
          {!showAllThumbs && productImages.length > 4 ? (
            <button
              type="button"
              onClick={() => {
                setShowAllThumbs(true);
                mainSwiperRef.current?.slideTo(3);
              }}
              aria-label={`Show ${productImages.length - 3} more images`}
              className={activeSlideIndex >= 3 ? 'on' : undefined}
            >
              <Image src={productImages[3]} alt="" fill className="object-cover" sizes="160px" />
              <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-lg font-bold text-white">
                +{productImages.length - 3}
              </span>
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}

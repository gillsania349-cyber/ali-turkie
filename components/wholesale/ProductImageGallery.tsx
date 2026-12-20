'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

interface ProductImageGalleryProps {
  images: string[];
  activeImageIndex?: number;
  onActiveIndexChange?: (index: number) => void;
  /** When true, show an Out of Stock badge on the main image */
  outOfStock?: boolean;
  /** Optional per-thumbnail OOS (same length as images) */
  imageOutOfStock?: boolean[];
}

export default function ProductImageGallery({
  images,
  activeImageIndex,
  onActiveIndexChange,
  outOfStock = false,
  imageOutOfStock,
}: ProductImageGalleryProps) {
  const [activeImage, setActiveImage] = useState<number>(activeImageIndex ?? 0);

  const [isZooming, setIsZooming] = useState(false);
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 });
  const imageContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeImageIndex !== undefined) {
      setActiveImage(activeImageIndex);
    }
  }, [activeImageIndex]);

  const handleThumbnailClick = (index: number) => {
    setActiveImage(index);
    onActiveIndexChange?.(index);
  };

  const handleMouseEnter = useCallback(() => {
    setIsZooming(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setIsZooming(false);
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageContainerRef.current) return;
    const rect = imageContainerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPosition({ x, y });
  }, []);

  const mainOos = outOfStock || Boolean(imageOutOfStock?.[activeImage]);

  return (
    <div className="lg:sticky lg:top-24 self-start space-y-3 group w-full max-w-[100vw] lg:max-w-lg mx-auto lg:mx-0 relative z-20">
      <div
        ref={imageContainerRef}
        className="relative cursor-crosshair"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onMouseMove={handleMouseMove}
      >
        <div className="relative aspect-square overflow-hidden bg-white">
          <img
            src={images[activeImage] || images[0]}
            alt={`Product image ${activeImage + 1}`}
            className={`h-full w-full object-contain ${mainOos ? 'opacity-70' : ''}`}
          />
          {mainOos ? (
            <div className="absolute inset-0 flex items-center justify-center bg-black/35">
              <span className="rounded-full bg-white px-4 py-2 text-sm font-bold uppercase tracking-wide text-[#0F172A] shadow-lg">
                Out of stock
              </span>
            </div>
          ) : null}
        </div>

        {isZooming && !mainOos ? (
          <div
            className="pointer-events-none absolute z-30 hidden lg:block"
            style={{
              width: '120px',
              height: '120px',
              left: `calc(${zoomPosition.x}% - 60px)`,
              top: `calc(${zoomPosition.y}% - 60px)`,
              border: '2px solid rgba(0, 0, 0, 0.3)',
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              borderRadius: '4px',
            }}
          />
        ) : null}
      </div>

      {isZooming && !mainOos ? (
        <div className="pointer-events-none absolute left-[calc(100%+16px)] top-0 z-50 hidden h-[500px] w-[500px] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl lg:block">
          <div
            className="h-full w-full"
            style={{
              backgroundImage: `url(${images[activeImage] || images[0]})`,
              backgroundSize: '250%',
              backgroundPosition: `${zoomPosition.x}% ${zoomPosition.y}%`,
              backgroundRepeat: 'no-repeat',
            }}
          />
        </div>
      ) : null}

      <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
        {images.map((image, index) => {
          const thumbOos = Boolean(imageOutOfStock?.[index]);
          return (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => handleThumbnailClick(index)}
              className={`relative aspect-square overflow-hidden border-2 bg-white transition-colors ${
                activeImage === index
                  ? 'border-[#18181B]'
                  : 'border-transparent hover:border-[#18181B]'
              }`}
            >
              <img
                src={image}
                alt={`Thumbnail ${index + 1}`}
                className={`h-full w-full object-contain ${thumbOos ? 'opacity-60' : ''}`}
              />
              {thumbOos ? (
                <span className="absolute inset-x-0 bottom-0 bg-black/70 py-0.5 text-center text-[9px] font-semibold uppercase tracking-wide text-white">
                  OOS
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

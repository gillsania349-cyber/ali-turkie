'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useMemo, useState } from 'react';
import { resolveNextImageSrc } from '@/lib/next-image-src';
import { TranslatedText } from '@/components/i18n/TranslatedText';

interface RetailProductCardProps {
  id: string;
  slug: string;
  name: string;
  brand: string;
  brandId: string;
  price: string;
  originalPrice?: string;
  image: string;
  rating: number;
  reviewCount: number;
  statusBadge?: {
    text: string;
    type: 'sale' | 'best-seller' | 'new';
  };
  stockQuantity: number;
  status: string;
  detailPathPrefix?: string;
}

export default function RetailProductCard({
  id,
  slug,
  name,
  brand,
  brandId,
  price,
  originalPrice,
  image,
  rating,
  reviewCount,
  statusBadge,
  stockQuantity,
  status,
  detailPathPrefix = '/retail/products',
}: RetailProductCardProps) {
  const [imageError, setImageError] = useState(false);

  const displaySrc = useMemo(() => {
    if (imageError) return '/placeholder-product.png';
    return resolveNextImageSrc(image);
  }, [image, imageError]);

  const badgeColors = {
    sale: 'bg-red-500',
    'best-seller': 'bg-[#18181B]',
    new: 'bg-green-500',
  };

  const href = slug ? `${detailPathPrefix}/${slug}` : '/retail/products';

  return (
    <Link href={href} className="group">
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow duration-300">
        {/* Image Container */}
        <div className="relative aspect-square overflow-hidden bg-gray-100">
          {statusBadge && (
            <div className={`absolute top-2 left-2 z-10 px-2 py-1 ${badgeColors[statusBadge.type]} text-white text-xs font-semibold rounded`}>
              {statusBadge.text}
            </div>
          )}
          
          <Image
            src={displaySrc}
            alt={name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            onError={() => setImageError(true)}
            sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
          />
        </div>

        {/* Content */}
        <div className="p-3 md:p-4">
          {/* Brand */}
          <p className="text-xs text-gray-500 mb-1 truncate">{brand}</p>

          {/* Product Name */}
          <h3 className="text-sm md:text-base font-semibold text-gray-900 mb-2 line-clamp-2 group-hover:text-[var(--gp-acc,#7A2E4A)] transition-colors">
            <TranslatedText text={name} />
          </h3>

          {/* Rating */}
          <div className="flex items-center gap-1 mb-2">
            <div className="flex items-center">
              {[...Array(5)].map((_, i) => (
                <svg
                  key={i}
                  className={`w-3 h-3 md:w-4 md:h-4 ${
                    i < Math.floor(rating) ? 'text-yellow-400' : 'text-gray-300'
                  }`}
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
            <span className="text-xs text-gray-600">({reviewCount})</span>
          </div>

          {/* Price */}
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg md:text-xl font-bold text-[var(--gp-acc,#7A2E4A)]">{price}</span>
            {originalPrice && (
              <span className="text-sm text-gray-400 line-through">{originalPrice}</span>
            )}
          </div>

          {/* Stock Status */}
          {stockQuantity <= 5 && stockQuantity > 0 ? (
            <p className="text-xs text-orange-600 font-medium">Only {stockQuantity} left!</p>
          ) : stockQuantity === 0 ? (
            <p className="text-xs text-red-600 font-medium">Out of stock</p>
          ) : (
            <p className="text-xs text-green-600 font-medium">In stock</p>
          )}
        </div>
      </div>
    </Link>
  );
}

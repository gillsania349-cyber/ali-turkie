'use client';

import { useEffect, useState } from 'react';

/**
 * Fallback used when a category has no image, or its image cannot be loaded.
 *
 * A dead URL is the common case here: category images were seeded into
 * Supabase Storage, and storage does not travel with a database dump — after
 * the project migration those rows point at a bucket that no longer exists.
 * A CSS background-image cannot report that failure, so those tiles rendered
 * blank. An <img> can, which is why this component exists.
 */
const PLACEHOLDER = '/placeholder-product.png';

interface CategoryTileImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

export default function CategoryTileImage({
  src,
  alt,
  className = '',
}: CategoryTileImageProps) {
  const initial = src && src.trim() ? src : PLACEHOLDER;
  const [resolved, setResolved] = useState(initial);

  // A different category can reuse this slot as a carousel loops.
  useEffect(() => {
    setResolved(src && src.trim() ? src : PLACEHOLDER);
  }, [src]);

  return (
    // Plain <img>: these are remote, third-party and frequently dead URLs, and
    // next/image would turn a failed fetch into an optimizer error instead of
    // letting us fall back.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolved}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (resolved !== PLACEHOLDER) setResolved(PLACEHOLDER);
      }}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}

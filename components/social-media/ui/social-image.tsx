import type { ImgHTMLAttributes } from 'react';
import { cn } from './utils';

const SOCIAL_IMAGE_FALLBACK_SRC =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='640' viewBox='0 0 640 640'%3E%3Crect width='640' height='640' fill='%23f4f4ef'/%3E%3Cpath d='M208 432l104-120 80 88 40-48 72 80H208z' fill='%23d9d6cc'/%3E%3Ccircle cx='252' cy='252' r='44' fill='%23d9d6cc'/%3E%3C/svg%3E";

export interface SocialImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  fallbackSrc?: string;
}

export function SocialImage({
  src,
  alt = '',
  className,
  fallbackSrc = SOCIAL_IMAGE_FALLBACK_SRC,
  loading = 'lazy',
  decoding = 'async',
  ...props
}: SocialImageProps) {
  const normalizedSrc = typeof src === 'string' ? src.trim() : '';
  const resolvedSrc = normalizedSrc || fallbackSrc;

  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={loading}
      decoding={decoding}
      className={cn(className)}
      {...props}
    />
  );
}

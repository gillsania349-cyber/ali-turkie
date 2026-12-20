'use client';

import { useState, useEffect } from 'react';
import { motion } from 'motion/react';

interface ProgressiveImageProps {
  src: string;
  alt: string;
  className?: string;
  aspectRatio?: string;
  fit?: 'cover' | 'contain';
  imageClassName?: string;
  withBackground?: boolean;
  onLoad?: () => void;
}

export function ProgressiveImage({
  src,
  alt,
  className = '',
  aspectRatio = 'square',
  fit = 'cover',
  imageClassName,
  withBackground = true,
  onLoad,
}: ProgressiveImageProps) {
  const [imgSrc, setImgSrc] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const img = new Image();
    img.src = src;
    
    img.onload = () => {
      setImgSrc(src);
      setIsLoading(false);
      onLoad?.();
    };

    return () => {
      img.onload = null;
    };
  }, [src, onLoad]);

  return (
    <div className={`relative ${className} ${withBackground ? 'bg-gray-100' : ''}`}>
      {isLoading && (
        <motion.div
          className="absolute inset-0 bg-gray-200"
          animate={{
            opacity: [0.5, 0.8, 0.5],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      )}
      {imgSrc && (
        <motion.img
          src={imgSrc}
          alt={alt}
          className={imageClassName ?? 'w-full h-full object-cover'}
          style={{ objectFit: fit }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        />
      )}
    </div>
  );
}




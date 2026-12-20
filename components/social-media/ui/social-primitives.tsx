'use client';

import * as React from 'react';
import { cn } from './utils';
import { SocialImage } from './social-image';

export function SocialCard({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return <div className={cn('social-card', className)} {...props} />;
}

export function SocialPanel({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return <div className={cn('social-panel', className)} {...props} />;
}

export function SocialChip({
  className,
  ...props
}: React.ComponentProps<'span'>) {
  return <span className={cn('social-chip social-type-micro', className)} {...props} />;
}

export function SocialBadge({
  className,
  ...props
}: React.ComponentProps<'span'>) {
  return <span className={cn('social-badge social-type-badge', className)} {...props} />;
}

interface SocialTabButtonProps extends React.ComponentProps<'button'> {
  active?: boolean;
}

export function SocialTabButton({
  className,
  active = false,
  ...props
}: SocialTabButtonProps) {
  return (
    <button
      className={cn('social-tab', active && 'social-tab-active', className)}
      {...props}
    />
  );
}

export const SocialInput = React.forwardRef<
  HTMLInputElement,
  React.ComponentProps<'input'>
>(function SocialInput({ className, ...props }, ref) {
  return <input ref={ref} className={cn('social-input', className)} {...props} />;
});

export const SocialSelect = React.forwardRef<
  HTMLSelectElement,
  React.ComponentProps<'select'>
>(function SocialSelect({ className, ...props }, ref) {
  return <select ref={ref} className={cn('social-select', className)} {...props} />;
});

export const SocialTextarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<'textarea'>
>(function SocialTextarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn('social-textarea', className)} {...props} />;
});

interface SocialProductThumbProps {
  src?: string | null;
  alt?: string;
  className?: string;
  imageClassName?: string;
  emptyLabel?: string;
}

export function SocialProductThumb({
  src,
  alt = 'Product image',
  className,
  imageClassName,
  emptyLabel = 'No image',
}: SocialProductThumbProps) {
  const safeSrc = typeof src === 'string' ? src.trim() : '';
  return (
    <div className={cn('social-product-thumb', className)}>
      {safeSrc ? (
        <SocialImage src={safeSrc} alt={alt} className={cn('h-full w-full object-cover', imageClassName)} />
      ) : (
        <div className="social-product-thumb-empty">{emptyLabel}</div>
      )}
    </div>
  );
}

interface SocialPriceMetaProps {
  price: string;
  meta?: string | null;
  className?: string;
}

export function SocialPriceMeta({ price, meta, className }: SocialPriceMetaProps) {
  return (
    <div className={cn('social-price-meta', className)}>
      <span className="social-price-meta-value">{price}</span>
      {meta ? <span className="social-price-meta-secondary">{meta}</span> : null}
    </div>
  );
}

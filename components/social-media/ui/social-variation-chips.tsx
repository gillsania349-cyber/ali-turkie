import type { SocialProduct } from '@/lib/social-media/types';

type VariationFields = Pick<
  SocialProduct,
  'size' | 'sizeName' | 'color' | 'colorName' | 'colorValue'
>;

/**
 * Renders the variation the shopper chose (size / colour) for a cart or order
 * line. Shows nothing when the product has no variations, so it is safe to
 * drop into any line item.
 */
export function SocialVariationChips({
  item,
  className = '',
}: {
  item: VariationFields;
  className?: string;
}) {
  const hasSize = Boolean(item.size);
  const hasColor = Boolean(item.color || item.colorValue);
  if (!hasSize && !hasColor) return null;

  return (
    <div
      className={`flex flex-wrap items-center gap-x-3 gap-y-1 social-type-micro text-[var(--social-muted)] ${className}`}
    >
      {hasSize ? (
        <span>
          {item.sizeName ?? 'Size'}:{' '}
          <span className="text-[var(--social-text)]">{item.size}</span>
        </span>
      ) : null}

      {hasColor ? (
        <span className="inline-flex items-center gap-1.5">
          {item.colorName ?? 'Color'}:
          {item.colorValue ? (
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 shrink-0 rounded-full border border-[var(--social-border-strong)]"
              style={{ backgroundColor: item.colorValue }}
            />
          ) : null}
          <span className="text-[var(--social-text)]">
            {item.color ?? item.colorValue}
          </span>
        </span>
      ) : null}
    </div>
  );
}

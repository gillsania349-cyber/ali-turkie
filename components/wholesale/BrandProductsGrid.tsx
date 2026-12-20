'use client';

import { useMemo } from 'react';
import ProductCard from '@/components/ProductCard';
import { transformWholesaleProductForCard } from '@/lib/wholesale/product-card-mapper';

/**
 * Product grid on a supplier's store page.
 *
 * The brand-products endpoint returns the same raw wholesale rows as the
 * catalog (snake_case: `images[].image_url`, `wholesale_price`, …), so the
 * cards go through the catalog's mapper — reading camelCase fields here left
 * every image empty and every price at ₺0.
 */
interface BrandProductsGridProps {
  // Raw API rows; the mapper reads whichever fields are present.
  products: ReadonlyArray<{ id: string }>;
}

export default function BrandProductsGrid({ products }: BrandProductsGridProps) {
  const cards = useMemo(() => products.map((product) => transformWholesaleProductForCard(product)), [products]);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
      {cards.map((card) => (
        <ProductCard key={card.id} {...card} />
      ))}
    </div>
  );
}

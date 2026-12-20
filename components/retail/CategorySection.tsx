'use client';

import Link from 'next/link';
import Image from 'next/image';
import RetailProductCard from './RetailProductCard';

interface Category {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string;
}

interface Product {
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
}

interface CategorySectionProps {
  category: Category;
  products: Product[];
}

export default function CategorySection({ category, products }: CategorySectionProps) {
  // Show only 8 products (2 rows of 4)
  const displayProducts = products.slice(0, 8);

  return (
    <section className="w-full">
      {/* Category Header */}
      <div className="flex items-center justify-between mb-6">
        <Link
          href={`/retail/products?category=${category.slug}`}
          className="text-xl md:text-2xl font-bold text-[#0F172A] hover:text-[var(--gp-acc,#7A2E4A)] transition-colors"
        >
          {category.name}
        </Link>
        <Link
          href={`/retail/products?category=${category.slug}`}
          className="text-sm md:text-base font-medium text-[var(--gp-acc,#7A2E4A)] hover:text-[var(--gp-acc,#7A2E4A)] transition-colors"
        >
          View All →
        </Link>
      </div>

      {/* Products Grid - 2 rows (4 columns on desktop, 2 on mobile) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {displayProducts.map((product) => (
          <RetailProductCard key={product.id} {...product} />
        ))}
      </div>
    </section>
  );
}


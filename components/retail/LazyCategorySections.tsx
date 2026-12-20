'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import CategorySection from './CategorySection';
import { resolveNextImageSrc } from '@/lib/next-image-src';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const CATEGORIES_PER_BATCH = 3;

interface Category {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string;
  subcategories?: Array<{ id: string; name: string; slug: string }>;
}

interface TransformedProduct {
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
  statusBadge?: { text: string; type: 'sale' | 'best-seller' | 'new' };
  stockQuantity: number;
  status: string;
}

function transformRetailProduct(product: any): TransformedProduct {
  const images = product.retail_product_images || product.images || [];
  const primaryImage = images.find((img: any) => img.is_primary) || images[0] || null;
  const imageUrl = resolveNextImageSrc(primaryImage?.image_url);

  const retailPrice = product.retail_price || 0;
  const salePercentage = product.sale_percentage || 0;
  const finalPrice = salePercentage > 0 ? retailPrice * (1 - salePercentage / 100) : retailPrice;
  const originalPrice = salePercentage > 0 ? retailPrice : undefined;

  let statusBadge: any | undefined;
  if (salePercentage > 0) {
    statusBadge = { text: `${salePercentage}% OFF`, type: 'sale' };
  } else if (product.status === 'active') {
    statusBadge = { text: 'AVAILABLE', type: 'best-seller' };
  }

  const brandDisplayName = product.retail_brands?.display_name || product.brand_display_name || 'Retail Brand';

  return {
    id: product.id,
    slug: product.slug,
    name: product.name || 'Unnamed Product',
    brand: brandDisplayName,
    brandId: product.retail_brand_id,
    price: `₺${finalPrice.toFixed(2)}`,
    originalPrice: originalPrice ? `₺${originalPrice.toFixed(2)}` : undefined,
    image: imageUrl,
    rating: product.rating || 0,
    reviewCount: product.review_count || 0,
    statusBadge,
    stockQuantity: product.stock_quantity || 0,
    status: product.status,
  };
}

function CategorySkeleton() {
  return (
    <section className="w-full animate-pulse">
      <div className="flex items-center justify-between mb-6">
        <div className="h-7 w-48 bg-gray-200 rounded" />
        <div className="h-5 w-20 bg-gray-200 rounded" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="rounded-xl bg-gray-100 overflow-hidden">
            <div className="w-full h-48 bg-gray-200" />
            <div className="p-3 space-y-2">
              <div className="h-4 bg-gray-200 rounded w-3/4" />
              <div className="h-3 bg-gray-200 rounded w-1/2" />
              <div className="h-4 bg-gray-200 rounded w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

interface LazyCategorySectionsProps {
  categories: Category[];
}

export default function LazyCategorySections({ categories }: LazyCategorySectionsProps) {
  // Track how many categories we've started fetching (not just visible)
  const fetchedUpTo = useRef(0);
  const [categoryProducts, setCategoryProducts] = useState<Record<string, TransformedProduct[]>>({});
  const [loadingBatch, setLoadingBatch] = useState(false);
  const loadingRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Fetch products for a batch of categories in parallel
  const fetchBatch = useCallback(async (cats: Category[]) => {
    const results = await Promise.all(
      cats.map(async (cat) => {
        try {
          const queryParams = new URLSearchParams({
            page: '1',
            limit: '8',
            status: 'active',
            category: cat.slug,
          });
          const res = await fetch(`${API_BASE_URL}/retail-products?${queryParams.toString()}`);
          if (res.ok) {
            const data = await res.json();
            if (data?.products) {
              return { slug: cat.slug, products: data.products.map(transformRetailProduct) };
            }
          }
        } catch (err) {
          console.error(`Error fetching products for ${cat.slug}:`, err);
        }
        return { slug: cat.slug, products: [] };
      })
    );

    const newMap: Record<string, TransformedProduct[]> = {};
    results.forEach((r) => {
      newMap[r.slug] = r.products;
    });
    return newMap;
  }, []);

  const loadNextBatch = useCallback(async () => {
    if (loadingRef.current || fetchedUpTo.current >= categories.length) return;
    loadingRef.current = true;
    setLoadingBatch(true);

    const start = fetchedUpTo.current;
    const nextCats = categories.slice(start, start + CATEGORIES_PER_BATCH);
    if (nextCats.length === 0) {
      loadingRef.current = false;
      setLoadingBatch(false);
      return;
    }

    fetchedUpTo.current = start + nextCats.length;

    const newProducts = await fetchBatch(nextCats);
    // Always merge, never replace
    setCategoryProducts((prev) => ({ ...prev, ...newProducts }));
    loadingRef.current = false;
    setLoadingBatch(false);
  }, [categories, fetchBatch]);

  // Load initial batch on mount
  useEffect(() => {
    if (categories.length === 0) return;
    loadNextBatch();
  }, [categories.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loadingRef.current && fetchedUpTo.current < categories.length) {
          loadNextBatch();
        }
      },
      { rootMargin: '400px' }
    );

    const el = sentinelRef.current;
    if (el) observer.observe(el);

    return () => {
      if (el) observer.unobserve(el);
    };
  }, [categories.length, loadNextBatch]);

  // Only show categories whose products have been fetched
  const loadedSlugs = new Set(Object.keys(categoryProducts));
  const visibleCategories = categories.filter((c) => loadedSlugs.has(c.slug));
  const hasMore = fetchedUpTo.current < categories.length;
  const isLoading = loadingBatch;

  return (
    <>
      <div className="space-y-12">
        {visibleCategories.map((category) => {
          const products = categoryProducts[category.slug];
          if (!products || products.length === 0) return null;

          return (
            <CategorySection
              key={category.id}
              category={category}
              products={products}
            />
          );
        })}
      </div>

      {/* Sentinel for infinite scroll + loading skeletons */}
      {(hasMore || isLoading) && (
        <div ref={sentinelRef} className="mt-12">
          {isLoading && (
            <div className="space-y-12">
              {Array.from({ length: CATEGORIES_PER_BATCH }).map((_, i) => (
                <CategorySkeleton key={`skeleton-${i}`} />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}

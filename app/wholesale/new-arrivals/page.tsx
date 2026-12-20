import { Suspense } from 'react';
import WholesaleProductsClient from '@/components/wholesale/WholesaleProductsClient';

export const dynamic = 'force-dynamic';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

async function loadCategories() {
  try {
    const res = await fetch(`${API_BASE_URL}/wholesale-products/categories`, { cache: 'no-store' });
    if (res.ok) return await res.json();
  } catch {
    /* ignore */
  }
  return [];
}

export default async function WholesaleNewArrivalsPage() {
  const categories = await loadCategories();
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[var(--ws-acc)]" />
        </div>
      }
    >
      <WholesaleProductsClient categories={categories} forcedFilter="new-arrivals" />
    </Suspense>
  );
}

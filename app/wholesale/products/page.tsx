import { Suspense } from 'react';
import WholesaleProductsClient from '@/components/wholesale/WholesaleProductsClient';

export const dynamic = 'force-dynamic';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default async function WholesaleProductsPage() {
  // Fetch categories server-side (unchanged - categories are fetched once per page load)
  let categories: Array<{ id: string; name: string; slug: string }> = [];
  try {
    const categoriesResponse = await fetch(`${API_BASE_URL}/wholesale-products/categories`, {
      cache: 'no-store',
    });
    if (categoriesResponse.ok) {
      categories = await categoriesResponse.json();
    }
  } catch (error) {
    console.error('Error fetching categories:', error);
  }

  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#18181B]" />
      </div>
    }>
      <WholesaleProductsClient categories={categories} />
    </Suspense>
  );
}

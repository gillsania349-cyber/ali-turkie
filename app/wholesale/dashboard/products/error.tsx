'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function ProductsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Products dashboard error:', error);
  }, [error]);

  return (
    <div className="min-h-[400px] flex flex-col items-center justify-center p-8">
      <h2 className="text-xl font-semibold text-[#0F172A] mb-2">Something went wrong</h2>
      <p className="text-[#64748B] mb-4 text-center max-w-md">
        An error occurred while loading this page. This can sometimes happen when changing browser language or when adding many product variations. Try refreshing or going back.
      </p>
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="px-4 py-2 bg-[#18181B] text-white rounded-lg hover:bg-[#0F172A] transition-colors"
        >
          Try again
        </button>
        <Link
          href="/wholesale/dashboard/products"
          className="px-4 py-2 border border-gray-200 text-[#0F172A] rounded-lg hover:bg-gray-50 transition-colors"
        >
          Back to products
        </Link>
      </div>
    </div>
  );
}

'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import RetailProductCard from './RetailProductCard';

interface RetailProductGridProps {
  products: any[];
  currentPage: number;
  totalPages: number;
  totalProducts: number;
}

export default function RetailProductGrid({ 
  products, 
  currentPage, 
  totalPages,
  totalProducts 
}: RetailProductGridProps) {
  const searchParams = useSearchParams();

  const buildPaginationUrl = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', page.toString());
    // Preserve category parameter if present
    return `/retail/products?${params.toString()}`;
  };

  if (products.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
        <svg 
          className="w-16 h-16 text-gray-400 mx-auto mb-4" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth={2} 
            d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" 
          />
        </svg>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No products found</h3>
        <p className="text-sm text-gray-600 mb-6">
          Try adjusting your filters or search criteria
        </p>
        <Link 
          href="/retail/products?status=active&page=1"
          className="inline-flex items-center px-4 py-2 bg-[#18181B] !text-white rounded-lg text-sm font-medium hover:bg-black transition-colors"
        >
          Clear Filters
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Results Count */}
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-gray-600">
          Showing <span className="font-medium">{((currentPage - 1) * 24) + 1}</span> - 
          <span className="font-medium"> {Math.min(currentPage * 24, totalProducts)}</span> of 
          <span className="font-medium"> {totalProducts}</span> products
        </p>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
        {products.map((product) => (
          <RetailProductCard key={product.id} {...product} />
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-8 flex justify-center items-center gap-2">
          {/* Previous Button */}
          {currentPage > 1 ? (
            <Link
              href={buildPaginationUrl(currentPage - 1)}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Previous
            </Link>
          ) : (
            <button
              disabled
              className="px-4 py-2 text-sm font-medium text-gray-400 bg-gray-100 border border-gray-200 rounded-lg cursor-not-allowed"
            >
              Previous
            </button>
          )}

          {/* Page Numbers */}
          <div className="flex gap-2">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (currentPage <= 3) {
                pageNum = i + 1;
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = currentPage - 2 + i;
              }

              return (
                <Link
                  key={pageNum}
                  href={buildPaginationUrl(pageNum)}
                  className={`w-10 h-10 flex items-center justify-center text-sm font-medium rounded-lg ${
                    currentPage === pageNum
                      ? 'bg-[#18181B] !text-white'
                      : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {pageNum}
                </Link>
              );
            })}
          </div>

          {/* Next Button */}
          {currentPage < totalPages ? (
            <Link
              href={buildPaginationUrl(currentPage + 1)}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Next
            </Link>
          ) : (
            <button
              disabled
              className="px-4 py-2 text-sm font-medium text-gray-400 bg-gray-100 border border-gray-200 rounded-lg cursor-not-allowed"
            >
              Next
            </button>
          )}
        </div>
      )}
    </div>
  );
}

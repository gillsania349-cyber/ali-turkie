'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

interface BrandProductSearchProps {
  brandId: string;
  brandName: string;
}

export default function BrandProductSearch({ brandId, brandName }: BrandProductSearchProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const isInternalUpdate = useRef(false);
  const previousUrlSearch = useRef(searchParams.get('search') || '');

  // Update search query when URL params change externally (e.g., browser back/forward, tab change)
  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    
    // Only update if URL changed externally (not from our own navigation)
    if (urlSearch !== previousUrlSearch.current && !isInternalUpdate.current) {
      setSearchQuery(urlSearch);
      previousUrlSearch.current = urlSearch;
    }
    
    // Reset the flag after checking
    if (isInternalUpdate.current) {
      isInternalUpdate.current = false;
    }
  }, [searchParams]);

  // Debounced search - filter products as user types
  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    // Skip if search query matches URL (to avoid loops)
    if (searchQuery === urlSearch) {
      return;
    }

    const debounceTimer = setTimeout(() => {
      const currentFilter = searchParams.get('filter') || 'all';
      const params = new URLSearchParams();
      
      if (searchQuery.trim()) {
        params.set('search', searchQuery.trim());
      }
      
      if (currentFilter !== 'all') {
        params.set('filter', currentFilter);
      }
      
      isInternalUpdate.current = true;
      previousUrlSearch.current = searchQuery.trim();
      router.push(`/retail/brands/${brandName}?${params.toString()}`, { scroll: false });
    }, 500); // 500ms debounce

    return () => clearTimeout(debounceTimer);
  }, [searchQuery, searchParams, router, brandName]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Search is already handled by useEffect, but we keep this for form submission
  };

  return (
    <div className="relative w-full max-w-2xl mx-auto mb-6">
      <form onSubmit={handleSearch} className="relative">
        <input
          type="text"
          placeholder={`Search products from ${brandName}...`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full px-6 py-4 pr-14 rounded-full border-2 border-gray-200 focus:border-[var(--gp-acc,#7A2E4A)] focus:outline-none text-lg shadow-lg hover:shadow-xl transition-shadow bg-white"
        />
        <button 
          type="submit"
          className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-gradient-to-r from-[#18181B] to-[#18181B] flex items-center justify-center hover:shadow-lg transition-shadow"
        >
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </button>
      </form>
    </div>
  );
}


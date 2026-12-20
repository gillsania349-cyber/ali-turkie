'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import CustomDropdown from '@/components/CustomDropdown';
import { COMMON_COLORS, CLOTHING_SIZES } from '@/config/categoryFilters';

interface WholesaleBrandProductSearchWithFiltersProps {
  brandId: string;
  brandName: string;
  currentSortBy?: string;
  currentFilter?: string;
  currentPriceRange?: string;
  currentMinOrder?: string;
  currentColors?: string;
  currentSizes?: string;
}

const sortOptions = [
  { value: '', label: 'Sort' },
  { value: 'newest', label: 'Newest' },
  { value: 'popular', label: 'Popular' },
  { value: 'price_asc', label: 'Low to High' },
  { value: 'price_desc', label: 'High to Low' },
];

const filterOptions = [
  { value: 'all', label: 'All' },
  { value: 'sale', label: 'Sale' },
  { value: 'best-products', label: 'Best' },
  { value: 'recent', label: 'Recent' },
];

const priceOptions = [
  { value: 'all', label: 'Price' },
  { value: '0-100', label: '₺0-100' },
  { value: '100-300', label: '₺100-300' },
  { value: '300-500', label: '₺300-500' },
  { value: '500-1000', label: '₺500-1K' },
  { value: '1000-', label: '₺1K+' },
];

const minOrderOptions = [
  { value: 'all', label: 'MOQ' },
  { value: '1', label: 'MOQ: 1' },
  { value: '6', label: 'MOQ: 6' },
  { value: '12', label: 'MOQ: 12' },
  { value: '24', label: 'MOQ: 24+' },
];

const colorOptions = [
  { value: '', label: 'Color' },
  ...COMMON_COLORS.map((c) => ({ value: c, label: c })),
];

const sizeOptions = [
  { value: '', label: 'Size' },
  ...CLOTHING_SIZES.map((s) => ({ value: s, label: s })),
];

export default function WholesaleBrandProductSearchWithFilters({
  brandId,
  brandName,
  currentSortBy = '',
  currentFilter = 'all',
  currentPriceRange = 'all',
  currentMinOrder = 'all',
  currentColors = '',
  currentSizes = '',
}: WholesaleBrandProductSearchWithFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const isInternalUpdate = useRef(false);
  const previousUrlSearch = useRef(searchParams.get('search') || '');
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    if (urlSearch !== previousUrlSearch.current && !isInternalUpdate.current) {
      setSearchQuery(urlSearch);
      previousUrlSearch.current = urlSearch;
    }
    if (isInternalUpdate.current) {
      isInternalUpdate.current = false;
    }
  }, [searchParams]);

  const buildParams = useCallback(
    (updates?: Partial<{
      search: string;
      filter: string;
      sortBy: string;
      priceRange: string;
      minOrder: string;
      colors: string;
      sizes: string;
    }>) => {
      const params = new URLSearchParams();
      const search = updates?.search ?? searchQuery;
      const filter = updates?.filter ?? currentFilter;
      const sortBy = updates?.sortBy ?? currentSortBy;
      const priceRange = updates?.priceRange ?? currentPriceRange;
      const minOrder = updates?.minOrder ?? currentMinOrder;
      const colors = updates?.colors ?? currentColors;
      const sizes = updates?.sizes ?? currentSizes;

      if (search.trim()) params.set('search', search.trim());
      if (filter !== 'all') params.set('filter', filter);
      if (sortBy) params.set('sortBy', sortBy);
      if (priceRange !== 'all') params.set('priceRange', priceRange);
      if (minOrder !== 'all') params.set('minOrder', minOrder);
      if (colors) params.set('colors', colors);
      if (sizes) params.set('sizes', sizes);
      params.delete('page');
      return params;
    },
    [
      searchQuery,
      currentFilter,
      currentSortBy,
      currentPriceRange,
      currentMinOrder,
      currentColors,
      currentSizes,
    ]
  );

  const navigate = useCallback(
    (params: URLSearchParams) => {
      isInternalUpdate.current = true;
      previousUrlSearch.current = params.get('search') || '';
      router.push(`/wholesale/brands/${brandName}?${params.toString()}`, { scroll: false });
    },
    [router, brandName]
  );

  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    if (searchQuery === urlSearch) return;
    const debounceTimer = setTimeout(() => {
      const p = buildParams({ search: searchQuery });
      navigate(p);
    }, 500);
    return () => clearTimeout(debounceTimer);
  }, [searchQuery, buildParams, navigate]);

  const handleSortChange = (value: string) => {
    navigate(buildParams({ sortBy: value }));
  };
  const handleFilterChange = (value: string) => {
    navigate(buildParams({ filter: value }));
  };
  const handlePriceChange = (value: string) => {
    navigate(buildParams({ priceRange: value }));
  };
  const handleMinOrderChange = (value: string) => {
    navigate(buildParams({ minOrder: value }));
  };
  const handleColorChange = (value: string) => {
    navigate(buildParams({ colors: value }));
  };
  const handleSizeChange = (value: string) => {
    navigate(buildParams({ sizes: value }));
  };

  const hasActiveFilters =
    currentFilter !== 'all' ||
    currentSortBy ||
    currentPriceRange !== 'all' ||
    currentMinOrder !== 'all' ||
    currentColors ||
    currentSizes;

  const handleClearFilters = () => {
    setSearchQuery('');
    isInternalUpdate.current = true;
    previousUrlSearch.current = '';
    router.push(`/wholesale/brands/${brandName}`, { scroll: false });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(buildParams());
  };

  return (
    <div className="w-full mb-6 space-y-3">
      <form onSubmit={handleSearchSubmit} className="w-full">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full">
          <div className="relative flex-1 min-w-0 w-full sm:min-w-[140px]">
            <input
              type="text"
              placeholder={`Search ${brandName}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-3 sm:py-3.5 pr-12 rounded-lg border-2 border-gray-300 focus:border-[#18181B] focus:outline-none text-sm sm:text-base shadow-sm hover:shadow-md transition-shadow bg-white text-[#0F172A]"
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#18181B] hover:bg-[#0F172A] flex items-center justify-center transition-all flex-shrink-0"
            >
              <svg className="w-4 h-4 sm:w-5 sm:h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            <div className="w-[90px] sm:w-[95px] min-w-[90px]">
              <CustomDropdown options={filterOptions} value={currentFilter} onChange={handleFilterChange} placeholder="Filter" />
            </div>
            <div className="w-[100px] sm:w-[110px] min-w-[100px]">
              <CustomDropdown options={sortOptions} value={currentSortBy} onChange={handleSortChange} placeholder="Sort" />
            </div>
            <div className="w-[90px] sm:w-[95px] min-w-[90px]">
              <CustomDropdown options={priceOptions} value={currentPriceRange} onChange={handlePriceChange} placeholder="Price" />
            </div>
            <div className="w-[85px] sm:w-[90px] min-w-[85px]">
              <CustomDropdown options={minOrderOptions} value={currentMinOrder} onChange={handleMinOrderChange} placeholder="MOQ" />
            </div>
            <button
              type="button"
              onClick={() => setShowMoreFilters(!showMoreFilters)}
              className={`px-2.5 py-2.5 sm:px-3 rounded-xl text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap ${
                showMoreFilters ? 'border-[#18181B] bg-gray-100 text-[#0F172A]' : 'border-gray-200 text-[#64748B] hover:border-gray-300 hover:text-[#0F172A]'
              }`}
            >
              More
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-2.5 py-2.5 sm:px-3 rounded-xl text-xs sm:text-sm font-medium text-red-600 hover:bg-red-50 border border-red-200 transition-colors whitespace-nowrap"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </form>

      {showMoreFilters && (
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="w-[100px] sm:w-[120px] min-w-[100px]">
            <CustomDropdown options={colorOptions} value={currentColors} onChange={handleColorChange} placeholder="Color" />
          </div>
          <div className="w-[90px] sm:w-[100px] min-w-[90px]">
            <CustomDropdown options={sizeOptions} value={currentSizes} onChange={handleSizeChange} placeholder="Size" />
          </div>
        </div>
      )}
    </div>
  );
}

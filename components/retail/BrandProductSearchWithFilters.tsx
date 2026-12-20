'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import CustomDropdown from '@/components/CustomDropdown';
import { COMMON_COLORS, CLOTHING_SIZES } from '@/config/categoryFilters';

interface BrandProductSearchWithFiltersProps {
  brandId: string;
  brandName: string;
  currentSortBy?: string;
  currentFilter?: string;
  currentPriceRange?: string;
  currentInStock?: string;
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
  { value: 'under_50', label: '₺0-50' },
  { value: '50_100', label: '₺50-100' },
  { value: '100_200', label: '₺100-200' },
  { value: 'over_200', label: '₺200+' },
];

const stockOptions = [
  { value: 'all', label: 'All' },
  { value: 'true', label: 'In Stock' },
];

const colorOptions = [
  { value: '', label: 'Color' },
  ...COMMON_COLORS.map((c) => ({ value: c, label: c })),
];

const sizeOptions = [
  { value: '', label: 'Size' },
  ...CLOTHING_SIZES.map((s) => ({ value: s, label: s })),
];

export default function BrandProductSearchWithFilters({
  brandId,
  brandName,
  currentSortBy = '',
  currentFilter = 'all',
  currentPriceRange = 'all',
  currentInStock = 'all',
  currentColors = '',
  currentSizes = '',
}: BrandProductSearchWithFiltersProps) {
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
      inStock: string;
      colors: string;
      sizes: string;
    }>) => {
      const params = new URLSearchParams();
      const search = updates?.search ?? searchQuery;
      const filter = updates?.filter ?? currentFilter;
      const sortBy = updates?.sortBy ?? currentSortBy;
      const priceRange = updates?.priceRange ?? currentPriceRange;
      const inStock = updates?.inStock ?? currentInStock;
      const colors = updates?.colors ?? currentColors;
      const sizes = updates?.sizes ?? currentSizes;

      if (search.trim()) params.set('search', search.trim());
      if (filter !== 'all') params.set('filter', filter);
      if (sortBy) params.set('sortBy', sortBy);
      if (priceRange !== 'all') params.set('priceRange', priceRange);
      if (inStock !== 'all') params.set('inStock', inStock);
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
      currentInStock,
      currentColors,
      currentSizes,
    ]
  );

  const navigate = useCallback(
    (params: URLSearchParams) => {
      isInternalUpdate.current = true;
      previousUrlSearch.current = params.get('search') || '';
      router.push(`/retail/brands/${brandName}?${params.toString()}`, { scroll: false });
    },
    [router, brandName]
  );

  // Debounced search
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
    const p = buildParams({ sortBy: value });
    navigate(p);
  };

  const handleFilterChange = (value: string) => {
    const p = buildParams({ filter: value });
    navigate(p);
  };

  const handlePriceChange = (value: string) => {
    const p = buildParams({ priceRange: value });
    navigate(p);
  };

  const handleStockChange = (value: string) => {
    const p = buildParams({ inStock: value });
    navigate(p);
  };

  const handleColorChange = (value: string) => {
    const p = buildParams({ colors: value });
    navigate(p);
  };

  const handleSizeChange = (value: string) => {
    const p = buildParams({ sizes: value });
    navigate(p);
  };

  const hasActiveFilters =
    currentFilter !== 'all' ||
    currentSortBy ||
    currentPriceRange !== 'all' ||
    currentInStock !== 'all' ||
    currentColors ||
    currentSizes;

  const handleClearFilters = () => {
    setSearchQuery('');
    const p = new URLSearchParams();
    p.delete('page');
    isInternalUpdate.current = true;
    previousUrlSearch.current = '';
    router.push(`/retail/brands/${brandName}?${p.toString()}`, { scroll: false });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = buildParams();
    navigate(p);
  };

  return (
    <div className="w-full mb-6 space-y-3">
      {/* Search + filters in one row - wraps on mobile */}
      <form onSubmit={handleSearchSubmit} className="w-full">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full">
          {/* Search bar - flex-1, full width on mobile */}
          <div className="relative flex-1 min-w-0 w-full sm:min-w-[140px]">
            <input
              type="text"
              placeholder={`Search ${brandName}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-3 sm:py-3.5 pr-12 rounded-full border-2 border-gray-200 focus:border-[var(--gp-acc,#7A2E4A)] focus:outline-none text-sm sm:text-base shadow-md hover:shadow-lg transition-shadow bg-white"
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-r from-[#18181B] to-[#18181B] flex items-center justify-center hover:shadow-lg transition-shadow flex-shrink-0"
            >
              <svg className="w-4 h-4 sm:w-5 sm:h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>

          {/* Filters - compact, wrap on small screens */}
          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            <div className="w-[90px] sm:w-[95px] min-w-[90px]">
              <CustomDropdown
                options={filterOptions}
                value={currentFilter}
                onChange={handleFilterChange}
                placeholder="Filter"
              />
            </div>
            <div className="w-[100px] sm:w-[110px] min-w-[100px]">
              <CustomDropdown
                options={sortOptions}
                value={currentSortBy}
                onChange={handleSortChange}
                placeholder="Sort"
              />
            </div>
            <div className="w-[85px] sm:w-[90px] min-w-[85px]">
              <CustomDropdown
                options={priceOptions}
                value={currentPriceRange}
                onChange={handlePriceChange}
                placeholder="Price"
              />
            </div>
            <div className="w-[80px] sm:w-[85px] min-w-[80px]">
              <CustomDropdown
                options={stockOptions}
                value={currentInStock}
                onChange={handleStockChange}
                placeholder="Stock"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowMoreFilters(!showMoreFilters)}
              className={`px-2.5 py-2.5 sm:px-3 rounded-xl text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap ${
                showMoreFilters
                  ? 'border-[var(--gp-acc,#7A2E4A)] bg-[#FBF7F8] text-[var(--gp-acc,#7A2E4A)]'
                  : 'border-gray-200 text-[#64748B] hover:border-gray-300 hover:text-[#0F172A]'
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

      {/* Expanded filters: Color, Size */}
      {showMoreFilters && (
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="w-[100px] sm:w-[120px] min-w-[100px]">
            <CustomDropdown
              options={colorOptions}
              value={currentColors}
              onChange={handleColorChange}
              placeholder="Color"
            />
          </div>
          <div className="w-[90px] sm:w-[100px] min-w-[90px]">
            <CustomDropdown
              options={sizeOptions}
              value={currentSizes}
              onChange={handleSizeChange}
              placeholder="Size"
            />
          </div>
        </div>
      )}
    </div>
  );
}

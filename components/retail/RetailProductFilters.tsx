'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import CustomDropdown from '@/components/CustomDropdown';
import {
  getFiltersForCategorySlug,
  categoryFilterConfigs,
  FilterConfig,
  CATEGORY_IDS,
  COMMON_COLORS,
  CLOTHING_SIZES,
  SHOE_SIZES,
  SLUGS_WITH_COLORS,
  SLUGS_WITH_SIZES,
} from '@/config/categoryFilters';

interface Category {
  id: string;
  name: string;
  slug: string;
  subcategories?: Array<{ id: string; name: string; slug: string }>;
}

interface RetailProductFiltersProps {
  categories: Category[];
  currentCategorySlug: string;
  currentSubcategorySlug?: string;
  currentSortBy?: string;
  currentFilter?: string;
  currentPriceRange?: string;
  currentInStock?: string;
  currentColors?: string[];
  currentSizes?: string[];
  currentDynamicFilters?: Record<string, string[]>;
  isMobile?: boolean;
}

const priceRanges = [
  { value: 'all', label: 'All Prices' },
  { value: 'under_50', label: '₺0 - ₺50' },
  { value: '50_100', label: '₺50 - ₺100' },
  { value: '100_200', label: '₺100 - ₺200' },
  { value: 'over_200', label: '₺200+' },
];

const sortOptions = [
  { value: '', label: 'Default' },
  { value: 'newest', label: 'Newest First' },
  { value: 'popular', label: 'Popular' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
];

const filterOptions = [
  { value: 'all', label: 'All Products' },
  { value: 'sale', label: 'On Sale' },
  { value: 'best-products', label: 'Best Sellers' },
  { value: 'recent', label: 'Recent' },
];

const stockOptions = [
  { value: 'all', label: 'All Stock Status' },
  { value: 'true', label: 'In Stock Only' },
];

export default function RetailProductFilters({
  categories,
  currentCategorySlug = '',
  currentSubcategorySlug = 'all',
  currentSortBy = '',
  currentFilter = 'all',
  currentPriceRange = 'all',
  currentInStock = 'all',
  currentColors = [],
  currentSizes = [],
  currentDynamicFilters = {},
  isMobile = false,
}: RetailProductFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const [selectedSubcategory, setSelectedSubcategory] = useState(currentSubcategorySlug || 'all');
  const [selectedSort, setSelectedSort] = useState(currentSortBy || '');
  const [selectedFilter, setSelectedFilter] = useState(currentFilter || 'all');
  const [selectedPriceRange, setSelectedPriceRange] = useState(currentPriceRange || 'all');
  const [selectedInStock, setSelectedInStock] = useState(currentInStock || 'all');
  const [selectedColors, setSelectedColors] = useState<string[]>(currentColors);
  const [selectedSizes, setSelectedSizes] = useState<string[]>(currentSizes);
  const [dynamicFilters, setDynamicFilters] = useState<Record<string, string[]>>(currentDynamicFilters);

  const selectedCategory = categories.find((c) => c.slug === currentCategorySlug);
  const subcategories = selectedCategory?.subcategories || [];

  useEffect(() => {
    setSelectedSubcategory(currentSubcategorySlug || 'all');
    setSelectedSort(currentSortBy || '');
    setSelectedFilter(currentFilter || 'all');
    setSelectedPriceRange(currentPriceRange || 'all');
    setSelectedInStock(currentInStock || 'all');
    setSelectedColors(currentColors);
    setSelectedSizes(currentSizes);
    setDynamicFilters(currentDynamicFilters);
  }, [
    currentSubcategorySlug,
    currentSortBy,
    currentFilter,
    currentPriceRange,
    currentInStock,
    currentColors,
    currentSizes,
    currentDynamicFilters,
  ]);

  const categoryFilters = selectedCategory?.id
    ? (categoryFilterConfigs[selectedCategory.id]?.filters || getFiltersForCategorySlug(currentCategorySlug))
    : getFiltersForCategorySlug(currentCategorySlug);

  const categoryId = selectedCategory?.id || '';
  const showColors = SLUGS_WITH_COLORS.includes(currentCategorySlug) ||
    categoryId === CATEGORY_IDS.FASHION ||
    categoryId === CATEGORY_IDS.FOOTWEAR ||
    categoryId === CATEGORY_IDS.MOTHER_BABY_TOY;
  const showSizes = SLUGS_WITH_SIZES.includes(currentCategorySlug) ||
    categoryId === CATEGORY_IDS.FASHION ||
    categoryId === CATEGORY_IDS.FOOTWEAR;
  const sizeOptions = selectedCategory?.id === CATEGORY_IDS.FOOTWEAR || currentCategorySlug === 'footwear' ? SHOE_SIZES : CLOTHING_SIZES;

  const buildParams = useCallback(() => {
    const params = new URLSearchParams();
    if (currentCategorySlug) params.set('category', currentCategorySlug);
    if (selectedSubcategory !== 'all') params.set('subcategory', selectedSubcategory);
    if (selectedSort) params.set('sortBy', selectedSort);
    if (selectedFilter !== 'all') params.set('filter', selectedFilter);
    if (selectedPriceRange !== 'all') params.set('priceRange', selectedPriceRange);
    if (selectedInStock !== 'all') params.set('inStock', selectedInStock);
    if (selectedColors.length > 0) params.set('colors', selectedColors.join(','));
    if (selectedSizes.length > 0) params.set('sizes', selectedSizes.join(','));
    if (Object.keys(dynamicFilters).length > 0) {
      const nonEmpty: Record<string, string[]> = {};
      Object.entries(dynamicFilters).forEach(([k, v]) => {
        if (v?.length) nonEmpty[k] = v;
      });
      if (Object.keys(nonEmpty).length > 0) params.set('dynamicFilters', JSON.stringify(nonEmpty));
    }
    params.delete('page');
    return params;
  }, [
    currentCategorySlug,
    selectedSubcategory,
    selectedSort,
    selectedFilter,
    selectedPriceRange,
    selectedInStock,
    selectedColors,
    selectedSizes,
    dynamicFilters,
  ]);

  const navigate = (params: URLSearchParams) => {
    router.push(`/retail/products?${params.toString()}`);
  };

  const handleSubcategoryChange = (value: string) => {
    setSelectedSubcategory(value);
    const p = buildParams();
    if (value !== 'all') p.set('subcategory', value);
    else p.delete('subcategory');
    navigate(p);
  };

  const handleSortChange = (value: string) => {
    setSelectedSort(value);
    const p = buildParams();
    if (value) p.set('sortBy', value);
    else p.delete('sortBy');
    navigate(p);
  };

  const handleFilterChange = (value: string) => {
    setSelectedFilter(value);
    const p = buildParams();
    if (value !== 'all') p.set('filter', value);
    else p.delete('filter');
    navigate(p);
  };

  const handlePriceRangeChange = (value: string) => {
    setSelectedPriceRange(value);
    const p = buildParams();
    if (value !== 'all') p.set('priceRange', value);
    else p.delete('priceRange');
    navigate(p);
  };

  const handleStockChange = (value: string) => {
    setSelectedInStock(value);
    const p = buildParams();
    if (value !== 'all') p.set('inStock', value);
    else p.delete('inStock');
    navigate(p);
  };

  const handleColorToggle = (color: string) => {
    const next = selectedColors.includes(color)
      ? selectedColors.filter((c) => c !== color)
      : [...selectedColors, color];
    setSelectedColors(next);
    const p = buildParams();
    if (next.length) p.set('colors', next.join(','));
    else p.delete('colors');
    navigate(p);
  };

  const handleSizeToggle = (size: string) => {
    const next = selectedSizes.includes(size)
      ? selectedSizes.filter((s) => s !== size)
      : [...selectedSizes, size];
    setSelectedSizes(next);
    const p = buildParams();
    if (next.length) p.set('sizes', next.join(','));
    else p.delete('sizes');
    navigate(p);
  };

  const handleDynamicFilterChange = (key: string, values: string[]) => {
    const next = { ...dynamicFilters };
    if (values.length) next[key] = values;
    else delete next[key];
    setDynamicFilters(next);
    const p = buildParams();
    const nonEmpty: Record<string, string[]> = {};
    Object.entries(next).forEach(([k, v]) => {
      if (v?.length) nonEmpty[k] = v;
    });
    if (Object.keys(nonEmpty).length) p.set('dynamicFilters', JSON.stringify(nonEmpty));
    else p.delete('dynamicFilters');
    navigate(p);
  };

  const handleClearFilters = () => {
    const params = new URLSearchParams();
    if (currentCategorySlug) params.set('category', currentCategorySlug);
    router.push(`/retail/products?${params.toString()}`);
  };

  const getActiveFiltersCount = () => {
    let c = 0;
    if (selectedSubcategory !== 'all') c++;
    if (selectedPriceRange !== 'all') c++;
    if (selectedFilter !== 'all') c++;
    if (selectedInStock !== 'all') c++;
    if (selectedSort) c++;
    if (selectedColors.length) c++;
    if (selectedSizes.length) c++;
    c += Object.values(dynamicFilters).filter((v) => v?.length).length;
    return c;
  };

  const renderTagFilter = (
    label: string,
    options: string[],
    selected: string[],
    onToggle: (v: string) => void
  ) => (
    <div>
      <h3 className="text-sm font-semibold text-[#0F172A] mb-3">{label}</h3>
      <div className="flex flex-wrap gap-2">
        {options.slice(0, 12).map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onToggle(opt)}
            className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${
              selected.includes(opt)
                ? 'bg-[#18181B] !text-white border-[var(--gp-acc,#7A2E4A)]'
                : 'bg-white text-[#64748B] border-gray-200 hover:border-gray-300'
            }`}
          >
            {opt}
          </button>
        ))}
        {options.length > 12 && (
          <span className="px-3 py-1.5 text-xs text-[#64748B]">+{options.length - 12} more</span>
        )}
      </div>
    </div>
  );

  const renderDynamicFilter = (filter: FilterConfig) => {
    const values = dynamicFilters[filter.key] || [];
    if (filter.type === 'multi-select' && filter.options) {
      return (
        <div key={filter.key}>
          <h3 className="text-sm font-semibold text-[#0F172A] mb-3">{filter.label}</h3>
          <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
            {filter.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  const next = values.includes(opt) ? values.filter((v) => v !== opt) : [...values, opt];
                  handleDynamicFilterChange(filter.key, next);
                }}
                className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${
                  values.includes(opt)
                    ? 'bg-[#18181B] !text-white border-[var(--gp-acc,#7A2E4A)]'
                    : 'bg-white text-[#64748B] border-gray-200 hover:border-gray-300'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      );
    }
    if (filter.type === 'single-select' && filter.options) {
      const opts = [
        { value: '', label: `All ${filter.label}` },
        ...filter.options.map((o) => ({ value: o, label: o })),
      ];
      return (
        <div key={filter.key}>
          <h3 className="text-sm font-semibold text-[#0F172A] mb-3">{filter.label}</h3>
          <CustomDropdown
            options={opts}
            value={values[0] || ''}
            onChange={(v) => handleDynamicFilterChange(filter.key, v ? [v] : [])}
          />
        </div>
      );
    }
    return null;
  };

  const filtersContent = (
    <div className="bg-white rounded-xl border border-gray-200 p-4 md:p-6 space-y-6">
      {subcategories.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A] mb-3">Subcategory</h3>
          <CustomDropdown
            options={[
              { value: 'all', label: 'All Subcategories' },
              ...subcategories.map((s) => ({ value: s.slug, label: s.name })),
            ]}
            value={selectedSubcategory}
            onChange={handleSubcategoryChange}
          />
        </div>
      )}

      <div>
        <h3 className="text-sm font-semibold text-[#0F172A] mb-3">Price Range</h3>
        <CustomDropdown options={priceRanges} value={selectedPriceRange} onChange={handlePriceRangeChange} />
      </div>

      <div>
        <h3 className="text-sm font-semibold text-[#0F172A] mb-3">Sort By</h3>
        <CustomDropdown options={sortOptions} value={selectedSort} onChange={handleSortChange} />
      </div>

      <div>
        <h3 className="text-sm font-semibold text-[#0F172A] mb-3">Filter</h3>
        <CustomDropdown options={filterOptions} value={selectedFilter} onChange={handleFilterChange} />
      </div>

      <button
        type="button"
        onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
        className="w-full px-4 py-2.5 text-sm font-medium text-[#0F172A] hover:bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-between"
      >
        <span>Advanced Filters</span>
        <svg
          className={`w-4 h-4 transition-transform ${showAdvancedFilters ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {showAdvancedFilters && (
        <div className="space-y-6 pt-2 border-t border-gray-100">
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] mb-3">Stock Status</h3>
            <CustomDropdown options={stockOptions} value={selectedInStock} onChange={handleStockChange} />
          </div>
          {showColors && renderTagFilter('Colors', COMMON_COLORS, selectedColors, handleColorToggle)}
          {showSizes && renderTagFilter('Sizes', sizeOptions, selectedSizes, handleSizeToggle)}
          {categoryFilters.map(renderDynamicFilter)}
        </div>
      )}

      <button
        type="button"
        onClick={handleClearFilters}
        className="w-full px-4 py-2.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A] border border-gray-200 rounded-xl hover:bg-gray-50"
      >
        Clear All Filters
      </button>
    </div>
  );

  if (isMobile) {
    const count = getActiveFiltersCount();
    return (
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setIsMobileFiltersOpen(!isMobileFiltersOpen)}
          className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3.5 flex items-center justify-center gap-2.5 hover:bg-gray-50"
        >
          <svg className="w-5 h-5 text-[#0F172A]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
          </svg>
          <span className="text-sm font-semibold text-[#0F172A]">Filter Products</span>
          {count > 0 && (
            <span className="ml-auto px-2 py-0.5 bg-[#18181B] !text-white text-xs font-medium rounded-full">
              {count}
            </span>
          )}
          <svg
            className={`w-4 h-4 text-[#64748B] transition-transform ${isMobileFiltersOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={2.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
          </svg>
        </button>
        {isMobileFiltersOpen && <div className="mt-4">{filtersContent}</div>}
      </div>
    );
  }

  return filtersContent;
}

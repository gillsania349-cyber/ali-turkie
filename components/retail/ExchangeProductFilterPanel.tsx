'use client';

import { useState, useEffect } from 'react';
import CustomDropdown from '@/components/CustomDropdown';
import { getFiltersForCategoryName, FilterConfig, COMMON_COLORS, CLOTHING_SIZES, categoryNameHasColors, categoryNameHasSizes, getCategorySlugFromName } from '@/config/categoryFilters';

interface ExchangeProductFilterPanelProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  search: string;
  onSearchChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  categories: string[];
  sortBy: string;
  onSortChange: (value: string) => void;
  priceRange: string;
  onPriceRangeChange: (value: string) => void;
  filterType: string;
  onFilterTypeChange: (value: string) => void;
  inStock: string;
  onInStockChange: (value: string) => void;
  colors: string[];
  onColorToggle: (color: string) => void;
  sizes: string[];
  onSizeToggle: (size: string) => void;
  dynamicFilters: Record<string, string[]>;
  onDynamicFilterChange: (key: string, values: string[]) => void;
  accent?: 'purple' | 'emerald';
  onClearFilters: () => void;
}

const priceRanges = [
  { value: '', label: 'All Prices' },
  { value: '0-50', label: '₺0 – ₺50' },
  { value: '50-100', label: '₺50 – ₺100' },
  { value: '100-250', label: '₺100 – ₺250' },
  { value: '250-500', label: '₺250 – ₺500' },
  { value: '500-0', label: '₺500+' },
];

const sortOptions = [
  { value: 'name_asc', label: 'Name A–Z' },
  { value: 'name_desc', label: 'Name Z–A' },
  { value: 'price_asc', label: 'Price: Low → High' },
  { value: 'price_desc', label: 'Price: High → Low' },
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

export default function ExchangeProductFilterPanel({
  isOpen,
  onOpenChange,
  search,
  onSearchChange,
  category,
  onCategoryChange,
  categories,
  sortBy,
  onSortChange,
  priceRange,
  onPriceRangeChange,
  filterType,
  onFilterTypeChange,
  inStock,
  onInStockChange,
  colors,
  onColorToggle,
  sizes,
  onSizeToggle,
  dynamicFilters,
  onDynamicFilterChange,
  accent = 'purple',
  onClearFilters,
}: ExchangeProductFilterPanelProps) {
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [localSearch, setLocalSearch] = useState(search);

  useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  const categoryFilters: FilterConfig[] = category ? getFiltersForCategoryName(category) : [];
  const showColors = category && categoryNameHasColors(category);
  const showSizes = category && categoryNameHasSizes(category);
  const resolvedSlug = category ? getCategorySlugFromName(category) : '';
  const sizeOptions = resolvedSlug === 'footwear' ? ['20', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46', '47', '48'] : CLOTHING_SIZES;

  const accentBg = accent === 'purple' ? 'bg-[#18181B]' : 'bg-emerald-600';

  const renderTagFilter = (
    label: string,
    options: string[],
    selected: string[],
    onToggle: (v: string) => void
  ) => (
    <div>
      <h3 className="text-xs font-semibold text-gray-900 mb-2">{label}</h3>
      <div className="flex flex-wrap gap-1.5">
        {options.slice(0, 12).map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onToggle(opt)}
            className={`px-2.5 py-1 text-[11px] rounded-full border transition-colors ${selected.includes(opt)
              ? `${accentBg} text-white border-transparent`
              : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
              }`}
          >
            {opt}
          </button>
        ))}
        {options.length > 12 && (
          <span className="px-2.5 py-1 text-[11px] text-gray-500">+{options.length - 12}</span>
        )}
      </div>
    </div>
  );

  const renderDynamicFilter = (filter: FilterConfig) => {
    const values = dynamicFilters[filter.key] || [];
    if (filter.type === 'multi-select' && filter.options) {
      return (
        <div key={filter.key}>
          <h3 className="text-xs font-semibold text-gray-900 mb-2">{filter.label}</h3>
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
            {filter.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  const next = values.includes(opt) ? values.filter((v) => v !== opt) : [...values, opt];
                  onDynamicFilterChange(filter.key, next);
                }}
                className={`px-2.5 py-1 text-[11px] rounded-full border transition-colors ${values.includes(opt)
                  ? `${accentBg} text-white border-transparent`
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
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
          <h3 className="text-xs font-semibold text-gray-900 mb-2">{filter.label}</h3>
          <CustomDropdown
            options={opts}
            value={values[0] || ''}
            onChange={(v) => onDynamicFilterChange(filter.key, v ? [v] : [])}
          />
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-3">
      {/* Search + Filters Button */}
      <div className="flex gap-3 items-center w-full">
        <div className="relative flex-1">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search products..."
            value={localSearch}
            onChange={(e) => {
              setLocalSearch(e.target.value);
              onSearchChange(e.target.value);
            }}
            className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A2E4A] focus:bg-white text-xs transition-all"
          />
        </div>
        <button
          type="button"
          onClick={() => onOpenChange(!isOpen)}
          className={`flex items-center gap-2 px-3 py-2.5 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap ${isOpen
            ? `${accentBg} text-white border-transparent`
            : 'text-gray-700 bg-white border-gray-300 hover:bg-gray-50'
            }`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
          </svg>
          Filters
        </button>
      </div>

      {/* Collapsible Filters Panel */}
      {isOpen && (
        <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-4">
          {/* Category */}
          <div>
            <h3 className="text-xs font-semibold text-gray-900 mb-2">Category</h3>
            <CustomDropdown
              options={[
                { value: '', label: 'All Categories' },
                ...categories.map(cat => ({ value: cat, label: cat })),
              ]}
              value={category}
              onChange={onCategoryChange}
              placeholder="Select Category"
            />
          </div>

          {/* Price Range */}
          <div>
            <h3 className="text-xs font-semibold text-gray-900 mb-2">Price Range</h3>
            <CustomDropdown
              options={priceRanges}
              value={priceRange}
              onChange={onPriceRangeChange}
              placeholder="All Prices"
            />
          </div>

          {/* Sort By */}
          <div>
            <h3 className="text-xs font-semibold text-gray-900 mb-2">Sort By</h3>
            <CustomDropdown
              options={sortOptions}
              value={sortBy}
              onChange={onSortChange}
              placeholder="Sort By"
            />
          </div>

          {/* Filter Type */}
          <div>
            <h3 className="text-xs font-semibold text-gray-900 mb-2">Filter</h3>
            <CustomDropdown
              options={filterOptions}
              value={filterType}
              onChange={onFilterTypeChange}
              placeholder="All Products"
            />
          </div>

          {/* Advanced Filters - Only show if category selected */}
          {category && (showColors || showSizes || categoryFilters.length > 0) && (
            <>
              <button
                type="button"
                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                className="w-full px-3 py-2 text-xs font-medium text-gray-900 hover:bg-gray-50 border border-gray-200 rounded-lg flex items-center justify-between"
              >
                <span>Advanced Filters</span>
                <svg
                  className={`w-3.5 h-3.5 transition-transform ${showAdvancedFilters ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                </svg>
              </button>

              {showAdvancedFilters && (
                <div className="space-y-4 pt-2 border-t border-gray-100">
                  {/* Stock Status */}
                  <div>
                    <h3 className="text-xs font-semibold text-gray-900 mb-2">Stock Status</h3>
                    <CustomDropdown
                      options={stockOptions}
                      value={inStock}
                      onChange={onInStockChange}
                      placeholder="All Stock Status"
                    />
                  </div>

                  {/* Colors */}
                  {showColors && renderTagFilter('Colors', COMMON_COLORS, colors, onColorToggle)}

                  {/* Sizes */}
                  {showSizes && renderTagFilter('Sizes', sizeOptions, sizes, onSizeToggle)}

                  {/* Category-specific filters */}
                  {categoryFilters.map(renderDynamicFilter)}
                </div>
              )}
            </>
          )}

          {/* Clear Filters */}
          <button
            onClick={onClearFilters}
            className="w-full px-3 py-2 text-xs font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Clear All Filters
          </button>
        </div>
      )}
    </div>
  );
}

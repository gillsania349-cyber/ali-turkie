'use client';

import { useState, useEffect } from 'react';
import CustomDropdown from '@/components/CustomDropdown';
import { COMMON_COLORS, CLOTHING_SIZES, getFiltersForCategoryName, FilterConfig, categoryNameHasColors, categoryNameHasSizes, getCategorySlugFromName } from '@/config/categoryFilters';

interface ExchangeFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  search: string;
  onSearchChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  sortBy: string;
  onSortChange: (value: string) => void;
  priceRange: string;
  onPriceRangeChange: (value: string) => void;
  filterType: string;
  onFilterTypeChange: (value: string) => void;
  inStock: string;
  onInStockChange: (value: string) => void;
  categories: string[];
  colors?: string[];
  onColorToggle?: (color: string) => void;
  sizes?: string[];
  onSizeToggle?: (size: string) => void;
  dynamicFilters?: Record<string, string[]>;
  onDynamicFilterChange?: (key: string, values: string[]) => void;
  accent?: 'purple' | 'emerald';
  onClearAll: () => void;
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

export default function ExchangeFilterModal({
  isOpen,
  onClose,
  search,
  onSearchChange,
  category,
  onCategoryChange,
  sortBy,
  onSortChange,
  priceRange,
  onPriceRangeChange,
  filterType,
  onFilterTypeChange,
  inStock,
  onInStockChange,
  categories,
  colors = [],
  onColorToggle,
  sizes = [],
  onSizeToggle,
  dynamicFilters = {},
  onDynamicFilterChange,
  accent = 'purple',
  onClearAll,
}: ExchangeFilterModalProps) {
  const [localSearch, setLocalSearch] = useState(search);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  // Get category-specific dynamic filters
  const categoryFilters: FilterConfig[] = category ? getFiltersForCategoryName(category) : [];

  // Check if category has colors/sizes
  const showColors = category && categoryNameHasColors(category);
  const showSizes = category && categoryNameHasSizes(category);
  const resolvedSlug = category ? getCategorySlugFromName(category) : '';
  const sizeOptions = resolvedSlug === 'footwear' ? ['20', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46', '47', '48'] : CLOTHING_SIZES;

  const categoryOptions = [
    { value: '', label: 'All Categories' },
    ...categories.map((c) => ({ value: c, label: c })),
  ];

  const accentBg = accent === 'purple' ? 'bg-[#18181B]' : 'bg-emerald-600';

  const renderTagFilter = (
    label: string,
    options: string[],
    selected: string[],
    onToggle: (v: string) => void
  ) => (
    <div>
      <h3 className="text-sm font-semibold text-gray-900 mb-3">{label}</h3>
      <div className="flex flex-wrap gap-2">
        {options.slice(0, 12).map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onToggle(opt)}
            className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${selected.includes(opt)
              ? `${accentBg} text-white border-transparent`
              : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
              }`}
          >
            {opt}
          </button>
        ))}
        {options.length > 12 && (
          <span className="px-3 py-1.5 text-xs text-gray-500">+{options.length - 12} more</span>
        )}
      </div>
    </div>
  );

  const renderDynamicFilter = (filter: FilterConfig) => {
    const values = dynamicFilters[filter.key] || [];
    if (filter.type === 'multi-select' && filter.options) {
      return (
        <div key={filter.key}>
          <h3 className="text-sm font-semibold text-gray-900 mb-3">{filter.label}</h3>
          <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
            {filter.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  const next = values.includes(opt) ? values.filter((v) => v !== opt) : [...values, opt];
                  onDynamicFilterChange?.(filter.key, next);
                }}
                className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${values.includes(opt)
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
          <h3 className="text-sm font-semibold text-gray-900 mb-3">{filter.label}</h3>
          <CustomDropdown
            options={opts}
            value={values[0] || ''}
            onChange={(v) => onDynamicFilterChange?.(filter.key, v ? [v] : [])}
          />
        </div>
      );
    }
    return null;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 z-[9999]" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-2xl mx-auto my-8 z-[10000]">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Filters</h2>
              <p className="text-xs text-gray-500 mt-0.5">Refine your product search</p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="overflow-y-auto max-h-[calc(100vh-200px)] px-6 py-6 space-y-6">
            {/* Search */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Search</h3>
              <div className="relative">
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
                  className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--gp-acc,#7A2E4A)] focus:border-transparent text-sm"
                />
              </div>
            </div>

            {/* Category */}
            {categories.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Category</h3>
                <CustomDropdown
                  options={categoryOptions}
                  value={category}
                  onChange={onCategoryChange}
                  placeholder="All Categories"
                />
              </div>
            )}

            {/* Price Range */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Price Range</h3>
              <CustomDropdown
                options={priceRanges}
                value={priceRange}
                onChange={onPriceRangeChange}
                placeholder="All Prices"
              />
            </div>

            {/* Sort By */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Sort By</h3>
              <CustomDropdown
                options={sortOptions}
                value={sortBy}
                onChange={onSortChange}
                placeholder="Sort By"
              />
            </div>

            {/* Filter Type */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Filter</h3>
              <CustomDropdown
                options={filterOptions}
                value={filterType}
                onChange={onFilterTypeChange}
                placeholder="All Products"
              />
            </div>

            {/* Advanced Filters Toggle - Only show if category is selected */}
            {category && (showColors || showSizes || categoryFilters.length > 0) && (
              <>
                <button
                  type="button"
                  onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                  className="w-full px-4 py-2.5 text-sm font-medium text-gray-900 hover:bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-between"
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

                {/* Advanced Filters Content */}
                {showAdvancedFilters && (
                  <div className="space-y-6 pt-2 border-t border-gray-100">
                    {/* Stock Status */}
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900 mb-3">Stock Status</h3>
                      <CustomDropdown
                        options={stockOptions}
                        value={inStock}
                        onChange={onInStockChange}
                        placeholder="All Stock Status"
                      />
                    </div>

                    {/* Colors */}
                    {showColors && onColorToggle && renderTagFilter('Colors', COMMON_COLORS, colors, onColorToggle)}

                    {/* Sizes */}
                    {showSizes && onSizeToggle && renderTagFilter('Sizes', sizeOptions, sizes, onSizeToggle)}

                    {/* Category-specific filters */}
                    {categoryFilters.map(renderDynamicFilter)}
                  </div>
                )}
              </>
            )}

            {/* Stock Status - show here if no category selected */}
            {!category && (
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Stock Status</h3>
                <CustomDropdown
                  options={stockOptions}
                  value={inStock}
                  onChange={onInStockChange}
                  placeholder="All Stock Status"
                />
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex items-center gap-3">
            <button
              onClick={onClearAll}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
            >
              Clear All Filters
            </button>
            <button
              onClick={onClose}
              className={`flex-1 px-4 py-2.5 text-sm font-medium text-white ${accentBg} rounded-lg hover:opacity-90 transition-opacity`}
            >
              Apply Filters
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


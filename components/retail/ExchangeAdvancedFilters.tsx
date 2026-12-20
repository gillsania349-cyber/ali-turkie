'use client';

import { useState, useCallback } from 'react';
import CustomDropdown from '@/components/CustomDropdown';
import {
  getFiltersForCategoryName,
  FilterConfig,
  COMMON_COLORS,
  CLOTHING_SIZES,
  SHOE_SIZES,
  categoryNameHasColors,
  categoryNameHasSizes,
  getCategorySlugFromName,
} from '@/config/categoryFilters';

interface ExchangeAdvancedFiltersProps {
  // Current values
  category: string;
  sortBy: string;
  filterType: string;
  priceRange: string;
  inStock: string;
  colors: string[];
  sizes: string[];
  dynamicFilters: Record<string, string[]>;
  categories: string[];

  // Handlers
  onCategoryChange: (value: string) => void;
  onSortChange: (value: string) => void;
  onFilterTypeChange: (value: string) => void;
  onPriceRangeChange: (value: string) => void;
  onInStockChange: (value: string) => void;
  onColorToggle: (color: string) => void;
  onSizeToggle: (size: string) => void;
  onDynamicFilterChange: (key: string, values: string[]) => void;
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

export default function ExchangeAdvancedFilters({
  category,
  sortBy,
  filterType,
  priceRange,
  inStock,
  colors,
  sizes,
  dynamicFilters,
  categories,
  onCategoryChange,
  onSortChange,
  onFilterTypeChange,
  onPriceRangeChange,
  onInStockChange,
  onColorToggle,
  onSizeToggle,
  onDynamicFilterChange,
  onClearFilters,
}: ExchangeAdvancedFiltersProps) {
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Get category-specific dynamic filters
  const categoryFilters: FilterConfig[] = category ? getFiltersForCategoryName(category) : [];

  // Check if category has colors/sizes
  const showColors = category && categoryNameHasColors(category);
  const showSizes = category && categoryNameHasSizes(category);
  const resolvedSlug = category ? getCategorySlugFromName(category) : '';
  const sizeOptions = resolvedSlug === 'footwear' ? SHOE_SIZES : CLOTHING_SIZES;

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
                ? 'bg-[#18181B] !text-white border-[var(--gp-acc,#7A2E4A)]'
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
                  onDynamicFilterChange(filter.key, next);
                }}
                className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${values.includes(opt)
                    ? 'bg-[#18181B] !text-white border-[var(--gp-acc,#7A2E4A)]'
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
            onChange={(v) => onDynamicFilterChange(filter.key, v ? [v] : [])}
          />
        </div>
      );
    }
    return null;
  };

  const categoryOptions = [
    { value: '', label: 'All Categories' },
    ...categories.map((c) => ({ value: c, label: c })),
  ];

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-6">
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
          placeholder="Sort"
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

      {/* Advanced Filters Toggle Button */}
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
          {showColors && renderTagFilter('Colors', COMMON_COLORS, colors, onColorToggle)}

          {/* Sizes */}
          {showSizes && renderTagFilter('Sizes', sizeOptions, sizes, onSizeToggle)}

          {/* Category-specific filters */}
          {categoryFilters.map(renderDynamicFilter)}
        </div>
      )}

      {/* Clear Filters */}
      <button
        type="button"
        onClick={onClearFilters}
        className="w-full px-4 py-2.5 text-sm font-medium text-gray-600 hover:text-gray-900 border border-gray-200 rounded-xl hover:bg-gray-50"
      >
        Clear All Filters
      </button>
    </div>
  );
}

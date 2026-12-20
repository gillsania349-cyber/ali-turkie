'use client';

import { useState } from 'react';
import CustomDropdown from '@/components/CustomDropdown';
import { COMMON_COLORS, CLOTHING_SIZES } from '@/config/categoryFilters';

interface ExchangeProductFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  sortBy: string;
  onSortChange: (value: string) => void;
  priceRange: string;
  onPriceRangeChange: (value: string) => void;
  categories: string[];
  /** Accent color theme — purple for retailer products, emerald for own products */
  accent?: 'purple' | 'emerald';
  /** Optional color/size filter state */
  colors?: string[];
  onColorToggle?: (color: string) => void;
  sizes?: string[];
  onSizeToggle?: (size: string) => void;
}

const priceRanges = [
  { value: '', label: 'Any Price' },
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

export default function ExchangeProductFilters({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  sortBy,
  onSortChange,
  priceRange,
  onPriceRangeChange,
  categories,
  accent = 'purple',
  colors = [],
  onColorToggle,
  sizes = [],
  onSizeToggle,
}: ExchangeProductFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const ringColor = accent === 'purple' ? 'focus:ring-[var(--gp-acc,#7A2E4A)]' : 'focus:ring-emerald-500';
  const accentBg = accent === 'purple' ? 'bg-[#18181B]' : 'bg-emerald-600';

  const categoryOptions = [
    { value: '', label: 'All Categories' },
    ...categories.map((c) => ({ value: c, label: c })),
  ];

  const activeCount =
    (category ? 1 : 0) +
    (priceRange ? 1 : 0) +
    (sortBy !== 'name_asc' ? 1 : 0) +
    (colors.length > 0 ? 1 : 0) +
    (sizes.length > 0 ? 1 : 0);

  const handleClearAll = () => {
    onSearchChange('');
    onCategoryChange('');
    onSortChange('name_asc');
    onPriceRangeChange('');
    if (onColorToggle) colors.forEach((c) => onColorToggle(c));
    if (onSizeToggle) sizes.forEach((s) => onSizeToggle(s));
  };

  const renderTagFilter = (
    label: string,
    options: string[],
    selected: string[],
    onToggle: (v: string) => void
  ) => (
    <div>
      <h4 className="text-xs font-semibold text-gray-700 mb-2">{label}</h4>
      <div className="flex flex-wrap gap-1.5">
        {options.slice(0, 12).map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onToggle(opt)}
            className={`px-2.5 py-1 text-[11px] rounded-full border transition-colors ${
              selected.includes(opt)
                ? `${accentBg} text-white border-transparent`
                : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'
            }`}
          >
            {opt}
          </button>
        ))}
        {options.length > 12 && (
          <span className="px-2 py-1 text-[11px] text-gray-400">+{options.length - 12} more</span>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      {/* Main filter row */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Search */}
        <div className="relative flex-1 min-w-[140px]">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className={`w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl ${ringColor} focus:outline-none focus:ring-2 focus:bg-white text-xs transition-all`}
          />
        </div>

        {/* Category */}
        <div className="w-[160px]">
          <CustomDropdown
            options={categoryOptions}
            value={category}
            onChange={onCategoryChange}
            placeholder="All Categories"
          />
        </div>

        {/* Sort */}
        <div className="w-[170px]">
          <CustomDropdown
            options={sortOptions}
            value={sortBy}
            onChange={onSortChange}
            placeholder="Sort By"
          />
        </div>

        {/* Price Range */}
        <div className="w-[150px]">
          <CustomDropdown
            options={priceRanges}
            value={priceRange}
            onChange={onPriceRangeChange}
            placeholder="Any Price"
          />
        </div>

        {/* Expand / filter toggle */}
        {(onColorToggle || onSizeToggle) && (
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 bg-gray-50 border border-gray-200 rounded-xl hover:bg-gray-100 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
            </svg>
            More
            {activeCount > 0 && (
              <span className={`ml-0.5 px-1.5 py-0.5 ${accentBg} text-white text-[10px] font-bold rounded-full`}>
                {activeCount}
              </span>
            )}
            <svg
              className={`w-3.5 h-3.5 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
          </button>
        )}

        {/* Clear all */}
        {activeCount > 0 && (
          <button
            type="button"
            onClick={handleClearAll}
            className="px-3 py-2 text-xs font-medium text-gray-500 hover:text-gray-700 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Expanded filters: colors & sizes */}
      {isExpanded && (onColorToggle || onSizeToggle) && (
        <div className="bg-gray-50/80 border border-gray-200 rounded-xl p-4 space-y-4">
          {onColorToggle && renderTagFilter('Colors', COMMON_COLORS, colors, onColorToggle)}
          {onSizeToggle && renderTagFilter('Sizes', CLOTHING_SIZES, sizes, onSizeToggle)}
        </div>
      )}
    </div>
  );
}

'use client';

import { useState } from 'react';
import { Search, X, SlidersHorizontal, TrendingUp, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AdvancedSearchProps {
  onSearch: (query: string, filters: SearchFilters) => void;
}

export interface SearchFilters {
  priceRange: [number, number];
  condition?: string;
  category?: string;
  sortBy?: string;
}

const TRENDING_SEARCHES = [
  'vintage denim',
  'minimalist jacket',
  'designer sneakers',
  'leather bag',
  'oversized hoodie',
];

const CATEGORIES = [
  'All Categories',
  'Outerwear',
  'Tops',
  'Bottoms',
  'Footwear',
  'Accessories',
  'Jewelry',
];

const CONDITIONS = ['All Conditions', 'New', 'Like-new', 'Good', 'Fair'];

const SORT_OPTIONS = [
  { value: 'recent', label: 'Most Recent' },
  { value: 'price-low', label: 'Price: Low to High' },
  { value: 'price-high', label: 'Price: High to Low' },
  { value: 'popular', label: 'Most Popular' },
];

export function AdvancedSearch({ onSearch }: AdvancedSearchProps) {
  const [query, setQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [filters, setFilters] = useState<SearchFilters>({
    priceRange: [0, 500],
    condition: 'All Conditions',
    category: 'All Categories',
    sortBy: 'recent',
  });

  const handleSearch = (searchQuery: string) => {
    if (searchQuery.trim()) {
      onSearch(searchQuery, filters);
      setSearchHistory((prev) => {
        const newHistory = [searchQuery, ...prev.filter((q) => q !== searchQuery)];
        return newHistory.slice(0, 5);
      });
    }
  };

  const handleTrendingClick = (term: string) => {
    setQuery(term);
    handleSearch(term);
  };

  const clearSearch = () => {
    setQuery('');
  };

  const updateFilter = (key: keyof SearchFilters, value: any) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    if (query) {
      onSearch(query, newFilters);
    }
  };

  const activeFiltersCount = [
    filters.category !== 'All Categories',
    filters.condition !== 'All Conditions',
    filters.priceRange[0] !== 0 || filters.priceRange[1] !== 500,
  ].filter(Boolean).length;

  return (
    <div className="w-full">
      {/* Search Bar */}
      <div className="relative flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search for items, users, or tags..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleSearch(query);
              }
            }}
            className="w-full pl-12 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-black transition-colors"
          />
          {query && (
            <button
              onClick={clearSearch}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full transition-colors"
            >
              <X size={16} className="text-gray-400" />
            </button>
          )}
        </div>
        
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowFilters(!showFilters)}
          className={`relative px-4 py-3 border rounded-xl transition-all ${
            showFilters 
              ? 'bg-black text-white border-black' 
              : 'bg-white border-gray-200 hover:border-gray-300'
          }`}
        >
          <SlidersHorizontal size={20} />
          {activeFiltersCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
              {activeFiltersCount}
            </span>
          )}
        </motion.button>
      </div>

      {/* Trending Searches */}
      {!query && searchHistory.length === 0 && (
        <div className="mt-4 flex items-center gap-2 overflow-x-auto scrollbar-hide">
          <TrendingUp size={16} className="text-gray-400 flex-shrink-0" />
          {TRENDING_SEARCHES.map((term) => (
            <button
              key={term}
              onClick={() => handleTrendingClick(term)}
              className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-full text-sm whitespace-nowrap transition-colors"
            >
              {term}
            </button>
          ))}
        </div>
      )}

      {/* Search History */}
      {!query && searchHistory.length > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Recent Searches</span>
            <button
              onClick={() => setSearchHistory([])}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {searchHistory.map((term) => (
              <button
                key={term}
                onClick={() => {
                  setQuery(term);
                  handleSearch(term);
                }}
                className="px-3 py-1.5 bg-white border border-gray-200 hover:border-gray-300 rounded-full text-sm transition-colors"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Filters Panel */}
      <AnimatePresence>
        {showFilters && (
          <>
            {/* Mobile: Bottom Sheet */}
            <div className="lg:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowFilters(false)}
                className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
              />
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl z-50 max-h-[80vh] overflow-y-auto"
              >
                <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-3xl">
                  <h3 className="text-lg font-medium">Filters</h3>
                  <button
                    onClick={() => setShowFilters(false)}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
                <div className="p-6">
                  <FilterContent filters={filters} updateFilter={updateFilter} />
                </div>
                <div className="sticky bottom-0 bg-white border-t border-gray-200 p-4 flex gap-3">
                  <button
                    onClick={() => {
                      setFilters({
                        priceRange: [0, 500],
                        condition: 'All Conditions',
                        category: 'All Categories',
                        sortBy: 'recent',
                      });
                    }}
                    className="flex-1 py-3 border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Reset
                  </button>
                  <button
                    onClick={() => {
                      if (query) handleSearch(query);
                      setShowFilters(false);
                    }}
                    className="flex-1 py-3 bg-black text-white rounded-xl hover:bg-gray-900 transition-colors"
                  >
                    Apply Filters
                  </button>
                </div>
              </motion.div>
            </div>

            {/* Desktop: Dropdown Panel */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="hidden lg:block absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-2xl shadow-xl z-30 p-6"
            >
              <FilterContent filters={filters} updateFilter={updateFilter} />
              <div className="flex justify-end gap-3 mt-6 pt-6 border-t border-gray-200">
                <button
                  onClick={() => {
                    setFilters({
                      priceRange: [0, 500],
                      condition: 'All Conditions',
                      category: 'All Categories',
                      sortBy: 'recent',
                    });
                  }}
                  className="px-6 py-2.5 border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Reset
                </button>
                <button
                  onClick={() => {
                    if (query) handleSearch(query);
                    setShowFilters(false);
                  }}
                  className="px-6 py-2.5 bg-black text-white rounded-xl hover:bg-gray-900 transition-colors"
                >
                  Apply Filters
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterContent({ 
  filters, 
  updateFilter 
}: { 
  filters: SearchFilters; 
  updateFilter: (key: keyof SearchFilters, value: any) => void;
}) {
  return (
    <div className="space-y-6">
      {/* Category */}
      <div>
        <label className="block text-sm font-medium mb-3">Category</label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              onClick={() => updateFilter('category', category)}
              className={`px-4 py-2.5 rounded-xl text-sm transition-all ${
                filters.category === category
                  ? 'bg-black text-white'
                  : 'bg-gray-50 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Condition */}
      <div>
        <label className="block text-sm font-medium mb-3">Condition</label>
        <div className="flex flex-wrap gap-2">
          {CONDITIONS.map((condition) => (
            <button
              key={condition}
              onClick={() => updateFilter('condition', condition)}
              className={`px-4 py-2.5 rounded-xl text-sm transition-all ${
                filters.condition === condition
                  ? 'bg-black text-white'
                  : 'bg-gray-50 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {condition}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <div className="flex justify-between items-center mb-3">
          <label className="text-sm font-medium">Price Range</label>
          <span className="text-sm text-gray-600">
            ${filters.priceRange[0]} - ${filters.priceRange[1]}
          </span>
        </div>
        <div className="px-2">
          <input
            type="range"
            min="0"
            max="500"
            step="10"
            value={filters.priceRange[1]}
            onChange={(e) => updateFilter('priceRange', [filters.priceRange[0], parseInt(e.target.value)])}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-black"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>₺0</span>
            <span>₺500+</span>
          </div>
        </div>
      </div>

      {/* Sort By */}
      <div>
        <label className="block text-sm font-medium mb-3">Sort By</label>
        <div className="grid grid-cols-2 gap-2">
          {SORT_OPTIONS.map((option) => (
            <button
              key={option.value}
              onClick={() => updateFilter('sortBy', option.value)}
              className={`px-4 py-2.5 rounded-xl text-sm transition-all ${
                filters.sortBy === option.value
                  ? 'bg-black text-white'
                  : 'bg-gray-50 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}




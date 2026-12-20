'use client';

import ThemedSelect from '@/components/ui/ThemedSelect';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useLocale } from '@/contexts/LocaleContext';
import { TranslatedText } from '@/components/i18n/TranslatedText';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface ProductSuggestion {
  type: 'product' | 'retail-product';
  id: string;
  name: string;
  slug: string;
  brand: string;
  price: number;
  image: string | null;
}

interface CategorySuggestion {
  type: 'category';
  id: string;
  name: string;
  slug: string;
}

interface BrandSuggestion {
  type: 'brand' | 'retail-brand';
  id: string;
  name: string;
  slug: string;
  image?: string | null;
}

interface PageSuggestion {
  type: 'page';
  id: string;
  name: string;
  href: string;
  hint: string;
}

type Suggestion = ProductSuggestion | CategorySuggestion | BrandSuggestion | PageSuggestion;

const SITE_PAGES: Array<{ name: string; href: string; words: string; hint: string }> = [
  { name: 'Wholesale', href: '/wholesale', words: 'wholesale home marketplace', hint: 'Page' },
  { name: 'All products', href: '/wholesale/products', words: 'products catalog shop', hint: 'Page' },
  { name: 'Brands', href: '/wholesale/brands', words: 'brands suppliers', hint: 'Page' },
  { name: 'Popular products', href: '/wholesale/popular', words: 'popular trending', hint: 'Page' },
  { name: 'New arrivals', href: '/wholesale/new-arrivals', words: 'new arrivals latest', hint: 'Page' },
  { name: 'Sale', href: '/wholesale/sale', words: 'sale discount offer', hint: 'Page' },
  { name: 'My Discount Coupons', href: '/wholesale/coupons', words: 'coupon discount offer redeem', hint: 'Page' },
  { name: 'Request a bulk quote', href: '/wholesale/rfq', words: 'rfq quote bulk request', hint: 'Page' },
  { name: 'Sell on Gedikpascha', href: '/wholesale/brands/register', words: 'sell seller supplier register', hint: 'Page' },
  { name: 'My cart', href: '/wholesale/cart', words: 'cart basket checkout', hint: 'Page' },
  { name: 'My favorites', href: '/wholesale/favorites', words: 'favorite wishlist saved', hint: 'Page' },
  { name: 'Retail', href: '/retail', words: 'retail shop', hint: 'Page' },
  { name: 'Social', href: '/social', words: 'social feed', hint: 'Page' },
];

function matchingPages(searchQuery: string): PageSuggestion[] {
  const value = searchQuery.trim().toLowerCase();
  if (value.length < 2) return [];
  return SITE_PAGES.filter(
    (page) => page.name.toLowerCase().includes(value) || page.words.includes(value),
  )
    .slice(0, 4)
    .map((page) => ({ type: 'page' as const, id: page.href, name: page.name, href: page.href, hint: page.hint }));
}

interface SearchBarProps {
  className?: string;
  placeholder?: string;
  isMobile?: boolean;
  onClose?: () => void;
  wholesale?: boolean;
  /** Wholesale only: renders a category scope picker inside the bar. */
  scopes?: Array<{ slug: string; name: string }>;
  allScopesLabel?: string;
}

export default function SearchBar({
  className = '',
  placeholder,
  isMobile = false,
  onClose,
  wholesale = false,
  scopes,
  allScopesLabel = 'All categories',
}: SearchBarProps) {
  const router = useRouter();
  const { t } = useLocale();
  const resolvedPlaceholder = placeholder ?? t('search.placeholder');
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Debounced fetch suggestions
  const fetchSuggestions = useCallback(async (searchQuery: string) => {
    if (searchQuery.trim().length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }

    setIsLoading(true);
    setIsOpen(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/wholesale-products/search-suggestions?q=${encodeURIComponent(searchQuery)}&limit=8`
      );
      if (response.ok) {
        const data = await response.json();
        const pages = matchingPages(searchQuery);
        setSuggestions([...(data.suggestions || []), ...pages]);
        setIsOpen(true);
      } else {
        const pages = matchingPages(searchQuery);
        setSuggestions(pages);
        setIsOpen(pages.length > 0);
      }
    } catch (error) {
      console.error('Error fetching suggestions:', error);
      const pages = matchingPages(searchQuery);
      setSuggestions(pages);
      setIsOpen(pages.length > 0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Handle input change with debounce
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    setSelectedIndex(-1);

    // Clear previous timeout
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Debounce the fetch
    debounceRef.current = setTimeout(() => {
      fetchSuggestions(value);
    }, 300);
  };

  const hasScopes = wholesale && Boolean(scopes?.length);

  // Handle search submission
  const handleSearch = (searchQuery?: string) => {
    const finalQuery = searchQuery || query;
    if (finalQuery.trim()) {
      router.push(
        wholesale
          ? `/wholesale/search?q=${encodeURIComponent(finalQuery.trim())}${
              scope ? `&category=${encodeURIComponent(scope)}` : ''
            }`
          : `/wholesale/products?search=${encodeURIComponent(finalQuery.trim())}&sortBy=popular`,
      );
      setIsOpen(false);
      setQuery('');
      onClose?.();
    }
  };

  // Handle suggestion click
  const handleSuggestionClick = (suggestion: Suggestion) => {
    if (suggestion.type === 'product') {
      router.push(`/wholesale/products/${suggestion.slug}`);
    } else if (suggestion.type === 'retail-product') {
      router.push(`/retail/products/${suggestion.slug}`);
    } else if (suggestion.type === 'category') {
      router.push(`/wholesale/products?category=${suggestion.slug}`);
    } else if (suggestion.type === 'brand') {
      router.push(`/wholesale/brands/${suggestion.slug}`);
    } else if (suggestion.type === 'retail-brand') {
      router.push(`/retail/brands/${suggestion.slug}`);
    } else if (suggestion.type === 'page') {
      router.push(suggestion.href);
    }
    setIsOpen(false);
    setQuery('');
    onClose?.();
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || suggestions.length === 0) {
      if (e.key === 'Enter') {
        handleSearch();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : prev));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
          handleSuggestionClick(suggestions[selectedIndex]);
        } else {
          handleSearch();
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setSelectedIndex(-1);
        break;
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSelectedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  // Group suggestions by type
  const productSuggestions = suggestions.filter(
    (s): s is ProductSuggestion => s.type === 'product' || s.type === 'retail-product',
  );
  const categorySuggestions = suggestions.filter((s): s is CategorySuggestion => s.type === 'category');
  const brandSuggestions = suggestions.filter(
    (s): s is BrandSuggestion => s.type === 'brand' || s.type === 'retail-brand',
  );
  const pageSuggestions = suggestions.filter((s): s is PageSuggestion => s.type === 'page');

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className={hasScopes ? 'ws-search-scoped' : 'relative w-full'}>
        {hasScopes ? (
          <ThemedSelect
            className="ws-search-scope-wrap"
            triggerClassName="ws-search-scope"
            ariaLabel={allScopesLabel}
            value={scope}
            onChange={setScope}
            options={[
              { value: '', label: allScopesLabel },
              ...scopes!.map((option) => ({ value: option.slug, label: option.name })),
            ]}
          />
        ) : null}
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => query.trim().length >= 2 && suggestions.length > 0 && setIsOpen(true)}
          placeholder={resolvedPlaceholder}
          className={
            hasScopes
              ? 'ws-search-input'
              : wholesale
              ? 'w-full h-11 px-5 pr-14 bg-white border-[1.5px] border-[#E3E3E3] rounded-full text-[#1F2937] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[var(--gp-acc,#7A2E4A)]/25 focus:border-[var(--gp-acc,#7A2E4A)] text-sm'
              : 'w-full h-12 px-4 pr-12 bg-[#FAFAFA] border border-gray-200 rounded-lg text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent text-sm'
          }
        />
        <button
          onClick={() => handleSearch()}
          aria-label="Search"
          className={
            hasScopes
              ? 'ws-search-btn'
              : wholesale
              ? 'absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 bg-[var(--gp-acc,#7A2E4A)] rounded-full flex items-center justify-center hover:bg-[var(--gp-acc-dk,#5A1F37)] transition-colors'
              : 'absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-[#0F172A] rounded-lg flex items-center justify-center hover:bg-[#18181B] transition-colors'
          }
        >
          {isLoading ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <svg
              className="w-5 h-5 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          )}
        </button>
      </div>

      {/* Suggestions Dropdown */}
      {isOpen && suggestions.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-xl z-[70] overflow-hidden max-h-[420px] overflow-y-auto">
          {/* Products Section */}
          {productSuggestions.length > 0 && (
            <div>
              <div className="px-4 py-2 bg-gray-50 border-b border-gray-100">
                <span className="text-xs font-semibold text-[#64748B] uppercase tracking-wide">Products</span>
              </div>
              {productSuggestions.map((product, index) => {
                const globalIndex = index;
                return (
                  <button
                    key={`product-${product.id}`}
                    onClick={() => handleSuggestionClick(product)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors ${
                      selectedIndex === globalIndex ? 'bg-gray-50' : ''
                    }`}
                  >
                    {/* Product Image */}
                    <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}
                    </div>
                    {/* Product Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] truncate">
                        <TranslatedText text={product.name} />
                      </p>
                      <p className="text-xs text-[#64748B]">
                      {product.brand}
                      {product.type === 'retail-product' ? ' · Retail' : ' · Wholesale'}
                    </p>
                    </div>
                    {/* Price */}
                    <span className="text-sm font-semibold text-[#0F172A]">
                      ₺{Number(product.price || 0).toFixed(2)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Categories Section */}
          {categorySuggestions.length > 0 && (
            <div>
              <div className="px-4 py-2 bg-gray-50 border-b border-gray-100">
                <span className="text-xs font-semibold text-[#64748B] uppercase tracking-wide">Categories</span>
              </div>
              {categorySuggestions.map((category, index) => {
                const globalIndex = productSuggestions.length + index;
                return (
                  <button
                    key={`category-${category.id}`}
                    onClick={() => handleSuggestionClick(category)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors ${
                      selectedIndex === globalIndex ? 'bg-gray-50' : ''
                    }`}
                  >
                    <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-[#0F172A]">{category.name}</p>
                      <p className="text-xs text-[#64748B]">Category</p>
                    </div>
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                );
              })}
            </div>
          )}

          {/* Brands Section */}
          {brandSuggestions.length > 0 && (
            <div>
              <div className="px-4 py-2 bg-gray-50 border-b border-gray-100">
                <span className="text-xs font-semibold text-[#64748B] uppercase tracking-wide">Brands</span>
              </div>
              {brandSuggestions.map((brand, index) => {
                const globalIndex = productSuggestions.length + categorySuggestions.length + index;
                return (
                  <button
                    key={`brand-${brand.id}`}
                    onClick={() => handleSuggestionClick(brand)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors ${
                      selectedIndex === globalIndex ? 'bg-gray-50' : ''
                    }`}
                  >
                    <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
                      {brand.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={brand.image}
                          alt={brand.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[var(--gp-acc-soft,#F3E8EE)] text-sm font-bold text-[var(--gp-acc,#7A2E4A)]">
                          {(brand.name || '?').charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#0F172A]">{brand.name}</p>
                      <p className="text-xs text-[#64748B]">
                        {brand.type === 'retail-brand' ? 'Retail brand' : 'Wholesale brand'}
                      </p>
                    </div>
                    <svg className="h-4 w-4 shrink-0 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                );
              })}
            </div>
          )}

          {pageSuggestions.length > 0 && (
            <div>
              <div className="px-4 py-2 bg-gray-50 border-b border-gray-100">
                <span className="text-xs font-semibold text-[#64748B] uppercase tracking-wide">Pages</span>
              </div>
              {pageSuggestions.map((page, index) => {
                const globalIndex = productSuggestions.length + categorySuggestions.length + brandSuggestions.length + index;
                return (
                  <button
                    key={`page-${page.id}`}
                    onClick={() => handleSuggestionClick(page)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors ${
                      selectedIndex === globalIndex ? 'bg-gray-50' : ''
                    }`}
                  >
                    <div className="w-8 h-8 bg-[#F3F4F6] rounded-lg flex items-center justify-center flex-shrink-0">
                      <svg className="w-4 h-4 text-[#111827]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h6m0 0v6m0-6L10 16" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-[#0F172A]">{page.name}</p>
                      <p className="text-xs text-[#64748B]">Page</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* View All Results */}
          {query.trim() && (
            <button
              onClick={() => handleSearch()}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gray-50 border-t border-gray-100 text-sm font-medium text-[#0F172A] hover:bg-gray-100 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              Search for "{query}"
            </button>
          )}
        </div>
      )}

      {/* No Results */}
      {isOpen && suggestions.length === 0 && query.trim().length >= 2 && isLoading && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-xl z-[70] p-4">
          <div className="h-10 ws-shimmer rounded-lg" />
        </div>
      )}

      {isOpen && suggestions.length === 0 && query.trim().length >= 2 && !isLoading && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-xl z-[70] p-6 text-center">
          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <p className="text-sm text-[#64748B] mb-3">No results found for "{query}"</p>
          <button
            onClick={() => handleSearch()}
            className="text-sm font-medium text-[#0F172A] hover:underline"
          >
            Search anyway
          </button>
        </div>
      )}
    </div>
  );
}

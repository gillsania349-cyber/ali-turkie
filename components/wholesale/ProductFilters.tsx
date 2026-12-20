'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import WsIcon from '@/components/wholesale/WsIcon';
import { categoryIcon } from '@/components/wholesale/category-icon';
import { TranslatedText } from '@/components/i18n/TranslatedText';
import { useUi } from '@/components/i18n/UiText';
import { categoryFilterConfigs, FilterConfig, COMMON_COLORS, CLOTHING_SIZES, SHOE_SIZES, CATEGORY_IDS } from '@/config/categoryFilters';
import { productsApi } from '@/lib/api';

const COLOR_SWATCHES: Record<string, string> = {
  black: '#111827',
  white: '#ffffff',
  red: '#dc2626',
  blue: '#2563eb',
  green: '#16a34a',
  yellow: '#facc15',
  pink: '#ec4899',
  purple: '#8f3559',
  orange: '#f97316',
  brown: '#92400e',
  grey: '#9ca3af',
  navy: '#1e3a8a',
  beige: '#e7d8bd',
  khaki: '#a3a067',
  'multi-color': 'conic-gradient(#ef4444, #f59e0b, #22c55e, #3b82f6, #a855f7, #ef4444)',
};

const OPEN_SECTIONS_KEY = 'gp-wholesale-filter-sections';
const DEFAULT_OPEN_SECTIONS: Record<string, boolean> = { category: true };

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface Subcategory {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
}

interface Brand {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
}

interface ProductFiltersProps {
  categories: Category[];
  currentCategoryId?: string;
  currentSubcategoryId?: string;
  currentSortBy?: string;
  currentFilter?: string;
  currentPriceRange?: string;
  currentMinOrder?: string;
  currentBrandIds?: string[];
  currentRating?: string;
  currentInStock?: string;
  /** Pack mode is chosen in the products toolbar; accepted for API compatibility. */
  currentPackMode?: string;
  currentFreeShipping?: string;
  currentColors?: string[];
  currentSizes?: string[];
  currentDynamicFilters?: Record<string, string[]>;
  isMobile?: boolean;
}

export default function ProductFilters({ 
  categories, 
  currentCategoryId = 'all',
  currentSubcategoryId = 'all',
  currentSortBy = '',
  currentFilter = '',
  currentPriceRange = 'all',
  currentMinOrder = 'all',
  currentBrandIds = [],
  currentRating = 'all',
  currentInStock = 'all',
  currentFreeShipping = 'false',
  currentColors = [],
  currentSizes = [],
  currentDynamicFilters = {},
  isMobile = false 
}: ProductFiltersProps) {
  const router = useRouter();
  const ui = useUi();
  const searchParams = useSearchParams();
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  
  // Basic filters
  const [selectedCategory, setSelectedCategory] = useState(currentCategoryId || 'all');
  const [selectedSubcategory, setSelectedSubcategory] = useState(currentSubcategoryId || 'all');
  const [selectedSort, setSelectedSort] = useState(currentSortBy || '');
  const [selectedPriceRange, setSelectedPriceRange] = useState(currentPriceRange || 'all');
  const [selectedMinOrder, setSelectedMinOrder] = useState(currentMinOrder || 'all');
  const [selectedBrandIds, setSelectedBrandIds] = useState<string[]>(currentBrandIds);
  const [selectedRating, setSelectedRating] = useState(currentRating || 'all');
  const [selectedInStock, setSelectedInStock] = useState(currentInStock || 'all');
  const [selectedFreeShipping, setSelectedFreeShipping] = useState(currentFreeShipping === 'true');
  
  // Pack variant filters
  const [selectedColors, setSelectedColors] = useState<string[]>(currentColors);
  const [selectedSizes, setSelectedSizes] = useState<string[]>(currentSizes);
  
  // Dynamic category-specific filters
  const [dynamicFilters, setDynamicFilters] = useState<Record<string, string[]>>(currentDynamicFilters);
  
  // Data from API
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loadingSubcategories, setLoadingSubcategories] = useState(false);
  const [loadingBrands, setLoadingBrands] = useState(false);
  
  // Which filter sections are open. Only Category starts open; the visitor's
  // choice is remembered so the panel looks the same on their next visit.
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(DEFAULT_OPEN_SECTIONS);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(OPEN_SECTIONS_KEY);
      if (saved) setOpenSections({ ...DEFAULT_OPEN_SECTIONS, ...JSON.parse(saved) });
    } catch {
      // Storage unavailable or corrupt — keep the defaults.
    }
  }, []);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [brandSearch, setBrandSearch] = useState('');
  const [priceMinInput, setPriceMinInput] = useState('');
  const [priceMaxInput, setPriceMaxInput] = useState('');

  // Mirror a custom "min-max" price into the inputs; preset chips leave them empty.
  useEffect(() => {
    const range = currentPriceRange && currentPriceRange !== 'all' ? currentPriceRange : '';
    const preset = ['0-100', '100-300', '300-500', '500-1000', '1000-'].includes(range);
    const [min = '', max = ''] = range && !preset ? range.split('-') : [];
    setPriceMinInput(min);
    setPriceMaxInput(max);
  }, [currentPriceRange]);

  // Lock page scroll while the mobile filter sheet is open.
  useEffect(() => {
    if (!isMobileFiltersOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isMobileFiltersOpen]);

  const brandIdsKey = currentBrandIds.join(',');
  const colorsKey = currentColors.join(',');
  const sizesKey = currentSizes.join(',');
  const dynamicFiltersKey = JSON.stringify(currentDynamicFilters);

  // Sync state with props when URL changes (SSR updates)
  useEffect(() => {
    setSelectedCategory(currentCategoryId || 'all');
    setSelectedSubcategory(currentSubcategoryId || 'all');
    setSelectedSort(currentSortBy || '');
    setSelectedPriceRange(currentPriceRange || 'all');
    setSelectedMinOrder(currentMinOrder || 'all');
    setSelectedBrandIds(currentBrandIds);
    setSelectedRating(currentRating || 'all');
    setSelectedInStock(currentInStock || 'all');
    setSelectedFreeShipping(currentFreeShipping === 'true');
    setSelectedColors(currentColors);
    setSelectedSizes(currentSizes);
    setDynamicFilters(currentDynamicFilters);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- compared by value (keys above), not array identity
  }, [currentCategoryId, currentSubcategoryId, currentSortBy, currentPriceRange, currentMinOrder,
      brandIdsKey, currentRating, currentInStock, currentFreeShipping, colorsKey, sizesKey, dynamicFiltersKey]);

  // Fetch subcategories when category changes
  useEffect(() => {
    const fetchSubcategories = async () => {
      if (selectedCategory && selectedCategory !== 'all') {
        // Drop the previous category's list right away so it never shows under the new one.
        setSubcategories([]);
        setLoadingSubcategories(true);
        try {
          const response = await productsApi.getSubcategories(selectedCategory);
          if (cancelled) return;
          setSubcategories(Array.isArray(response) ? response : []);
        } catch (error) {
          console.error('Error fetching subcategories:', error);
          setSubcategories([]);
        } finally {
          if (!cancelled) setLoadingSubcategories(false);
        }
      } else {
        setSubcategories([]);
      }
    };

    let cancelled = false;
    fetchSubcategories();
    return () => {
      cancelled = true;
    };
  }, [selectedCategory]);

  // Fetch brands on mount
  useEffect(() => {
    const fetchBrands = async () => {
      setLoadingBrands(true);
      try {
        const response = await productsApi.getBrands();
        const rows = Array.isArray(response) ? response : [];
        setBrands(rows.map((brand: Brand & { displayName?: string; brandName?: string }) => ({
          id: brand.id,
          name: brand.displayName || brand.brandName || brand.name || 'Brand',
          slug: brand.slug || brand.brandName || '',
        })));
      } catch (error) {
        console.error('Error fetching brands:', error);
        setBrands([]);
      } finally {
        setLoadingBrands(false);
      }
    };

    fetchBrands();
  }, []);

  const priceRanges = [
    { value: 'all', label: ui('All prices', 'Tüm fiyatlar') },
    { value: '0-100', label: '₺0 - ₺100' },
    { value: '100-300', label: '₺100 - ₺300' },
    { value: '300-500', label: '₺300 - ₺500' },
    { value: '500-1000', label: '₺500 - ₺1.000' },
    { value: '1000-', label: '₺1.000+' },
  ];

  // Get category-specific filters
  const getCategoryFilters = useCallback((): FilterConfig[] => {
    if (selectedCategory && selectedCategory !== 'all') {
      const config = categoryFilterConfigs[selectedCategory];
      return config ? config.filters : [];
    }
    return [];
  }, [selectedCategory]);

  // Get size options based on category
  const getSizeOptions = useCallback(() => {
    if (selectedCategory === CATEGORY_IDS.FOOTWEAR) {
      return SHOE_SIZES;
    }
    return CLOTHING_SIZES;
  }, [selectedCategory]);

  // Handlers for filter changes
  const handleCategoryChange = (value: string) => {
    setSelectedCategory(value);
    setSelectedSubcategory('all'); // Reset subcategory when category changes
    setDynamicFilters({}); // Reset dynamic filters when category changes
    
    // Build params and navigate
    const params = new URLSearchParams();
    if (currentFilter) params.set('filter', currentFilter);
    if (value !== 'all') {
      const category = categories.find((c) => c.id === value);
      if (category) {
        params.set('category', category.slug);
      }
    }
    if (selectedSort) params.set('sortBy', selectedSort);
    if (selectedPriceRange !== 'all') params.set('priceRange', selectedPriceRange);
    if (selectedMinOrder !== 'all') params.set('minOrder', selectedMinOrder);
    router.push(`/wholesale/products?${params.toString()}`, { scroll: false });
  };

  const handleSubcategoryChange = (value: string) => {
    setSelectedSubcategory(value);
    const params = new URLSearchParams(searchParams.toString());
    if (value === 'all') {
      params.delete('subcategoryId');
    } else {
      params.set('subcategoryId', value);
    }
    params.delete('page');
    router.push(`/wholesale/products?${params.toString()}`, { scroll: false });
  };

  const handlePriceRangeChange = (value: string) => {
    setSelectedPriceRange(value);
    const params = new URLSearchParams(searchParams.toString());
    if (value === 'all') {
      params.delete('priceRange');
    } else {
      params.set('priceRange', value);
    }
    params.delete('page');
    router.push(`/wholesale/products?${params.toString()}`, { scroll: false });
  };

  const handleMinOrderChange = (value: string) => {
    setSelectedMinOrder(value);
    const params = new URLSearchParams(searchParams.toString());
    if (value === 'all') {
      params.delete('minOrder');
    } else {
      params.set('minOrder', value);
    }
    params.delete('page');
    router.push(`/wholesale/products?${params.toString()}`, { scroll: false });
  };

  const handleRatingChange = (value: string) => {
    setSelectedRating(value);
    const params = new URLSearchParams(searchParams.toString());
    if (value === 'all') {
      params.delete('rating');
    } else {
      params.set('rating', value);
    }
    params.delete('page');
    router.push(`/wholesale/products?${params.toString()}`, { scroll: false });
  };

  const handleStockChange = (value: string) => {
    setSelectedInStock(value);
    const params = new URLSearchParams(searchParams.toString());
    if (value === 'all') {
      params.delete('inStock');
    } else {
      params.set('inStock', value);
    }
    params.delete('page');
    router.push(`/wholesale/products?${params.toString()}`, { scroll: false });
  };

  const handleFreeShippingChange = (checked: boolean) => {
    setSelectedFreeShipping(checked);
    const params = new URLSearchParams(searchParams.toString());
    if (!checked) {
      params.delete('freeShipping');
    } else {
      params.set('freeShipping', 'true');
    }
    params.delete('page');
    router.push(`/wholesale/products?${params.toString()}`, { scroll: false });
  };

  const handleColorToggle = (color: string) => {
    const newColors = selectedColors.includes(color)
      ? selectedColors.filter(c => c !== color)
      : [...selectedColors, color];
    setSelectedColors(newColors);
    
    const params = new URLSearchParams(searchParams.toString());
    if (newColors.length === 0) {
      params.delete('colors');
    } else {
      params.set('colors', newColors.join(','));
    }
    params.delete('page');
    router.push(`/wholesale/products?${params.toString()}`, { scroll: false });
  };

  const handleSizeToggle = (size: string) => {
    const newSizes = selectedSizes.includes(size)
      ? selectedSizes.filter(s => s !== size)
      : [...selectedSizes, size];
    setSelectedSizes(newSizes);
    
    const params = new URLSearchParams(searchParams.toString());
    if (newSizes.length === 0) {
      params.delete('sizes');
    } else {
      params.set('sizes', newSizes.join(','));
    }
    params.delete('page');
    router.push(`/wholesale/products?${params.toString()}`, { scroll: false });
  };

  const handleDynamicFilterChange = (filterKey: string, values: string[]) => {
    const newDynamicFilters = { ...dynamicFilters };
    if (values.length === 0) {
      delete newDynamicFilters[filterKey];
    } else {
      newDynamicFilters[filterKey] = values;
    }
    setDynamicFilters(newDynamicFilters);
    
    const params = new URLSearchParams(searchParams.toString());
    const nonEmptyFilters: Record<string, string[]> = {};
    for (const [key, vals] of Object.entries(newDynamicFilters)) {
      if (vals && vals.length > 0) {
        nonEmptyFilters[key] = vals;
      }
    }
    if (Object.keys(nonEmptyFilters).length === 0) {
      params.delete('dynamicFilters');
    } else {
      params.set('dynamicFilters', JSON.stringify(nonEmptyFilters));
    }
    params.delete('page');
    router.push(`/wholesale/products?${params.toString()}`, { scroll: false });
  };

  const handleClearFilters = () => {
    const params = new URLSearchParams();
    // Keep filter if it exists (popular, new-arrivals, sale)
    if (currentFilter) {
      params.set('filter', currentFilter);
    }
    // Reset local state
    setSelectedCategory('all');
    setSelectedSubcategory('all');
    setSelectedSort('');
    setSelectedPriceRange('all');
    setSelectedMinOrder('all');
    setSelectedBrandIds([]);
    setSelectedRating('all');
    setSelectedInStock('all');
    setSelectedFreeShipping(false);
    setSelectedColors([]);
    setSelectedSizes([]);
    setDynamicFilters({});
    router.push(`/wholesale/products?${params.toString()}`, { scroll: false });
  };

  // Count active filters
  const getActiveFiltersCount = () => {
    let count = 0;
    if (selectedCategory !== 'all') count++;
    if (selectedSubcategory !== 'all') count++;
    if (selectedPriceRange !== 'all') count++;
    if (selectedMinOrder !== 'all') count++;
    if (selectedBrandIds.length > 0) count++;
    if (selectedRating !== 'all') count++;
    if (selectedInStock !== 'all') count++;
    if (selectedFreeShipping) count++;
    if (selectedColors.length > 0) count++;
    if (selectedSizes.length > 0) count++;
    count += Object.values(dynamicFilters).filter(v => v && v.length > 0).length;
    return count;
  };

  const handleBrandToggle = (brandId: string) => {
    const next = selectedBrandIds.includes(brandId)
      ? selectedBrandIds.filter((id) => id !== brandId)
      : [...selectedBrandIds, brandId];
    setSelectedBrandIds(next);
    const params = new URLSearchParams(searchParams.toString());
    if (next.length === 0) params.delete('brandIds');
    else params.set('brandIds', next.join(','));
    params.delete('page');
    router.push(`/wholesale/products?${params.toString()}`, { scroll: false });
  };

  const applyCustomPrice = () => {
    const min = priceMinInput.trim();
    const max = priceMaxInput.trim();
    if (!min && !max) {
      handlePriceRangeChange('all');
      return;
    }
    handlePriceRangeChange(`${min || 0}-${max}`);
  };

  const toggleSection = (key: string) =>
    setOpenSections((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(OPEN_SECTIONS_KEY, JSON.stringify(next));
      } catch {
        // Private mode / blocked storage: the toggle still works for this visit.
      }
      return next;
    });

  const section = (key: string, title: string, body: React.ReactNode, badge?: number) => (
    <section className={`wsf-section${openSections[key] ? '' : ' is-collapsed'}`} key={key}>
      <button type="button" className="wsf-section-head" onClick={() => toggleSection(key)} aria-expanded={Boolean(openSections[key])}>
        <span>
          {title}
          {badge ? <em>{badge}</em> : null}
        </span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {openSections[key] ? <div className="wsf-section-body">{body}</div> : null}
    </section>
  );

  const chip = (active: boolean, label: React.ReactNode, onClick: () => void, key?: string) => (
    <button key={key} type="button" className={`wsf-chip${active ? ' on' : ''}`} onClick={onClick} aria-pressed={active}>
      {label}
    </button>
  );

  const toggle = (checked: boolean, onChange: () => void, label: string, hint: string) => (
    <button type="button" role="switch" aria-checked={checked} className={`wsf-switch${checked ? ' on' : ''}`} onClick={onChange}>
      <span className="wsf-switch-copy">
        <b>{label}</b>
        <small>{hint}</small>
      </span>
      <span className="wsf-switch-track">
        <span />
      </span>
    </button>
  );

  const colorHex = (name: string) => COLOR_SWATCHES[name.toLowerCase()] || '#d4d4d8';

  const renderDynamicFilter = (filter: FilterConfig) => {
    if (!filter.options?.length) return null;
    const currentValues = dynamicFilters[filter.key] || [];
    const multi = filter.type === 'multi-select';
    return section(
      `dyn-${filter.key}`,
      filter.label,
      <div className="wsf-chips">
        {filter.options.map((option) =>
          chip(currentValues.includes(option), option, () => {
            const next = multi
              ? currentValues.includes(option)
                ? currentValues.filter((v) => v !== option)
                : [...currentValues, option]
              : currentValues[0] === option
                ? []
                : [option];
            handleDynamicFilterChange(filter.key, next);
          }, option),
        )}
      </div>,
      currentValues.length,
    );
  };

  const categoryFilters = getCategoryFilters();
  const activeFiltersCount = getActiveFiltersCount();
  const visibleCategories = showAllCategories ? categories : categories.slice(0, 7);
  const brandQuery = brandSearch.trim().toLowerCase();
  const visibleBrands = brands.filter((b) => !brandQuery || b.name.toLowerCase().includes(brandQuery));
  const showColors =
    selectedCategory === CATEGORY_IDS.FASHION ||
    selectedCategory === CATEGORY_IDS.FOOTWEAR ||
    selectedCategory === CATEGORY_IDS.MOTHER_BABY_TOY;
  const showSizes = selectedCategory === CATEGORY_IDS.FASHION || selectedCategory === CATEGORY_IDS.FOOTWEAR;

  const filtersContent = (
    <div className="wsf">
      <div className="wsf-head">
        <div>
          <h2>{ui('Filters', 'Filtreler')}</h2>
          <span>
            {activeFiltersCount > 0
              ? ui(`${activeFiltersCount} active`, `${activeFiltersCount} aktif`)
              : ui('Narrow down the catalog', 'Kataloğu daraltın')}
          </span>
        </div>
        {activeFiltersCount > 0 ? (
          <button type="button" className="wsf-clear" onClick={handleClearFilters}>
            {ui('Clear all', 'Temizle')}
          </button>
        ) : null}
      </div>

      {section(
        'category',
        ui('Category', 'Kategori'),
        <>
          <ul className="wsf-cats">
            <li>
              <button
                type="button"
                className={selectedCategory === 'all' ? 'on' : ''}
                onClick={() => handleCategoryChange('all')}
              >
                <span className="wsf-cat-ico">
                  <WsIcon name="grid_view" />
                </span>
                <span className="wsf-cat-name">{ui('All categories', 'Tüm kategoriler')}</span>
              </button>
            </li>
            {visibleCategories.map((cat) => (
              <li key={cat.id}>
                <button
                  type="button"
                  className={selectedCategory === cat.id ? 'on' : ''}
                  onClick={() => handleCategoryChange(cat.id)}
                >
                  <span className="wsf-cat-ico">
                    <WsIcon name={categoryIcon(cat.name)} />
                  </span>
                  <span className="wsf-cat-name">
                    <TranslatedText text={cat.name} />
                  </span>
                </button>
                {selectedCategory === cat.id && subcategories.length > 0 ? (
                  <ul className="wsf-subtree" aria-label={ui('Subcategories', 'Alt kategoriler')}>
                    {[{ id: 'all', name: '' }, ...subcategories].map((sub) => {
                      const on = selectedSubcategory === sub.id;
                      return (
                        <li key={sub.id}>
                          <button
                            type="button"
                            className={on ? 'on' : ''}
                            aria-pressed={on}
                            onClick={() => handleSubcategoryChange(sub.id)}
                          >
                            <span className="wsf-subtree-dot" aria-hidden="true" />
                            <span className="wsf-subtree-name">
                              {sub.id === 'all' ? (
                                <>
                                  {ui('All in', 'Tümü:')} <TranslatedText text={cat.name} />
                                </>
                              ) : (
                                <TranslatedText text={sub.name} />
                              )}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
                {selectedCategory === cat.id && loadingSubcategories ? <div className="wsf-subs-loading ws-shimmer" /> : null}
              </li>
            ))}
          </ul>
          {categories.length > 7 ? (
            <button type="button" className="wsf-more" onClick={() => setShowAllCategories((v) => !v)}>
              {showAllCategories ? ui('Show less', 'Daha az göster') : ui(`Show all ${categories.length}`, `Tümünü göster (${categories.length})`)}
            </button>
          ) : null}
        </>,
      )}

      {section(
        'price',
        ui('Unit price', 'Birim fiyat'),
        <>
          <div className="wsf-chips">
            {priceRanges.slice(1).map((range) =>
              chip(selectedPriceRange === range.value, range.label, () =>
                handlePriceRangeChange(selectedPriceRange === range.value ? 'all' : range.value), range.value),
            )}
          </div>
          <form
            className="wsf-range"
            onSubmit={(e) => {
              e.preventDefault();
              applyCustomPrice();
            }}
          >
            <label>
              <span>₺</span>
              <input
                inputMode="numeric"
                placeholder={ui('Min', 'En az')}
                value={priceMinInput}
                onChange={(e) => setPriceMinInput(e.target.value.replace(/\D/g, ''))}
                aria-label={ui('Minimum price', 'En düşük fiyat')}
              />
            </label>
            <i>–</i>
            <label>
              <span>₺</span>
              <input
                inputMode="numeric"
                placeholder={ui('Max', 'En çok')}
                value={priceMaxInput}
                onChange={(e) => setPriceMaxInput(e.target.value.replace(/\D/g, ''))}
                aria-label={ui('Maximum price', 'En yüksek fiyat')}
              />
            </label>
            <button type="submit" aria-label={ui('Apply price', 'Fiyatı uygula')}>
              <WsIcon name="arrow" />
            </button>
          </form>
        </>,
        selectedPriceRange !== 'all' ? 1 : 0,
      )}

      {section(
        'moq',
        ui('Minimum order (MOQ)', 'Minimum sipariş (MOQ)'),
        <div className="wsf-chips">
          {[
            { value: 'all', label: ui('Any', 'Fark etmez') },
            { value: '1', label: ui('From 1 unit', '1 adetten') },
            { value: '6', label: ui('≤ 6 units', '≤ 6 adet') },
            { value: '12', label: ui('≤ 12 units', '≤ 12 adet') },
            { value: '24', label: ui('24+ bulk', '24+ toplu') },
          ].map((o) => chip(selectedMinOrder === o.value, o.label, () => handleMinOrderChange(o.value), o.value))}
        </div>,
        selectedMinOrder !== 'all' ? 1 : 0,
      )}

      {brands.length > 0 || loadingBrands
        ? section(
            'brand',
            ui('Supplier', 'Tedarikçi'),
            <>
              {brands.length > 6 ? (
                <div className="wsf-search">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="6.5" />
                    <path d="m20 20-4-4" />
                  </svg>
                  <input
                    value={brandSearch}
                    onChange={(e) => setBrandSearch(e.target.value)}
                    placeholder={ui('Search suppliers', 'Tedarikçi ara')}
                  />
                </div>
              ) : null}
              {loadingBrands ? (
                <div className="wsf-skel-list">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="ws-shimmer" />
                  ))}
                </div>
              ) : (
                <ul className="wsf-checks">
                  {visibleBrands.slice(0, 12).map((brand) => {
                    const on = selectedBrandIds.includes(brand.id);
                    return (
                      <li key={brand.id}>
                        <label className={on ? 'on' : ''}>
                          <input type="checkbox" checked={on} onChange={() => handleBrandToggle(brand.id)} />
                          <span className="wsf-box" aria-hidden="true" />
                          <span className="wsf-check-name">{brand.name}</span>
                          <WsIcon name="verified" className="wsf-verified" />
                        </label>
                      </li>
                    );
                  })}
                  {visibleBrands.length === 0 ? (
                    <li className="wsf-empty">{ui('No supplier matches', 'Eşleşen tedarikçi yok')}</li>
                  ) : null}
                </ul>
              )}
            </>,
            selectedBrandIds.length,
          )
        : null}

      {section(
        'rating',
        ui('Supplier rating', 'Ürün puanı'),
        <div className="wsf-stars">
          {['4', '3', '2'].map((value) => (
            <button
              key={value}
              type="button"
              className={selectedRating === value ? 'on' : ''}
              onClick={() => handleRatingChange(selectedRating === value ? 'all' : value)}
              aria-pressed={selectedRating === value}
            >
              <span className="wsf-star-row" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((n) => (
                  <svg key={n} viewBox="0 0 24 24" className={n <= Number(value) ? 'full' : ''}>
                    <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
                  </svg>
                ))}
              </span>
              {ui('& up', 've üzeri')}
            </button>
          ))}
        </div>,
        selectedRating !== 'all' ? 1 : 0,
      )}

      {section(
        'service',
        ui('Availability & shipping', 'Stok ve kargo'),
        <div className="wsf-switches">
          {toggle(
            selectedInStock === 'true',
            () => handleStockChange(selectedInStock === 'true' ? 'all' : 'true'),
            ui('Ready to ship', 'Hemen kargoda'),
            ui('Only products in stock', 'Yalnızca stoktaki ürünler'),
          )}
          {toggle(
            selectedFreeShipping,
            () => handleFreeShippingChange(!selectedFreeShipping),
            ui('Free shipping', 'Ücretsiz kargo'),
            ui('Supplier pays delivery', 'Kargo tedarikçiden'),
          )}
        </div>,
        (selectedInStock === 'true' ? 1 : 0) + (selectedFreeShipping ? 1 : 0),
      )}

      {showColors
        ? section(
            'colors',
            ui('Colour', 'Renk'),
            <div className="wsf-swatches">
              {COMMON_COLORS.slice(0, 14).map((color) => {
                const on = selectedColors.includes(color);
                return (
                  <button
                    key={color}
                    type="button"
                    className={on ? 'on' : ''}
                    onClick={() => handleColorToggle(color)}
                    title={color}
                    aria-label={color}
                    aria-pressed={on}
                  >
                    <span style={{ background: colorHex(color) }} />
                  </button>
                );
              })}
            </div>,
            selectedColors.length,
          )
        : null}

      {showSizes
        ? section(
            'sizes',
            ui('Size', 'Beden'),
            <div className="wsf-sizes">
              {getSizeOptions().map((size) => chip(selectedSizes.includes(size), size, () => handleSizeToggle(size), size))}
            </div>,
            selectedSizes.length,
          )
        : null}

      {categoryFilters.map((filter) => renderDynamicFilter(filter))}
    </div>
  );

  if (isMobile) {
    return (
      <div className="lg:hidden">
        <button type="button" onClick={() => setIsMobileFiltersOpen(true)} className="wsf-mobile-btn">
          <WsIcon name="tune" />
          <span>{ui('Filters', 'Filtreler')}</span>
          {activeFiltersCount > 0 ? <em>{activeFiltersCount}</em> : null}
        </button>

        {isMobileFiltersOpen ? (
          <div className="wsf-sheet" role="dialog" aria-modal="true" aria-label={ui('Filters', 'Filtreler')}>
            <button type="button" className="wsf-sheet-overlay" aria-label={ui('Close', 'Kapat')} onClick={() => setIsMobileFiltersOpen(false)} />
            <div className="wsf-sheet-panel">
              <div className="wsf-sheet-body">{filtersContent}</div>
              <div className="wsf-sheet-foot">
                <button type="button" className="wsf-sheet-ghost" onClick={handleClearFilters}>
                  {ui('Clear', 'Temizle')}
                </button>
                <button type="button" className="wsf-sheet-cta" onClick={() => setIsMobileFiltersOpen(false)}>
                  {ui('Show products', 'Ürünleri göster')}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return filtersContent;
}

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { exchangesApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';
import ExchangeFilterModal from '@/components/retail/ExchangeFilterModal';

interface Brand {
  id: string;
  brand_name: string;
  display_name: string;
  logo_url: string;
  user_id: string;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  wholesale_price: number;
  images: string[];
  sku: string;
  stock_quantity: number;
  category?: string;
  brand: Brand;
}

export default function ExchangeMarketplacePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Filter state
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sortBy, setSortBy] = useState('name_asc');
  const [priceRange, setPriceRange] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [inStock, setInStock] = useState('all');
  const [colors, setColors] = useState<string[]>([]);
  const [sizes, setSizes] = useState<string[]>([]);
  const [dynamicFilters, setDynamicFilters] = useState<Record<string, string[]>>({});
  const [showFilterModal, setShowFilterModal] = useState(false);

  // Categories for filter dropdown (derived from loaded products)
  const [allCategories, setAllCategories] = useState<string[]>([]);

  // Debounce search
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Load products when filters/page change
  useEffect(() => {
    loadProducts();
  }, [debouncedSearch, category, sortBy, priceRange, currentPage]);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const token = tokenStorage.getAccessToken();
      if (!token) return;

      const result = await exchangesApi.getAllExchangeableProducts(
        {
          search: debouncedSearch || undefined,
          category: category || undefined,
          sortBy,
          priceRange: priceRange || undefined,
          page: currentPage,
          limit: 24,
        },
        token,
      ) as { products?: Product[]; pagination?: { total?: number; totalPages?: number } };

      if (result && result.products) {
        setProducts(result.products);
        setTotalProducts(result.pagination?.total || 0);
        setTotalPages(result.pagination?.totalPages || 1);
        setError(null);

        // Build categories list from all products (we aggregate client-side from results)
        const cats = [...new Set(result.products.map((p: Product) => p.category).filter((c: string | undefined): c is string => !!c))].sort();
        setAllCategories(prev => {
          const merged = [...new Set([...prev, ...cats])].sort();
          return merged;
        });
      }
    } catch (error) {
      console.error('Failed to load products:', error);
      setError('Failed to load marketplace products. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClearFilters = () => {
    setSearch('');
    setCategory('');
    setSortBy('name_asc');
    setPriceRange('');
    setFilterType('all');
    setInStock('all');
    setColors([]);
    setSizes([]);
    setDynamicFilters({});
    setCurrentPage(1);
  };

  const activeFilterCount = [
    category,
    priceRange,
    sortBy !== 'name_asc' ? sortBy : '',
    inStock !== 'all' ? inStock : '',
    ...colors,
    ...sizes,
  ].filter(Boolean).length;

  const openProductDetail = (slug: string) => window.open('/retail/products/' + slug, '_blank');

  const startExchange = (product: Product) => {
    const bn = encodeURIComponent(product.brand.display_name || product.brand.brand_name);
    router.push(`/retail/dashboard/exchanges/create?retailerId=${product.brand.user_id}&brandId=${product.brand.id}&productId=${product.id}&brandName=${bn}`);
  };

  // Client-side filter for inStock (server already filters stock > 0 but user might want "all" vs strict)
  let displayProducts = products;
  if (inStock === 'true') {
    displayProducts = displayProducts.filter(p => p.stock_quantity > 0);
  }

  return (
    <div className="min-h-screen bg-gray-50/50">
      {/* Hero Header */}
      <div className="relative overflow-hidden bg-white border-b border-gray-100">
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#18181B]"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-[#FBF7F8] via-[#FBF7F8] to-transparent rounded-full -translate-y-1/2 translate-x-1/3 opacity-80"></div>
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-gradient-to-tr from-[#FBF7F8] via-[#FBF7F8] to-transparent rounded-full translate-y-1/2 -translate-x-1/3 opacity-60"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">
          <div className="flex items-center gap-3 mb-1">
            <Link href="/retail/dashboard" className="text-gray-400 hover:text-gray-600 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            </Link>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#18181B] to-[#18181B] flex items-center justify-center shadow-lg shadow-black/5">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Exchange Marketplace</h1>
              <p className="text-sm text-gray-500">Browse products available for exchange from all retailers</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <Link href="/retail/dashboard/exchanges/requests" className="group bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:shadow-md hover:border-[#EADDE2] transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-400 to-[#18181B] flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
              </div>
              <div>
                <span className="font-bold text-gray-900 text-sm">Exchange Requests</span>
                <p className="text-xs text-gray-500">View pending requests</p>
              </div>
            </div>
          </Link>
          <Link href="/retail/dashboard/exchanges/my-exchanges" className="group bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:shadow-md hover:border-[#EADDE2] transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#18181B] to-[#18181B] flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
              </div>
              <div>
                <span className="font-bold text-gray-900 text-sm">My Exchanges</span>
                <p className="text-xs text-gray-500">Track active exchanges</p>
              </div>
            </div>
          </Link>
          <Link href="/retail/dashboard/exchanges/history" className="group bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:shadow-md hover:border-[#EADDE2] transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <div>
                <span className="font-bold text-gray-900 text-sm">Exchange History</span>
                <p className="text-xs text-gray-500">View past exchanges</p>
              </div>
            </div>
          </Link>
        </div>

        {/* Error State */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-2xl p-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center">
                <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>
              </div>
              <div>
                <p className="font-semibold text-sm text-red-800">Something went wrong</p>
                <p className="text-xs text-red-600">{error}</p>
              </div>
            </div>
            <button
              onClick={() => { setError(null); loadProducts(); }}
              className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-red-500 to-red-600 rounded-xl hover:from-red-600 hover:to-red-700 transition-all shadow-sm"
            >
              Retry
            </button>
          </div>
        )}

        {/* Products Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#18181B] to-[#18181B] flex items-center justify-center shadow-lg">
                  <svg className="w-4.5 h-4.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">Available for Exchange</h3>
                  <p className="text-xs text-gray-500">{totalProducts} products from all retailers</p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6">
            {/* Search + Filters row */}
            <div className="flex items-center gap-2 mb-6">
              <div className="relative flex-1">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                <input
                  type="text"
                  placeholder="Search products..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                  className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#7A2E4A] focus:bg-white transition-all"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowFilterModal(true)}
                className="relative flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 hover:border-[#D9C2CB] transition-all shadow-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
                </svg>
                Filters
                {activeFilterCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[#18181B] !text-white text-[10px] font-bold rounded-full flex items-center justify-center">{activeFilterCount}</span>
                )}
              </button>
            </div>

            {/* Filter Modal */}
            <ExchangeFilterModal
              isOpen={showFilterModal}
              onClose={() => setShowFilterModal(false)}
              search={search}
              onSearchChange={(v) => { setSearch(v); setCurrentPage(1); }}
              category={category}
              onCategoryChange={(v) => { setCategory(v); setCurrentPage(1); }}
              sortBy={sortBy}
              onSortChange={(v) => { setSortBy(v); setCurrentPage(1); }}
              priceRange={priceRange}
              onPriceRangeChange={(v) => { setPriceRange(v); setCurrentPage(1); }}
              filterType={filterType}
              onFilterTypeChange={setFilterType}
              inStock={inStock}
              onInStockChange={setInStock}
              categories={allCategories}
              colors={colors}
              onColorToggle={(c) => setColors(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c])}
              sizes={sizes}
              onSizeToggle={(s) => setSizes(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s])}
              dynamicFilters={dynamicFilters}
              onDynamicFilterChange={(key, values) => setDynamicFilters(prev => ({ ...prev, [key]: values }))}
              accent="purple"
              onClearAll={handleClearFilters}
            />

            {/* Loading State */}
            {loading && products.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="w-12 h-12 border-4 border-[#EADDE2] border-t-[#7A2E4A] rounded-full animate-spin"></div>
                <p className="text-sm text-gray-500 font-medium mt-3">Loading products...</p>
              </div>
            ) : displayProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="w-16 h-16 bg-gradient-to-br from-[#F5ECEF] to-[#F5ECEF] rounded-full flex items-center justify-center mb-4">
                  <svg className="w-8 h-8 text-[#B07A8F]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
                </div>
                <p className="text-sm font-medium text-gray-700 mb-1">No products found</p>
                <p className="text-xs text-gray-500 mb-4">Try adjusting your search or filters</p>
                {(search || category || priceRange) && (
                  <button onClick={handleClearFilters} className="px-4 py-2 bg-[#FBF7F8] text-[#7A2E4A] rounded-xl text-xs font-semibold hover:bg-[#F5ECEF] transition-all">
                    Clear All Filters
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Products Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {displayProducts.map((product) => (
                    <div key={product.id} className="group rounded-xl border-2 border-gray-100 overflow-hidden transition-all duration-300 flex flex-col hover:border-gray-200 hover:shadow-md">
                      <div className="relative cursor-pointer" onClick={() => openProductDetail(product.slug || product.id)}>
                        {product.images?.[0] ? (
                          <img src={product.images[0]} alt={product.name} className="w-full h-28 object-cover group-hover:scale-105 transition-transform duration-500" />
                        ) : (
                          <div className="w-full h-28 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                            <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                          </div>
                        )}
                        {product.category && <span className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm text-[9px] font-semibold text-[#7A2E4A] px-1.5 py-0.5 rounded-md shadow-sm">{product.category}</span>}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-2">
                          <span className="text-white text-[10px] font-medium bg-white/20 backdrop-blur-sm px-2 py-0.5 rounded-full">View Details</span>
                        </div>
                      </div>
                      <div className="p-3 flex flex-col flex-1">
                        {/* Brand badge */}
                        <div className="flex items-center gap-1.5 mb-1.5">
                          {product.brand.logo_url ? (
                            <img src={product.brand.logo_url} alt={product.brand.display_name || product.brand.brand_name} className="w-4 h-4 rounded-full object-cover border border-gray-200" />
                          ) : (
                            <div className="w-4 h-4 rounded-full bg-gradient-to-br from-[#18181B] to-[#18181B] flex items-center justify-center">
                              <span className="text-[7px] text-white font-bold">{(product.brand.display_name || product.brand.brand_name || '?')[0]?.toUpperCase()}</span>
                            </div>
                          )}
                          <span className="text-[10px] text-gray-500 font-medium truncate">{product.brand.display_name || product.brand.brand_name}</span>
                        </div>
                        <h5 className="font-medium text-gray-900 text-xs line-clamp-2 min-h-[2.5rem]">{product.name}</h5>
                        <div className="flex justify-between items-center mb-2.5 mt-auto pt-1.5">
                          <span className="text-sm font-bold bg-gradient-to-r from-[#18181B] to-[#18181B] bg-clip-text text-transparent">{'\u20BA'}{product.wholesale_price}</span>
                          <span className="text-[10px] text-gray-400">Stock: {product.stock_quantity}</span>
                        </div>
                        <button
                          onClick={(e) => { e.stopPropagation(); startExchange(product); }}
                          className="w-full px-3 py-1.5 text-xs rounded-lg font-semibold transition-all bg-gradient-to-r from-[#18181B] to-[#18181B] text-white hover:from-[#18181B] hover:to-black shadow-sm"
                        >
                          Start Exchange
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                    </button>
                    {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                      let pageNum: number;
                      if (totalPages <= 7) {
                        pageNum = i + 1;
                      } else if (currentPage <= 4) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 3) {
                        pageNum = totalPages - 6 + i;
                      } else {
                        pageNum = currentPage - 3 + i;
                      }
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setCurrentPage(pageNum)}
                          className={'px-3 py-1.5 text-xs font-medium rounded-lg transition-all ' + (currentPage === pageNum ? 'bg-gradient-to-r from-[#18181B] to-[#18181B] text-white shadow-md' : 'text-gray-700 bg-white border border-gray-200 hover:bg-gray-50')}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                    </button>
                    <span className="text-xs text-gray-400 ml-2">Page {currentPage} of {totalPages}</span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

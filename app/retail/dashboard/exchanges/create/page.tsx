'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { exchangesApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';
import ExchangeFilterModal from '@/components/retail/ExchangeFilterModal';

interface Product {
  id: string;
  name: string;
  slug: string;
  wholesale_price: number;
  images: string[];
  sku: string;
  stock_quantity: number;
  category?: string;
}

interface Address {
  id: string;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
}

interface SelectedProduct {
  product: Product;
  quantity: number;
}

export default function CreateExchangePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="w-12 h-12 border-4 border-[#EADDE2] border-t-[#7A2E4A] rounded-full animate-spin"></div></div>}>
      <CreateExchangePageContent />
    </Suspense>
  );
}

function CreateExchangePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const retailerId = searchParams.get('retailerId');
  const brandId = searchParams.get('brandId');
  const preSelectProductId = searchParams.get('productId');
  const urlBrandName = searchParams.get('brandName');

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [myProducts, setMyProducts] = useState<Product[]>([]);
  const [retailerProducts, setRetailerProducts] = useState<Product[]>([]);
  const [selectedMyProducts, setSelectedMyProducts] = useState<SelectedProduct[]>([]);
  const [selectedRetailerProducts, setSelectedRetailerProducts] = useState<SelectedProduct[]>([]);
  const [offerMode, setOfferMode] = useState<'all' | 'specific'>('all');
  const [brandName, setBrandName] = useState(urlBrandName || '');
  const [retailerPage, setRetailerPage] = useState(1);
  const [retailerTotalPages, setRetailerTotalPages] = useState(1);
  const [retailerProductCount, setRetailerProductCount] = useState(0);
  const [serverCategories, setServerCategories] = useState<string[]>([]);
  const [loadingRetailerProducts, setLoadingRetailerProducts] = useState(false);
  const [minExchangeValue, setMinExchangeValue] = useState<number>(0);
  const [myProductSearch, setMyProductSearch] = useState('');
  const [retailerProductSearch, setRetailerProductSearch] = useState('');
  const [retailerCategory, setRetailerCategory] = useState('');
  const [retailerSort, setRetailerSort] = useState('name_asc');
  const [retailerPriceRange, setRetailerPriceRange] = useState('');
  const [myCategory, setMyCategory] = useState('');
  const [mySort, setMySort] = useState('name_asc');
  const [myPriceRange, setMyPriceRange] = useState('');
  const [retailerColors, setRetailerColors] = useState<string[]>([]);
  const [retailerSizes, setRetailerSizes] = useState<string[]>([]);
  const [myColors, setMyColors] = useState<string[]>([]);
  const [mySizes, setMySizes] = useState<string[]>([]);
  const [retailerFilterType, setRetailerFilterType] = useState('all');
  const [retailerInStock, setRetailerInStock] = useState('all');
  const [myFilterType, setMyFilterType] = useState('all');
  const [myInStock, setMyInStock] = useState('all');
  const [retailerDynamicFilters, setRetailerDynamicFilters] = useState<Record<string, string[]>>({});
  const [myDynamicFilters, setMyDynamicFilters] = useState<Record<string, string[]>>({});
  const [showRetailerFilterModal, setShowRetailerFilterModal] = useState(false);
  const [showMyFilterModal, setShowMyFilterModal] = useState(false);
  const [myAddresses, setMyAddresses] = useState<Address[]>([]);
  const [selectedMyAddress, setSelectedMyAddress] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!retailerId || !brandId) { router.push('/retail/dashboard/exchanges'); return; }
    loadInitialData();
  }, [retailerId, brandId]);

  // Server-side fetch for retailer products with filters + pagination
  const loadRetailerProducts = async (page = 1) => {
    try {
      setLoadingRetailerProducts(true);
      const token = tokenStorage.getAccessToken();
      if (!token || !brandId) return;
      const res: any = await exchangesApi.getRetailerProducts(
        brandId,
        { search: retailerProductSearch || undefined, category: retailerCategory || undefined, sortBy: retailerSort, priceRange: retailerPriceRange || undefined, page, limit: 24 },
        token,
      );
      const rpList = Array.isArray(res?.products) ? res.products : [];
      setRetailerProducts(rpList);
      setRetailerPage(res?.pagination?.page || 1);
      setRetailerTotalPages(res?.pagination?.totalPages || 1);
      setRetailerProductCount(res?.pagination?.total || 0);
      if (res?.categories) setServerCategories(res.categories);
      if (res?.brandName && !brandName) setBrandName(res.brandName);
      return rpList;
    } catch (error) {
      console.error('Failed to load retailer products:', error);
      return [];
    } finally {
      setLoadingRetailerProducts(false);
    }
  };

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      const [myProductsRes, myAddressesRes] = await Promise.all([
        exchangesApi.getMyProducts(token),
        exchangesApi.getAddresses(token),
      ]);
      setMyProducts(Array.isArray(myProductsRes) ? myProductsRes : []);
      setMyAddresses(Array.isArray(myAddressesRes) ? myAddressesRes : []);
      const defaultAddress = (Array.isArray(myAddressesRes) ? myAddressesRes : []).find((a: Address) => a.is_default);
      if (defaultAddress) setSelectedMyAddress(defaultAddress.id);

      // Load retailer products and pre-select
      const rpList = await loadRetailerProducts(1);
      if (preSelectProductId && rpList && rpList.length > 0) {
        const target = rpList.find((p: Product) => p.id === preSelectProductId);
        if (target) {
          setSelectedRetailerProducts([{ product: target, quantity: 1 }]);
        }
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      setMessage({ type: 'error', text: 'Failed to load exchange data' });
    } finally {
      setLoading(false);
    }
  };

  // Refetch retailer products when filters change (debounced for search)
  useEffect(() => {
    if (!brandId || loading) return;
    const timer = setTimeout(() => { loadRetailerProducts(1); }, retailerProductSearch ? 400 : 0);
    return () => clearTimeout(timer);
  }, [retailerProductSearch, retailerCategory, retailerSort, retailerPriceRange]);

  const handleAddMyProduct = (product: Product) => {
    if (selectedMyProducts.find(p => p.product.id === product.id)) return;
    setSelectedMyProducts([...selectedMyProducts, { product, quantity: 1 }]);
  };
  const handleAddRetailerProduct = (product: Product) => {
    if (selectedRetailerProducts.find(p => p.product.id === product.id)) return;
    setSelectedRetailerProducts([...selectedRetailerProducts, { product, quantity: 1 }]);
  };
  const handleRemoveMyProduct = (productId: string) => setSelectedMyProducts(selectedMyProducts.filter(p => p.product.id !== productId));
  const handleRemoveRetailerProduct = (productId: string) => setSelectedRetailerProducts(selectedRetailerProducts.filter(p => p.product.id !== productId));
  const handleUpdateQuantity = (productId: string, quantity: number, isMine: boolean) => {
    if (quantity < 1) return;
    if (isMine) setSelectedMyProducts(selectedMyProducts.map(p => p.product.id === productId ? { ...p, quantity } : p));
    else setSelectedRetailerProducts(selectedRetailerProducts.map(p => p.product.id === productId ? { ...p, quantity } : p));
  };
  const calculateTotal = (products: SelectedProduct[]) => products.reduce((sum, p) => sum + (p.product.wholesale_price * p.quantity), 0);

  const handleClearRetailerFilters = () => {
    setRetailerProductSearch('');
    setRetailerCategory('');
    setRetailerSort('name_asc');
    setRetailerPriceRange('');
    setRetailerFilterType('all');
    setRetailerInStock('all');
    setRetailerColors([]);
    setRetailerSizes([]);
    setRetailerDynamicFilters({});
  };

  const handleClearMyFilters = () => {
    setMyProductSearch('');
    setMyCategory('');
    setMySort('name_asc');
    setMyPriceRange('');
    setMyFilterType('all');
    setMyInStock('all');
    setMyColors([]);
    setMySizes([]);
    setMyDynamicFilters({});
  };

  const handleSubmit = async () => {
    try {
      if (selectedRetailerProducts.length === 0) { setMessage({ type: 'error', text: 'Please select products you want to receive' }); setTimeout(() => setMessage(null), 3000); return; }
      if (offerMode === 'specific' && selectedMyProducts.length === 0) { setMessage({ type: 'error', text: 'Please select products to offer, or switch to "Offer All Products"' }); setTimeout(() => setMessage(null), 3000); return; }
      if (!selectedMyAddress) { setMessage({ type: 'error', text: 'Please select your shipping address' }); setTimeout(() => setMessage(null), 3000); return; }
      setLoading(true);
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      const isOfferAll = offerMode === 'all';
      const exchangeData: any = {
        receiverId: retailerId!,
        receiverItems: selectedRetailerProducts.map(p => ({ productId: p.product.id, productName: p.product.name, productImageUrl: p.product.images?.[0] || '', sku: p.product.sku || '', quantity: p.quantity, unitPrice: p.product.wholesale_price || 0, totalPrice: (p.product.wholesale_price || 0) * p.quantity })),
        initiatorAddressId: selectedMyAddress, initiatorNotes: notes, offerAllProducts: isOfferAll, minExchangeValue: isOfferAll ? minExchangeValue : 0,
      };
      if (!isOfferAll) {
        exchangeData.initiatorItems = selectedMyProducts.map(p => ({ productId: p.product.id, productName: p.product.name, productImageUrl: p.product.images?.[0] || '', sku: p.product.sku || '', quantity: p.quantity, unitPrice: p.product.wholesale_price || 0, totalPrice: (p.product.wholesale_price || 0) * p.quantity }));
      }
      await exchangesApi.createExchange(exchangeData, token);
      setMessage({ type: 'success', text: 'Exchange request created successfully!' });
      setTimeout(() => router.push('/retail/dashboard/exchanges/my-exchanges'), 1500);
    } catch (error) {
      console.error('Failed to create exchange:', error);
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Failed to create exchange request' });
      setTimeout(() => setMessage(null), 3000);
    } finally { setLoading(false); }
  };

  const myTotal = offerMode === 'specific' ? calculateTotal(selectedMyProducts) : 0;
  const retailerTotal = calculateTotal(selectedRetailerProducts);
  const priceDifference = Math.abs(retailerTotal - myTotal);
  const retailerCategories = serverCategories.length > 0 ? serverCategories : [...new Set(retailerProducts.map(p => p.category).filter((c): c is string => !!c))].sort();
  const myCategories = [...new Set(myProducts.map(p => p.category).filter((c): c is string => !!c))].sort();

  const applyFilters = (products: Product[], search: string, category: string, sort: string, priceRange: string, filterType: string = 'all', inStock: string = 'all', colors: string[] = [], sizes: string[] = [], dynamicFilters: Record<string, string[]> = {}) => {
    let result = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
    if (category) result = result.filter(p => p.category === category);
    if (priceRange) {
      const [min, max] = priceRange.split('-').map(Number);
      result = result.filter(p => p.wholesale_price >= min && (max ? p.wholesale_price <= max : true));
    }
    if (inStock === 'true') {
      result = result.filter(p => p.stock_quantity > 0);
    }
    // Color / size filtering is not applicable at product-level for now
    result.sort((a, b) => {
      switch (sort) {
        case 'name_desc': return b.name.localeCompare(a.name);
        case 'price_asc': return a.wholesale_price - b.wholesale_price;
        case 'price_desc': return b.wholesale_price - a.wholesale_price;
        default: return a.name.localeCompare(b.name);
      }
    });
    return result;
  };

  // Retailer products are now server-side filtered, so just use retailerProducts directly
  const filteredRetailerProducts = retailerProducts;
  const filteredMyProducts = applyFilters(myProducts, myProductSearch, myCategory, mySort, myPriceRange, myFilterType, myInStock, myColors, mySizes, myDynamicFilters);
  const canProceedStep1 = selectedRetailerProducts.length > 0 && (offerMode === 'all' || selectedMyProducts.length > 0);

  const openProductDetail = (slug: string) => window.open('/retail/products/' + slug, '_blank');

  if (loading && step === 1 && myProducts.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-[#EADDE2] border-t-[#7A2E4A] rounded-full animate-spin"></div>
          <p className="text-sm text-gray-500 font-medium">Loading exchange data...</p>
        </div>
      </div>
    );
  }

  const STEPS = [
    { num: 1, label: 'Select Products', icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' },
    { num: 2, label: 'Address & Notes', icon: 'M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z' },
    { num: 3, label: 'Review & Submit', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
  ];

  return (
    <div className="min-h-screen bg-gray-50/50">
      {/* Hero Header */}
      <div className="relative overflow-hidden bg-white border-b border-gray-100">
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#18181B]"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-[#FBF7F8] via-[#FBF7F8] to-transparent rounded-full -translate-y-1/2 translate-x-1/3 opacity-80"></div>
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-gradient-to-tr from-[#FBF7F8] via-[#FBF7F8] to-transparent rounded-full translate-y-1/2 -translate-x-1/3 opacity-60"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">
          <div className="flex items-center gap-3 mb-2">
            <button onClick={() => router.push('/retail/dashboard/exchanges')} className="text-gray-400 hover:text-gray-600 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            </button>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#18181B] to-[#18181B] flex items-center justify-center shadow-lg shadow-black/5">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Create Exchange</h1>
          </div>
          <p className="mt-1 text-gray-500 text-sm ml-[84px]">Select products and configure your exchange request{brandName ? ` with ${brandName}` : ''}</p>

          {/* Progress Steps */}
          <div className="mt-8 flex items-center justify-center gap-0">
            {STEPS.map((s, i) => (
              <div key={s.num} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div className={'w-11 h-11 rounded-xl flex items-center justify-center transition-all ' + (step >= s.num ? 'bg-gradient-to-br from-[#18181B] to-[#18181B] text-white shadow-lg shadow-black/5' : 'bg-gray-100 text-gray-400')}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={s.icon} /></svg>
                  </div>
                  <span className={'text-xs mt-2 font-medium ' + (step >= s.num ? 'text-gray-900' : 'text-gray-400')}>{s.label}</span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={'w-20 sm:w-32 h-0.5 mx-3 rounded-full mt-[-20px] ' + (step > s.num ? 'bg-gradient-to-r from-[#18181B] to-[#18181B]' : 'bg-gray-200')}></div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 -mt-4 relative z-10">
        {/* Messages */}
        {message && (
          <div className={'mb-6 p-4 rounded-xl border flex items-center gap-3 ' + (message.type === 'success' ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200')}>
            <div className={'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ' + (message.type === 'success' ? 'bg-emerald-100' : 'bg-red-100')}>
              <svg className={'w-4 h-4 ' + (message.type === 'success' ? 'text-emerald-600' : 'text-red-600')} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={message.type === 'success' ? 'M5 13l4 4L19 7' : 'M6 18L18 6M6 6l12 12'} />
              </svg>
            </div>
            <p className={'text-sm font-medium ' + (message.type === 'success' ? 'text-emerald-800' : 'text-red-800')}>{message.text}</p>
          </div>
        )}

        {/* Step 1: Select Products */}
        {step === 1 && (
          <div className="space-y-6">
            {/* Products You Want */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center gap-3 mb-1">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#18181B] to-[#18181B] flex items-center justify-center shadow-lg">
                    <svg className="w-4.5 h-4.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 13l-5 5m0 0l-5-5m5 5V6" /></svg>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900">Products You Want</h3>
                    <p className="text-xs text-gray-500">Select from the retailer's catalog</p>
                  </div>
                </div>
              </div>
              <div className="p-6">
                {/* Filters row: search + filters button */}
                <div className="flex items-center gap-2 mb-6">
                  <div className="relative flex-1">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                    <input type="text" placeholder="Search products..." value={retailerProductSearch}
                      onChange={(e) => setRetailerProductSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#7A2E4A] focus:bg-white transition-all" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRetailerFilterModal(true)}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 hover:border-[#D9C2CB] transition-all shadow-sm"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
                    </svg>
                    Filters
                  </button>
                </div>

                {/* Filter Modal */}
                <ExchangeFilterModal
                  isOpen={showRetailerFilterModal}
                  onClose={() => setShowRetailerFilterModal(false)}
                  search={retailerProductSearch}
                  onSearchChange={setRetailerProductSearch}
                  category={retailerCategory}
                  onCategoryChange={setRetailerCategory}
                  sortBy={retailerSort}
                  onSortChange={setRetailerSort}
                  priceRange={retailerPriceRange}
                  onPriceRangeChange={setRetailerPriceRange}
                  filterType={retailerFilterType}
                  onFilterTypeChange={setRetailerFilterType}
                  inStock={retailerInStock}
                  onInStockChange={setRetailerInStock}
                  categories={retailerCategories}
                  colors={retailerColors}
                  onColorToggle={(c) => setRetailerColors(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c])}
                  sizes={retailerSizes}
                  onSizeToggle={(s) => setRetailerSizes(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s])}
                  dynamicFilters={retailerDynamicFilters}
                  onDynamicFilterChange={(key, values) => setRetailerDynamicFilters(prev => ({ ...prev, [key]: values }))}
                  accent="purple"
                  onClearAll={handleClearRetailerFilters}
                />

                {/* Products Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {filteredRetailerProducts.map((product) => {
                    const isSelected = selectedRetailerProducts.some(p => p.product.id === product.id);
                    return (
                      <div key={product.id} className={'group rounded-xl border-2 overflow-hidden transition-all duration-300 flex flex-col ' + (isSelected ? 'border-[#7A2E4A] bg-[#FBF7F8]/50 shadow-md shadow-black/5' : 'border-gray-100 hover:border-gray-200 hover:shadow-md')}>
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
                          {isSelected && <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#18181B] flex items-center justify-center shadow"><svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg></div>}
                        </div>
                        <div className="p-3 flex flex-col flex-1">
                          <h5 className="font-medium text-gray-900 text-xs line-clamp-2 min-h-[2.5rem]">{product.name}</h5>
                          <div className="flex justify-between items-center mb-2.5 mt-auto pt-1.5">
                            <span className="text-sm font-bold bg-gradient-to-r from-[#18181B] to-[#18181B] bg-clip-text text-transparent">{'\u20BA'}{product.wholesale_price}</span>
                            <span className="text-[10px] text-gray-400">Stock: {product.stock_quantity}</span>
                          </div>
                          <button onClick={(e) => { e.stopPropagation(); isSelected ? handleRemoveRetailerProduct(product.id) : handleAddRetailerProduct(product); }}
                            className={'w-full px-3 py-1.5 text-xs rounded-lg font-semibold transition-all ' + (isSelected ? 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100' : 'bg-gradient-to-r from-[#18181B] to-[#18181B] text-white hover:from-[#18181B] hover:to-black shadow-sm')}>
                            {isSelected ? 'Remove' : 'Add to Exchange'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Loading overlay for server-side refetch */}
                {loadingRetailerProducts && (
                  <div className="flex items-center justify-center py-6">
                    <div className="w-6 h-6 border-3 border-[#EADDE2] border-t-[#7A2E4A] rounded-full animate-spin"></div>
                    <span className="ml-2 text-xs text-gray-500">Loading products...</span>
                  </div>
                )}

                {/* Pagination Controls */}
                {retailerTotalPages > 1 && (
                  <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100">
                    <p className="text-xs text-gray-500">
                      Showing {((retailerPage - 1) * 24) + 1}–{Math.min(retailerPage * 24, retailerProductCount)} of {retailerProductCount} products
                    </p>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => loadRetailerProducts(retailerPage - 1)}
                        disabled={retailerPage <= 1 || loadingRetailerProducts}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                      >
                        ← Prev
                      </button>
                      {Array.from({ length: Math.min(retailerTotalPages, 5) }, (_, i) => {
                        let pageNum: number;
                        if (retailerTotalPages <= 5) {
                          pageNum = i + 1;
                        } else if (retailerPage <= 3) {
                          pageNum = i + 1;
                        } else if (retailerPage >= retailerTotalPages - 2) {
                          pageNum = retailerTotalPages - 4 + i;
                        } else {
                          pageNum = retailerPage - 2 + i;
                        }
                        return (
                          <button
                            key={pageNum}
                            onClick={() => loadRetailerProducts(pageNum)}
                            disabled={loadingRetailerProducts}
                            className={'px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ' + (pageNum === retailerPage ? 'bg-gradient-to-r from-[#18181B] to-[#18181B] text-white shadow-sm' : 'border border-gray-200 hover:bg-gray-50')}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                      <button
                        onClick={() => loadRetailerProducts(retailerPage + 1)}
                        disabled={retailerPage >= retailerTotalPages || loadingRetailerProducts}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                      >
                        Next →
                      </button>
                    </div>
                  </div>
                )}
                {/* Selected Summary */}
                {selectedRetailerProducts.length > 0 && (
                  <div className="mt-6 pt-5 border-t border-gray-100">
                    <h4 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#F5ECEF] text-[#7A2E4A] flex items-center justify-center text-xs font-bold">{selectedRetailerProducts.length}</span>
                      Selected Products
                    </h4>
                    <div className="space-y-2">
                      {selectedRetailerProducts.map((item) => (
                        <div key={item.product.id} className="flex items-center justify-between bg-[#FBF7F8]/70 p-3 rounded-xl border border-[#EADDE2]/50">
                          <div className="flex items-center gap-3">
                            {item.product.images?.[0] && <img src={item.product.images[0]} alt={item.product.name} className="w-10 h-10 object-cover rounded-lg" />}
                            <div>
                              <p className="font-medium text-sm text-gray-900">{item.product.name}</p>
                              <p className="text-xs text-gray-500">{'\u20BA'}{item.product.wholesale_price} each</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="flex items-center bg-white rounded-lg border border-gray-200">
                              <button onClick={() => handleUpdateQuantity(item.product.id, item.quantity - 1, false)} className="px-2 py-1 text-gray-500 hover:text-gray-700">-</button>
                              <span className="px-2 py-1 text-sm font-medium min-w-[2rem] text-center">{item.quantity}</span>
                              <button onClick={() => handleUpdateQuantity(item.product.id, item.quantity + 1, false)} className="px-2 py-1 text-gray-500 hover:text-gray-700">+</button>
                            </div>
                            <span className="text-sm font-bold text-[#7A2E4A] w-20 text-right">{'\u20BA'}{(item.product.wholesale_price * item.quantity).toFixed(2)}</span>
                            <button onClick={() => handleRemoveRetailerProduct(item.product.id)} className="text-red-400 hover:text-red-600 transition-colors">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                          </div>
                        </div>
                      ))}
                      <div className="text-right pt-2">
                        <span className="text-sm text-gray-500">Total: </span>
                        <span className="text-xl font-bold bg-gradient-to-r from-[#18181B] to-[#18181B] bg-clip-text text-transparent">{'\u20BA'}{retailerTotal.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* What You Offer */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center gap-3 mb-1">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg">
                    <svg className="w-4.5 h-4.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" /></svg>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900">What You Offer</h3>
                    <p className="text-xs text-gray-500">Choose how to offer your products</p>
                  </div>
                </div>
              </div>
              <div className="p-6">
                {/* Offer Mode Toggle */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                  <button onClick={() => setOfferMode('all')}
                    className={'relative p-5 rounded-xl border-2 text-left transition-all ' + (offerMode === 'all' ? 'border-[#7A2E4A] bg-gradient-to-br from-[#FBF7F8] to-[#FBF7F8] shadow-md' : 'border-gray-200 hover:border-gray-300')}>
                    {offerMode === 'all' && <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-[#18181B] flex items-center justify-center"><svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg></div>}
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#18181B] to-[#18181B] flex items-center justify-center mb-3 shadow-md">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
                    </div>
                    <span className="font-bold text-gray-900 text-sm block">Offer All Products</span>
                    <p className="text-xs text-gray-500 mt-1">Let them pick from your catalog</p>
                  </button>
                  <button onClick={() => setOfferMode('specific')}
                    className={'relative p-5 rounded-xl border-2 text-left transition-all ' + (offerMode === 'specific' ? 'border-[#7A2E4A] bg-gradient-to-br from-[#FBF7F8] to-[#FBF7F8] shadow-md' : 'border-gray-200 hover:border-gray-300')}>
                    {offerMode === 'specific' && <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-[#18181B] flex items-center justify-center"><svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg></div>}
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center mb-3 shadow-md">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
                    </div>
                    <span className="font-bold text-gray-900 text-sm block">Select Specific</span>
                    <p className="text-xs text-gray-500 mt-1">Choose exactly what to offer</p>
                  </button>
                </div>

                {/* Offer All - Min Value */}
                {offerMode === 'all' && (
                  <div className="bg-gradient-to-br from-[#FBF7F8] via-[#FBF7F8] to-[#FBF7F8] rounded-xl p-5 border border-[#EADDE2]">
                    <div className="flex items-center gap-2.5 mb-3">
                      <div className="w-8 h-8 rounded-lg bg-[#F5ECEF] flex items-center justify-center">
                        <svg className="w-4 h-4 text-[#7A2E4A]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      </div>
                      <h4 className="font-bold text-gray-900 text-sm">Minimum Exchange Value</h4>
                    </div>
                    <p className="text-xs text-gray-600 mb-3">The other retailer must pick at least this value. You pay the difference as COD.</p>
                    <div className="flex items-center gap-2 bg-white rounded-lg p-1 border border-[#EADDE2] w-fit">
                      <span className="text-sm font-semibold text-gray-500 pl-3">{'\u20BA'}</span>
                      <input type="number" min="0" step="10" value={minExchangeValue}
                        onChange={(e) => setMinExchangeValue(Math.max(0, parseFloat(e.target.value) || 0))}
                        className="w-32 px-2 py-2 text-lg font-bold focus:outline-none" placeholder="0" />
                    </div>
                    {retailerTotal > 0 && minExchangeValue > 0 && (
                      <div className="mt-3 flex items-center gap-4 text-xs">
                        <span className="text-gray-500">Want: <strong className="text-gray-900">{'\u20BA'}{retailerTotal.toFixed(2)}</strong></span>
                        <span className="text-gray-300">|</span>
                        <span className="text-gray-500">Min exchange: <strong className="text-gray-900">{'\u20BA'}{minExchangeValue.toFixed(2)}</strong></span>
                        <span className="text-gray-300">|</span>
                        <span className="text-gray-500">Max COD: <strong className="text-[#7A2E4A]">{'\u20BA'}{Math.max(0, retailerTotal - minExchangeValue).toFixed(2)}</strong></span>
                      </div>
                    )}
                    <p className="text-[11px] text-gray-400 mt-2">{myProducts.length} products in catalog worth {'\u20BA'}{myProducts.reduce((s, p) => s + p.wholesale_price * p.stock_quantity, 0).toFixed(2)} total</p>
                  </div>
                )}

                {/* Specific Products */}
                {offerMode === 'specific' && (
                  <>
                    {/* Filters row: search + filters button */}
                    <div className="flex items-center gap-2 mb-6">
                      <div className="relative flex-1">
                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                        <input type="text" placeholder="Search products..." value={myProductSearch}
                          onChange={(e) => setMyProductSearch(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all" />
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowMyFilterModal(true)}
                        className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 hover:border-emerald-300 transition-all shadow-sm"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
                        </svg>
                        Filters
                      </button>
                    </div>

                    {/* Filter Modal */}
                    <ExchangeFilterModal
                      isOpen={showMyFilterModal}
                      onClose={() => setShowMyFilterModal(false)}
                      search={myProductSearch}
                      onSearchChange={setMyProductSearch}
                      category={myCategory}
                      onCategoryChange={setMyCategory}
                      sortBy={mySort}
                      onSortChange={setMySort}
                      priceRange={myPriceRange}
                      onPriceRangeChange={setMyPriceRange}
                      filterType={myFilterType}
                      onFilterTypeChange={setMyFilterType}
                      inStock={myInStock}
                      onInStockChange={setMyInStock}
                      categories={myCategories}
                      colors={myColors}
                      onColorToggle={(c) => setMyColors(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c])}
                      sizes={mySizes}
                      onSizeToggle={(s) => setMySizes(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s])}
                      dynamicFilters={myDynamicFilters}
                      onDynamicFilterChange={(key, values) => setMyDynamicFilters(prev => ({ ...prev, [key]: values }))}
                      accent="emerald"
                      onClearAll={handleClearMyFilters}
                    />

                    {/* Products Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                      {filteredMyProducts.map((product) => {
                        const isSelected = selectedMyProducts.some(p => p.product.id === product.id);
                        return (
                          <div key={product.id} className={'group rounded-xl border-2 overflow-hidden transition-all duration-300 flex flex-col ' + (isSelected ? 'border-emerald-400 bg-emerald-50/50 shadow-md shadow-emerald-100' : 'border-gray-100 hover:border-gray-200 hover:shadow-md')}>
                            <div className="relative cursor-pointer" onClick={() => openProductDetail(product.slug || product.id)}>
                              {product.images?.[0] ? (
                                <img src={product.images[0]} alt={product.name} className="w-full h-28 object-cover group-hover:scale-105 transition-transform duration-500" />
                              ) : (
                                <div className="w-full h-28 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                                  <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                </div>
                              )}
                              {product.category && <span className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm text-[9px] font-semibold text-emerald-700 px-1.5 py-0.5 rounded-md shadow-sm">{product.category}</span>}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-2">
                                <span className="text-white text-[10px] font-medium bg-white/20 backdrop-blur-sm px-2 py-0.5 rounded-full">View Details</span>
                              </div>
                              {isSelected && <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center shadow"><svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg></div>}
                            </div>
                            <div className="p-3 flex flex-col flex-1">
                              <h5 className="font-medium text-gray-900 text-xs line-clamp-2 min-h-[2.5rem]">{product.name}</h5>
                              <div className="flex justify-between items-center mb-2.5 mt-auto pt-1.5">
                                <span className="text-sm font-bold text-emerald-600">{'\u20BA'}{product.wholesale_price}</span>
                                <span className="text-[10px] text-gray-400">Stock: {product.stock_quantity}</span>
                              </div>
                              <button onClick={(e) => { e.stopPropagation(); isSelected ? handleRemoveMyProduct(product.id) : handleAddMyProduct(product); }}
                                className={'w-full px-3 py-1.5 text-xs rounded-lg font-semibold transition-all ' + (isSelected ? 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100' : 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:from-emerald-600 hover:to-teal-700 shadow-sm')}>
                                {isSelected ? 'Remove' : 'Offer This'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {selectedMyProducts.length > 0 && (
                      <div className="mt-6 pt-5 border-t border-gray-100">
                        <h4 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs font-bold">{selectedMyProducts.length}</span>
                          Products You're Offering
                        </h4>
                        <div className="space-y-2">
                          {selectedMyProducts.map((item) => (
                            <div key={item.product.id} className="flex items-center justify-between bg-emerald-50/70 p-3 rounded-xl border border-emerald-100/50">
                              <div className="flex items-center gap-3">
                                {item.product.images?.[0] && <img src={item.product.images[0]} alt={item.product.name} className="w-10 h-10 object-cover rounded-lg" />}
                                <div>
                                  <p className="font-medium text-sm text-gray-900">{item.product.name}</p>
                                  <p className="text-xs text-gray-500">{'\u20BA'}{item.product.wholesale_price} each</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="flex items-center bg-white rounded-lg border border-gray-200">
                                  <button onClick={() => handleUpdateQuantity(item.product.id, item.quantity - 1, true)} className="px-2 py-1 text-gray-500 hover:text-gray-700">-</button>
                                  <span className="px-2 py-1 text-sm font-medium min-w-[2rem] text-center">{item.quantity}</span>
                                  <button onClick={() => handleUpdateQuantity(item.product.id, item.quantity + 1, true)} className="px-2 py-1 text-gray-500 hover:text-gray-700">+</button>
                                </div>
                                <span className="text-sm font-bold text-emerald-700 w-20 text-right">{'\u20BA'}{(item.product.wholesale_price * item.quantity).toFixed(2)}</span>
                                <button onClick={() => handleRemoveMyProduct(item.product.id)} className="text-red-400 hover:text-red-600 transition-colors">
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                </button>
                              </div>
                            </div>
                          ))}
                          <div className="text-right pt-2">
                            <span className="text-sm text-gray-500">Total: </span>
                            <span className="text-xl font-bold text-emerald-600">{'\u20BA'}{myTotal.toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Exchange Summary */}
            {selectedRetailerProducts.length > 0 && (
              <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl p-5 border border-amber-200/50">
                <h3 className="font-bold text-gray-900 text-sm mb-3 flex items-center gap-2">
                  <svg className="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                  Exchange Summary
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-gray-600">Products you want:</span><span className="font-bold">{'\u20BA'}{retailerTotal.toFixed(2)}</span></div>
                  {offerMode === 'specific' && <div className="flex justify-between"><span className="text-gray-600">Products you offer:</span><span className="font-bold">{'\u20BA'}{myTotal.toFixed(2)}</span></div>}
                  {offerMode === 'all' && minExchangeValue > 0 && <div className="flex justify-between"><span className="text-gray-600">Min exchange value:</span><span className="font-bold">{'\u20BA'}{minExchangeValue.toFixed(2)}</span></div>}
                  <div className="flex justify-between items-center border-t border-amber-200/50 pt-2 mt-2">
                    <span className="font-bold text-gray-900">Estimated COD:</span>
                    <span className="font-bold text-lg bg-gradient-to-r from-[#18181B] to-[#18181B] bg-clip-text text-transparent">
                      {offerMode === 'all' ? 'Up to ' + '\u20BA' + Math.max(0, retailerTotal - minExchangeValue).toFixed(2) : retailerTotal > myTotal ? 'You pay: ' + '\u20BA' + priceDifference.toFixed(2) : myTotal > retailerTotal ? 'You receive: ' + '\u20BA' + priceDifference.toFixed(2) : 'Equal value'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button onClick={() => setStep(2)} disabled={!canProceedStep1}
                className="px-7 py-2.5 bg-gradient-to-r from-[#18181B] to-[#18181B] text-white rounded-xl hover:from-[#18181B] hover:to-black disabled:from-gray-300 disabled:to-gray-300 disabled:cursor-not-allowed font-semibold text-sm shadow-md transition-all flex items-center gap-2">
                Continue
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Addresses */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#18181B] to-rose-600 flex items-center justify-center shadow-lg">
                    <svg className="w-4.5 h-4.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /></svg>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900">Shipping Address</h3>
                    <p className="text-xs text-gray-500">Select where you want to receive products</p>
                  </div>
                </div>
              </div>
              <div className="p-6">
                {myAddresses.length === 0 ? (
                  <div className="text-center py-10">
                    <div className="w-16 h-16 bg-gradient-to-br from-[#F5ECEF] to-rose-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <svg className="w-8 h-8 text-[#B07A8F]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /></svg>
                    </div>
                    <p className="text-sm text-gray-500 mb-4">No addresses saved yet</p>
                    <button onClick={() => router.push('/retail/dashboard/exchanges/addresses')}
                      className="px-5 py-2 bg-gradient-to-r from-[#18181B] to-[#18181B] text-white rounded-xl text-sm font-semibold shadow-md">
                      Add Address
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {myAddresses.map((address) => (
                      <label key={address.id}
                        className={'block border-2 rounded-xl p-4 cursor-pointer transition-all ' + (selectedMyAddress === address.id ? 'border-[#7A2E4A] bg-[#FBF7F8]/50 shadow-md shadow-black/5' : 'border-gray-200 hover:border-gray-300')}>
                        <input type="radio" name="myAddress" value={address.id} checked={selectedMyAddress === address.id}
                          onChange={(e) => setSelectedMyAddress(e.target.value)} className="sr-only" />
                        <div className="flex justify-between items-start">
                          <div className="flex gap-3">
                            <div className={'w-5 h-5 mt-0.5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ' + (selectedMyAddress === address.id ? 'border-[#7A2E4A]' : 'border-gray-300')}>
                              {selectedMyAddress === address.id && <div className="w-2.5 h-2.5 rounded-full bg-[#18181B]"></div>}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900 text-sm">{address.full_name}</p>
                              <p className="text-xs text-gray-500 mt-0.5">{address.phone}</p>
                              <p className="text-xs text-gray-500">{address.address_line1}{address.address_line2 ? ', ' + address.address_line2 : ''}</p>
                              <p className="text-xs text-gray-500">{address.city}, {address.state} - {address.postal_code}</p>
                            </div>
                          </div>
                          {address.is_default && <span className="text-[10px] bg-[#F5ECEF] text-[#7A2E4A] px-2 py-0.5 rounded-full font-semibold">Default</span>}
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h3 className="text-base font-bold text-gray-900">Notes <span className="text-gray-400 font-normal text-sm">(Optional)</span></h3>
              </div>
              <div className="p-6">
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any notes or special instructions..." rows={3}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A2E4A] focus:bg-white text-sm transition-all resize-none"></textarea>
              </div>
            </div>

            <div className="flex justify-between">
              <button onClick={() => setStep(1)} className="px-5 py-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 text-sm font-medium transition-all flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg> Back
              </button>
              <button onClick={() => setStep(3)} disabled={!selectedMyAddress}
                className="px-7 py-2.5 bg-gradient-to-r from-[#18181B] to-[#18181B] text-white rounded-xl hover:from-[#18181B] hover:to-black disabled:from-gray-300 disabled:to-gray-300 disabled:cursor-not-allowed font-semibold text-sm shadow-md transition-all flex items-center gap-2">
                Review <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Review */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="h-1.5 bg-[#18181B]"></div>
              <div className="p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <svg className="w-5 h-5 text-[#7A2E4A]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  Review Your Exchange
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                  {/* Want */}
                  <div className="bg-[#FBF7F8]/50 rounded-xl p-4 border border-[#EADDE2]/50">
                    <h4 className="text-xs font-bold text-[#7A2E4A] uppercase tracking-wider mb-3">Products You Want</h4>
                    {selectedRetailerProducts.map((item) => (
                      <div key={item.product.id} className="flex justify-between text-sm mb-2 py-1.5 border-b border-[#EADDE2]/30 last:border-0">
                        <span className="text-gray-700">{item.product.name} <span className="text-gray-400">(x{item.quantity})</span></span>
                        <span className="font-bold text-gray-900">{'\u20BA'}{(item.product.wholesale_price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between font-bold pt-2 border-t border-[#EADDE2]/50 mt-2">
                      <span>Total</span><span className="text-[#7A2E4A]">{'\u20BA'}{retailerTotal.toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Offer */}
                  <div className="bg-emerald-50/50 rounded-xl p-4 border border-emerald-100/50">
                    <h4 className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-3">What You Offer</h4>
                    {offerMode === 'all' ? (
                      <div className="bg-white rounded-lg p-3 border border-emerald-100">
                        <p className="text-sm text-gray-700 font-medium">All your products ({myProducts.length} items)</p>
                        {minExchangeValue > 0 && <p className="text-xs text-gray-500 mt-1">Min value: {'\u20BA'}{minExchangeValue.toFixed(2)}</p>}
                      </div>
                    ) : (
                      <>
                        {selectedMyProducts.map((item) => (
                          <div key={item.product.id} className="flex justify-between text-sm mb-2 py-1.5 border-b border-emerald-100/30 last:border-0">
                            <span className="text-gray-700">{item.product.name} <span className="text-gray-400">(x{item.quantity})</span></span>
                            <span className="font-bold text-gray-900">{'\u20BA'}{(item.product.wholesale_price * item.quantity).toFixed(2)}</span>
                          </div>
                        ))}
                        <div className="flex justify-between font-bold pt-2 border-t border-emerald-200/50 mt-2">
                          <span>Total</span><span className="text-emerald-600">{'\u20BA'}{myTotal.toFixed(2)}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Payment */}
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl p-4 border border-amber-200/50 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-gray-900 text-sm">Cash on Delivery:</span>
                    <span className="font-bold text-lg bg-gradient-to-r from-[#18181B] to-[#18181B] bg-clip-text text-transparent">
                      {offerMode === 'all' ? 'Up to ' + '\u20BA' + Math.max(0, retailerTotal - minExchangeValue).toFixed(2) : retailerTotal > myTotal ? 'You pay: ' + '\u20BA' + priceDifference.toFixed(2) : myTotal > retailerTotal ? 'You receive: ' + '\u20BA' + priceDifference.toFixed(2) : 'No payment needed'}
                    </span>
                  </div>
                </div>

                {/* Address */}
                {myAddresses.find(a => a.id === selectedMyAddress) && (() => {
                  const addr = myAddresses.find(a => a.id === selectedMyAddress)!;
                  return (
                    <div className="mb-6">
                      <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Shipping Address</h4>
                      <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                        <p className="font-semibold text-gray-900 text-sm">{addr.full_name}</p>
                        <p className="text-xs text-gray-500 mt-1">{addr.address_line1}{addr.address_line2 ? ', ' + addr.address_line2 : ''}</p>
                        <p className="text-xs text-gray-500">{addr.city}, {addr.state} - {addr.postal_code}</p>
                      </div>
                    </div>
                  );
                })()}

                {notes && (
                  <div>
                    <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Notes</h4>
                    <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-xl border border-gray-100">{notes}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-between">
              <button onClick={() => setStep(2)} className="px-5 py-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 text-sm font-medium transition-all flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg> Back
              </button>
              <button onClick={handleSubmit} disabled={loading}
                className="px-8 py-3 bg-gradient-to-r from-[#18181B] to-[#18181B] text-white rounded-xl hover:from-[#18181B] hover:to-black disabled:from-gray-300 disabled:to-gray-300 disabled:cursor-not-allowed font-bold text-sm shadow-lg shadow-black/5 transition-all flex items-center gap-2">
                {loading ? (
                  <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> Submitting...</>
                ) : (
                  <>Submit Exchange <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg></>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

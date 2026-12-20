'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { exchangesApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';

interface Exchange {
  id: string;
  exchange_code: string;
  initiator_id: string;
  receiver_id: string;
  status: string;
  price_difference: number;
  payment_status: string;
  initiator_notes?: string;
  created_at: string;
  offer_all_products?: boolean;
  min_exchange_value?: number;
  initiator_total?: number;
  receiver_total?: number;
  retail_exchange_items?: ExchangeItem[];
}

interface ExchangeItem {
  id: string;
  side: string;
  product_id?: string;
  product_name: string;
  product_image_url: string;
  quantity: number;
  unit_price: number;
  total_price: number;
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

export default function ExchangeRequestsPage() {
  const router = useRouter();
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [loading, setLoading] = useState(true);

  // Approval modal state
  const [approvalExchange, setApprovalExchange] = useState<Exchange | null>(null);
  const [approvalStep, setApprovalStep] = useState<'products' | 'address'>('products');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState('');

  // Product picker for offer_all_products
  const [initiatorProducts, setInitiatorProducts] = useState<Product[]>([]);
  const [initiatorCategories, setInitiatorCategories] = useState<string[]>([]);
  const [selectedInitiatorProducts, setSelectedInitiatorProducts] = useState<SelectedProduct[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [productSort, setProductSort] = useState('name_asc');
  const [productCategory, setProductCategory] = useState('');
  const [productPriceRange, setProductPriceRange] = useState('');
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadingApproval, setLoadingApproval] = useState(false);

  useEffect(() => { loadExchanges(); }, []);

  const loadExchanges = async () => {
    try {
      setLoading(true);
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      const response = await exchangesApi.getExchanges('receiver', 'pending', token);
      setExchanges(Array.isArray(response) ? response : []);
    } catch (error) {
      console.error('Failed to load exchanges:', error);
      setExchanges([]);
    } finally {
      setLoading(false);
    }
  };

  const loadInitiatorProducts = useCallback(async (exchangeId: string, filters?: { search?: string; sortBy?: string; category?: string; priceRange?: string }) => {
    try {
      setLoadingProducts(true);
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      const response = await exchangesApi.getInitiatorProducts(exchangeId, token, filters);
      if (response && typeof response === 'object') {
        const data = response as Record<string, unknown>;
        setInitiatorProducts(Array.isArray(data.products) ? data.products : Array.isArray(response) ? response as never[] : []);
        setInitiatorCategories(Array.isArray(data.categories) ? data.categories : []);
      } else {
        setInitiatorProducts(Array.isArray(response) ? response : []);
      }
    } catch (error) {
      console.error('Failed to load initiator products:', error);
      setInitiatorProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const handleApproveClick = async (exchange: Exchange) => {
    setApprovalExchange(exchange);
    setSelectedInitiatorProducts([]);
    setProductSearch('');
    setProductSort('name_asc');
    setProductCategory('');
    setProductPriceRange('');

    const token = tokenStorage.getAccessToken();
    if (!token) return;

    // Load addresses
    try {
      const addrRes = await exchangesApi.getAddresses(token);
      const addrs = Array.isArray(addrRes) ? addrRes : [];
      setAddresses(addrs);
      const def = addrs.find((a: Address) => a.is_default);
      if (def) setSelectedAddress(def.id);
    } catch { setAddresses([]); }

    if (exchange.offer_all_products) {
      setApprovalStep('products');
      loadInitiatorProducts(exchange.id);
    } else {
      setApprovalStep('address');
    }
  };

  const handleProductFilterChange = (exchangeId: string) => {
    loadInitiatorProducts(exchangeId, {
      search: productSearch || undefined,
      sortBy: productSort || undefined,
      category: productCategory || undefined,
      priceRange: productPriceRange || undefined,
    });
  };

  const handleAddInitiatorProduct = (product: Product) => {
    if (selectedInitiatorProducts.find(p => p.product.id === product.id)) return;
    setSelectedInitiatorProducts([...selectedInitiatorProducts, { product, quantity: 1 }]);
  };
  const handleRemoveInitiatorProduct = (productId: string) => {
    setSelectedInitiatorProducts(selectedInitiatorProducts.filter(p => p.product.id !== productId));
  };
  const handleUpdateInitiatorQuantity = (productId: string, quantity: number) => {
    if (quantity < 1) return;
    setSelectedInitiatorProducts(selectedInitiatorProducts.map(p => p.product.id === productId ? { ...p, quantity } : p));
  };

  const selectedInitiatorTotal = selectedInitiatorProducts.reduce((sum, p) => sum + p.product.wholesale_price * p.quantity, 0);

  const handleApproveSubmit = async () => {
    if (!approvalExchange || !selectedAddress) return;
    try {
      setLoadingApproval(true);
      const token = tokenStorage.getAccessToken();
      if (!token) return;

      let selectedItems: any[] | undefined;
      if (approvalExchange.offer_all_products && selectedInitiatorProducts.length > 0) {
        selectedItems = selectedInitiatorProducts.map(p => ({
          productId: p.product.id,
          productName: p.product.name,
          productImageUrl: p.product.images?.[0] || '',
          sku: p.product.sku || '',
          quantity: p.quantity,
          unitPrice: p.product.wholesale_price,
          totalPrice: p.product.wholesale_price * p.quantity,
        }));
      }

      await exchangesApi.approveExchange(approvalExchange.id, selectedAddress, token, selectedItems);
      alert('Exchange approved successfully!');
      setApprovalExchange(null);
      loadExchanges();
    } catch (error) {
      console.error('Failed to approve exchange:', error);
      alert('Failed to approve exchange');
    } finally {
      setLoadingApproval(false);
    }
  };

  const handleReject = async (exchangeId: string) => {
    const reason = prompt('Please provide a reason for rejection:');
    if (!reason) return;
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      await exchangesApi.rejectExchange(exchangeId, reason, token);
      alert('Exchange rejected');
      loadExchanges();
    } catch (error) {
      console.error('Failed to reject exchange:', error);
      alert('Failed to reject exchange');
    }
  };

  const openProductDetail = (slug: string) => {
    window.open('/retail/products/' + slug, '_blank');
  };

  return (
    <div className="min-h-screen bg-gray-50/50">
      {/* Hero Header */}
      <div className="relative overflow-hidden bg-white border-b border-gray-100">
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#18181B]"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-amber-50 via-orange-50 to-transparent rounded-full -translate-y-1/2 translate-x-1/3 opacity-80"></div>
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-gradient-to-tr from-[#FBF7F8] via-[#FBF7F8] to-transparent rounded-full translate-y-1/2 -translate-x-1/3 opacity-60"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <button onClick={() => router.push('/retail/dashboard/exchanges')} className="text-gray-400 hover:text-gray-600 transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                </button>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-200/50">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
                </div>
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Exchange Requests</h1>
              </div>
              <p className="mt-1 text-gray-500 text-sm ml-[84px]">Review and approve incoming exchange requests</p>
            </div>
            <div className="flex gap-2.5">
              <button onClick={() => router.push('/retail/dashboard/exchanges')}
                className="px-4 py-2.5 bg-gray-50 text-gray-700 text-sm font-medium rounded-xl hover:bg-gray-100 transition-all border border-gray-200">
                Marketplace
              </button>
              <button onClick={() => router.push('/retail/dashboard/exchanges/my-exchanges')}
                className="px-4 py-2.5 bg-gradient-to-r from-[#18181B] to-[#18181B] text-white text-sm font-semibold rounded-xl hover:from-[#18181B] hover:to-black transition-all shadow-md shadow-black/5">
                My Exchanges
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Bar */}
        <div className="flex gap-4 mb-8 -mt-6 relative z-10">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-200/50">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{exchanges.length}</p>
              <p className="text-xs text-gray-500">Pending Requests</p>
            </div>
          </div>
        </div>

        {/* Requests List */}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 border-4 border-[#EADDE2] border-t-[#7A2E4A] rounded-full animate-spin"></div>
              <p className="text-sm text-gray-500 font-medium">Loading requests...</p>
            </div>
          </div>
        ) : exchanges.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-16 text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-amber-50 to-orange-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-10 h-10 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No pending requests</h3>
            <p className="text-sm text-gray-500 mb-6">You have no exchange requests to review right now</p>
            <button onClick={() => router.push('/retail/dashboard/exchanges')}
              className="px-6 py-2.5 bg-gradient-to-r from-[#18181B] to-[#18181B] text-white rounded-xl text-sm font-semibold shadow-md">
              Browse Marketplace
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {exchanges.map((exchange) => {
              const receiverItems = exchange.retail_exchange_items?.filter(item => item.side === 'receiver') || [];
              const initiatorItems = exchange.retail_exchange_items?.filter(item => item.side === 'initiator') || [];
              const isOfferAll = exchange.offer_all_products;

              return (
                <div key={exchange.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg transition-all duration-300">
                  <div className="h-1.5 bg-[#18181B]"></div>
                  <div className="p-6">
                    {/* Card Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-200/50">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-gray-900">#{exchange.exchange_code}</h3>
                          <p className="text-xs text-gray-500">{new Date(exchange.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isOfferAll && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-[#F5ECEF] to-[#F5ECEF] text-[#7A2E4A] border border-[#EADDE2]/50">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
                            Browse & Pick
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                          Pending
                        </span>
                      </div>
                    </div>

                    {/* Notes */}
                    {exchange.initiator_notes && (
                      <div className="bg-blue-50/50 rounded-xl p-3 mb-5 border border-blue-100/50">
                        <p className="text-xs text-blue-600 font-semibold mb-1">Note from initiator:</p>
                        <p className="text-sm text-gray-700">{exchange.initiator_notes}</p>
                      </div>
                    )}

                    {/* Products grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
                      {/* What they want (receiver items = your products) */}
                      <div className="bg-rose-50/50 rounded-xl p-4 border border-rose-100/50">
                        <h4 className="text-xs font-bold text-rose-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 13l-5 5m0 0l-5-5m5 5V6" /></svg>
                          They Want From You ({receiverItems.length})
                        </h4>
                        <div className="space-y-2">
                          {receiverItems.map((item) => (
                            <div key={item.id} onClick={() => item.product_id && openProductDetail(item.product_id)}
                              className={'flex items-center gap-3 bg-white rounded-lg p-2.5 border border-rose-100/30 ' + (item.product_id ? 'cursor-pointer hover:border-rose-300 hover:shadow-sm transition-all group' : '')}>
                              <img src={item.product_image_url} alt={item.product_name} className="w-11 h-11 object-cover rounded-lg group-hover:scale-110 transition-transform" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-900 truncate group-hover:text-rose-700 transition-colors">{item.product_name}</p>
                                <p className="text-xs text-gray-500">{item.quantity} {'\u00D7'} {'\u20BA'}{item.unit_price}</p>
                              </div>
                              <span className="text-sm font-bold text-rose-600">{'\u20BA'}{item.total_price}</span>
                            </div>
                          ))}
                        </div>
                        {exchange.receiver_total != null && (
                          <div className="flex justify-between mt-3 pt-2 border-t border-rose-200/50 text-sm">
                            <span className="font-semibold text-gray-700">Total</span>
                            <span className="font-bold text-rose-600">{'\u20BA'}{exchange.receiver_total.toFixed(2)}</span>
                          </div>
                        )}
                      </div>

                      {/* What they offer */}
                      <div className="bg-emerald-50/50 rounded-xl p-4 border border-emerald-100/50">
                        <h4 className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" /></svg>
                          {isOfferAll ? 'They Offer: All Products' : 'They Offer (' + initiatorItems.length + ')'}
                        </h4>
                        {isOfferAll ? (
                          <div className="bg-white rounded-lg p-4 border border-emerald-100 text-center">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#18181B] to-[#18181B] flex items-center justify-center mx-auto mb-3 shadow-lg">
                              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
                            </div>
                            <p className="text-sm font-semibold text-gray-900">Full Catalog Available</p>
                            <p className="text-xs text-gray-500 mt-1">Browse all their products when approving</p>
                            {exchange.min_exchange_value != null && exchange.min_exchange_value > 0 && (
                              <div className="mt-3 px-3 py-2 bg-[#FBF7F8] rounded-lg inline-block">
                                <p className="text-xs text-[#7A2E4A] font-medium">Min value: <strong>{'\u20BA'}{exchange.min_exchange_value.toFixed(2)}</strong></p>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {initiatorItems.map((item) => (
                              <div key={item.id} onClick={() => item.product_id && openProductDetail(item.product_id)}
                                className={'flex items-center gap-3 bg-white rounded-lg p-2.5 border border-emerald-100/30 ' + (item.product_id ? 'cursor-pointer hover:border-emerald-300 hover:shadow-sm transition-all group' : '')}>
                                <img src={item.product_image_url} alt={item.product_name} className="w-11 h-11 object-cover rounded-lg group-hover:scale-110 transition-transform" />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-gray-900 truncate group-hover:text-emerald-700 transition-colors">{item.product_name}</p>
                                  <p className="text-xs text-gray-500">{item.quantity} {'\u00D7'} {'\u20BA'}{item.unit_price}</p>
                                </div>
                                <span className="text-sm font-bold text-emerald-600">{'\u20BA'}{item.total_price}</span>
                              </div>
                            ))}
                            {exchange.initiator_total != null && (
                              <div className="flex justify-between mt-3 pt-2 border-t border-emerald-200/50 text-sm">
                                <span className="font-semibold text-gray-700">Total</span>
                                <span className="font-bold text-emerald-600">{'\u20BA'}{exchange.initiator_total.toFixed(2)}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap gap-2.5">
                      <button onClick={() => handleApproveClick(exchange)}
                        className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl hover:from-emerald-600 hover:to-teal-600 text-sm font-semibold shadow-md transition-all flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                        {isOfferAll ? 'Review & Pick Products' : 'Approve'}
                      </button>
                      <button onClick={() => handleReject(exchange.id)}
                        className="px-4 py-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 text-sm font-medium transition-all border border-red-100 flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Approval Modal */}
      {approvalExchange && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setApprovalExchange(null)}></div>
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto">
            <div className="h-1.5 bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500 rounded-t-2xl"></div>
            <div className="p-6">
              {/* Modal Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">Approve Exchange #{approvalExchange.exchange_code}</h3>
                    <p className="text-xs text-gray-500">{approvalExchange.offer_all_products ? 'Step: ' + (approvalStep === 'products' ? 'Select Products' : 'Choose Address') : 'Select your shipping address'}</p>
                  </div>
                </div>
                <button onClick={() => setApprovalExchange(null)} className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors">
                  <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>

              {/* Step indicator for offer_all */}
              {approvalExchange.offer_all_products && (
                <div className="flex items-center gap-3 mb-6 bg-gray-50 rounded-xl p-3">
                  <div className={'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ' + (approvalStep === 'products' ? 'bg-gradient-to-r from-[#18181B] to-[#18181B] text-white shadow-md' : 'bg-white text-gray-500 border border-gray-200')}>
                    <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px]">1</span>
                    Pick Products
                  </div>
                  <div className="w-8 h-0.5 bg-gray-200 rounded"></div>
                  <div className={'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ' + (approvalStep === 'address' ? 'bg-gradient-to-r from-[#18181B] to-[#18181B] text-white shadow-md' : 'bg-white text-gray-500 border border-gray-200')}>
                    <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px]">2</span>
                    Address
                  </div>
                </div>
              )}

              {/* Product Picker Step */}
              {approvalStep === 'products' && approvalExchange.offer_all_products && (
                <div>
                  {/* Filters */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
                    <div className="relative">
                      <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                      <input type="text" placeholder="Search..." value={productSearch}
                        onChange={(e) => { setProductSearch(e.target.value); }}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleProductFilterChange(approvalExchange.id); }}
                        className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#7A2E4A]" />
                    </div>
                    <select value={productSort} onChange={(e) => { setProductSort(e.target.value); setTimeout(() => handleProductFilterChange(approvalExchange.id), 0); }}
                      className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#7A2E4A]">
                      <option value="name_asc">Name A-Z</option>
                      <option value="name_desc">Name Z-A</option>
                      <option value="price_asc">Price Low-High</option>
                      <option value="price_desc">Price High-Low</option>
                    </select>
                    <select value={productCategory} onChange={(e) => { setProductCategory(e.target.value); setTimeout(() => handleProductFilterChange(approvalExchange.id), 0); }}
                      className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#7A2E4A]">
                      <option value="">All Categories</option>
                      {initiatorCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                    <select value={productPriceRange} onChange={(e) => { setProductPriceRange(e.target.value); setTimeout(() => handleProductFilterChange(approvalExchange.id), 0); }}
                      className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#7A2E4A]">
                      <option value="">Any Price</option>
                      <option value="0-50">Under {'\u20BA'}50</option>
                      <option value="50-100">{'\u20BA'}50 - {'\u20BA'}100</option>
                      <option value="100-250">{'\u20BA'}100 - {'\u20BA'}250</option>
                      <option value="250-500">{'\u20BA'}250 - {'\u20BA'}500</option>
                      <option value="500-99999">Over {'\u20BA'}500</option>
                    </select>
                  </div>

                  {/* Product Grid */}
                  {loadingProducts ? (
                    <div className="flex justify-center py-10"><div className="w-8 h-8 border-3 border-[#EADDE2] border-t-[#7A2E4A] rounded-full animate-spin"></div></div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[40vh] overflow-y-auto pr-1">
                      {initiatorProducts.map((product) => {
                        const isSelected = selectedInitiatorProducts.some(p => p.product.id === product.id);
                        return (
                          <div key={product.id} className={'group rounded-xl border-2 overflow-hidden transition-all flex flex-col ' + (isSelected ? 'border-[#7A2E4A] bg-[#FBF7F8]/50 shadow-md' : 'border-gray-100 hover:border-gray-200 hover:shadow-sm')}>
                            <div className="relative cursor-pointer" onClick={() => openProductDetail(product.slug || product.id)}>
                              {product.images?.[0] ? (
                                <img src={product.images[0]} alt={product.name} className="w-full h-24 object-cover group-hover:scale-105 transition-transform duration-500" />
                              ) : (
                                <div className="w-full h-24 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                                  <svg className="w-6 h-6 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                </div>
                              )}
                              {product.category && <span className="absolute top-1.5 left-1.5 bg-white/90 backdrop-blur-sm text-[9px] font-semibold text-[#7A2E4A] px-1.5 py-0.5 rounded-md shadow-sm">{product.category}</span>}
                              {isSelected && <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#18181B] flex items-center justify-center"><svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg></div>}
                            </div>
                            <div className="p-2.5 flex flex-col flex-1">
                              <h5 className="font-medium text-gray-900 text-xs line-clamp-2 min-h-[2.5rem]">{product.name}</h5>
                              <div className="flex justify-between items-center mb-2 mt-auto pt-1">
                                <span className="text-xs font-bold text-[#7A2E4A]">{'₺'}{product.wholesale_price}</span>
                                <span className="text-[10px] text-gray-400">Stock: {product.stock_quantity}</span>
                              </div>
                              <button onClick={(e) => { e.stopPropagation(); isSelected ? handleRemoveInitiatorProduct(product.id) : handleAddInitiatorProduct(product); }}
                                className={'w-full px-2 py-1 text-[11px] rounded-lg font-semibold transition-all ' + (isSelected ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-gradient-to-r from-[#18181B] to-[#18181B] text-white shadow-sm')}>
                                {isSelected ? 'Remove' : 'Select'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Selected summary */}
                  {selectedInitiatorProducts.length > 0 && (
                    <div className="mt-4 bg-[#FBF7F8] rounded-xl p-4 border border-[#EADDE2]">
                      <h4 className="text-xs font-bold text-[#7A2E4A] mb-2">Selected ({selectedInitiatorProducts.length})</h4>
                      <div className="space-y-1.5 max-h-32 overflow-y-auto">
                        {selectedInitiatorProducts.map(item => (
                          <div key={item.product.id} className="flex items-center justify-between bg-white rounded-lg p-2 border border-[#EADDE2]/50 text-xs">
                            <span className="font-medium text-gray-900 truncate flex-1">{item.product.name}</span>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <div className="flex items-center bg-gray-50 rounded border border-gray-200">
                                <button onClick={() => handleUpdateInitiatorQuantity(item.product.id, item.quantity - 1)} className="px-1.5 py-0.5 text-gray-500">-</button>
                                <span className="px-1.5 py-0.5 font-medium">{item.quantity}</span>
                                <button onClick={() => handleUpdateInitiatorQuantity(item.product.id, item.quantity + 1)} className="px-1.5 py-0.5 text-gray-500">+</button>
                              </div>
                              <span className="font-bold text-[#7A2E4A] w-16 text-right">{'\u20BA'}{(item.product.wholesale_price * item.quantity).toFixed(2)}</span>
                              <button onClick={() => handleRemoveInitiatorProduct(item.product.id)} className="text-red-400 hover:text-red-600">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="flex justify-between items-center mt-3 pt-2 border-t border-[#EADDE2]/50">
                        <span className="text-xs font-semibold text-gray-700">Total</span>
                        <span className="font-bold text-[#7A2E4A]">{'\u20BA'}{selectedInitiatorTotal.toFixed(2)}</span>
                      </div>
                      {approvalExchange.min_exchange_value != null && approvalExchange.min_exchange_value > 0 && selectedInitiatorTotal < approvalExchange.min_exchange_value && (
                        <div className="mt-2 px-3 py-2 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-700">
                          Minimum value required: {'\u20BA'}{approvalExchange.min_exchange_value.toFixed(2)}. You need {'\u20BA'}{(approvalExchange.min_exchange_value - selectedInitiatorTotal).toFixed(2)} more.
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex justify-end mt-5">
                    <button
                      onClick={() => setApprovalStep('address')}
                      disabled={selectedInitiatorProducts.length === 0 || (approvalExchange.min_exchange_value != null && approvalExchange.min_exchange_value > 0 && selectedInitiatorTotal < approvalExchange.min_exchange_value)}
                      className="px-6 py-2.5 bg-gradient-to-r from-[#18181B] to-[#18181B] text-white rounded-xl hover:from-[#18181B] hover:to-black disabled:from-gray-300 disabled:to-gray-300 disabled:cursor-not-allowed text-sm font-semibold shadow-md flex items-center gap-2">
                      Continue <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                    </button>
                  </div>
                </div>
              )}

              {/* Address Step */}
              {approvalStep === 'address' && (
                <div>
                  <h4 className="text-sm font-bold text-gray-900 mb-3">Your Shipping Address</h4>
                  {addresses.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-sm text-gray-500 mb-3">No addresses saved</p>
                      <button onClick={() => router.push('/retail/dashboard/exchanges/addresses')}
                        className="px-4 py-2 bg-gradient-to-r from-[#18181B] to-[#18181B] text-white rounded-xl text-sm font-semibold shadow-md">
                        Add Address
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5 mb-5">
                      {addresses.map((address) => (
                        <label key={address.id}
                          className={'block border-2 rounded-xl p-4 cursor-pointer transition-all ' + (selectedAddress === address.id ? 'border-[#7A2E4A] bg-[#FBF7F8]/50 shadow-md shadow-black/5' : 'border-gray-200 hover:border-gray-300')}>
                          <input type="radio" name="approvalAddress" value={address.id}
                            checked={selectedAddress === address.id} onChange={(e) => setSelectedAddress(e.target.value)} className="sr-only" />
                          <div className="flex justify-between items-start">
                            <div className="flex gap-3">
                              <div className={'w-5 h-5 mt-0.5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ' + (selectedAddress === address.id ? 'border-[#7A2E4A]' : 'border-gray-300')}>
                                {selectedAddress === address.id && <div className="w-2.5 h-2.5 rounded-full bg-[#18181B]"></div>}
                              </div>
                              <div>
                                <p className="font-semibold text-gray-900 text-sm">{address.full_name}</p>
                                <p className="text-xs text-gray-500 mt-0.5">{address.phone}</p>
                                <p className="text-xs text-gray-500">{address.address_line1}{address.address_line2 ? ', ' + address.address_line2 : ''}</p>
                                <p className="text-xs text-gray-500">{address.city}, {address.state} - {address.postal_code}</p>
                              </div>
                            </div>
                            {address.is_default && <span className="text-[10px] bg-[#FBF7F8] text-[#7A2E4A] px-2 py-0.5 rounded-full font-semibold">Default</span>}
                          </div>
                        </label>
                      ))}
                    </div>
                  )}

                  <div className="flex justify-between">
                    {approvalExchange.offer_all_products && (
                      <button onClick={() => setApprovalStep('products')} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 text-sm font-medium flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg> Back
                      </button>
                    )}
                    <button onClick={handleApproveSubmit} disabled={!selectedAddress || loadingApproval}
                      className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl hover:from-emerald-600 hover:to-teal-600 disabled:from-gray-300 disabled:to-gray-300 disabled:cursor-not-allowed text-sm font-bold shadow-md flex items-center gap-2 ml-auto">
                      {loadingApproval ? (
                        <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> Approving...</>
                      ) : (
                        <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg> Approve Exchange</>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

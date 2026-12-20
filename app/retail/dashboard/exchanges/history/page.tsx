'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { exchangesApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';

interface Exchange {
  id: string;
  exchange_code: string;
  initiator_id: string;
  receiver_id: string;
  status: string;
  initiator_delivery_status: string;
  receiver_delivery_status: string;
  price_difference: number;
  payment_method: string;
  created_at: string;
  updated_at?: string;
  initiator_total?: number;
  receiver_total?: number;
  retail_exchange_items: ExchangeItem[];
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
  is_locked: boolean;
}

const STATUS_CONFIG: Record<string, { label: string; gradient: string; bg: string; text: string; icon: string; border: string }> = {
  completed: {
    label: 'Completed',
    gradient: 'from-green-500 to-emerald-500',
    bg: 'bg-green-50',
    text: 'text-green-700',
    border: 'border-green-200',
    icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  cancelled: {
    label: 'Cancelled',
    gradient: 'from-red-500 to-rose-500',
    bg: 'bg-red-50',
    text: 'text-red-700',
    border: 'border-red-200',
    icon: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  rejected: {
    label: 'Rejected',
    gradient: 'from-red-500 to-rose-500',
    bg: 'bg-red-50',
    text: 'text-red-700',
    border: 'border-red-200',
    icon: 'M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636',
  },
};

const HISTORY_STATUSES = ['completed', 'cancelled', 'rejected'];

export default function ExchangeHistoryPage() {
  const router = useRouter();
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      const response = await exchangesApi.getExchanges(undefined, undefined, token);
      const allExchanges = Array.isArray(response) ? response : [];
      const historyExchanges = allExchanges.filter((ex: Exchange) =>
        HISTORY_STATUSES.includes(ex.status)
      );
      // Sort by most recent first
      historyExchanges.sort((a: Exchange, b: Exchange) =>
        new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime()
      );
      setExchanges(historyExchanges);
    } catch (error) {
      console.error('Failed to load exchange history:', error);
      setExchanges([]);
    } finally {
      setLoading(false);
    }
  };

  const openProductDetail = (item: ExchangeItem) => {
    if (item.product_id) {
      window.open('/retail/products/' + item.product_id, '_blank');
    }
  };

  const filteredExchanges = filter === 'all'
    ? exchanges
    : exchanges.filter((ex) => ex.status === filter);

  const completedCount = exchanges.filter(ex => ex.status === 'completed').length;
  const cancelledCount = exchanges.filter(ex => ex.status === 'cancelled').length;
  const rejectedCount = exchanges.filter(ex => ex.status === 'rejected').length;
  const totalValue = exchanges
    .filter(ex => ex.status === 'completed')
    .reduce((sum, ex) => {
      const items = ex.retail_exchange_items || [];
      return sum + items.reduce((s, item) => s + item.total_price, 0);
    }, 0);

  const filterTabs = [
    { key: 'all', label: 'All', count: exchanges.length },
    { key: 'completed', label: 'Completed', count: completedCount },
    { key: 'cancelled', label: 'Cancelled', count: cancelledCount },
    { key: 'rejected', label: 'Rejected', count: rejectedCount },
  ];

  return (
    <div className="min-h-screen bg-gray-50/50">
      {/* Hero Header */}
      <div className="relative overflow-hidden bg-white border-b border-gray-100">
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#18181B]"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-[#FBF7F8] via-[#FBF7F8] to-transparent rounded-full -translate-y-1/2 translate-x-1/3 opacity-80"></div>
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-gradient-to-tr from-[#FBF7F8] via-[#FBF7F8] to-transparent rounded-full translate-y-1/2 -translate-x-1/3 opacity-60"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <button onClick={() => router.push('/retail/dashboard/exchanges')} className="text-gray-400 hover:text-gray-600 transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                </button>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#18181B] to-[#18181B] flex items-center justify-center shadow-lg shadow-black/5">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Exchange History</h1>
              </div>
              <p className="mt-1 text-gray-500 text-sm ml-[84px]">Review your completed, cancelled, and rejected exchanges</p>
            </div>
            <div className="flex gap-2.5">
              <button onClick={() => router.push('/retail/dashboard/exchanges')}
                className="px-4 py-2.5 bg-gray-50 text-gray-700 text-sm font-medium rounded-xl hover:bg-gray-100 transition-all border border-gray-200 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" /></svg>
                Marketplace
              </button>
              <button onClick={() => router.push('/retail/dashboard/exchanges/my-exchanges')}
                className="px-4 py-2.5 bg-gradient-to-r from-[#18181B] to-[#18181B] text-white text-sm font-semibold rounded-xl hover:from-[#18181B] hover:to-black transition-all shadow-md shadow-black/5 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                Active Exchanges
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 -mt-6 relative z-10">
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#18181B] to-[#18181B] flex items-center justify-center shadow-md">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
              </div>
              <span className="text-sm font-medium text-gray-500">Total</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{exchanges.length}</p>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center shadow-md">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <span className="text-sm font-medium text-gray-500">Completed</span>
            </div>
            <p className="text-2xl font-bold text-green-600">{completedCount}</p>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-500 to-rose-500 flex items-center justify-center shadow-md">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <span className="text-sm font-medium text-gray-500">Cancelled</span>
            </div>
            <p className="text-2xl font-bold text-red-600">{cancelledCount + rejectedCount}</p>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-md">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <span className="text-sm font-medium text-gray-500">Total Value</span>
            </div>
            <p className="text-2xl font-bold bg-gradient-to-r from-[#18181B] to-[#18181B] bg-clip-text text-transparent">{'\u20BA'}{totalValue.toFixed(2)}</p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-8 bg-white rounded-2xl p-2 shadow-sm border border-gray-100 w-fit">
          {filterTabs.map((tab) => (
            <button key={tab.key} onClick={() => setFilter(tab.key)}
              className={'px-5 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center gap-2 ' + (filter === tab.key ? 'bg-gradient-to-r from-[#18181B] to-[#18181B] text-white shadow-md' : 'text-gray-600 hover:bg-gray-100')}>
              {tab.label}
              <span className={'text-xs px-1.5 py-0.5 rounded-full font-semibold ' + (filter === tab.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500')}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 border-4 border-[#EADDE2] border-t-[#7A2E4A] rounded-full animate-spin"></div>
              <p className="text-sm text-gray-500 font-medium">Loading history...</p>
            </div>
          </div>
        ) : filteredExchanges.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-16 text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-[#FBF7F8] to-[#FBF7F8] rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-10 h-10 text-[#B07A8F]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No exchange history</h3>
            <p className="text-sm text-gray-500 mb-6">
              {filter === 'all'
                ? 'Your completed and past exchanges will appear here'
                : `No ${filter} exchanges found`}
            </p>
            <button onClick={() => router.push('/retail/dashboard/exchanges')}
              className="px-6 py-2.5 bg-gradient-to-r from-[#18181B] to-[#18181B] text-white rounded-xl hover:from-[#18181B] hover:to-black text-sm font-semibold shadow-md">
              Browse Marketplace
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredExchanges.map((exchange) => {
              const currentUserId = tokenStorage.getUserId();
              const isInitiator = exchange.initiator_id === currentUserId;
              const myItems = exchange.retail_exchange_items?.filter(item => item.side === (isInitiator ? 'initiator' : 'receiver')) || [];
              const theirItems = exchange.retail_exchange_items?.filter(item => item.side === (isInitiator ? 'receiver' : 'initiator')) || [];
              const statusCfg = STATUS_CONFIG[exchange.status] || STATUS_CONFIG.completed;
              const myTotal = myItems.reduce((s, item) => s + item.total_price, 0);
              const theirTotal = theirItems.reduce((s, item) => s + item.total_price, 0);

              return (
                <div key={exchange.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg transition-all duration-300 group">
                  {/* Status Bar */}
                  <div className={'h-1.5 bg-gradient-to-r ' + statusCfg.gradient}></div>
                  <div className="p-6">
                    {/* Header Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                      <div className="flex items-center gap-4">
                        <div className={'w-11 h-11 rounded-xl bg-gradient-to-br ' + statusCfg.gradient + ' flex items-center justify-center shadow-lg'}>
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={statusCfg.icon} /></svg>
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-gray-900">#{exchange.exchange_code}</h3>
                          <div className="flex items-center gap-3 mt-0.5">
                            <p className="text-xs text-gray-400">
                              Created {new Date(exchange.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </p>
                            {exchange.updated_at && exchange.updated_at !== exchange.created_at && (
                              <>
                                <span className="text-gray-300">{'•'}</span>
                                <p className="text-xs text-gray-400">
                                  {statusCfg.label} {new Date(exchange.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                </p>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {exchange.price_difference !== 0 && (
                          <div className="px-3 py-1.5 bg-gray-50 rounded-xl text-sm">
                            <span className="text-gray-500">COD: </span>
                            <span className="font-bold text-gray-900">{'\u20BA'}{Math.abs(exchange.price_difference).toFixed(2)}</span>
                            <span className={'ml-1.5 text-xs font-medium ' + ((isInitiator && exchange.price_difference < 0) || (!isInitiator && exchange.price_difference > 0) ? 'text-red-500' : 'text-green-500')}>
                              {(isInitiator && exchange.price_difference < 0) || (!isInitiator && exchange.price_difference > 0) ? 'You paid' : 'You received'}
                            </span>
                          </div>
                        )}
                        <span className={'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold ' + statusCfg.bg + ' ' + statusCfg.text}>
                          <span className={'w-1.5 h-1.5 rounded-full bg-gradient-to-r ' + statusCfg.gradient}></span>
                          {statusCfg.label}
                        </span>
                      </div>
                    </div>

                    {/* Products Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                      {/* Sent Products */}
                      <div className="bg-[#FBF7F8]/50 rounded-xl p-4 border border-[#EADDE2]/50">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-xs font-bold text-[#7A2E4A] uppercase tracking-wider flex items-center gap-2">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" /></svg>
                            Sent ({myItems.length})
                          </h4>
                          <span className="text-xs font-bold text-[#7A2E4A]">{'\u20BA'}{myTotal.toFixed(2)}</span>
                        </div>
                        <div className="space-y-2">
                          {myItems.map((item) => (
                            <div key={item.id} onClick={() => openProductDetail(item)}
                              className={'flex items-center gap-3 bg-white rounded-lg p-2.5 border border-[#EADDE2]/30 ' + (item.product_id ? 'cursor-pointer hover:border-[#D9C2CB] hover:shadow-sm transition-all group/item' : '')}>
                              <div className="relative overflow-hidden rounded-lg flex-shrink-0">
                                {item.product_image_url ? (
                                  <img src={item.product_image_url} alt={item.product_name} className="w-11 h-11 object-cover rounded-lg group-hover/item:scale-110 transition-transform" />
                                ) : (
                                  <div className="w-11 h-11 bg-gradient-to-br from-[#F5ECEF] to-[#F5ECEF] rounded-lg flex items-center justify-center">
                                    <svg className="w-5 h-5 text-[#B07A8F]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14" /></svg>
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-900 truncate group-hover/item:text-[#7A2E4A] transition-colors">{item.product_name}</p>
                                <p className="text-xs text-gray-500">{item.quantity} {'\u00D7'} {'\u20BA'}{item.unit_price}</p>
                              </div>
                              <span className="text-sm font-bold text-[#7A2E4A] flex-shrink-0">{'\u20BA'}{item.total_price}</span>
                            </div>
                          ))}
                          {myItems.length === 0 && <p className="text-xs text-gray-400 py-2 text-center">No items</p>}
                        </div>
                      </div>

                      {/* Received Products */}
                      <div className="bg-emerald-50/50 rounded-xl p-4 border border-emerald-100/50">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-xs font-bold text-emerald-600 uppercase tracking-wider flex items-center gap-2">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 13l-5 5m0 0l-5-5m5 5V6" /></svg>
                            Received ({theirItems.length})
                          </h4>
                          <span className="text-xs font-bold text-emerald-600">{'\u20BA'}{theirTotal.toFixed(2)}</span>
                        </div>
                        <div className="space-y-2">
                          {theirItems.map((item) => (
                            <div key={item.id} onClick={() => openProductDetail(item)}
                              className={'flex items-center gap-3 bg-white rounded-lg p-2.5 border border-emerald-100/30 ' + (item.product_id ? 'cursor-pointer hover:border-emerald-300 hover:shadow-sm transition-all group/item' : '')}>
                              <div className="relative overflow-hidden rounded-lg flex-shrink-0">
                                {item.product_image_url ? (
                                  <img src={item.product_image_url} alt={item.product_name} className="w-11 h-11 object-cover rounded-lg group-hover/item:scale-110 transition-transform" />
                                ) : (
                                  <div className="w-11 h-11 bg-gradient-to-br from-emerald-100 to-green-100 rounded-lg flex items-center justify-center">
                                    <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14" /></svg>
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-900 truncate group-hover/item:text-emerald-700 transition-colors">{item.product_name}</p>
                                <p className="text-xs text-gray-500">{item.quantity} {'\u00D7'} {'\u20BA'}{item.unit_price}</p>
                              </div>
                              <span className="text-sm font-bold text-emerald-600 flex-shrink-0">{'\u20BA'}{item.total_price}</span>
                            </div>
                          ))}
                          {theirItems.length === 0 && <p className="text-xs text-gray-400 py-2 text-center">No items</p>}
                        </div>
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                      <div className="flex items-center gap-2 text-xs text-gray-400">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                        <span>{isInitiator ? 'You initiated' : 'You received'}</span>
                      </div>
                      <button onClick={() => router.push('/retail/dashboard/exchanges/' + exchange.id)}
                        className="px-4 py-2 bg-gray-50 text-gray-700 rounded-xl hover:bg-gray-100 text-sm font-medium transition-all border border-gray-200 flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                        View Details
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

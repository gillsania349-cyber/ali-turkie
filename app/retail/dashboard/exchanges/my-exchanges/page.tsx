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

const STATUS_CONFIG: Record<string, { label: string; gradient: string; bg: string; text: string; icon: string }> = {
  approved: { label: 'Approved', gradient: 'from-emerald-500 to-teal-500', bg: 'bg-emerald-50', text: 'text-emerald-700', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
  in_transit: { label: 'In Transit', gradient: 'from-blue-500 to-cyan-500', bg: 'bg-blue-50', text: 'text-blue-700', icon: 'M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0' },
  delivered: { label: 'Delivered', gradient: 'from-green-500 to-emerald-500', bg: 'bg-green-50', text: 'text-green-700', icon: 'M5 13l4 4L19 7' },
  completed: { label: 'Completed', gradient: 'from-green-500 to-emerald-500', bg: 'bg-green-50', text: 'text-green-700', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
  cancelled: { label: 'Cancelled', gradient: 'from-red-500 to-rose-500', bg: 'bg-red-50', text: 'text-red-700', icon: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z' },
  rejected: { label: 'Rejected', gradient: 'from-red-500 to-rose-500', bg: 'bg-red-50', text: 'text-red-700', icon: 'M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636' },
  pending: { label: 'Pending', gradient: 'from-amber-500 to-orange-500', bg: 'bg-amber-50', text: 'text-amber-700', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
};

const DELIVERY_STEPS = [
  { key: 'pending', label: 'Pending' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'delivered', label: 'Delivered' },
];

export default function MyExchangesPage() {
  const router = useRouter();
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => { loadExchanges(); }, [filter]);

  const loadExchanges = async () => {
    try {
      setLoading(true);
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      const response = await exchangesApi.getExchanges(undefined, filter !== 'all' ? filter : undefined, token);
      const filteredExchanges = Array.isArray(response) ? response.filter(ex => ex.status !== 'pending') : [];
      setExchanges(filteredExchanges);
    } catch (error) {
      console.error('Failed to load exchanges:', error);
      setExchanges([]);
    } finally {
      setLoading(false);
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

  const handleCancel = async (exchangeId: string) => {
    const reason = prompt('Please provide a reason for cancellation:');
    if (!reason) return;
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      await exchangesApi.cancelExchange(exchangeId, reason, token);
      alert('Exchange cancelled');
      loadExchanges();
    } catch (error) {
      console.error('Failed to cancel exchange:', error);
      alert('Failed to cancel exchange');
    }
  };

  const handleUpdateDelivery = async (exchangeId: string, status: string) => {
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      const trackingNumber = prompt('Enter tracking number (optional):');
      await exchangesApi.updateDeliveryStatus(exchangeId, { deliveryStatus: status, trackingNumber: trackingNumber || undefined }, token);
      alert('Delivery status updated to ' + status);
      loadExchanges();
    } catch (error) {
      console.error('Failed to update delivery:', error);
      alert('Failed to update delivery status');
    }
  };

  const openProductDetail = (item: ExchangeItem) => {
    if (item.product_id) {
      window.open('/retail/products/' + item.product_id, '_blank');
    }
  };

  const getDeliveryStepIndex = (status: string) => {
    const idx = DELIVERY_STEPS.findIndex(s => s.key === status);
    return idx >= 0 ? idx : 0;
  };

  const filterTabs = [
    { key: 'all', label: 'All', count: exchanges.length },
    { key: 'approved', label: 'Approved' },
    { key: 'in_transit', label: 'In Transit' },
    { key: 'completed', label: 'Completed' },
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
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                </div>
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">My Exchanges</h1>
              </div>
              <p className="mt-1 text-gray-500 text-sm ml-[84px]">Track and manage your active product exchanges</p>
            </div>
            <button onClick={() => router.push('/retail/dashboard/exchanges')}
              className="px-5 py-2.5 bg-gradient-to-r from-[#18181B] to-[#18181B] text-white text-sm font-semibold rounded-xl hover:from-[#18181B] hover:to-black transition-all shadow-md shadow-black/5 flex items-center gap-2 self-start">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" /></svg>
              Marketplace
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filter Tabs */}
        <div className="flex gap-2 mb-8 -mt-6 relative z-10 bg-white rounded-2xl p-2 shadow-sm border border-gray-100 w-fit">
          {filterTabs.map((tab) => (
            <button key={tab.key} onClick={() => setFilter(tab.key)}
              className={'px-5 py-2.5 rounded-xl text-sm font-medium transition-all ' + (filter === tab.key ? 'bg-gradient-to-r from-[#18181B] to-[#18181B] text-white shadow-md' : 'text-gray-600 hover:bg-gray-100')}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Exchanges */}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 border-4 border-[#EADDE2] border-t-[#7A2E4A] rounded-full animate-spin"></div>
              <p className="text-sm text-gray-500 font-medium">Loading exchanges...</p>
            </div>
          </div>
        ) : exchanges.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-16 text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-[#FBF7F8] to-[#FBF7F8] rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-10 h-10 text-[#B07A8F]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No exchanges yet</h3>
            <p className="text-sm text-gray-500 mb-6">Start exchanging products with other retailers</p>
            <button onClick={() => router.push('/retail/dashboard/exchanges')}
              className="px-6 py-2.5 bg-gradient-to-r from-[#18181B] to-[#18181B] text-white rounded-xl hover:from-[#18181B] hover:to-black text-sm font-semibold shadow-md">
              Browse Marketplace
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {exchanges.map((exchange) => {
              const currentUserId = tokenStorage.getUserId();
              const isInitiator = exchange.initiator_id === currentUserId;
              const myItems = exchange.retail_exchange_items?.filter(item => item.side === (isInitiator ? 'initiator' : 'receiver')) || [];
              const theirItems = exchange.retail_exchange_items?.filter(item => item.side === (isInitiator ? 'receiver' : 'initiator')) || [];
              const statusCfg = STATUS_CONFIG[exchange.status] || STATUS_CONFIG.pending;
              const myDeliveryIdx = getDeliveryStepIndex(isInitiator ? exchange.initiator_delivery_status : exchange.receiver_delivery_status);
              const theirDeliveryIdx = getDeliveryStepIndex(isInitiator ? exchange.receiver_delivery_status : exchange.initiator_delivery_status);

              return (
                <div key={exchange.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg transition-all duration-300">
                  {/* Card Header */}
                  <div className={'h-1.5 bg-gradient-to-r ' + statusCfg.gradient}></div>
                  <div className="p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                      <div className="flex items-center gap-4">
                        <div className={'w-11 h-11 rounded-xl bg-gradient-to-br ' + statusCfg.gradient + ' flex items-center justify-center shadow-lg'}>
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={statusCfg.icon} /></svg>
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-gray-900">#{exchange.exchange_code}</h3>
                          <p className="text-sm text-gray-500">{new Date(exchange.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {exchange.price_difference !== 0 && (
                          <div className="px-3.5 py-1.5 bg-gray-50 rounded-xl text-sm">
                            <span className="text-gray-500">COD: </span>
                            <span className="font-bold text-gray-900">{'\u20BA'}{Math.abs(exchange.price_difference).toFixed(2)}</span>
                            <span className={'ml-1.5 text-xs font-medium ' + ((isInitiator && exchange.price_difference < 0) || (!isInitiator && exchange.price_difference > 0) ? 'text-red-500' : 'text-green-500')}>
                              {(isInitiator && exchange.price_difference < 0) || (!isInitiator && exchange.price_difference > 0) ? 'You pay' : 'You receive'}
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
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                      {/* My Products */}
                      <div className="bg-[#FBF7F8]/50 rounded-xl p-4 border border-[#EADDE2]/50">
                        <h4 className="text-xs font-bold text-[#7A2E4A] uppercase tracking-wider mb-3 flex items-center gap-2">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" /></svg>
                          Sending ({myItems.length})
                        </h4>
                        <div className="space-y-2">
                          {myItems.map((item) => (
                            <div key={item.id} onClick={() => openProductDetail(item)}
                              className={'flex items-center gap-3 bg-white rounded-lg p-2.5 border border-[#EADDE2]/30 ' + (item.product_id ? 'cursor-pointer hover:border-[#D9C2CB] hover:shadow-sm transition-all group' : '')}>
                              <div className="relative overflow-hidden rounded-lg flex-shrink-0">
                                <img src={item.product_image_url} alt={item.product_name} className="w-12 h-12 object-cover rounded-lg group-hover:scale-110 transition-transform" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-900 truncate group-hover:text-[#7A2E4A] transition-colors">{item.product_name}</p>
                                <p className="text-xs text-gray-500">{item.quantity} {'\u00D7'} {'\u20BA'}{item.unit_price}</p>
                              </div>
                              <span className="text-sm font-bold text-[#7A2E4A] flex-shrink-0">{'\u20BA'}{item.total_price}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Swap Arrow */}
                      <div className="hidden md:flex items-center justify-center absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 z-10" style={{ display: 'none' }}></div>

                      {/* Their Products */}
                      <div className="bg-emerald-50/50 rounded-xl p-4 border border-emerald-100/50">
                        <h4 className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 13l-5 5m0 0l-5-5m5 5V6" /></svg>
                          Receiving ({theirItems.length})
                        </h4>
                        <div className="space-y-2">
                          {theirItems.map((item) => (
                            <div key={item.id} onClick={() => openProductDetail(item)}
                              className={'flex items-center gap-3 bg-white rounded-lg p-2.5 border border-emerald-100/30 ' + (item.product_id ? 'cursor-pointer hover:border-emerald-300 hover:shadow-sm transition-all group' : '')}>
                              <div className="relative overflow-hidden rounded-lg flex-shrink-0">
                                <img src={item.product_image_url} alt={item.product_name} className="w-12 h-12 object-cover rounded-lg group-hover:scale-110 transition-transform" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-900 truncate group-hover:text-emerald-700 transition-colors">{item.product_name}</p>
                                <p className="text-xs text-gray-500">{item.quantity} {'\u00D7'} {'\u20BA'}{item.unit_price}</p>
                              </div>
                              <span className="text-sm font-bold text-emerald-600 flex-shrink-0">{'\u20BA'}{item.total_price}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Delivery Tracker */}
                    {(exchange.status === 'approved' || exchange.status === 'in_transit') && (
                      <div className="bg-gray-50 rounded-xl p-5 mb-6 border border-gray-100">
                        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">Delivery Tracking</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* My delivery */}
                          <div>
                            <p className="text-xs font-medium text-gray-600 mb-3">Your Shipment</p>
                            <div className="flex items-center gap-1">
                              {DELIVERY_STEPS.map((step, i) => (
                                <div key={step.key} className="flex items-center flex-1">
                                  <div className={'w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ' + (i <= myDeliveryIdx ? 'bg-gradient-to-br from-[#18181B] to-[#18181B] text-white shadow-md' : 'bg-gray-200 text-gray-400')}>
                                    {i <= myDeliveryIdx ? <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg> : i + 1}
                                  </div>
                                  {i < DELIVERY_STEPS.length - 1 && <div className={'flex-1 h-0.5 mx-1 rounded ' + (i < myDeliveryIdx ? 'bg-gradient-to-r from-[#18181B] to-[#18181B]' : 'bg-gray-200')}></div>}
                                </div>
                              ))}
                            </div>
                            <div className="flex justify-between mt-1.5">
                              {DELIVERY_STEPS.map((step) => (
                                <span key={step.key} className="text-[9px] text-gray-400 font-medium">{step.label}</span>
                              ))}
                            </div>
                          </div>
                          {/* Their delivery */}
                          <div>
                            <p className="text-xs font-medium text-gray-600 mb-3">Their Shipment</p>
                            <div className="flex items-center gap-1">
                              {DELIVERY_STEPS.map((step, i) => (
                                <div key={step.key} className="flex items-center flex-1">
                                  <div className={'w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ' + (i <= theirDeliveryIdx ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md' : 'bg-gray-200 text-gray-400')}>
                                    {i <= theirDeliveryIdx ? <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg> : i + 1}
                                  </div>
                                  {i < DELIVERY_STEPS.length - 1 && <div className={'flex-1 h-0.5 mx-1 rounded ' + (i < theirDeliveryIdx ? 'bg-gradient-to-r from-emerald-500 to-teal-500' : 'bg-gray-200')}></div>}
                                </div>
                              ))}
                            </div>
                            <div className="flex justify-between mt-1.5">
                              {DELIVERY_STEPS.map((step) => (
                                <span key={step.key} className="text-[9px] text-gray-400 font-medium">{step.label}</span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex flex-wrap gap-2.5">
                      {exchange.status === 'pending' && !isInitiator && (
                        <button onClick={() => handleReject(exchange.id)}
                          className="px-4 py-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 text-sm font-medium transition-all border border-red-100">
                          Reject
                        </button>
                      )}
                      {exchange.status === 'pending' && isInitiator && (
                        <button onClick={() => handleCancel(exchange.id)}
                          className="px-4 py-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 text-sm font-medium transition-all border border-red-100">
                          Cancel
                        </button>
                      )}
                      {exchange.status === 'approved' && (
                        <button onClick={() => handleUpdateDelivery(exchange.id, 'shipped')}
                          className="px-5 py-2 bg-gradient-to-r from-[#18181B] to-[#18181B] text-white rounded-xl hover:from-[#18181B] hover:to-black text-sm font-semibold shadow-md transition-all flex items-center gap-2">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8" /></svg>
                          Mark as Shipped
                        </button>
                      )}
                      {exchange.status === 'in_transit' && (
                        <button onClick={() => handleUpdateDelivery(exchange.id, 'delivered')}
                          className="px-5 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl hover:from-emerald-600 hover:to-teal-600 text-sm font-semibold shadow-md transition-all flex items-center gap-2">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                          Confirm Delivery
                        </button>
                      )}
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

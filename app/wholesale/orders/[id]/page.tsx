'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/contexts/AuthContext';
import { ordersApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';

interface OrderItem {
  id: string;
  productId: string;
  packSizeId: string;
  productName: string;
  productSlug: string;
  productImage: string;
  brandName: string;
  packLabel: string;
  packQuantity: number;
  quantity: number;
  unitPrice: number;
  packPrice: number;
  itemTotal: number;
  selectedVariations: Record<string, number> | null;
}

interface ShippingAddress {
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string | null;
  postalCode: string;
  country: string;
}

interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string | null;
  shippingAddress: ShippingAddress;
  billingSameAsShipping: boolean;
  billingAddress: ShippingAddress | null;
  subtotal: number;
  shippingCost: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  totalItems: number;
  totalPieces: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  paymentReference: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  confirmedAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  items: OrderItem[];
}

const statusColors: Record<string, { bg: string; text: string }> = {
  pending: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
  confirmed: { bg: 'bg-blue-100', text: 'text-blue-800' },
  processing: { bg: 'bg-purple-100', text: 'text-purple-800' },
  shipped: { bg: 'bg-indigo-100', text: 'text-indigo-800' },
  delivered: { bg: 'bg-green-100', text: 'text-green-800' },
  cancelled: { bg: 'bg-red-100', text: 'text-red-800' },
};

const paymentStatusColors: Record<string, { bg: string; text: string }> = {
  pending: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
  paid: { bg: 'bg-green-100', text: 'text-green-800' },
  failed: { bg: 'bg-red-100', text: 'text-red-800' },
  refunded: { bg: 'bg-gray-100', text: 'text-gray-800' },
};

const orderStatusSteps = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

// Loading Skeleton Components
function OrderHeaderSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6 animate-pulse">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <div className="h-8 bg-gray-200 rounded w-48 mb-2" />
          <div className="h-4 bg-gray-200 rounded w-36" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 bg-gray-200 rounded-full w-24" />
          <div className="h-8 bg-gray-200 rounded-full w-32" />
        </div>
      </div>
      {/* Progress Steps Skeleton */}
      <div className="flex items-center justify-between">
        {[1, 2, 3, 4, 5].map((step) => (
          <div key={step} className="flex-1 flex flex-col items-center">
            <div className="w-8 h-8 bg-gray-200 rounded-full" />
            <div className="h-3 bg-gray-200 rounded w-16 mt-2" />
          </div>
        ))}
      </div>
    </div>
  );
}

function OrderItemSkeleton() {
  return (
    <div className="p-6 flex gap-4 animate-pulse">
      <div className="w-20 h-20 bg-gray-200 rounded-lg flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="h-5 bg-gray-200 rounded w-3/4 mb-2" />
        <div className="h-4 bg-gray-200 rounded w-24 mb-3" />
        <div className="flex gap-2">
          <div className="h-6 bg-gray-200 rounded w-20" />
          <div className="h-6 bg-gray-200 rounded w-16" />
          <div className="h-6 bg-gray-200 rounded w-24" />
        </div>
      </div>
      <div className="text-right">
        <div className="h-5 bg-gray-200 rounded w-20 mb-2" />
        <div className="h-4 bg-gray-200 rounded w-24" />
      </div>
    </div>
  );
}

function OrderSummarySkeleton() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
      <div className="h-5 bg-gray-200 rounded w-32 mb-4" />
      <div className="space-y-3">
        <div className="flex justify-between">
          <div className="h-4 bg-gray-200 rounded w-20" />
          <div className="h-4 bg-gray-200 rounded w-16" />
        </div>
        <div className="flex justify-between">
          <div className="h-4 bg-gray-200 rounded w-16" />
          <div className="h-4 bg-gray-200 rounded w-12" />
        </div>
        <div className="border-t border-gray-200 pt-3 flex justify-between">
          <div className="h-5 bg-gray-200 rounded w-14" />
          <div className="h-6 bg-gray-200 rounded w-24" />
        </div>
      </div>
    </div>
  );
}

function AddressCardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
      <div className="h-5 bg-gray-200 rounded w-36 mb-4" />
      <div className="space-y-2">
        <div className="h-4 bg-gray-200 rounded w-32" />
        <div className="h-4 bg-gray-200 rounded w-48" />
        <div className="h-4 bg-gray-200 rounded w-40" />
        <div className="h-4 bg-gray-200 rounded w-24" />
      </div>
    </div>
  );
}

export default function OrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [variationsModal, setVariationsModal] = useState<{
    isOpen: boolean;
    item: OrderItem | null;
  }>({ isOpen: false, item: null });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push(`/auth/login?redirect=/wholesale/orders/${id}`);
    }
  }, [authLoading, isAuthenticated, router, id]);

  useEffect(() => {
    const fetchOrder = async () => {
      if (!isAuthenticated || !id) return;

      setIsLoading(true);
      setError(null);

      try {
        const token = tokenStorage.getAccessToken();
        if (!token) {
          router.push(`/auth/login?redirect=/wholesale/orders/${id}`);
          return;
        }

        const response = await ordersApi.getOrderById(id, token) as Order;
        setOrder(response);
      } catch (err: any) {
        console.error('Error fetching order:', err);
        setError(err.message || 'Failed to load order');
      } finally {
        setIsLoading(false);
      }
    };

    if (isAuthenticated) {
      fetchOrder();
    }
  }, [isAuthenticated, id]);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatStatus = (status?: string | null) => {
    const value = String(status || 'pending');
    return value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, ' ');
  };

  const getCurrentStep = () => {
    if (!order) return 0;
    if (order.status === 'cancelled') return -1;
    return orderStatusSteps.indexOf(order.status);
  };

  // Parse variation key to get labels
  const parseVariationKey = (key: string): Record<string, string> => {
    const labels: Record<string, string> = {};
    const parts = key.split('|');
    parts.forEach(part => {
      const [type, value] = part.split(':');
      if (type && value) {
        labels[type] = value;
      }
    });
    return labels;
  };

  // Get total pieces from variations
  const getTotalPiecesFromVariations = (variations: Record<string, number> | null): number => {
    if (!variations) return 0;
    return Object.values(variations).reduce((sum, qty) => sum + qty, 0);
  };

  // Check if item has variations
  const hasVariations = (item: OrderItem): boolean => {
    return item.selectedVariations !== null && Object.keys(item.selectedVariations).length > 0;
  };

  // Loading Skeleton State
  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA]">
        <Navbar />
        <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          {/* Back Link Skeleton */}
          <div className="h-5 bg-gray-200 rounded w-32 mb-6 animate-pulse" />

          {/* Order Header Skeleton */}
          <OrderHeaderSkeleton />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Order Items Skeleton */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100">
                  <div className="h-5 bg-gray-200 rounded w-32 animate-pulse" />
                </div>
                <div className="divide-y divide-gray-100">
                  <OrderItemSkeleton />
                  <OrderItemSkeleton />
                  <OrderItemSkeleton />
                </div>
              </div>
            </div>

            {/* Sidebar Skeletons */}
            <div className="space-y-4">
              <OrderSummarySkeleton />
              <AddressCardSkeleton />
              <AddressCardSkeleton />
              <AddressCardSkeleton />
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#FAFAFA]">
        <Navbar />
        <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
            <p className="text-red-700">{error}</p>
            <Link
              href="/wholesale/orders"
              className="mt-4 inline-block px-4 py-2 bg-[#18181B] text-white rounded-lg hover:bg-[#0F172A] transition-colors"
            >
              Back to Orders
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!order) {
    return null;
  }

  const currentStep = getCurrentStep();

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <Navbar />

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        {/* Back Link */}
        <Link
          href="/wholesale/orders"
          className="inline-flex items-center gap-2 text-sm text-[#64748B] hover:text-[#0F172A] mb-6 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Orders
        </Link>

        {/* Order Header */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[#0F172A]">Order {order.orderNumber}</h1>
              <p className="text-sm text-[#64748B]">Placed on {formatDate(order.createdAt)}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-4 py-1.5 rounded-full text-sm font-medium ${statusColors[order.status]?.bg || 'bg-gray-100'} ${statusColors[order.status]?.text || 'text-gray-800'}`}>
                {formatStatus(order.status)}
              </span>
              <span className={`px-4 py-1.5 rounded-full text-sm font-medium ${paymentStatusColors[order.paymentStatus]?.bg || 'bg-gray-100'} ${paymentStatusColors[order.paymentStatus]?.text || 'text-gray-800'}`}>
                Payment: {formatStatus(order.paymentStatus)}
              </span>
            </div>
          </div>

          {/* Order Progress */}
          {order.status !== 'cancelled' && (
            <div className="relative">
              <div className="flex items-center justify-between">
                {orderStatusSteps.map((step, index) => (
                  <div key={step} className="flex-1 flex flex-col items-center">
                    <div className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center ${
                      index <= currentStep
                        ? 'bg-[#18181B] text-white'
                        : 'bg-gray-200 text-[#64748B]'
                    }`}>
                      {index < currentStep ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <span className="text-xs font-medium">{index + 1}</span>
                      )}
                    </div>
                    <p className={`text-xs mt-2 ${index <= currentStep ? 'text-[#0F172A] font-medium' : 'text-[#64748B]'}`}>
                      {formatStatus(step)}
                    </p>
                  </div>
                ))}
              </div>
              {/* Progress Line */}
              <div className="absolute top-4 left-0 right-0 h-0.5 bg-gray-200 -z-0" style={{ marginLeft: '10%', marginRight: '10%' }}>
                <div
                  className="h-full bg-[#18181B] transition-all"
                  style={{ width: `${(currentStep / (orderStatusSteps.length - 1)) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Cancelled Notice */}
          {order.status === 'cancelled' && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-800 font-medium">This order was cancelled</p>
              {order.cancelledAt && (
                <p className="text-sm text-red-600">Cancelled on {formatDate(order.cancelledAt)}</p>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Order Items */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100">
                <h2 className="font-semibold text-[#0F172A]">Order Items ({order.items.length})</h2>
              </div>
              <div className="divide-y divide-gray-100">
          {order.items.map((item, idx) => (
            <div key={`${item.id}-${idx}`} className="p-6 flex gap-4">
                    <div className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                      {item.productImage ? (
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          className="w-full h-full object-contain bg-white"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/wholesale/products/${item.productSlug}`}
                        className="font-medium text-[#0F172A] hover:text-[#18181B] transition-colors"
                      >
                        {item.productName}
                      </Link>
                      <p className="text-sm text-[#64748B]">{item.brandName}</p>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs text-[#64748B]">
                        <span className="px-2 py-1 bg-gray-100 rounded">{item.packLabel}</span>
                        <span className="px-2 py-1 bg-gray-100 rounded">Qty: {item.quantity}</span>
                        <span className="px-2 py-1 bg-gray-100 rounded">{item.packQuantity} pcs/pack</span>
                      </div>
                      {/* See Variations Button */}
                      {hasVariations(item) && (
                        <button
                          onClick={() => setVariationsModal({ isOpen: true, item })}
                          className="text-sm text-[#0F172A] hover:underline mt-2 cursor-pointer"
                        >
                          See Variations ({getTotalPiecesFromVariations(item.selectedVariations)} pieces)
                        </button>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-[#0F172A]">₺{item.itemTotal.toFixed(2)}</p>
                      <p className="text-xs text-[#64748B]">₺{item.packPrice.toFixed(2)} x {item.quantity}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Order Summary & Info */}
          <div className="space-y-4">
            {/* Order Summary */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="font-semibold text-[#0F172A] mb-4">Order Summary</h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Subtotal</span>
                  <span className="text-[#0F172A]">₺{order.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Shipping</span>
                  <span className="text-[#0F172A]">
                    {order.shippingCost > 0 ? `₺${order.shippingCost.toFixed(2)}` : 'Free'}
                  </span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Discount</span>
                    <span className="text-green-600">-₺{order.discountAmount.toFixed(2)}</span>
                  </div>
                )}
                {order.taxAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Tax</span>
                    <span className="text-[#0F172A]">₺{order.taxAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="border-t border-gray-200 pt-3 flex justify-between">
                  <span className="font-semibold text-[#0F172A]">Total</span>
                  <span className="font-bold text-lg text-[#0F172A]">₺{order.totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="font-semibold text-[#0F172A] mb-4">Shipping Address</h2>
              <div className="text-sm text-[#64748B] space-y-1">
                <p className="font-medium text-[#0F172A]">{order.customerName}</p>
                <p>{order.shippingAddress.addressLine1}</p>
                {order.shippingAddress.addressLine2 && <p>{order.shippingAddress.addressLine2}</p>}
                <p>
                  {order.shippingAddress.city}
                  {order.shippingAddress.state && `, ${order.shippingAddress.state}`} {order.shippingAddress.postalCode}
                </p>
                <p>{order.shippingAddress.country}</p>
              </div>
            </div>

            {/* Contact Info */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="font-semibold text-[#0F172A] mb-4">Contact Information</h2>
              <div className="text-sm space-y-2">
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-[#64748B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <span className="text-[#0F172A]">{order.customerEmail}</span>
                </div>
                {order.customerPhone && (
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-[#64748B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                    <span className="text-[#0F172A]">{order.customerPhone}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Payment Info */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="font-semibold text-[#0F172A] mb-4">Payment Method</h2>
              <p className="text-sm text-[#0F172A]">
                {order.paymentMethod === 'cash_on_delivery' ? 'Cash on Delivery' : formatStatus(order.paymentMethod)}
              </p>
              {order.paymentReference && (
                <p className="text-xs text-[#64748B] mt-1">Ref: {order.paymentReference}</p>
              )}
            </div>

            {/* Order Notes */}
            {order.notes && (
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h2 className="font-semibold text-[#0F172A] mb-4">Order Notes</h2>
                <p className="text-sm text-[#64748B]">{order.notes}</p>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />

      {/* Variations Modal */}
      {variationsModal.isOpen && variationsModal.item && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setVariationsModal({ isOpen: false, item: null })}
          />

          {/* Modal Content */}
          <div className="relative bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[80vh] overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-[#0F172A]">Selected Variations</h3>
                <p className="text-sm text-[#64748B]">{variationsModal.item.productName}</p>
              </div>
              <button
                onClick={() => setVariationsModal({ isOpen: false, item: null })}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <svg className="w-5 h-5 text-[#64748B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Variations List */}
            <div className="px-6 py-4 max-h-[50vh] overflow-y-auto">
              <div className="space-y-3">
                {variationsModal.item.selectedVariations && Object.entries(variationsModal.item.selectedVariations).map(([key, qty]) => {
                  if (qty <= 0) return null;
                  const labels = parseVariationKey(key);
                  const types = Object.keys(labels).sort((a, b) => a.localeCompare(b, 'en'));

                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-xl"
                    >
                      <div className="flex items-center gap-3">
                        {/* Color swatch if color variation exists */}
                        {labels['color'] && (
                          <div
                            className="w-6 h-6 rounded-full border border-gray-300 flex-shrink-0"
                            style={{ backgroundColor: labels['color'].toLowerCase() }}
                            title={labels['color']}
                          />
                        )}
                        <div className="flex items-center gap-2 flex-wrap">
                          {types.map((type, idx) => (
                            <span key={type} className="text-sm text-[#0F172A]">
                              {idx > 0 && <span className="text-[#64748B] mx-1">/</span>}
                              <span className="capitalize text-[#64748B]">{type}:</span>{' '}
                              <span className="font-medium">{labels[type]}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#0F172A] bg-white px-3 py-1 rounded-lg border border-gray-200">
                          {qty} pcs
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer Summary */}
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#64748B]">Total Pieces</span>
                <span className="text-lg font-bold text-[#0F172A]">
                  {getTotalPiecesFromVariations(variationsModal.item.selectedVariations)} pieces
                </span>
              </div>
              {variationsModal.item.packQuantity && (
                <p className="text-xs text-[#64748B] mt-1">
                  Pack contains {variationsModal.item.packQuantity} pieces × {variationsModal.item.quantity} pack{variationsModal.item.quantity > 1 ? 's' : ''} = {variationsModal.item.packQuantity * variationsModal.item.quantity} pieces
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

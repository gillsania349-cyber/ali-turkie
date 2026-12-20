'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import RetailNavbar from '@/components/retail/RetailNavbar';
import RetailFooter from '@/components/retail/RetailFooter';
import { tokenStorage } from '@/lib/auth';
import RefundActions from '@/components/payments/RefundActions';

interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  product_slug: string;
  product_image: string | null;
  brand_name: string | null;
  quantity: number;
  unit_price: number;
  item_total: number;
  combination_key: string | null;
  variation_details: Record<string, string> | null;
}

interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  shipping_address_line1: string;
  shipping_address_line2: string | null;
  shipping_city: string;
  shipping_state: string | null;
  shipping_postal_code: string;
  shipping_country: string;
  subtotal: number;
  shipping_cost: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  status: string;
  payment_status: string;
  payment_method: string | null;
  notes: string | null;
  created_at: string;
  confirmed_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  items: OrderItem[];
}

export default function RetailOrderDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const orderId = params?.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Check authentication
    const token = tokenStorage.getAccessToken();
    if (!token) {
      router.push('/auth/login?redirect=/retail/orders');
      return;
    }

    if (orderId) {
      fetchOrderDetails();
    }
  }, [orderId, router]);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      const token = tokenStorage.getAccessToken();
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
      
      const response = await fetch(`${API_URL}/retail/orders/${orderId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch order details');
      }

      const data = await response.json();
      setOrder(data);
    } catch (error) {
      console.error('Error fetching order:', error);
      setError('Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number | undefined) => {
    if (price === undefined || price === null || isNaN(price)) {
      return '₺0.00';
    }
    return `₺${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: 'bg-amber-100 text-amber-700 border border-amber-200',
      confirmed: 'bg-blue-100 text-blue-700 border border-blue-200',
      processing: 'bg-blue-100 text-blue-700 border border-blue-200',
      shipped: 'bg-[#F5ECEF] text-[var(--gp-acc,#7A2E4A)] border border-[#EADDE2]',
      delivered: 'bg-green-100 text-green-700 border border-green-200',
      cancelled: 'bg-red-100 text-red-700 border border-red-200',
    };
    return styles[status as keyof typeof styles] || styles.pending;
  };

  const getPaymentBadge = (status: string) => {
    const styles = {
      pending: 'bg-amber-50 text-amber-600',
      paid: 'bg-green-50 text-green-600',
      failed: 'bg-red-50 text-red-600',
    };
    return styles[status as keyof typeof styles] || styles.pending;
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <RetailNavbar />
        <main className="flex-1 w-full retail-shell retail-shell-page py-8 md:py-12 pb-20 lg:pb-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-64 mb-8"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <div className="h-96 bg-gray-200 rounded-xl"></div>
                <div className="h-64 bg-gray-200 rounded-xl"></div>
              </div>
              <div className="h-96 bg-gray-200 rounded-xl"></div>
            </div>
          </div>
        </main>
        <RetailFooter />
      </div>
    );
  }

  // Error state
  if (error || !order) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <RetailNavbar />
        <main className="flex-1 w-full retail-shell retail-shell-page py-8 md:py-12 pb-20 lg:pb-8">
          <div className="bg-white rounded-xl border border-red-200 p-12 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-[#0F172A] mb-2">Order Not Found</h3>
            <p className="text-[#64748B] mb-6">{error || 'The order you are looking for does not exist.'}</p>
            <Link
              href="/retail/orders"
              className="inline-block px-6 py-3 bg-[#18181B] !text-white rounded-xl font-medium hover:bg-black transition-all"
            >
              Back to Orders
            </Link>
          </div>
        </main>
        <RetailFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <RetailNavbar />

      <main className="flex-1 w-full retail-shell retail-shell-page py-8 md:py-12 pb-20 lg:pb-8">
        {/* Back Button */}
        <Link
          href="/retail/orders"
          className="inline-flex items-center gap-2 text-[#64748B] hover:text-[#0F172A] mb-6 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to Orders
        </Link>

        {/* Page Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div>
              <h1 className="text-3xl font-bold text-[#0F172A] mb-2">Order {order.order_number}</h1>
              <p className="text-[#64748B]">Placed on {formatDate(order.created_at)}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium ${getStatusBadge(order.status)}`}>
                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
              </span>
              <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium ${getPaymentBadge(order.payment_status)}`}>
                Payment: {order.payment_status}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Order Items & Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Items */}
            <div className="bg-white rounded-xl border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-bold text-[#0F172A]">Order Items</h2>
              </div>
              <div className="p-6 space-y-4">
                {order.items.map((item) => (
                  <div key={item.id} className="flex gap-4 pb-4 border-b border-gray-200 last:border-0 last:pb-0">
                    <div className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                      {item.product_image ? (
                        <Image
                          src={item.product_image}
                          alt={item.product_name}
                          width={80}
                          height={80}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-[#0F172A] mb-1">{item.product_name}</h3>
                      {item.brand_name && (
                        <p className="text-sm text-[#64748B] mb-1">Brand: {item.brand_name}</p>
                      )}
                      {item.variation_details && Object.keys(item.variation_details).length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-2">
                          {Object.entries(item.variation_details).map(([key, value]) => (
                            <span key={key} className="text-xs bg-gray-100 text-[#64748B] px-2 py-1 rounded">
                              {key}: {value}
                            </span>
                          ))}
                        </div>
                      )}
                      <p className="text-sm text-[#64748B]">
                        {formatPrice(item.unit_price)} × {item.quantity}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg bg-[#18181B] bg-clip-text text-transparent">
                        {formatPrice(item.item_total)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Shipping Address */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-[#0F172A] mb-4">Shipping Address</h2>
              <div className="space-y-1 text-[#64748B]">
                <p className="font-medium text-[#0F172A]">{order.customer_name}</p>
                <p>{order.shipping_address_line1}</p>
                {order.shipping_address_line2 && <p>{order.shipping_address_line2}</p>}
                <p>{order.shipping_city}{order.shipping_state && `, ${order.shipping_state}`} {order.shipping_postal_code}</p>
                <p>{order.shipping_country}</p>
                {order.customer_phone && <p className="mt-2">Phone: {order.customer_phone}</p>}
                <p>Email: {order.customer_email}</p>
              </div>
            </div>

            {/* Order Timeline */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-[#0F172A] mb-4">Order Timeline</h2>
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-[#18181B] flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-medium text-[#0F172A]">Order Placed</p>
                    <p className="text-sm text-[#64748B]">{formatDate(order.created_at)}</p>
                  </div>
                </div>
                {order.confirmed_at && (
                  <div className="flex gap-4">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-[#0F172A]">Order Confirmed</p>
                      <p className="text-sm text-[#64748B]">{formatDate(order.confirmed_at)}</p>
                    </div>
                  </div>
                )}
                {order.shipped_at && (
                  <div className="flex gap-4">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-[#F5ECEF] flex items-center justify-center">
                      <svg className="w-5 h-5 text-[var(--gp-acc,#7A2E4A)]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-[#0F172A]">Order Shipped</p>
                      <p className="text-sm text-[#64748B]">{formatDate(order.shipped_at)}</p>
                    </div>
                  </div>
                )}
                {order.delivered_at && (
                  <div className="flex gap-4">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                      <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-[#0F172A]">Order Delivered</p>
                      <p className="text-sm text-[#64748B]">{formatDate(order.delivered_at)}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Customer Notes */}
            {order.notes && (
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h2 className="text-xl font-bold text-[#0F172A] mb-4">Order Notes</h2>
                <p className="text-[#64748B]">{order.notes}</p>
              </div>
            )}
          </div>

          {/* Right Column - Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-gray-200 p-6 sticky top-24">
              <h2 className="text-xl font-bold text-[#0F172A] mb-6">Order Summary</h2>
              
              <div className="space-y-4 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-[#64748B]">Subtotal</span>
                  <span className="font-medium text-[#0F172A]">{formatPrice(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#64748B]">Shipping</span>
                  <span className="font-medium text-[#16A34A]">
                    {order.shipping_cost > 0 ? formatPrice(order.shipping_cost) : 'Free'}
                  </span>
                </div>
                {order.tax_amount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-[#64748B]">Tax</span>
                    <span className="font-medium text-[#0F172A]">{formatPrice(order.tax_amount)}</span>
                  </div>
                )}
                {order.discount_amount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-[#64748B]">Discount</span>
                    <span className="font-medium text-green-600">-{formatPrice(order.discount_amount)}</span>
                  </div>
                )}
                <div className="border-t border-gray-200 pt-4 flex justify-between">
                  <span className="text-lg font-bold text-[#0F172A]">Total</span>
                  <span className="text-2xl font-bold bg-[#18181B] bg-clip-text text-transparent">
                    {formatPrice(order.total_amount)}
                  </span>
                </div>
              </div>

              {/* Payment Info */}
              <div className="border-t border-gray-200 pt-6 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-[#64748B]">Payment Method</span>
                  <span className="font-medium text-[#0F172A]">
                    {order.payment_method === 'cash_on_delivery' ? 'Cash on Delivery' : order.payment_method || 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#64748B]">Payment Status</span>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getPaymentBadge(order.payment_status)}`}>
                    {order.payment_status}
                  </span>
                </div>
              </div>

              {/* Help Section */}
              <div className="border-t border-gray-200 mt-6 pt-6">
                <h3 className="text-sm font-semibold text-[#0F172A] mb-2">Need Help?</h3>
                <p className="text-xs text-[#64748B] mb-4">
                  Contact our support team if you have any questions about your order.
                </p>
                <button className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-gray-50 transition-colors">
                  Contact Support
                </button>
              </div>

              {/* Returns & Refunds (14-day withdrawal / cancellation) */}
              <RefundActions
                orderId={order.id}
                orderScope="retail"
                totalAmount={order.total_amount}
                orderStatus={order.status}
                paymentStatus={order.payment_status}
                deliveredAt={order.delivered_at}
              />
            </div>
          </div>
        </div>
      </main>

      <RetailFooter />
    </div>
  );
}

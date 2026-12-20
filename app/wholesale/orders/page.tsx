'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/contexts/AuthContext';
import { ordersApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';

interface OrderItem {
  id: string;
  productName: string;
  productImage: string;
  quantity: number;
  packPrice: number;
  itemTotal: number;
}

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  totalItems: number;
  totalPieces: number;
  createdAt: string;
  items: OrderItem[];
}

interface OrdersResponse {
  orders: Order[];
  total?: number;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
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

const LIMIT = 12;

// Order Card Skeleton
function OrderCardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden animate-pulse">
      {/* Header Skeleton */}
      <div className="px-6 py-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          <div>
            <div className="h-3 bg-gray-200 rounded w-20 mb-1" />
            <div className="h-5 bg-gray-200 rounded w-32" />
          </div>
          <div className="hidden sm:block w-px h-8 bg-gray-200" />
          <div>
            <div className="h-3 bg-gray-200 rounded w-16 mb-1" />
            <div className="h-4 bg-gray-200 rounded w-36" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-6 bg-gray-200 rounded-full w-20" />
          <div className="h-6 bg-gray-200 rounded-full w-16" />
        </div>
      </div>

      {/* Content Skeleton */}
      <div className="px-6 py-4">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2">
                <div className="w-12 h-12 rounded-lg bg-gray-200" />
                <div className="w-12 h-12 rounded-lg bg-gray-200" />
                <div className="w-12 h-12 rounded-lg bg-gray-200" />
              </div>
              <div className="min-w-0">
                <div className="h-4 bg-gray-200 rounded w-48 mb-1" />
                <div className="h-3 bg-gray-200 rounded w-32" />
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between md:justify-end gap-6">
            <div className="text-right">
              <div className="h-3 bg-gray-200 rounded w-10 mb-1" />
              <div className="h-6 bg-gray-200 rounded w-20" />
            </div>
            <div className="h-10 bg-gray-200 rounded-lg w-28" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MyOrdersPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);

  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login?redirect=/wholesale/orders');
    }
  }, [authLoading, isAuthenticated, router]);

  // Initial fetch
  useEffect(() => {
    const fetchInitialOrders = async () => {
      if (!isAuthenticated) return;

      setIsLoading(true);
      setError(null);

      try {
        const token = tokenStorage.getAccessToken();
        if (!token) {
          router.push('/auth/login?redirect=/wholesale/orders');
          return;
        }

        const response = await ordersApi.getUserOrders(token, 1, LIMIT) as OrdersResponse;
        const orders = response.orders || [];
        const pagination = response.pagination || {
          page: 1,
          limit: LIMIT,
          total: response.total ?? orders.length,
          totalPages: Math.max(
            1,
            Math.ceil((response.total ?? orders.length) / LIMIT) || 1,
          ),
        };
        setOrders(orders);
        setCurrentPage(1);
        setTotalPages(pagination.totalPages || 1);
        setTotal(pagination.total ?? orders.length);
        setHasMore((pagination.page || 1) < (pagination.totalPages || 1));
      } catch (err: any) {
        console.error('Error fetching orders:', err);
        setError(err.message || 'Failed to load orders');
      } finally {
        setIsLoading(false);
      }
    };

    if (isAuthenticated) {
      fetchInitialOrders();
    }
  }, [isAuthenticated, router]);

  // Load more function
  const loadMore = useCallback(async () => {
    if (isLoadingMore || !hasMore || !isAuthenticated) return;

    const nextPage = currentPage + 1;
    setIsLoadingMore(true);

    try {
      const token = tokenStorage.getAccessToken();
      if (!token) return;

      const response = await ordersApi.getUserOrders(token, nextPage, LIMIT) as OrdersResponse;
      const orders = response.orders || [];
      const totalPages =
        response.pagination?.totalPages ??
        Math.max(1, Math.ceil((response.total ?? orders.length) / LIMIT) || 1);
      setOrders((prev) => [...prev, ...orders]);
      setCurrentPage(nextPage);
      setHasMore(nextPage < totalPages);
    } catch (err: any) {
      console.error('Error loading more orders:', err);
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore, hasMore, isAuthenticated, currentPage]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    if (isLoading) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoadingMore) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [isLoading, hasMore, isLoadingMore, loadMore]);

  const formatDate = (dateString: string) => {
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

  // Initial loading skeleton
  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA]">
        <Navbar />
        <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          {/* Page Header Skeleton */}
          <div className="mb-8">
            <div className="h-8 bg-gray-200 rounded w-40 mb-2 animate-pulse" />
            <div className="h-4 bg-gray-200 rounded w-56 animate-pulse" />
          </div>

          {/* Order Cards Skeleton */}
          <div className="space-y-4">
            <OrderCardSkeleton />
            <OrderCardSkeleton />
            <OrderCardSkeleton />
            <OrderCardSkeleton />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <Navbar />

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-[#0F172A] mb-2">My Orders</h1>
          <p className="text-sm text-[#64748B]">
            {total > 0 ? `${total} order${total !== 1 ? 's' : ''} found` : 'View and track your recent orders'}
          </p>
        </div>

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
            <p className="text-red-700">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!error && orders.length === 0 && (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
            <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
              <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-[#0F172A] mb-2">No orders yet</h2>
            <p className="text-[#64748B] mb-6">You haven't placed any orders yet. Start shopping to see your orders here.</p>
            <Link
              href="/wholesale/products"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#18181B] text-white rounded-xl font-medium hover:bg-[#0F172A] transition-colors"
            >
              Browse Products
            </Link>
          </div>
        )}

        {/* Orders List */}
        {!error && orders.length > 0 && (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
              >
                {/* Order Header */}
                <div className="px-6 py-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                    <div>
                      <p className="text-xs text-[#64748B]">Order Number</p>
                      <p className="font-semibold text-[#0F172A]">{order.orderNumber}</p>
                    </div>
                    <div className="hidden sm:block w-px h-8 bg-gray-200" />
                    <div>
                      <p className="text-xs text-[#64748B]">Placed on</p>
                      <p className="text-sm text-[#0F172A]">{formatDate(order.createdAt)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[order.status]?.bg || 'bg-gray-100'} ${statusColors[order.status]?.text || 'text-gray-800'}`}>
                      {formatStatus(order.status)}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${paymentStatusColors[order.paymentStatus]?.bg || 'bg-gray-100'} ${paymentStatusColors[order.paymentStatus]?.text || 'text-gray-800'}`}>
                      {formatStatus(order.paymentStatus)}
                    </span>
                  </div>
                </div>

                {/* Order Items Preview */}
                <div className="px-6 py-4">
                  <div className="flex flex-col md:flex-row md:items-center gap-4">
                    {/* Items Preview */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        {/* Show first 3 product images */}
                        <div className="flex -space-x-2">
                          {(order.items || []).slice(0, 3).map((item, idx) => (
                            <div
                              key={`${order.id}-${item.id}-${idx}`}
                              className="w-12 h-12 rounded-lg border-2 border-white bg-gray-100 overflow-hidden flex-shrink-0"
                              style={{ zIndex: 3 - idx }}
                            >
                              {item.productImage ? (
                                <img
                                  src={item.productImage}
                                  alt={item.productName}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                  </svg>
                                </div>
                              )}
                            </div>
                          ))}
                          {(order.items || []).length > 3 && (
                            <div className="w-12 h-12 rounded-lg border-2 border-white bg-gray-100 flex items-center justify-center flex-shrink-0">
                              <span className="text-xs font-medium text-[#64748B]">+{(order.items || []).length - 3}</span>
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm text-[#0F172A] truncate">
                            {order.items?.[0]?.productName}
                            {(order.items || []).length > 1 && ` and ${(order.items || []).length - 1} more`}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {order.totalItems || 0} {(order.totalItems || 0) === 1 ? 'pack' : 'packs'} ({order.totalPieces || 0} pieces)
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Total & View Button */}
                    <div className="flex items-center justify-between md:justify-end gap-6">
                      <div className="text-right">
                        <p className="text-xs text-[#64748B]">Total</p>
                        <p className="text-lg font-bold text-[#0F172A]">₺{order.totalAmount.toFixed(2)}</p>
                      </div>
                      <Link
                        href={`/wholesale/orders/${order.id}`}
                        className="px-4 py-2 bg-[#18181B] text-white text-sm font-medium rounded-lg hover:bg-[#0F172A] transition-colors"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Load More Trigger */}
            <div ref={loadMoreRef} className="py-4">
              {isLoadingMore && (
                <div className="space-y-4">
                  <OrderCardSkeleton />
                  <OrderCardSkeleton />
                </div>
              )}
              {!hasMore && orders.length > 0 && (
                <p className="text-center text-sm text-[#64748B] py-4">
                  You've reached the end of your orders
                </p>
              )}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

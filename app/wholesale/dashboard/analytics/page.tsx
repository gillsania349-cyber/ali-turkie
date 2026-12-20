'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import SellerShell from '@/components/dashboard/SellerShell';
import CustomDropdown from '@/components/CustomDropdown';
import { useAuth } from '@/contexts/AuthContext';
import { ordersApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';

interface TopProduct {
  productId: string;
  name: string;
  image: string;
  revenue: number;
  orders: number;
  packs: number;
}

interface RecentOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  status: string;
  createdAt: string;
  brandRevenue: number;
  brandPacks: number;
}

interface OrdersByStatus {
  pending: number;
  confirmed: number;
  processing: number;
  shipped: number;
  delivered: number;
  cancelled: number;
}

interface AnalyticsData {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    averageOrderValue: number;
    totalPacks: number;
    previousRevenue: number;
    previousOrders: number;
    previousAOV: number;
    previousPacks: number;
  };
  topProducts: TopProduct[];
  recentOrders: RecentOrder[];
  ordersByStatus: OrdersByStatus;
}

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-500',
  confirmed: 'bg-blue-500',
  processing: 'bg-purple-500',
  shipped: 'bg-indigo-500',
  delivered: 'bg-green-500',
  cancelled: 'bg-red-500',
};

function AnalyticIcon({
  name,
  className = 'h-5 w-5',
}: {
  name: 'revenue' | 'orders' | 'aov' | 'packs' | 'best' | 'pending' | 'delivered' | 'cancelled' | 'chart' | 'bag' | 'box';
  className?: string;
}) {
  const props = {
    className,
    fill: 'none' as const,
    stroke: 'currentColor',
    viewBox: '0 0 24 24',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };
  switch (name) {
    case 'revenue':
      return (
        <svg {...props}>
          <rect x="3" y="6" width="18" height="13" rx="2.5" />
          <path d="M3 10h18M16 15h2" />
        </svg>
      );
    case 'orders':
      return (
        <svg {...props}>
          <path d="M7 3h7l5 5v13H7z" />
          <path d="M14 3v5h5M10 13h6M10 17h6" />
        </svg>
      );
    case 'aov':
      return (
        <svg {...props}>
          <path d="M12 3v18M8 8.5c0-1.7 1.8-3 4-3s4 1.3 4 3-1.8 3-4 3-4 1.3-4 3 1.8 3 4 3 4-1.3 4-3" />
        </svg>
      );
    case 'packs':
      return (
        <svg {...props}>
          <path d="m3.5 8 8.5-4 8.5 4-8.5 4z" />
          <path d="M3.5 8v8l8.5 4 8.5-4V8M12 12v8" />
        </svg>
      );
    case 'best':
      return (
        <svg {...props}>
          <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
          <path d="M7 4H4.5A2.5 2.5 0 0 0 7 8.5M17 4h2.5A2.5 2.5 0 0 1 17 8.5" />
        </svg>
      );
    case 'pending':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.5V12l3 2" />
        </svg>
      );
    case 'delivered':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="m8 12.2 2.6 2.6L16.2 9" />
        </svg>
      );
    case 'cancelled':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="m9 9 6 6M15 9l-6 6" />
        </svg>
      );
    case 'chart':
      return (
        <svg {...props}>
          <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
        </svg>
      );
    case 'bag':
      return (
        <svg {...props}>
          <path d="M5 9h14l-1 12H6L5 9Z" />
          <path d="M9 9V7a3 3 0 0 1 6 0v2" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path d="m3.5 8 8.5-4 8.5 4-8.5 4z" />
          <path d="M3.5 8v8l8.5 4 8.5-4V8M12 12v8" />
        </svg>
      );
  }
}

const KPI_ICON_WRAP: Record<string, string> = {
  revenue: 'bg-emerald-50 text-emerald-700',
  orders: 'bg-sky-50 text-sky-700',
  aov: 'bg-violet-50 text-violet-700',
  packs: 'bg-amber-50 text-amber-700',
};

const PERF_ICON_WRAP: Record<string, string> = {
  best: 'bg-amber-50 text-amber-700',
  pending: 'bg-yellow-50 text-yellow-700',
  delivered: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-rose-50 text-rose-700',
};

// Skeleton Components
function KPICardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
      <div className="h-4 bg-gray-200 rounded w-24 mb-3" />
      <div className="h-8 bg-gray-200 rounded w-32 mb-2" />
      <div className="flex items-center gap-2">
        <div className="h-3 bg-gray-200 rounded w-12" />
        <div className="h-3 bg-gray-200 rounded w-20" />
      </div>
    </div>
  );
}

function TopProductRowSkeleton() {
  return (
    <tr className="animate-pulse">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gray-200 rounded-lg" />
          <div className="h-4 bg-gray-200 rounded w-40" />
        </div>
      </td>
      <td className="px-6 py-4 text-right">
        <div className="h-4 bg-gray-200 rounded w-20 ml-auto" />
      </td>
      <td className="px-6 py-4 text-right">
        <div className="h-4 bg-gray-200 rounded w-12 ml-auto" />
      </td>
      <td className="px-6 py-4 text-right">
        <div className="h-4 bg-gray-200 rounded w-12 ml-auto" />
      </td>
    </tr>
  );
}

function RecentActivitySkeleton() {
  return (
    <div className="flex items-start gap-3 animate-pulse">
      <div className="w-2 h-2 rounded-full mt-2 bg-gray-200" />
      <div className="flex-1">
        <div className="h-4 bg-gray-200 rounded w-32 mb-2" />
        <div className="h-3 bg-gray-200 rounded w-24 mb-1" />
        <div className="h-3 bg-gray-200 rounded w-16" />
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [dateRange, setDateRange] = useState('last-30-days');
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const dateRangeOptions = [
    { value: 'last-7-days', label: 'Last 7 days' },
    { value: 'last-30-days', label: 'Last 30 days' },
    { value: 'last-90-days', label: 'Last 90 days' },
    { value: 'this-month', label: 'This month' },
    { value: 'last-month', label: 'Last month' },
  ];

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login?redirect=/wholesale/dashboard/analytics');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    const fetchAnalytics = async () => {
      if (!isAuthenticated) return;

      setIsLoading(true);
      setError(null);

      try {
        const token = tokenStorage.getAccessToken();
        if (!token) {
          router.push('/auth/login?redirect=/wholesale/dashboard/analytics');
          return;
        }

        const response = await ordersApi.getBrandAnalytics(token, dateRange) as AnalyticsData;
        setAnalytics(response);
      } catch (err: any) {
        console.error('Error fetching analytics:', err);
        setError(err.message || 'Failed to load analytics');
      } finally {
        setIsLoading(false);
      }
    };

    if (isAuthenticated) {
      fetchAnalytics();
    }
  }, [isAuthenticated, dateRange, router]);

  const formatPrice = (price: number) => {
    return `₺${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatNumber = (num: number) => {
    return num.toLocaleString('en-US');
  };

  const calculateTrend = (current: number, previous: number): { value: string; type: 'positive' | 'negative' | 'neutral' } => {
    if (previous === 0) {
      if (current > 0) return { value: '+100%', type: 'positive' };
      return { value: '0%', type: 'neutral' };
    }
    const change = ((current - previous) / previous) * 100;
    const sign = change >= 0 ? '+' : '';
    return {
      value: `${sign}${change.toFixed(1)}%`,
      type: change > 0 ? 'positive' : change < 0 ? 'negative' : 'neutral',
    };
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  };

  const formatStatus = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  // Loading state
  if (authLoading || isLoading) {
    return (
      <SellerShell section="wholesale">
          <div>
            {/* Header Skeleton */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
              <div>
                <div className="h-8 bg-gray-200 rounded w-32 mb-2 animate-pulse" />
                <div className="h-4 bg-gray-200 rounded w-48 animate-pulse" />
              </div>
              <div className="flex items-center gap-3">
                <div className="w-48 h-11 bg-gray-200 rounded-xl animate-pulse" />
              </div>
            </div>

            {/* KPI Cards Skeleton */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <KPICardSkeleton />
              <KPICardSkeleton />
              <KPICardSkeleton />
              <KPICardSkeleton />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
              {/* Performance Summary Skeleton */}
              <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-40 mb-6" />
                <div className="space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex items-start justify-between py-3 border-b border-gray-100">
                      <div>
                        <div className="h-4 bg-gray-200 rounded w-32 mb-2" />
                        <div className="h-5 bg-gray-200 rounded w-20" />
                      </div>
                      <div className="h-4 bg-gray-200 rounded w-24" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Activity Skeleton */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="h-6 bg-gray-200 rounded w-32 mb-6 animate-pulse" />
                <div className="space-y-4">
                  <RecentActivitySkeleton />
                  <RecentActivitySkeleton />
                  <RecentActivitySkeleton />
                  <RecentActivitySkeleton />
                  <RecentActivitySkeleton />
                </div>
              </div>
            </div>

            {/* Top Products Skeleton */}
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="h-6 bg-gray-200 rounded w-32 animate-pulse" />
              </div>
              <table className="w-full">
                <thead className="bg-[#FAFAFA] border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left"><div className="h-3 bg-gray-200 rounded w-16" /></th>
                    <th className="px-6 py-3 text-right"><div className="h-3 bg-gray-200 rounded w-16 ml-auto" /></th>
                    <th className="px-6 py-3 text-right"><div className="h-3 bg-gray-200 rounded w-16 ml-auto" /></th>
                    <th className="px-6 py-3 text-right"><div className="h-3 bg-gray-200 rounded w-16 ml-auto" /></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  <TopProductRowSkeleton />
                  <TopProductRowSkeleton />
                  <TopProductRowSkeleton />
                  <TopProductRowSkeleton />
                  <TopProductRowSkeleton />
                </tbody>
              </table>
            </div>
          </div>
      </SellerShell>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (error) {
    return (
      <SellerShell section="wholesale">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-red-700">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-white transition-colors hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      </SellerShell>
    );
  }

  const kpis = analytics?.kpis || {
    totalRevenue: 0,
    totalOrders: 0,
    averageOrderValue: 0,
    totalPacks: 0,
    previousRevenue: 0,
    previousOrders: 0,
    previousAOV: 0,
    previousPacks: 0,
  };

  const revenueTrend = calculateTrend(kpis.totalRevenue, kpis.previousRevenue);
  const ordersTrend = calculateTrend(kpis.totalOrders, kpis.previousOrders);
  const aovTrend = calculateTrend(kpis.averageOrderValue, kpis.previousAOV);
  const packsTrend = calculateTrend(kpis.totalPacks, kpis.previousPacks);

  const kpiCards = [
    {
      id: 1,
      icon: 'revenue' as const,
      label: 'Total Revenue',
      value: formatPrice(kpis.totalRevenue),
      trend: revenueTrend.value,
      trendType: revenueTrend.type,
      period: 'vs last period',
    },
    {
      id: 2,
      icon: 'orders' as const,
      label: 'Total Orders',
      value: formatNumber(kpis.totalOrders),
      trend: ordersTrend.value,
      trendType: ordersTrend.type,
      period: 'vs last period',
    },
    {
      id: 3,
      icon: 'aov' as const,
      label: 'Average Order Value',
      value: formatPrice(kpis.averageOrderValue),
      trend: aovTrend.value,
      trendType: aovTrend.type,
      period: 'vs last period',
    },
    {
      id: 4,
      icon: 'packs' as const,
      label: 'Total Packs Sold',
      value: formatNumber(kpis.totalPacks),
      trend: packsTrend.value,
      trendType: packsTrend.type,
      period: 'vs last period',
    },
  ];

  const ordersByStatus = analytics?.ordersByStatus || {
    pending: 0,
    confirmed: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  };

  const totalOrdersInPeriod = Object.values(ordersByStatus).reduce((a, b) => a + b, 0);

  const performanceMetrics = [
    {
      id: 1,
      icon: 'best' as const,
      label: 'Best-selling product',
      value: analytics?.topProducts[0]?.name || 'No products sold',
      detail: analytics?.topProducts[0] ? formatPrice(analytics.topProducts[0].revenue) + ' revenue' : '',
    },
    {
      id: 2,
      icon: 'pending' as const,
      label: 'Pending Orders',
      value: formatNumber(ordersByStatus.pending),
      detail: `${totalOrdersInPeriod > 0 ? ((ordersByStatus.pending / totalOrdersInPeriod) * 100).toFixed(0) : 0}% of orders`,
    },
    {
      id: 3,
      icon: 'delivered' as const,
      label: 'Delivered Orders',
      value: formatNumber(ordersByStatus.delivered),
      detail: `${totalOrdersInPeriod > 0 ? ((ordersByStatus.delivered / totalOrdersInPeriod) * 100).toFixed(0) : 0}% of orders`,
    },
    {
      id: 4,
      icon: 'cancelled' as const,
      label: 'Cancelled Orders',
      value: formatNumber(ordersByStatus.cancelled),
      detail: `${totalOrdersInPeriod > 0 ? ((ordersByStatus.cancelled / totalOrdersInPeriod) * 100).toFixed(0) : 0}% of orders`,
    },
  ];

  return (
    <SellerShell section="wholesale">
          {/* Page Header */}
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="mb-2 text-2xl font-semibold tracking-tight text-[#0F172A]">Analytics</h2>
              <p className="text-sm text-[#64748B]">Track your store performance and insights</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-48">
                <CustomDropdown
                  options={dateRangeOptions}
                  value={dateRange}
                  onChange={setDateRange}
                />
              </div>
            </div>
          </div>

          {/* Primary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {kpiCards.map((kpi) => (
              <div key={kpi.id} className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-[#64748B]">{kpi.label}</p>
                  <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${KPI_ICON_WRAP[kpi.icon]}`}>
                    <AnalyticIcon name={kpi.icon} />
                  </span>
                </div>
                <p className="text-3xl font-semibold text-[#0F172A] mb-2">{kpi.value}</p>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-medium ${
                    kpi.trendType === 'positive' ? 'text-[#16A34A]' : kpi.trendType === 'negative' ? 'text-[#DC2626]' : 'text-[#64748B]'
                  }`}>
                    {kpi.trend}
                  </span>
                  <span className="text-xs text-[#64748B]">{kpi.period}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Performance Summary Card */}
            <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">
              <div className="mb-6 flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <AnalyticIcon name="chart" />
                </span>
                <h3 className="text-lg font-semibold text-[#0F172A]">Performance Summary</h3>
              </div>
              <div className="space-y-4">
                {performanceMetrics.map((metric) => (
                  <div key={metric.id} className="flex items-start justify-between gap-3 py-3 border-b border-gray-100 last:border-0">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${PERF_ICON_WRAP[metric.icon]}`}>
                        <AnalyticIcon name={metric.icon} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#64748B] mb-1">{metric.label}</p>
                        <p className="text-base font-semibold text-[#0F172A] truncate">{metric.value}</p>
                      </div>
                    </div>
                    <p className="shrink-0 text-sm text-[#64748B]">{metric.detail}</p>
                  </div>
                ))}
              </div>

              {/* Order Status Distribution */}
              {totalOrdersInPeriod > 0 && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h4 className="text-sm font-medium text-[#64748B] mb-4">Order Status Distribution</h4>
                  <div className="flex gap-0.5 h-3 rounded-full overflow-hidden bg-gray-100">
                    {Object.entries(ordersByStatus).map(([status, count]) => {
                      if (count === 0) return null;
                      const percentage = (count / totalOrdersInPeriod) * 100;
                      return (
                        <div
                          key={status}
                          className={`${statusColors[status]} transition-all`}
                          style={{ width: `${percentage}%` }}
                          title={`${formatStatus(status)}: ${count} (${percentage.toFixed(0)}%)`}
                        />
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap gap-4 mt-3">
                    {Object.entries(ordersByStatus).map(([status, count]) => (
                      <div key={status} className="flex items-center gap-2 text-xs">
                        <div className={`w-2 h-2 rounded-full ${statusColors[status]}`} />
                        <span className="text-[#64748B]">{formatStatus(status)}: {count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="mb-6 flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                  <AnalyticIcon name="bag" />
                </span>
                <h3 className="text-lg font-semibold text-[#0F172A]">Recent Orders</h3>
              </div>
              {analytics?.recentOrders && analytics.recentOrders.length > 0 ? (
                <div className="space-y-4">
                  {analytics.recentOrders.map((order) => (
                    <Link
                      key={order.id}
                      href={`/wholesale/dashboard/orders/${order.id}`}
                      className="flex items-start gap-3 hover:bg-gray-50 -mx-2 px-2 py-2 rounded-lg transition-colors"
                    >
                      <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${statusColors[order.status] || 'bg-gray-400'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#0F172A] mb-1">{order.orderNumber}</p>
                        <p className="text-xs text-[#64748B] mb-1 truncate">{order.customerName}</p>
                        <p className="text-xs font-medium text-[#0F172A]">{formatPrice(order.brandRevenue)}</p>
                        <p className="text-xs text-[#64748B]">{formatTimeAgo(order.createdAt)}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <svg className="w-12 h-12 mx-auto text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                  <p className="text-sm text-[#64748B]">No recent orders</p>
                </div>
              )}
              {analytics?.recentOrders && analytics.recentOrders.length > 0 && (
                <Link
                  href="/wholesale/dashboard/orders"
                  className="block mt-4 text-center text-sm text-[#0F172A] hover:underline"
                >
                  View all orders
                </Link>
              )}
            </div>
          </div>

          {/* Top Products Table */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-gray-200 px-6 py-4">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <AnalyticIcon name="box" />
              </span>
              <h3 className="text-lg font-semibold text-[#0F172A]">Top Products</h3>
            </div>
            {analytics?.topProducts && analytics.topProducts.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-[#FAFAFA] border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-[#64748B] uppercase tracking-wider">
                        Product
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-[#64748B] uppercase tracking-wider">
                        Revenue
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-[#64748B] uppercase tracking-wider">
                        Orders
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-[#64748B] uppercase tracking-wider">
                        Packs Sold
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {analytics.topProducts.map((product, index) => (
                      <tr key={product.productId} className="hover:bg-[#FAFAFA] transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                              {product.image ? (
                                <img
                                  src={product.image}
                                  alt={product.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-400">
                                  <span className="text-xs font-medium">{index + 1}</span>
                                </div>
                              )}
                            </div>
                            <span className="text-sm font-medium text-[#0F172A]">{product.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className="text-sm font-medium text-[#0F172A]">{formatPrice(product.revenue)}</span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className="text-sm text-[#0F172A]">{formatNumber(product.orders)}</span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className="text-sm text-[#0F172A]">{formatNumber(product.packs)}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12">
                <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                <p className="text-[#64748B]">No product sales data for this period</p>
                <p className="text-sm text-[#64748B] mt-1">Sales data will appear here once you receive orders</p>
              </div>
            )}
          </div>
    </SellerShell>
  );
}

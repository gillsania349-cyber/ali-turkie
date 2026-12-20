'use client';

import { useState } from 'react';
import DashboardSidebar from '@/components/DashboardSidebar';
import CustomDropdown from '@/components/CustomDropdown';

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState('last-30-days');

  const dateRangeOptions = [
    { value: 'last-7-days', label: 'Last 7 days' },
    { value: 'last-30-days', label: 'Last 30 days' },
    { value: 'last-90-days', label: 'Last 90 days' },
    { value: 'this-month', label: 'This month' },
    { value: 'last-month', label: 'Last month' },
  ];

  const kpiCards = [
    {
      id: 1,
      label: 'Total Revenue',
      value: '₺124,580',
      trend: '+12.5%',
      trendType: 'positive',
      period: 'vs last period',
    },
    {
      id: 2,
      label: 'Total Orders',
      value: '1,247',
      trend: '+8.2%',
      trendType: 'positive',
      period: 'vs last period',
    },
    {
      id: 3,
      label: 'Average Order Value',
      value: '₺99.90',
      trend: '+4.1%',
      trendType: 'positive',
      period: 'vs last period',
    },
    {
      id: 4,
      label: 'Conversion Rate',
      value: '3.2%',
      trend: '+0.4%',
      trendType: 'positive',
      period: 'vs last period',
    },
  ];

  const performanceMetrics = [
    {
      id: 1,
      label: 'Best-selling product',
      value: 'Premium Cotton T-Shirt',
      detail: '₺45,230 revenue',
    },
    {
      id: 2,
      label: 'Top category',
      value: 'Fashion',
      detail: '42% of total sales',
    },
    {
      id: 3,
      label: 'Repeat customer rate',
      value: '68%',
      detail: '234 repeat customers',
    },
    {
      id: 4,
      label: 'Refund rate',
      value: '2.1%',
      detail: '26 refunds this period',
    },
  ];

  const recentActivity = [
    {
      id: 1,
      type: 'order',
      title: 'New order received',
      description: 'ORD-001 from Ahmet Yılmaz',
      amount: '₺450',
      time: '2 minutes ago',
    },
    {
      id: 2,
      type: 'stock',
      title: 'Low stock alert',
      description: 'Fashion Collection - 12 units remaining',
      time: '15 minutes ago',
    },
    {
      id: 3,
      type: 'order',
      title: 'New order received',
      description: 'ORD-002 from Ayşe Demir',
      amount: '₺299',
      time: '1 hour ago',
    },
    {
      id: 4,
      type: 'order',
      title: 'Order completed',
      description: 'ORD-003 from Mehmet Kaya',
      amount: '₺199',
      time: '2 hours ago',
    },
    {
      id: 5,
      type: 'stock',
      title: 'Out of stock',
      description: 'Designer Accessories - 0 units',
      time: '3 hours ago',
    },
  ];

  const topProducts = [
    {
      id: 1,
      name: 'Premium Cotton T-Shirt',
      revenue: '₺45,230',
      orders: 124,
      conversion: '4.2%',
    },
    {
      id: 2,
      name: 'Luxury Home Textiles',
      revenue: '₺28,450',
      orders: 89,
      conversion: '3.8%',
    },
    {
      id: 3,
      name: 'Designer Accessories',
      revenue: '₺19,890',
      orders: 78,
      conversion: '3.1%',
    },
    {
      id: 4,
      name: 'Beauty Essentials',
      revenue: '₺12,340',
      orders: 56,
      conversion: '2.9%',
    },
    {
      id: 5,
      name: 'Organic Products',
      revenue: '₺8,920',
      orders: 42,
      conversion: '2.5%',
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      <DashboardSidebar />

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 overflow-y-auto">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-semibold text-[#0F172A] mb-2">Analytics</h2>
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
              <button className="h-11 px-4 border border-gray-200 rounded-xl font-medium text-[#0F172A] hover:bg-[#FAFAFA] transition-colors flex items-center justify-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
                <span>Export</span>
              </button>
            </div>
          </div>

          {/* Primary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {kpiCards.map((kpi) => (
              <div key={kpi.id} className="bg-white rounded-xl border border-gray-200 p-6">
                <p className="text-sm font-medium text-[#64748B] mb-3">{kpi.label}</p>
                <p className="text-3xl font-semibold text-[#0F172A] mb-2">{kpi.value}</p>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-medium ${
                    kpi.trendType === 'positive' ? 'text-[#16A34A]' : 'text-[#DC2626]'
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
              <h3 className="text-lg font-semibold text-[#0F172A] mb-6">Performance Summary</h3>
              <div className="space-y-4">
                {performanceMetrics.map((metric) => (
                  <div key={metric.id} className="flex items-start justify-between py-3 border-b border-gray-100 last:border-0">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-[#64748B] mb-1">{metric.label}</p>
                      <p className="text-base font-semibold text-[#0F172A]">{metric.value}</p>
                    </div>
                    <p className="text-sm text-[#64748B]">{metric.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-[#0F172A] mb-6">Recent Activity</h3>
              <div className="space-y-4">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-start gap-3">
                    <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                      activity.type === 'order' ? 'bg-[#16A34A]' : 'bg-yellow-500'
                    }`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] mb-1">{activity.title}</p>
                      <p className="text-xs text-[#64748B] mb-1">{activity.description}</p>
                      {activity.amount && (
                        <p className="text-xs font-medium text-[#0F172A] mb-1">{activity.amount}</p>
                      )}
                      <p className="text-xs text-[#64748B]">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Top Products Table */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-[#0F172A]">Top Products</h3>
            </div>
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
                      Conversion
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {topProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-[#FAFAFA] transition-colors">
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium text-[#0F172A]">{product.name}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm font-medium text-[#0F172A]">{product.revenue}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm text-[#0F172A]">{product.orders}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm text-[#0F172A]">{product.conversion}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

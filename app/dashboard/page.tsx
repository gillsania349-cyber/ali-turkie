'use client';

import { useState } from 'react';
import DashboardSidebar from '@/components/DashboardSidebar';

export default function SellerDashboard() {
  const [activeNav, setActiveNav] = useState('dashboard');

  const stats = [
    {
      id: 1,
      label: 'Total Sales',
      value: '₺124,580',
      change: '+12.5%',
      changeType: 'positive',
    },
    {
      id: 2,
      label: 'Orders',
      value: '1,247',
      change: '+8.2%',
      changeType: 'positive',
    },
    {
      id: 3,
      label: 'Revenue',
      value: '₺98,450',
      change: '+15.3%',
      changeType: 'positive',
    },
  ];

  const recentOrders = [
    {
      id: 'ORD-001',
      customer: 'Ahmet Yılmaz',
      product: 'Premium Cotton T-Shirt',
      amount: '₺450',
      status: 'completed',
      date: '2024-01-15',
    },
    {
      id: 'ORD-002',
      customer: 'Ayşe Demir',
      product: 'Luxury Home Textiles',
      amount: '₺299',
      status: 'pending',
      date: '2024-01-15',
    },
    {
      id: 'ORD-003',
      customer: 'Mehmet Kaya',
      product: 'Designer Accessories',
      amount: '₺199',
      status: 'processing',
      date: '2024-01-14',
    },
    {
      id: 'ORD-004',
      customer: 'Zeynep Şahin',
      product: 'Beauty Essentials',
      amount: '₺89',
      status: 'completed',
      date: '2024-01-14',
    },
    {
      id: 'ORD-005',
      customer: 'Can Öztürk',
      product: 'Organic Products',
      amount: '₺125',
      status: 'shipped',
      date: '2024-01-13',
    },
    {
      id: 'ORD-006',
      customer: 'Elif Yıldız',
      product: 'Fashion Collection',
      amount: '₺350',
      status: 'completed',
      date: '2024-01-13',
    },
  ];

  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'products', label: 'Products', icon: 'products' },
    { id: 'orders', label: 'Orders', icon: 'orders' },
    { id: 'analytics', label: 'Analytics', icon: 'analytics' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];

  const getStatusBadge = (status: string) => {
    const styles = {
      completed: 'bg-[#16A34A]/10 text-[#16A34A]',
      pending: 'bg-[#A3A3A3]/10 text-[#A3A3A3]',
      processing: 'bg-blue-500/10 text-blue-600',
      shipped: 'bg-purple-500/10 text-purple-600',
    };
    return styles[status as keyof typeof styles] || styles.pending;
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      <DashboardSidebar />

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 overflow-y-auto">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-[#0F172A] mb-2">Dashboard</h2>
            <p className="text-sm text-[#64748B]">Overview of your store performance</p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            {stats.map((stat) => (
              <div key={stat.id} className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex items-start justify-between mb-4">
                  <p className="text-sm font-medium text-[#64748B]">{stat.label}</p>
                </div>
                <div className="flex items-baseline justify-between">
                  <p className="text-2xl font-semibold text-[#0F172A]">{stat.value}</p>
                  <span className={`text-xs font-medium ${
                    stat.changeType === 'positive' ? 'text-[#16A34A]' : 'text-[#DC2626]'
                  }`}>
                    {stat.change}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Recent Orders Table */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-[#0F172A]">Recent Orders</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#FAFAFA] border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#64748B] uppercase tracking-wider">
                      Order ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#64748B] uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#64748B] uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#64748B] uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#64748B] uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#64748B] uppercase tracking-wider">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#FAFAFA] transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-[#0F172A]">{order.id}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-[#0F172A]">{order.customer}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-[#0F172A]">{order.product}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-[#0F172A]">{order.amount}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ${getStatusBadge(order.status)}`}>
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-[#64748B]">{order.date}</span>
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


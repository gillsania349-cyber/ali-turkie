'use client';

import { useState } from 'react';
import DashboardSidebar from '@/components/DashboardSidebar';

export default function OrdersPage() {
  const [activeStatus, setActiveStatus] = useState('all');

  const orders = [
    {
      id: 'ORD-001',
      customer: 'Ahmet Yılmaz',
      date: '2024-01-15',
      total: '₺450',
      status: 'completed',
    },
    {
      id: 'ORD-002',
      customer: 'Ayşe Demir',
      date: '2024-01-15',
      total: '₺299',
      status: 'pending',
    },
    {
      id: 'ORD-003',
      customer: 'Mehmet Kaya',
      date: '2024-01-14',
      total: '₺199',
      status: 'shipped',
    },
    {
      id: 'ORD-004',
      customer: 'Zeynep Şahin',
      date: '2024-01-14',
      total: '₺89',
      status: 'completed',
    },
    {
      id: 'ORD-005',
      customer: 'Can Öztürk',
      date: '2024-01-13',
      total: '₺125',
      status: 'shipped',
    },
    {
      id: 'ORD-006',
      customer: 'Elif Yıldız',
      date: '2024-01-13',
      total: '₺350',
      status: 'completed',
    },
    {
      id: 'ORD-007',
      customer: 'Burak Arslan',
      date: '2024-01-12',
      total: '₺899',
      status: 'pending',
    },
    {
      id: 'ORD-008',
      customer: 'Selin Korkmaz',
      date: '2024-01-12',
      total: '₺199',
      status: 'shipped',
    },
    {
      id: 'ORD-009',
      customer: 'Emre Çelik',
      date: '2024-01-11',
      total: '₺450',
      status: 'completed',
    },
    {
      id: 'ORD-010',
      customer: 'Deniz Yılmaz',
      date: '2024-01-11',
      total: '₺299',
      status: 'pending',
    },
  ];

  const statusTabs = [
    { id: 'all', label: 'All' },
    { id: 'pending', label: 'Pending' },
    { id: 'shipped', label: 'Shipped' },
    { id: 'completed', label: 'Completed' },
  ];

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: 'bg-[#A3A3A3]/10 text-[#A3A3A3]',
      shipped: 'bg-blue-500/10 text-blue-600',
      completed: 'bg-[#16A34A]/10 text-[#16A34A]',
    };
    return styles[status as keyof typeof styles] || styles.pending;
  };

  const filteredOrders = activeStatus === 'all' 
    ? orders 
    : orders.filter(order => order.status === activeStatus);

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      <DashboardSidebar />

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 overflow-y-auto">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Page Header */}
          <div className="mb-6">
            <h2 className="text-2xl font-semibold text-[#0F172A] mb-2">Orders</h2>
            <p className="text-sm text-[#64748B]">Manage and track your orders</p>
          </div>

          {/* Status Filter Tabs */}
          <div className="bg-white rounded-xl border border-gray-200 p-1 mb-6 inline-flex">
            {statusTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveStatus(tab.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeStatus === tab.id
                    ? 'bg-[#FAFAFA] text-[#0F172A]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Orders Table */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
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
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#64748B] uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#64748B] uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-[#64748B] uppercase tracking-wider">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#FAFAFA] transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-[#0F172A]">{order.id}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-[#0F172A]">{order.customer}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-[#64748B]">{order.date}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-[#0F172A]">{order.total}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ${getStatusBadge(order.status)}`}>
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <button className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm text-[#64748B] hover:text-[#0F172A] transition-colors">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                          <span>View</span>
                        </button>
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


'use client';

import { useCallback, useEffect, useState } from 'react';
import { tokenStorage } from '@/lib/auth';
import {
  EmptyState,
  PageHeader,
  SkeletonRows,
  StatusChip,
  StatusTabs,
  TableShell,
  formatDate,
  formatTry,
} from '@/components/dashboard/DashUi';
import AdminSuggestSearch, { AdminPagination } from '@/components/admin/AdminSuggestSearch';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const PAGE_SIZE = 20;

const STATUSES = ['pending', 'accepted', 'preparing', 'shipped', 'delivered', 'returned', 'rejected', 'cancelled'];

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  customerName?: string;
  customerEmail?: string;
  itemCount?: number;
  totalAmount: number;
  createdAt?: string;
};

export default function AdminOrdersBoard({ kind }: { kind: 'wholesale' | 'retail' }) {
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Order[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    const params = new URLSearchParams({ limit: String(PAGE_SIZE), page: String(page) });
    if (status !== 'all') params.set('status', status);
    if (search) params.set('search', search);
    try {
      const res = await fetch(`${API}/admin/${kind}/orders?${params}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error(res.status === 403 ? 'Admin access required.' : `Could not load orders (${res.status}).`);
      const data = await res.json();
      setRows(data.orders || []);
      setCounts(data.statusCounts || {});
      setTotal(Number(data.total) || 0);
      setTotalPages(Number(data.totalPages) || 1);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load orders.');
      setRows([]);
    }
  }, [kind, status, search, page]);

  useEffect(() => {
    setRows(null);
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [status, search]);

  const setOrderStatus = async (order: Order, next: string) => {
    const token = tokenStorage.getAccessToken();
    if (!token || next === order.status) return;
    setBusyId(order.id);
    try {
      const res = await fetch(`${API}/admin/${kind}/orders/${order.id}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Could not update the order.');
      window.dispatchEvent(new Event('admin:changed'));
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update the order.');
    } finally {
      setBusyId(null);
    }
  };

  const statusTotal = Object.values(counts).reduce((a, b) => a + b, 0);
  const label = kind === 'wholesale' ? 'Wholesale' : 'Retail';

  return (
    <div className="p-4 md:p-8 md:pr-36">
      <PageHeader title={`${label} orders`} description="Every order placed through checkout. Update a status if a seller needs help." />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <StatusTabs
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: 'All', count: statusTotal },
            { value: 'pending', label: 'Pending', count: counts.pending || 0 },
            { value: 'accepted', label: 'Accepted', count: counts.accepted || 0 },
            { value: 'shipped', label: 'Shipped', count: counts.shipped || 0 },
            { value: 'delivered', label: 'Delivered', count: counts.delivered || 0 },
          ]}
        />
        <AdminSuggestSearch
          value={search}
          onChange={setSearch}
          placeholder="Search order #, customer, email or brand…"
          suggestUrl={`${API}/admin/${kind}/orders/suggest`}
        />
      </div>

      {error ? <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      <TableShell>
        <div className="overflow-x-auto">
          <table className="min-w-[860px] w-full text-sm">
            <thead className="bg-[#F8FAFC] text-left text-xs font-bold uppercase tracking-wide text-[#0F172A]">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Change status</th>
              </tr>
            </thead>
            <tbody>
              {rows === null ? (
                <SkeletonRows cols={7} />
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState title="No orders yet" text={search ? 'No orders match your search.' : 'Orders placed at checkout appear here straight away.'} />
                  </td>
                </tr>
              ) : (
                rows.map((o) => (
                  <tr key={o.id} className="border-t border-[#F1F5F9] hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0F172A]">#{o.orderNumber}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0F172A]">{o.customerName || 'Guest'}</p>
                      <p className="text-xs text-[#94A3B8]">{o.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-[#475569]">{o.itemCount ?? '—'}</td>
                    <td className="px-4 py-3 font-semibold text-[#0F172A]">{formatTry(o.totalAmount)}</td>
                    <td className="px-4 py-3">
                      <StatusChip status={o.status} />
                    </td>
                    <td className="px-4 py-3 text-[#475569]">{formatDate(o.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <select
                        aria-label={`Status for order ${o.orderNumber}`}
                        value={o.status}
                        disabled={busyId === o.id}
                        onChange={(e) => setOrderStatus(o, e.target.value)}
                        className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold capitalize text-[#0F172A] outline-none focus:border-[#3B82F6] disabled:opacity-50"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <AdminPagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
      </TableShell>
    </div>
  );
}

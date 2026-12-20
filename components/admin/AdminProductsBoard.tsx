'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { tokenStorage } from '@/lib/auth';
import {
  EmptyState,
  PageHeader,
  ReasonDialog,
  SkeletonRows,
  StatusChip,
  StatusTabs,
  TableShell,
  formatTry,
} from '@/components/dashboard/DashUi';
import AdminSuggestSearch, { AdminPagination } from '@/components/admin/AdminSuggestSearch';
import AdminProductDetailDrawer, {
  type AdminProductDetail,
} from '@/components/admin/AdminProductDetailDrawer';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const PAGE_SIZE = 20;

type Product = {
  id: string;
  name: string;
  slug: string;
  status: string;
  price: number;
  stockQuantity: number;
  brandId?: string | null;
  brandName?: string;
  imageUrl?: string | null;
  rejectionReason?: string | null;
  createdAt?: string;
};

export default function AdminProductsBoard({ kind }: { kind: 'wholesale' | 'retail' }) {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get('status');
  const [status, setStatus] = useState(
    initialStatus === 'draft' || initialStatus === 'active' || initialStatus === 'rejected' ? initialStatus : 'all',
  );
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Product[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Product | null>(null);
  const [blocking, setBlocking] = useState<Product | null>(null);
  const [messaging, setMessaging] = useState<Product | null>(null);
  const [messageText, setMessageText] = useState('');
  const [toast, setToast] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminProductDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const load = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    const params = new URLSearchParams({ limit: String(PAGE_SIZE), page: String(page) });
    if (status !== 'all') params.set('status', status);
    if (search) params.set('search', search);
    try {
      const res = await fetch(`${API}/admin/${kind}/products?${params}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error(res.status === 403 ? 'Admin access required.' : `Could not load products (${res.status}).`);
      const data = await res.json();
      setRows(data.products || []);
      setCounts(data.statusCounts || {});
      setTotal(Number(data.total) || 0);
      setTotalPages(Number(data.totalPages) || 1);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load products.');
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

  const changeStatus = async (product: Product, next: string, rejectionReason?: string) => {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    setBusyId(product.id);
    try {
      const res = await fetch(`${API}/admin/${kind}/products/${product.id}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next, rejectionReason }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Could not update the product.');
      setRows((prev) => (prev ? prev.map((p) => (p.id === product.id ? { ...p, status: data.status, rejectionReason: data.rejectionReason } : p)) : prev));
      setToast(`“${product.name}” is now ${next}.`);
      setTimeout(() => setToast(''), 2500);
      window.dispatchEvent(new Event('admin:changed'));
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update the product.');
    } finally {
      setBusyId(null);
      setRejecting(null);
      setBlocking(null);
    }
  };

  const openProductDetail = async (productId: string) => {
    setSelectedId(productId);
    setDetail(null);
    setDetailError('');
    setDetailLoading(true);
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      const res = await fetch(`${API}/admin/${kind}/products/${productId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Could not load product details.');
      setDetail(data as AdminProductDetail);
    } catch (e) {
      setDetailError(e instanceof Error ? e.message : 'Could not load product details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const closeProductDetail = () => {
    setSelectedId(null);
    setDetail(null);
    setDetailError('');
  };

  const sendSellerMessage = async () => {
    if (!messaging?.brandId) {
      setError('This product is missing a brand id, so the seller cannot be messaged.');
      return;
    }
    const token = tokenStorage.getAccessToken();
    if (!token || !messageText.trim()) return;
    setBusyId(messaging.id);
    try {
      const res = await fetch(`${API}/admin/${kind}/brands/${messaging.brandId}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `About “${messaging.name}”`,
          message: messageText.trim(),
          productId: messaging.id,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Could not send the message.');
      setToast(`Message sent to ${messaging.brandName || 'seller'}.`);
      setTimeout(() => setToast(''), 2500);
      setMessaging(null);
      setMessageText('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send the message.');
    } finally {
      setBusyId(null);
    }
  };

  const statusTotal = Object.values(counts).reduce((a, b) => a + b, 0);
  const label = kind === 'wholesale' ? 'Wholesale' : 'Retail';

  return (
    <div className="p-4 md:p-8 md:pr-36">
      <PageHeader
        title={`${label} products`}
        description="Click any product row to see full details. Approve, reject, block, or message the seller from the actions column."
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <StatusTabs
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: 'All', count: statusTotal },
            { value: 'active', label: 'Live', count: counts.active || 0 },
            { value: 'draft', label: 'Draft', count: counts.draft || 0 },
            { value: 'rejected', label: 'Rejected', count: counts.rejected || 0 },
            { value: 'inactive', label: 'Inactive', count: counts.inactive || 0 },
          ]}
        />
        <AdminSuggestSearch
          value={search}
          onChange={setSearch}
          placeholder="Search by product name or brand…"
          suggestUrl={`${API}/admin/${kind}/products/suggest`}
        />
      </div>

      {error ? <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      <TableShell>
        <div className="overflow-x-auto">
          <table className="min-w-[860px] w-full text-sm">
            <thead className="bg-[#F8FAFC] text-left text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Brand</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows === null ? (
                <SkeletonRows cols={6} />
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState title="No products here" text={search ? 'Try a different search.' : 'Products in this status will show up here.'} />
                  </td>
                </tr>
              ) : (
                rows.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => openProductDetail(p.id)}
                    className={`cursor-pointer border-t border-[#F1F5F9] align-middle transition-colors hover:bg-[#F8FAFC] ${
                      selectedId === p.id ? 'bg-sky-50/70' : ''
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[#F1F5F9]">
                          {p.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.imageUrl} alt="" className="h-full w-full object-cover" />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-[18rem] truncate font-semibold text-[#0F172A]">{p.name}</p>
                          {p.status === 'rejected' && p.rejectionReason ? (
                            <p className="max-w-[18rem] truncate text-xs text-rose-600">{p.rejectionReason}</p>
                          ) : (
                            <p className="text-xs text-[#94A3B8]">Click row for full details</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#475569]">{p.brandName || '—'}</td>
                    <td className="px-4 py-3 font-semibold text-[#0F172A]">{formatTry(p.price)}</td>
                    <td className={`px-4 py-3 ${p.stockQuantity <= 0 ? 'font-semibold text-rose-600' : 'text-[#475569]'}`}>{p.stockQuantity}</td>
                    <td className="px-4 py-3">
                      <StatusChip status={p.status === 'active' ? 'active' : p.status} />
                    </td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1.5">
                        {p.status !== 'active' ? (
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => changeStatus(p, 'active')}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            Approve
                          </button>
                        ) : null}
                        {p.status !== 'rejected' ? (
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => setRejecting(p)}
                            className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                          >
                            Reject
                          </button>
                        ) : null}
                        {p.status !== 'draft' ? (
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => changeStatus(p, 'draft')}
                            className="rounded-lg bg-[#F1F5F9] px-3 py-1.5 text-xs font-semibold text-[#475569] hover:bg-[#E2E8F0] disabled:opacity-50"
                          >
                            Draft
                          </button>
                        ) : null}
                        {p.status !== 'inactive' ? (
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => setBlocking(p)}
                            className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                          >
                            Block
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={busyId === p.id || !p.brandId}
                          onClick={() => {
                            setMessaging(p);
                            setMessageText('');
                          }}
                          className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 disabled:opacity-50"
                        >
                          Message
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <AdminPagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
      </TableShell>

      <ReasonDialog
        open={Boolean(rejecting)}
        title={`Reject “${rejecting?.name || ''}”`}
        confirmLabel="Reject listing"
        busy={Boolean(rejecting && busyId === rejecting.id)}
        onCancel={() => setRejecting(null)}
        onConfirm={(reason) => rejecting && changeStatus(rejecting, 'rejected', reason)}
      />

      <ReasonDialog
        open={Boolean(blocking)}
        title={`Block “${blocking?.name || ''}”`}
        confirmLabel="Block product"
        hint="The seller is notified in their dashboard. Explain why this listing is blocked."
        placeholder="e.g. Policy violation or incomplete compliance details"
        busy={Boolean(blocking && busyId === blocking.id)}
        onCancel={() => setBlocking(null)}
        onConfirm={(reason) => blocking && changeStatus(blocking, 'inactive', reason)}
      />

      {messaging ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <button type="button" className="absolute inset-0 bg-[#0F172A]/50" aria-label="Close" onClick={() => setMessaging(null)} />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-[#0F172A]">Message {messaging.brandName || 'seller'}</h2>
            <p className="mt-1 text-sm text-[#64748B]">
              About “{messaging.name}”. The seller sees this under Notifications.
            </p>
            <textarea
              autoFocus
              rows={5}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              maxLength={2000}
              placeholder="Write a clear message for this wholesaler…"
              className="mt-4 w-full rounded-xl border border-[#E2E8F0] p-3 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/15"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setMessaging(null)} className="rounded-xl px-4 py-2 text-sm font-semibold text-[#475569] hover:bg-[#F1F5F9]">
                Cancel
              </button>
              <button
                type="button"
                disabled={!messageText.trim() || busyId === messaging.id}
                onClick={sendSellerMessage}
                className="rounded-xl bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white hover:bg-black disabled:opacity-50"
              >
                Send message
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <AdminProductDetailDrawer
        open={Boolean(selectedId)}
        loading={detailLoading}
        detail={detail}
        error={detailError}
        onClose={closeProductDetail}
      />

      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[90] -translate-x-1/2 rounded-xl bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white shadow-lg">{toast}</div>
      ) : null}
    </div>
  );
}

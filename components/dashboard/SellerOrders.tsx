'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { tokenStorage } from '@/lib/auth';
import {
  EmptyState,
  PageHeader,
  ReasonDialog,
  SearchInput,
  SkeletonRows,
  StatusChip,
  StatusTabs,
  TableShell,
  formatDate,
  formatTry,
} from '@/components/dashboard/DashUi';

type Section = 'wholesale' | 'retail';

export type SellerOrderItem = {
  productId: string;
  name: string;
  image: string | null;
  slug: string | null;
  quantity: number;
  packLabel: string | null;
  packQuantity: number;
  unitPrice: number;
  packPrice: number;
  lineTotal: number;
};

export type SellerOrder = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  shippingAddress: { addressLine1?: string; addressLine2?: string; city?: string; state?: string; postalCode?: string; country?: string } | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string | null;
  statusHistory: Array<{ status: string; at: string; by?: string; note?: string }>;
  items: SellerOrderItem[];
  itemCount: number;
  brandRevenue: number;
  brandPacks: number;
};

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const ROUTES = {
  wholesale: { list: '/wholesale/orders/brand/my-orders', status: (id: string) => `/wholesale/orders/brand/${id}/status`, base: '/wholesale/dashboard/orders' },
  retail: { list: '/retail/orders/brand/my-orders', status: (id: string) => `/retail/orders/${id}/status`, base: '/retail/dashboard/orders' },
};

const FLOW = ['pending', 'accepted', 'preparing', 'shipped', 'delivered'];

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'New' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'returned', label: 'Returned' },
];

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const token = tokenStorage.getAccessToken();
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(init?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Request failed');
  return data as T;
}

export function updateSellerOrderStatus(section: Section, id: string, status: string, note?: string) {
  return call<SellerOrder>(ROUTES[section].status(id), { method: 'PATCH', body: JSON.stringify({ status, note }) });
}

/* ───────────────────────── List ───────────────────────── */

export function SellerOrdersList({ section }: { section: Section }) {
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ orders: SellerOrder[]; statusCounts: Record<string, number>; pagination: { total: number; totalPages: number } } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (status !== 'all') params.set('status', status);
    if (search) params.set('search', search);
    call<NonNullable<typeof data>>(`${ROUTES[section].list}?${params}`)
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setError('');
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : 'Could not load orders');
        setData({ orders: [], statusCounts: {}, pagination: { total: 0, totalPages: 1 } });
      });
    return () => {
      cancelled = true;
    };
  }, [page, search, section, status]);

  const counts = data?.statusCounts || {};
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const tabs = TABS.map((t) => ({ ...t, count: t.value === 'all' ? total : counts[t.value] || 0 })).filter(
    (t) => t.value === 'all' || t.value === 'pending' || t.count > 0 || t.value === status,
  );

  return (
    <div>
      <PageHeader
        title="Orders"
        description={counts.pending ? `${counts.pending} new order${counts.pending === 1 ? '' : 's'} waiting for you to accept.` : 'Orders that include your products.'}
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <StatusTabs
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          options={tabs}
        />
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Order # or customer"
        />
      </div>

      {error ? <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}

      <TableShell>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3 text-right">Your total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {!data ? (
                <SkeletonRows cols={7} />
              ) : data.orders.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      title={status === 'all' && !search ? 'No orders yet' : 'Nothing matches'}
                      text={
                        status === 'all' && !search
                          ? 'When a buyer orders one of your products it shows up here, ready for you to accept.'
                          : 'Try another status or search.'
                      }
                    />
                  </td>
                </tr>
              ) : (
                data.orders.map((o) => (
                  <tr key={o.id} className="border-t border-[#F1F5F9] transition-colors hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3.5">
                      <Link href={`${ROUTES[section].base}/${o.id}`} className="font-mono text-[13px] font-semibold text-[#0F172A] hover:underline">
                        #{o.orderNumber}
                      </Link>
                      {o.paymentStatus === 'paid' ? <span className="ml-2 text-[11px] font-semibold text-emerald-600">Paid</span> : null}
                    </td>
                    <td className="px-4 py-3.5 text-[#64748B]">{formatDate(o.createdAt)}</td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#0F172A]">{o.customerName || 'Guest'}</p>
                      <p className="text-xs text-[#94A3B8]">{o.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3.5 text-[#64748B]">
                      {o.brandPacks} {section === 'wholesale' ? (o.brandPacks === 1 ? 'pack' : 'packs') : o.brandPacks === 1 ? 'item' : 'items'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-[#0F172A]">{formatTry(o.brandRevenue)}</td>
                    <td className="px-4 py-3.5">
                      <StatusChip status={o.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`${ROUTES[section].base}/${o.id}`}
                        className={`inline-flex h-8 items-center rounded-lg px-3 text-xs font-semibold ${
                          o.status === 'pending' ? 'bg-[#0F172A] text-white hover:bg-black' : 'border border-[#E2E8F0] text-[#0F172A] hover:bg-white'
                        }`}
                      >
                        {o.status === 'pending' ? 'Review' : 'Open'}
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </TableShell>

      {data && data.pagination.totalPages > 1 ? (
        <div className="mt-4 flex items-center justify-between text-sm text-[#64748B]">
          <span>{data.pagination.total} orders</span>
          <div className="flex gap-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 disabled:opacity-40">
              Previous
            </button>
            <button
              type="button"
              disabled={page >= data.pagination.totalPages}
              onClick={() => setPage(page + 1)}
              className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ───────────────────────── Detail ───────────────────────── */

const NEXT_ACTION: Record<string, Array<{ status: string; label: string; primary?: boolean; danger?: boolean }>> = {
  pending: [
    { status: 'accepted', label: 'Accept order', primary: true },
    { status: 'rejected', label: 'Reject', danger: true },
  ],
  accepted: [
    { status: 'preparing', label: 'Start preparing', primary: true },
    { status: 'shipped', label: 'Mark shipped' },
    { status: 'rejected', label: 'Reject', danger: true },
  ],
  preparing: [{ status: 'shipped', label: 'Mark shipped', primary: true }],
  shipped: [
    { status: 'delivered', label: 'Mark delivered', primary: true },
    { status: 'returned', label: 'Mark returned' },
  ],
  delivered: [{ status: 'returned', label: 'Mark returned' }],
};

export function SellerOrderDetail({ section, id }: { section: Section; id: string }) {
  const [order, setOrder] = useState<SellerOrder | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [rejecting, setRejecting] = useState(false);

  useEffect(() => {
    call<SellerOrder>(`${ROUTES[section].list}/${encodeURIComponent(id)}`)
      .then(setOrder)
      .catch((e) => setError(e instanceof Error ? e.message : 'Order not found'));
  }, [id, section]);

  const move = async (status: string, note?: string) => {
    if (!order) return;
    setBusy(status);
    setError('');
    try {
      setOrder(await updateSellerOrderStatus(section, order.id, status, note));
      setRejecting(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update the order');
    } finally {
      setBusy('');
    }
  };

  const back = (
    <Link href={ROUTES[section].base} className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-[#64748B] hover:text-[#0F172A]">
      ← All orders
    </Link>
  );

  if (!order) {
    return (
      <div>
        {back}
        {error ? (
          <TableShell>
            <EmptyState title="Order not found" text={error} />
          </TableShell>
        ) : (
          <div className="space-y-4">
            <div className="h-10 w-64 animate-pulse rounded-xl bg-[#EEF2F7]" />
            <div className="h-40 animate-pulse rounded-2xl bg-[#EEF2F7]" />
            <div className="h-64 animate-pulse rounded-2xl bg-[#EEF2F7]" />
          </div>
        )}
      </div>
    );
  }

  const actions = NEXT_ACTION[order.status] || [];
  const addr = order.shippingAddress;
  const unit = section === 'wholesale' ? 'pack' : 'item';

  return (
    <div>
      {back}
      <PageHeader
        title={`Order #${order.orderNumber}`}
        description={`Placed ${formatDate(order.createdAt)} · ${order.paymentStatus === 'paid' ? 'Paid' : 'Payment pending'}`}
        action={<StatusChip status={order.status} />}
      />

      {error ? <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}

      {actions.length ? (
        <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-[#0F172A]">{order.status === 'pending' ? 'New order — accept it to start fulfilment' : 'Next step'}</p>
            <p className="text-sm text-[#64748B]">The buyer sees every status change on their order page.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {actions.map((a) => (
              <button
                key={a.status}
                type="button"
                disabled={!!busy}
                onClick={() => (a.status === 'rejected' ? setRejecting(true) : move(a.status))}
                className={`h-10 rounded-xl px-4 text-sm font-semibold transition-colors disabled:opacity-50 ${
                  a.primary
                    ? 'bg-[#0F172A] text-white hover:bg-black'
                    : a.danger
                      ? 'border border-rose-200 bg-white text-rose-600 hover:bg-rose-50'
                      : 'border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC]'
                }`}
              >
                {busy === a.status ? 'Saving…' : a.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <TableShell>
            <div className="border-b border-[#F1F5F9] px-5 py-4">
              <h2 className="font-semibold text-[#0F172A]">Your items</h2>
            </div>
            <ul>
              {order.items.map((i) => (
                <li key={`${i.productId}-${i.packLabel}`} className="flex items-center gap-4 border-t border-[#F1F5F9] px-5 py-4 first:border-t-0">
                  <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#F1F5F9]">
                    {i.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={i.image} alt="" className="h-full w-full object-cover" />
                    ) : null}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-[#0F172A]">{i.name}</p>
                    <p className="text-xs text-[#64748B]">
                      {i.quantity} × {i.packLabel || unit}
                      {section === 'wholesale' && i.packQuantity > 1 ? ` (${i.packQuantity} pcs)` : ''} · {formatTry(i.packPrice || i.unitPrice)}
                    </p>
                  </div>
                  <p className="font-semibold text-[#0F172A]">{formatTry(i.lineTotal)}</p>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-4">
              <span className="text-sm text-[#64748B]">
                {order.brandPacks} {order.brandPacks === 1 ? unit : `${unit}s`}
              </span>
              <span className="text-lg font-bold text-[#0F172A]">{formatTry(order.brandRevenue)}</span>
            </div>
          </TableShell>

          <TableShell>
            <div className="border-b border-[#F1F5F9] px-5 py-4">
              <h2 className="font-semibold text-[#0F172A]">Progress</h2>
            </div>
            <StatusTimeline order={order} />
          </TableShell>
        </div>

        <aside className="min-w-0 space-y-6">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <h2 className="mb-3 font-semibold text-[#0F172A]">Customer</h2>
            <p className="font-medium text-[#0F172A]">{order.customerName || 'Guest'}</p>
            {order.customerEmail ? (
              <a href={`mailto:${order.customerEmail}`} className="block text-sm text-[#3B82F6] hover:underline">
                {order.customerEmail}
              </a>
            ) : null}
            {order.customerPhone ? <p className="text-sm text-[#64748B]">{order.customerPhone}</p> : null}
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <h2 className="mb-3 font-semibold text-[#0F172A]">Ship to</h2>
            {addr ? (
              <address className="text-sm not-italic leading-relaxed text-[#475569]">
                {addr.addressLine1}
                {addr.addressLine2 ? <>, {addr.addressLine2}</> : null}
                <br />
                {[addr.postalCode, addr.city, addr.state].filter(Boolean).join(' ')}
                <br />
                {addr.country || 'Türkiye'}
              </address>
            ) : (
              <p className="text-sm text-[#94A3B8]">No address on this order.</p>
            )}
          </div>
          {order.notes ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <h2 className="mb-1 font-semibold text-amber-900">Buyer note</h2>
              <p className="text-sm text-amber-800">{order.notes}</p>
            </div>
          ) : null}
        </aside>
      </div>

      <ReasonDialog
        open={rejecting}
        title="Reject this order?"
        confirmLabel="Reject order"
        busy={busy === 'rejected'}
        onCancel={() => setRejecting(false)}
        onConfirm={(reason) => move('rejected', reason)}
        hint="The buyer is emailed this reason."
        placeholder="e.g. Out of stock in the requested sizes"
      />
    </div>
  );
}

function StatusTimeline({ order }: { order: SellerOrder }) {
  const history = order.statusHistory.filter((h) => h.status !== 'paid');
  const when = (s: string) => (s === 'pending' ? order.createdAt : [...history].reverse().find((h) => h.status === s)?.at);
  const offPath = ['rejected', 'returned', 'cancelled'].includes(order.status);
  const reached = offPath ? Math.max(0, ...history.map((h) => FLOW.indexOf(h.status))) : FLOW.indexOf(order.status);
  const steps = offPath ? [...FLOW.slice(0, reached + 1), order.status] : FLOW;
  const note = [...history].reverse().find((h) => h.note)?.note;

  return (
    <ol className="px-5 py-5">
      {steps.map((s, idx) => {
        const done = idx <= (offPath ? steps.length - 1 : reached);
        const current = offPath ? idx === steps.length - 1 : idx === reached;
        const bad = offPath && current;
        return (
          <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
            {idx < steps.length - 1 ? (
              <span className={`absolute left-[11px] top-6 h-[calc(100%-1rem)] w-0.5 ${idx < (offPath ? steps.length - 1 : reached) ? 'bg-[#0F172A]' : 'bg-[#E2E8F0]'}`} />
            ) : null}
            <span
              className={`relative z-[1] flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                bad ? 'bg-rose-500 text-white' : done ? 'bg-[#0F172A] text-white' : 'border-2 border-[#E2E8F0] bg-white text-[#94A3B8]'
              } ${current && !bad ? 'ring-4 ring-[#0F172A]/10' : ''}`}
            >
              {bad ? '!' : done ? '✓' : idx + 1}
            </span>
            <div className="-mt-0.5">
              <p className={`text-sm font-semibold capitalize ${done ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>{s === 'pending' ? 'Order placed' : s}</p>
              {done && when(s) ? <p className="text-xs text-[#64748B]">{formatDate(when(s))}</p> : null}
              {bad && note ? <p className="mt-1 text-sm text-rose-700">“{note}”</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

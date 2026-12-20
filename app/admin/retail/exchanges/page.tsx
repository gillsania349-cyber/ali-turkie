'use client';

import { useEffect, useState } from 'react';
import { EmptyState, PageHeader, SkeletonRows, StatusChip, StatusTabs, TableShell, formatDate, formatTry } from '@/components/dashboard/DashUi';
import { adminFetch } from '@/components/admin/adminFetch';

type Exchange = {
  id: string;
  code: string;
  status: string;
  initiator: string | null;
  receiver: string | null;
  initiator_total: number;
  receiver_total: number;
  price_difference: number;
  offer_all_products: boolean;
  initiator_delivery_status: string;
  receiver_delivery_status: string;
  initiator_tracking_number: string | null;
  receiver_tracking_number: string | null;
  item_count: number;
  status_reason: string | null;
  updated_at: string;
};
type Detail = { items: { id: string; side: string; product_name: string; quantity: number; unit_price: number; total_price: number; image: string | null }[] };

function Items({ id }: { id: string }) {
  const [d, setD] = useState<Detail | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    adminFetch<Detail>(`/admin/retail/exchanges/${id}`).then(setD).catch((e) => setError(e.message));
  }, [id]);
  if (!d) return <p className="p-4 text-sm text-[#64748B]">{error || 'Loading…'}</p>;
  const side = (s: string, title: string) => (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#64748B]">{title}</p>
      {d.items.filter((i) => i.side === s).length === 0 ? (
        <p className="text-sm text-[#94A3B8]">Picked by the receiver when approving.</p>
      ) : (
        d.items
          .filter((i) => i.side === s)
          .map((i) => (
            <div key={i.id} className="flex items-center gap-3 py-1.5 text-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {i.image ? <img src={i.image} alt="" className="h-10 w-10 rounded-lg object-cover" /> : <span className="h-10 w-10 rounded-lg bg-[#F1F5F9]" />}
              <span className="min-w-0 flex-1 truncate text-[#0F172A]">{i.product_name}</span>
              <span className="text-[#64748B]">
                {i.quantity} × {formatTry(i.unit_price)}
              </span>
              <b className="text-[#0F172A]">{formatTry(i.total_price)}</b>
            </div>
          ))
      )}
    </div>
  );
  return (
    <div className="grid gap-3 p-4 md:grid-cols-2">
      {side('initiator', 'Sender gives')}
      {side('receiver', 'Sender receives')}
    </div>
  );
}

export default function AdminRetailExchangesPage() {
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [data, setData] = useState<{ exchanges: Exchange[]; statusCounts: Record<string, number> } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      const p = new URLSearchParams({ status });
      if (search.trim()) p.set('search', search.trim());
      adminFetch<{ exchanges: Exchange[]; statusCounts: Record<string, number> }>(`/admin/retail/exchanges?${p}`)
        .then((d) => !cancelled && (setData(d), setError('')))
        .catch((e) => !cancelled && (setError(e.message), setData({ exchanges: [], statusCounts: {} })));
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [status, search]);

  const c = data?.statusCounts || {};
  const total = Object.values(c).reduce((a, b) => a + b, 0);
  return (
    <div className="px-6 py-6 md:px-8 md:py-8">
      <PageHeader title="Retail exchanges" description="Store-to-store product swaps: offers, approvals, shipping and tracking numbers." />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <StatusTabs
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: 'All', count: total },
            { value: 'pending', label: 'Pending', count: c.pending || 0 },
            { value: 'approved', label: 'Approved', count: c.approved || 0 },
            { value: 'in_transit', label: 'In transit', count: c.in_transit || 0 },
            { value: 'completed', label: 'Completed', count: c.completed || 0 },
            { value: 'rejected', label: 'Rejected', count: c.rejected || 0 },
            { value: 'cancelled', label: 'Cancelled', count: c.cancelled || 0 },
          ]}
        />
        <input
          className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm outline-none focus:border-[#94A3B8] lg:w-72"
          placeholder="Search code or store…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {error ? <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      <TableShell>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-bold uppercase tracking-wide text-[#0F172A]">
              <tr>
                <th className="px-4 py-3">Exchange</th>
                <th className="px-4 py-3">Stores</th>
                <th className="px-4 py-3">Values</th>
                <th className="px-4 py-3">Shipping</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {!data ? (
                <SkeletonRows cols={5} />
              ) : data.exchanges.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <EmptyState title="No exchanges yet" text="Offers between retail stores show up here." />
                  </td>
                </tr>
              ) : (
                data.exchanges.flatMap((e) => [
                  <tr key={e.id} className="cursor-pointer border-t border-[#F1F5F9] align-top hover:bg-[#F8FAFC]" onClick={() => setOpen(open === e.id ? null : e.id)}>
                    <td className="px-4 py-3">
                      <span className="font-mono font-medium text-[#0F172A]">#{e.code}</span>
                      <span className="block text-xs text-[#94A3B8]">
                        {e.item_count} items · {formatDate(e.updated_at)}
                        {e.offer_all_products ? ' · “All my products”' : ''}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#475569]">
                      {e.initiator} → {e.receiver}
                    </td>
                    <td className="px-4 py-3 text-[#475569]">
                      {formatTry(e.initiator_total)} ⇄ {formatTry(e.receiver_total)}
                      {e.price_difference ? <span className="block text-xs text-[#94A3B8]">Difference {formatTry(Math.abs(e.price_difference))} (cash on delivery)</span> : null}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#475569]">
                      Sender: {e.initiator_delivery_status}
                      {e.initiator_tracking_number ? ` · ${e.initiator_tracking_number}` : ''}
                      <br />
                      Receiver: {e.receiver_delivery_status}
                      {e.receiver_tracking_number ? ` · ${e.receiver_tracking_number}` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={e.status} />
                      {e.status_reason ? <span className="mt-1 block max-w-[180px] text-xs text-[#94A3B8]">{e.status_reason}</span> : null}
                    </td>
                  </tr>,
                  open === e.id ? (
                    <tr key={`${e.id}-items`} className="bg-[#F8FAFC]">
                      <td colSpan={5}>
                        <Items id={e.id} />
                      </td>
                    </tr>
                  ) : null,
                ])
              )}
            </tbody>
          </table>
        </div>
      </TableShell>
    </div>
  );
}

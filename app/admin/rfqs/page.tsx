'use client';

import { Fragment, useEffect, useState } from 'react';
import { tokenStorage } from '@/lib/auth';
import { EmptyState, PageHeader, SkeletonRows, StatusChip, StatusTabs, TableShell, formatDate, formatTry } from '@/components/dashboard/DashUi';
import AdminSuggestSearch, { AdminPagination } from '@/components/admin/AdminSuggestSearch';
import { useCategories } from '@/hooks/useCategories';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const PAGE_SIZE = 20;

type Rfq = {
  id: string;
  reference: string;
  product: string;
  category: string | null;
  quantity: number;
  unit: string;
  target_price: number | null;
  city: string | null;
  payment_term: string | null;
  description: string;
  company: string;
  contact_name: string | null;
  contact: string;
  status: string;
  created_at: string;
  forwarded_count?: number;
  forwarded_categories?: string[] | null;
  forwarded_at?: string | null;
};

const NEXT: Record<string, { status: string; label: string }[]> = {
  open: [
    { status: 'quoted', label: 'Mark quoted' },
    { status: 'closed', label: 'Close' },
  ],
  quoted: [
    { status: 'closed', label: 'Close' },
    { status: 'open', label: 'Reopen' },
  ],
  closed: [{ status: 'open', label: 'Reopen' }],
};

export default function AdminRfqsPage() {
  const [status, setStatus] = useState('open');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{
    rfqs: Rfq[];
    statusCounts: Record<string, number>;
    total: number;
    totalPages: number;
  } | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const { categories } = useCategories(false);
  const [forwardPick, setForwardPick] = useState<Set<string>>(new Set());
  const [forwardBusy, setForwardBusy] = useState(false);
  const [forwardMsg, setForwardMsg] = useState('');

  const toggleExpanded = (r: Rfq) => {
    if (expanded === r.id) {
      setExpanded(null);
      return;
    }
    setExpanded(r.id);
    setForwardMsg('');
    // Start from the buyer's chosen category; admin can add or change.
    setForwardPick(new Set(r.category ? [r.category] : []));
  };

  const togglePick = (slug: string) => {
    setForwardPick((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  };

  const forward = async (r: Rfq) => {
    setForwardBusy(true);
    setForwardMsg('');
    try {
      const res = await fetch(`${API}/admin/rfqs/${r.id}/forward`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenStorage.getAccessToken() || ''}` },
        body: JSON.stringify({ categorySlugs: Array.from(forwardPick) }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d?.message || 'Could not forward the request.');
      setForwardMsg(
        d.forwardedTo > 0
          ? `Sent to ${d.forwardedTo} new seller(s). ${d.forwardedCount} seller(s) have this request in total.`
          : 'No new sellers found in those categories (sellers already notified are skipped).',
      );
      setVersion((v) => v + 1);
    } catch (e) {
      setForwardMsg(e instanceof Error ? e.message : 'Could not forward the request.');
    } finally {
      setForwardBusy(false);
    }
  };

  useEffect(() => {
    setPage(1);
  }, [status, search]);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    const params = new URLSearchParams({ limit: String(PAGE_SIZE), page: String(page) });
    if (status !== 'all') params.set('status', status);
    if (search) params.set('search', search);
    fetch(`${API}/admin/rfqs?${params}`, { headers: { Authorization: `Bearer ${tokenStorage.getAccessToken() || ''}` } })
      .then(async (res) => {
        if (!res.ok) throw new Error(res.status === 403 ? 'Admin access required.' : `Could not load requests (${res.status}).`);
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        setData({
          rfqs: d.rfqs || [],
          statusCounts: d.statusCounts || {},
          total: Number(d.total) || 0,
          totalPages: Number(d.totalPages) || 1,
        });
        setError('');
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e.message);
        setData({ rfqs: [], statusCounts: {}, total: 0, totalPages: 1 });
      });
    return () => {
      cancelled = true;
    };
  }, [status, search, page, version]);

  const move = async (r: Rfq, next: string) => {
    const res = await fetch(`${API}/admin/rfqs/${r.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenStorage.getAccessToken() || ''}` },
      body: JSON.stringify({ status: next }),
    });
    if (!res.ok) setError('Could not update the request.');
    setVersion((v) => v + 1);
  };

  const counts = data?.statusCounts || {};
  const statusTotal = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div className="px-6 py-6 md:px-8 md:py-8">
      <PageHeader title="Requests for quotation" description="Buyer bulk and sourcing requests come here first. Open a request, pick the categories, and forward it to those sellers." />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <StatusTabs
          value={status}
          onChange={setStatus}
          options={[
            { value: 'open', label: 'Open', count: counts.open || 0 },
            { value: 'quoted', label: 'Quoted', count: counts.quoted || 0 },
            { value: 'closed', label: 'Closed', count: counts.closed || 0 },
            { value: 'all', label: 'All', count: statusTotal },
          ]}
        />
        <AdminSuggestSearch
          value={search}
          onChange={setSearch}
          placeholder="Search product, company or RFQ #…"
          suggestUrl={`${API}/admin/rfqs/suggest`}
        />
      </div>
      {error ? <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      <TableShell>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-bold uppercase tracking-wide text-[#0F172A]">
              <tr>
                <th className="px-4 py-3">Request</th>
                <th className="px-4 py-3">Quantity</th>
                <th className="px-4 py-3">Buyer</th>
                <th className="px-4 py-3">Received</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {!data ? (
                <SkeletonRows cols={6} />
              ) : data.rfqs.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState title="No requests here" text={search ? 'No requests match your search.' : 'New RFQs from buyers show up in Open.'} />
                  </td>
                </tr>
              ) : (
                data.rfqs.map((r) => (
                  <Fragment key={r.id}>
                    <tr className="border-t border-[#F1F5F9] hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3">
                        <button type="button" onClick={() => toggleExpanded(r)} className="text-left">
                          <span className="block font-medium text-[#0F172A] hover:underline">{r.product}</span>
                          <span className="font-mono text-xs text-[#94A3B8]">
                            {r.reference}
                            {r.category ? ` · ${r.category}` : ''}
                          </span>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-[#0F172A]">
                        {r.quantity} {r.unit}
                        {r.target_price ? <span className="block text-xs text-[#94A3B8]">target {formatTry(r.target_price)}</span> : null}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#0F172A]">{r.company}</p>
                        <p className="text-xs text-[#64748B]">{[r.contact_name, r.contact].filter(Boolean).join(' · ')}</p>
                      </td>
                      <td className="px-4 py-3 text-[#64748B]">{formatDate(r.created_at)}</td>
                      <td className="px-4 py-3">
                        <StatusChip status={r.status === 'open' ? 'pending' : r.status === 'quoted' ? 'accepted' : 'inactive'} />
                        <span className={`mt-1 block text-xs ${r.forwarded_count ? 'text-[#16A34A]' : 'text-amber-700'}`}>
                          {r.forwarded_count ? `Sent to ${r.forwarded_count} seller(s)` : 'Not forwarded yet'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          {r.status !== 'closed' ? (
                            <button
                              type="button"
                              onClick={() => toggleExpanded(r)}
                              className="h-8 rounded-lg bg-[#0F172A] px-3 text-xs font-semibold text-white hover:bg-black"
                            >
                              Forward
                            </button>
                          ) : null}
                          {(NEXT[r.status] || []).map((a) => (
                            <button
                              key={a.status}
                              type="button"
                              onClick={() => move(r, a.status)}
                              className="h-8 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                            >
                              {a.label}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                    {expanded === r.id ? (
                      <tr className="bg-[#F8FAFC]">
                        <td colSpan={6} className="px-4 pb-4 pt-1 text-sm text-[#475569]">
                          <p className="whitespace-pre-line">{r.description}</p>
                          <p className="mt-2 text-xs text-[#94A3B8]">
                            {[r.city && `Deliver to ${r.city}`, r.payment_term && `Payment: ${r.payment_term === 'advance' ? 'advance' : `${r.payment_term} days`}`]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                          {r.status !== 'closed' ? (
                            <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
                              <p className="text-sm font-semibold text-[#0F172A]">Forward to sellers in these categories</p>
                              <p className="mt-0.5 text-xs text-[#64748B]">
                                Every approved seller with active products in a ticked category gets this request in their panel.
                                {r.forwarded_categories?.length ? ` Already sent to: ${r.forwarded_categories.join(', ')}.` : ''}
                              </p>
                              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {categories.map((c) => (
                                  <div key={c.id} className="rounded-lg border border-[#F1F5F9] p-2.5">
                                    <label className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                                      <input type="checkbox" checked={forwardPick.has(c.slug)} onChange={() => togglePick(c.slug)} />
                                      {c.name}
                                    </label>
                                    {(c.subcategories || []).length ? (
                                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 pl-6">
                                        {(c.subcategories || []).map((s) => (
                                          <label key={s.id} className="flex items-center gap-1.5 text-xs text-[#475569]">
                                            <input
                                              type="checkbox"
                                              checked={forwardPick.has(c.slug) || forwardPick.has(s.slug)}
                                              disabled={forwardPick.has(c.slug)}
                                              onChange={() => togglePick(s.slug)}
                                            />
                                            {s.name}
                                          </label>
                                        ))}
                                      </div>
                                    ) : null}
                                  </div>
                                ))}
                              </div>
                              <div className="mt-3 flex flex-wrap items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => forward(r)}
                                  disabled={forwardBusy || forwardPick.size === 0}
                                  className="h-9 rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-black disabled:opacity-40"
                                >
                                  {forwardBusy ? 'Sending…' : `Forward to sellers (${forwardPick.size} selected)`}
                                </button>
                                {forwardMsg ? <span className="text-sm text-[#475569]">{forwardMsg}</span> : null}
                              </div>
                            </div>
                          ) : null}
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
        {data ? (
          <AdminPagination page={page} totalPages={data.totalPages} total={data.total} onPageChange={setPage} />
        ) : null}
      </TableShell>
    </div>
  );
}

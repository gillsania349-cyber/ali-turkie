'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { tokenStorage } from '@/lib/auth';
import type { AdCampaign } from '@/lib/advertising/api';
import { moneyTry } from '@/lib/advertising/packages';
import {
  EmptyState,
  PageHeader,
  SkeletonRows,
  StatusChip,
  StatusTabs,
  TableShell,
  formatDate,
} from '@/components/dashboard/DashUi';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

type AdProduct = {
  id: string;
  name: string;
  slug: string;
  status: string;
  isFeatured: boolean;
  imageUrl: string | null;
};

export default function AdminAdsBoard({ kind }: { kind: 'wholesale' | 'retail' }) {
  const [status, setStatus] = useState('pending_review');
  const [rows, setRows] = useState<AdCampaign[] | null>(null);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ campaign: AdCampaign; products: AdProduct[] } | null>(null);
  const [productId, setProductId] = useState('');
  const [homeSlot, setHomeSlot] = useState('1');
  const [searchRank, setSearchRank] = useState('1');
  const [notes, setNotes] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [busy, setBusy] = useState(false);
  const label = kind === 'wholesale' ? 'Wholesale' : 'Retail';

  const auth = () => {
    const token = tokenStorage.getAccessToken();
    return token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : null;
  };

  const load = useCallback(async () => {
    const headers = auth();
    if (!headers) return;
    const params = new URLSearchParams();
    if (status !== 'all') params.set('status', status);
    try {
      const res = await fetch(`${API}/admin/${kind}/ads?${params}`, { headers });
      if (!res.ok) throw new Error(res.status === 403 ? 'Admin access required.' : `Could not load ads (${res.status}).`);
      const data = await res.json();
      setRows(data.campaigns || []);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load ads.');
      setRows([]);
    }
  }, [status, kind]);

  useEffect(() => {
    setRows(null);
    void load();
  }, [load]);

  const openDetail = async (id: string) => {
    const headers = auth();
    if (!headers) return;
    setSelectedId(id);
    setDetail(null);
    setNotes('');
    setRejectReason('');
    try {
      const res = await fetch(`${API}/admin/${kind}/ads/${id}`, { headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Could not load campaign');
      setDetail(data);
      setProductId(data.campaign?.productId || '');
      setHomeSlot(data.campaign?.homeSlot != null ? String(data.campaign.homeSlot) : '1');
      setSearchRank(data.campaign?.searchRank != null ? String(data.campaign.searchRank) : '1');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load campaign');
    }
  };

  const place = async () => {
    if (!selectedId || !detail) return;
    const headers = auth();
    if (!headers) return;
    setBusy(true);
    try {
      const body: Record<string, unknown> = {
        notes: notes || undefined,
        homeSlot: homeSlot.trim() ? Number(homeSlot) : null,
        searchRank: searchRank.trim() ? Number(searchRank) : null,
      };
      if (detail.campaign.targetType === 'product') {
        body.productId = productId || detail.campaign.productId;
      } else {
        body.brandId = detail.campaign.brandId;
        // Brand ads still place one of the seller's products into home/search columns.
        body.productId = productId || detail.campaign.productId;
      }
      const res = await fetch(`${API}/admin/${kind}/ads/${selectedId}/place`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Could not place campaign');
      window.dispatchEvent(new Event('admin:changed'));
      setSelectedId(null);
      setDetail(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Place failed');
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    if (!selectedId) return;
    const headers = auth();
    if (!headers) return;
    setBusy(true);
    try {
      const res = await fetch(`${API}/admin/${kind}/ads/${selectedId}/reject`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ reason: rejectReason || 'Rejected by admin' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Could not reject');
      window.dispatchEvent(new Event('admin:changed'));
      setSelectedId(null);
      setDetail(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Reject failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-4 md:p-8 md:pr-36">
      <PageHeader
        title={`${label} Ads`}
        description={`Paid ${label.toLowerCase()} ad orders. Approve & set homepage column + search rank so Featured products appear on the storefront.`}
      />

      <div className="mb-4">
        <StatusTabs
          value={status}
          onChange={setStatus}
          options={[
            { value: 'pending_review', label: 'Pending review' },
            { value: 'live', label: 'Live' },
            { value: 'ended', label: 'Ended' },
            { value: 'rejected', label: 'Rejected' },
            { value: 'all', label: 'All' },
          ]}
        />
      </div>

      {error ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      ) : null}

      <TableShell>
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-left text-sm">
            <thead className="border-b border-gray-100 bg-[#F8FAFC] text-xs uppercase tracking-wide text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 font-medium">Package</th>
                <th className="px-4 py-3 font-medium">Seller / target</th>
                <th className="px-4 py-3 font-medium">Channel</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Paid</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {rows === null ? (
                <SkeletonRows cols={7} />
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      title="No ad orders"
                      text="Paid campaigns awaiting review or matching this filter will show here."
                    />
                  </td>
                </tr>
              ) : (
                rows.map((c) => (
                  <tr key={c.id} className="border-b border-gray-50 hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0F172A]">{c.packageName || c.packageId}</p>
                      <p className="text-xs text-[#94A3B8]">{c.durationDays} days</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-[#0F172A]">{c.sellerBrandName || c.brandName || '—'}</p>
                      <p className="text-xs text-[#64748B]">
                        {c.targetType === 'brand'
                          ? `Brand · ${c.brandName || c.brandId || '—'}`
                          : `Product · ${c.productName || c.productId || '—'}`}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[#64748B]">
                      {c.method === 'featured'
                        ? 'Website Featured'
                        : (c.channels || []).join(', ') || 'External'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={c.status} />
                    </td>
                    <td className="px-4 py-3 font-medium text-[#0F172A]">{moneyTry(c.priceTry)}</td>
                    <td className="px-4 py-3 text-[#64748B]">{formatDate(c.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openDetail(c.id)}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-white"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </TableShell>

      {selectedId && detail ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <h2 className="text-lg font-semibold text-[#0F172A]">
                  {detail.campaign.packageName || detail.campaign.packageId}
                </h2>
                <p className="mt-0.5 text-sm text-[#64748B]">
                  {detail.campaign.targetType === 'brand' ? 'Brand campaign' : 'Product campaign'} ·{' '}
                  {detail.campaign.method === 'featured' ? 'Website Featured' : 'External channels'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  setDetail(null);
                }}
                className="rounded-lg px-2 py-1 text-sm text-[#64748B] hover:bg-gray-50"
              >
                Close
              </button>
            </div>

            <div className="space-y-4 px-5 py-4">
              <div className="grid gap-3 sm:grid-cols-2 text-sm">
                <div>
                  <p className="text-xs text-[#94A3B8]">Seller brand</p>
                  <p className="font-medium text-[#0F172A]">
                    {detail.campaign.sellerBrandName || detail.campaign.brandName || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#94A3B8]">Amount</p>
                  <p className="font-medium text-[#0F172A]">{moneyTry(detail.campaign.priceTry)}</p>
                </div>
                <div>
                  <p className="text-xs text-[#94A3B8]">Target</p>
                  <p className="font-medium text-[#0F172A]">
                    {detail.campaign.targetType === 'brand'
                      ? detail.campaign.brandName || detail.campaign.brandId
                      : detail.campaign.productName || detail.campaign.productId || 'Select below'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#94A3B8]">Status</p>
                  <StatusChip status={detail.campaign.status} />
                </div>
              </div>

              {detail.campaign.targetType === 'brand' ? (
                <div className="rounded-xl border border-gray-100 bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A]">
                  Brand ad for <b>{detail.campaign.brandName}</b>. Pick which product appears in the homepage
                  featured columns and in search (similar products). The brand itself is also marked Featured.
                </div>
              ) : null}

              {(detail.campaign.targetType === 'product' ||
                detail.campaign.targetType === 'brand' ||
                detail.campaign.method === 'featured') &&
              detail.campaign.method === 'featured' ? (
                <div>
                  <p className="mb-2 text-sm font-medium text-[#0F172A]">
                    {detail.campaign.targetType === 'brand'
                      ? 'Select product for home & search columns'
                      : 'Select product to feature'}
                  </p>
                  {detail.products.length === 0 ? (
                    <p className="text-sm text-[#64748B]">
                      No products on this seller brand. Confirm the product name on the order or ask the seller to list
                      products.
                    </p>
                  ) : (
                    <div className="grid max-h-56 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
                      {detail.products.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setProductId(p.id)}
                          className={`rounded-xl border p-2 text-left transition ${
                            productId === p.id
                              ? 'border-[#0F172A] ring-2 ring-[#0F172A]/20'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <div className="relative mb-2 aspect-square overflow-hidden rounded-lg bg-[#F1F5F9]">
                            {p.imageUrl ? (
                              <Image src={p.imageUrl} alt="" fill className="object-cover" sizes="120px" unoptimized />
                            ) : null}
                          </div>
                          <p className="line-clamp-2 text-xs font-medium text-[#0F172A]">{p.name}</p>
                          {p.isFeatured ? (
                            <p className="mt-0.5 text-[10px] font-semibold uppercase text-amber-700">Featured</p>
                          ) : null}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-gray-100 bg-[#F8FAFC] px-3 py-3 text-sm text-[#0F172A]">
                  External channel pack — approving marks the campaign live (no on-site product slot).
                </div>
              )}

              {detail.campaign.method === 'featured' ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm text-[#64748B]">
                    Homepage column (position)
                    <input
                      type="number"
                      min={1}
                      max={50}
                      className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#0F172A]"
                      value={homeSlot}
                      onChange={(e) => setHomeSlot(e.target.value)}
                      placeholder="1 = first"
                    />
                    <span className="mt-1 block text-[11px] text-[#94A3B8]">
                      Where this product sits in the homepage Featured strip (1 = leftmost / first).
                    </span>
                  </label>
                  <label className="block text-sm text-[#64748B]">
                    Search result number
                    <input
                      type="number"
                      min={1}
                      max={100}
                      className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#0F172A]"
                      value={searchRank}
                      onChange={(e) => setSearchRank(e.target.value)}
                      placeholder="1 = top"
                    />
                    <span className="mt-1 block text-[11px] text-[#94A3B8]">
                      Boost position when shoppers search similar products (1 = near the top).
                    </span>
                  </label>
                </div>
              ) : null}

              <label className="block text-sm text-[#64748B]">
                Admin notes (optional)
                <textarea
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#0F172A]"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </label>

              <label className="block text-sm text-[#64748B]">
                Reject reason
                <input
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#0F172A]"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Optional note for seller"
                />
              </label>

              <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  disabled={
                    busy ||
                    (detail.campaign.method === 'featured' &&
                      !productId &&
                      !detail.campaign.productId)
                  }
                  onClick={() => void place()}
                  className="rounded-xl bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white hover:bg-black disabled:opacity-50"
                >
                  {busy ? 'Working…' : 'Approve & place'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void reject()}
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-800 hover:bg-red-100 disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : selectedId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <p className="rounded-xl bg-white px-6 py-4 text-sm text-[#64748B]">Loading…</p>
        </div>
      ) : null}
    </div>
  );
}

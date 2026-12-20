'use client';

import { useCallback, useEffect, useState } from 'react';
import { tokenStorage } from '@/lib/auth';
import { EmptyState, PageHeader, StatusChip } from '@/components/dashboard/DashUi';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

type SellerRfq = {
  id: string;
  reference: string;
  product: string;
  category?: string | null;
  quantity: number;
  unit: string;
  targetPrice?: number | null;
  city?: string | null;
  paymentTerm?: string | null;
  description?: string | null;
  company?: string | null;
  contactName?: string | null;
  contact?: string | null;
  status: string;
  createdAt?: string;
};

export default function SellerRfqs() {
  const [rows, setRows] = useState<SellerRfq[] | null>(null);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    try {
      const res = await fetch(`${API}/wholesale-brands/my-brand/rfqs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Could not load RFQs');
      setRows(data.rfqs || []);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load RFQs');
      setRows([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="p-4 md:p-8">
      <PageHeader
        title="RFQ requests"
        description="Bulk quote / RFQ requests from buyers looking for products in your categories. Reply to the contact to send your quote."
      />

      {error ? (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        {rows === null ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-[#EEF2F7]" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            title="No RFQs yet"
            text="When a buyer submits a request for products in your categories, it will appear here and in Notifications."
          />
        ) : (
          <ul className="divide-y divide-[#F1F5F9]">
            {rows.map((r) => {
              const open = openId === r.id;
              return (
                <li key={r.id} className="px-4 py-4 sm:px-5">
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : r.id)}
                    className="flex w-full flex-wrap items-start justify-between gap-3 text-left"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#64748B]">{r.reference}</span>
                        <StatusChip status={r.status} />
                        {r.createdAt ? (
                          <span className="text-xs text-[#94A3B8]">{new Date(r.createdAt).toLocaleString()}</span>
                        ) : null}
                      </div>
                      <h3 className="text-sm font-semibold text-[#0F172A]">{r.product}</h3>
                      <p className="mt-1 text-sm text-[#64748B]">
                        {r.quantity} {r.unit}
                        {r.category ? ` · ${r.category}` : ''}
                        {r.city ? ` · ${r.city}` : ''}
                        {r.company ? ` · ${r.company}` : ''}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#7A2E4A]">{open ? 'Hide' : 'View'}</span>
                  </button>
                  {open ? (
                    <div className="mt-3 space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#334155]">
                      {r.description ? <p className="whitespace-pre-wrap">{r.description}</p> : null}
                      {r.targetPrice != null ? (
                        <p>
                          <span className="font-medium text-[#0F172A]">Target price:</span> ₺{r.targetPrice}
                        </p>
                      ) : null}
                      {r.paymentTerm ? (
                        <p>
                          <span className="font-medium text-[#0F172A]">Payment:</span> {r.paymentTerm}
                        </p>
                      ) : null}
                      <p>
                        <span className="font-medium text-[#0F172A]">Contact:</span>{' '}
                        {r.contactName ? `${r.contactName} · ` : ''}
                        {r.contact || '—'}
                      </p>
                      {r.contact && /@/.test(r.contact) ? (
                        <a
                          href={`mailto:${r.contact}?subject=${encodeURIComponent(`Quote for ${r.reference}`)}`}
                          className="inline-flex rounded-lg bg-[#18181B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F172A]"
                        >
                          Email quote
                        </a>
                      ) : r.contact ? (
                        <a
                          href={`tel:${r.contact.replace(/\s/g, '')}`}
                          className="inline-flex rounded-lg bg-[#18181B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F172A]"
                        >
                          Call buyer
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

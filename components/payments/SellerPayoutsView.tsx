'use client';

import { useEffect, useState } from 'react';
import { tokenStorage } from '@/lib/auth';
import { payoutsApi, type SellerPayoutResponse } from '@/lib/api';
import PayoutsTable, { exportPayoutsCsv } from './PayoutsTable';

import ThemedDateInput from '@/components/ui/ThemedDateInput';
interface SellerPayoutsViewProps {
  /** Accent color for the active filter chips / buttons. */
  accent?: 'purple' | 'blue' | 'emerald';
  title?: string;
}

const ACCENTS = {
  purple: { active: 'bg-[#18181B] text-white', btn: 'bg-[#18181B] hover:bg-black' },
  blue: { active: 'bg-blue-600 text-white', btn: 'bg-blue-600 hover:bg-blue-700' },
  emerald: { active: 'bg-emerald-600 text-white', btn: 'bg-emerald-600 hover:bg-emerald-700' },
};

const STATUS_FILTERS = [
  { id: '', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'approvable', label: 'Ready' },
  { id: 'approved', label: 'Released' },
  { id: 'on_hold', label: 'On hold' },
  { id: 'refunded', label: 'Refunded' },
] as const;

function money(n: number, currency = 'TRY') {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency }).format(n || 0);
}

export default function SellerPayoutsView({
  accent = 'purple',
  title = 'Payouts',
}: SellerPayoutsViewProps) {
  const theme = ACCENTS[accent];
  const [data, setData] = useState<SellerPayoutResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState<string>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const load = async () => {
    setError('');
    try {
      setLoading(true);
      const token = tokenStorage.getAccessToken();
      if (!token) {
        setError('You are not signed in.');
        return;
      }
      const res = await payoutsApi.mine(token, {
        status: status || undefined,
        from: from || undefined,
        to: to || undefined,
      });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load payouts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, from, to]);

  const summary = data?.summary;
  const currency = summary?.currency || 'TRY';

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-[#0F172A] mb-2">{title}</h2>
          <p className="text-sm text-[#64748B]">
            Your earnings after platform commission and payment fees.
          </p>
        </div>
        <button
          type="button"
          onClick={() => data && exportPayoutsCsv(data.items)}
          disabled={!data || data.items.length === 0}
          className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-gray-50 disabled:opacity-50"
        >
          Export CSV
        </button>
      </div>

      {/* Balance cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Pending', value: summary?.pending, hint: 'Awaiting release window' },
          { label: 'Ready to release', value: summary?.approvable, hint: 'Eligible now' },
          { label: 'Released', value: summary?.approved, hint: 'Paid to your account' },
          { label: 'On hold', value: summary?.onHold, hint: 'Under review' },
        ].map((c) => (
          <div key={c.label} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-[#64748B]">{c.label}</p>
            <p className="text-xl font-bold text-[#0F172A] mt-1">
              {money(c.value || 0, currency)}
            </p>
            <p className="text-[10px] text-[#94A3B8] mt-1">{c.hint}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="bg-white rounded-xl border border-gray-200 p-1 inline-flex flex-wrap">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatus(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                status === f.id ? theme.active : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="w-40">
          <ThemedDateInput value={from} onChange={setFrom} max={to || undefined} ariaLabel="From date" placeholder="From" className="!h-9 !text-xs" />
        </div>
        <div className="w-40">
          <ThemedDateInput value={to} onChange={setTo} min={from || undefined} ariaLabel="To date" placeholder="To" className="!h-9 !text-xs" />
        </div>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
          <p className="text-sm text-gray-500">Loading payouts…</p>
        </div>
      ) : (
        <PayoutsTable items={data?.items || []} currency={currency} />
      )}
    </div>
  );
}

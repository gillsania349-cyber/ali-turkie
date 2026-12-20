'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as XLSX from 'xlsx';
import { tokenStorage } from '@/lib/auth';
import { payoutsApi, refundsApi } from '@/lib/api';
import { AdminPagination, useClientPager } from '@/components/admin/AdminListControls';
import { ConfirmDialog, KpiCard, ReasonDialog, StatusTabs } from '@/components/dashboard/DashUi';
import { sampleRefunds, sampleSplits, type PayoutRow, type RefundRow } from '@/components/admin/payoutSamples';

import ThemedDateInput from '@/components/ui/ThemedDateInput';
const STATUS_STYLE: Record<string, string> = {
  pending: 'bg-slate-100 text-slate-700 ring-slate-200',
  approvable: 'bg-sky-50 text-sky-700 ring-sky-200',
  approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  on_hold: 'bg-amber-50 text-amber-700 ring-amber-200',
  refunded: 'bg-rose-50 text-rose-700 ring-rose-200',
  cancelled: 'bg-slate-100 text-slate-500 ring-slate-200',
  open: 'bg-amber-50 text-amber-700 ring-amber-200',
  rejected: 'bg-slate-100 text-slate-500 ring-slate-200',
  completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

const STATUS_LABEL: Record<string, string> = {
  pending: 'In escrow',
  approvable: 'Ready to release',
  approved: 'Paid out',
  on_hold: 'On hold',
  refunded: 'Refunded',
  cancelled: 'Cancelled',
};

const SPLIT_TABS = ['all', 'pending', 'approvable', 'on_hold', 'approved', 'refunded'] as const;

const field =
  'h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10';
const chevron = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748B' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'right 10px center',
  backgroundSize: '16px',
};

function money(n: number) {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(n || 0);
}
function fmtDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
}
function downloadSheet(filename: string, rows: Record<string, unknown>[], sheetName: string) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, filename);
}

function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">{label}</span>
      {children}
    </div>
  );
}

function Chip({ status, label }: { status: string; label?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${STATUS_STYLE[status] || STATUS_STYLE.pending}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {label || STATUS_LABEL[status] || status.replace(/_/g, ' ')}
    </span>
  );
}

const icon = (d: string) => (
  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

export default function AdminPayoutsPage() {
  const [tab, setTab] = useState<'splits' | 'requests'>('splits');
  const [splits, setSplits] = useState<PayoutRow[]>([]);
  const [requests, setRequests] = useState<RefundRow[]>([]);
  const [usingSample, setUsingSample] = useState({ splits: false, requests: false });
  const [status, setStatus] = useState('all');
  const [scopeFilter, setScopeFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [minNet, setMinNet] = useState('');
  const [maxNet, setMaxNet] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [holdFor, setHoldFor] = useState<PayoutRow | null>(null);
  const [rejectFor, setRejectFor] = useState<RefundRow | null>(null);
  const [approveFor, setApproveFor] = useState<RefundRow | null>(null);

  const token = () => tokenStorage.getAccessToken() || '';

  // Load everything once; status, dates and amounts are filtered here so the tabs can show counts.
  const loadSplits = useCallback(async () => {
    setLoading(true);
    try {
      const data = await payoutsApi.adminAll(token(), {});
      const rows = Array.isArray(data) ? (data as PayoutRow[]) : [];
      setSplits(rows.length ? rows : sampleSplits());
      setUsingSample((s) => ({ ...s, splits: rows.length === 0 }));
      setError('');
    } catch {
      setSplits(sampleSplits());
      setUsingSample((s) => ({ ...s, splits: true }));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const data = await refundsApi.adminOpenRequests(token());
      const rows = Array.isArray(data) ? (data as RefundRow[]) : [];
      setRequests(rows.length ? rows : sampleRefunds());
      setUsingSample((s) => ({ ...s, requests: rows.length === 0 }));
      setError('');
    } catch {
      setRequests(sampleRefunds());
      setUsingSample((s) => ({ ...s, requests: true }));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'splits') void loadSplits();
    else void loadRequests();
  }, [tab, loadSplits, loadRequests]);

  const inRange = useCallback(
    (amount: number, created: string | null) => {
      const min = minNet.trim() === '' ? null : Number(minNet);
      const max = maxNet.trim() === '' ? null : Number(maxNet);
      if (min != null && !Number.isNaN(min) && amount < min) return false;
      if (max != null && !Number.isNaN(max) && amount > max) return false;
      const t = created ? new Date(created).getTime() : null;
      if (dateFrom && t != null && t < new Date(dateFrom).getTime()) return false;
      if (dateTo && t != null && t > new Date(`${dateTo}T23:59:59`).getTime()) return false;
      return true;
    },
    [minNet, maxNet, dateFrom, dateTo],
  );

  // Everything except the status tab, so the tab counts reflect the other filters.
  const baseSplits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return splits.filter((s) => {
      if (scopeFilter !== 'all' && s.brand_scope !== scopeFilter) return false;
      if (!inRange(s.net_amount, s.created_at)) return false;
      if (!q) return true;
      return [s.order_number, s.order_id, s.brand_name, s.brand_id, s.brand_scope, s.payout_status, s.hold_reason, s.transaction_id]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [splits, search, scopeFilter, inRange]);

  const filteredSplits = useMemo(() => (status === 'all' ? baseSplits : baseSplits.filter((s) => s.payout_status === status)), [baseSplits, status]);

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (scopeFilter !== 'all' && r.order_scope !== scopeFilter) return false;
      if (!inRange(r.requested_amount, r.created_at)) return false;
      if (!q) return true;
      return [r.order_number, r.order_id, r.brand_name, r.order_scope, r.request_type, r.reason, r.description, r.requested_by]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [requests, scopeFilter, search, inRange]);

  const splitPager = useClientPager(filteredSplits, pageSize);
  const requestPager = useClientPager(filteredRequests, pageSize);

  useEffect(() => {
    splitPager.resetPage();
    requestPager.resetPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, scopeFilter, search, tab, minNet, maxNet, dateFrom, dateTo, pageSize]);

  const totals = useMemo(() => {
    const sum = (st: string) => splits.filter((s) => s.payout_status === st).reduce((a, s) => a + s.net_amount, 0);
    const count = (st: string) => splits.filter((s) => s.payout_status === st).length;
    return {
      escrow: sum('pending'),
      escrowN: count('pending'),
      ready: sum('approvable'),
      readyN: count('approvable'),
      hold: sum('on_hold'),
      holdN: count('on_hold'),
      paid: sum('approved'),
      paidN: count('approved'),
      commission: splits.filter((s) => s.payout_status !== 'cancelled' && s.payout_status !== 'refunded').reduce((a, s) => a + s.commission_amount, 0),
    };
  }, [splits]);

  const tabCounts = useMemo(() => {
    const c: Record<string, number> = { all: baseSplits.length };
    for (const s of baseSplits) c[s.payout_status] = (c[s.payout_status] || 0) + 1;
    return c;
  }, [baseSplits]);

  const patchSample = (id: string, patch: Partial<PayoutRow>) => setSplits((list) => list.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  const act = async (row: PayoutRow, fn: () => Promise<unknown>, patch: Partial<PayoutRow>, ok: string) => {
    setMessage('');
    setError('');
    if (row.sample) {
      patchSample(row.id, patch);
      setMessage(`${ok} (sample data — nothing was sent)`);
      return;
    }
    try {
      setBusyId(row.id);
      await fn();
      setMessage(ok);
      await loadSplits();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusyId('');
    }
  };

  const hold = (row: PayoutRow, reason: string) =>
    act(row, () => payoutsApi.adminHold(row.id, reason, token()), { payout_status: 'on_hold', hold_reason: reason }, `Payout for #${row.order_number || row.order_id?.slice(0, 8)} put on hold.`);
  const release = (row: PayoutRow) =>
    act(row, () => payoutsApi.adminRelease(row.id, token()), { payout_status: 'approvable', hold_reason: null }, 'Hold released.');
  const approve = (row: PayoutRow) =>
    act(row, () => payoutsApi.adminApprove(row.id, token()), { payout_status: 'approved', approved_at: new Date().toISOString() }, 'Payout released to the seller.');

  const handleRunAuto = async () => {
    setMessage('');
    setError('');
    if (usingSample.splits) {
      const now = Date.now();
      const due = (s: PayoutRow) => s.payout_status === 'pending' && !!s.payout_eligible_at && new Date(s.payout_eligible_at).getTime() <= now;
      const promoted = splits.filter(due).length;
      setSplits(splits.map((s) => (due(s) ? { ...s, payout_status: 'approvable' } : s)));
      setMessage(`Auto-release ran on sample data: ${promoted} moved to ready (nothing was sent).`);
      return;
    }
    try {
      setBusyId('auto');
      const res = await payoutsApi.adminRunAutoRelease(token());
      setMessage(`Auto-release: ${res.promoted} promoted, ${res.approved} approved, ${res.skipped} skipped.`);
      await loadSplits();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Auto-release failed');
    } finally {
      setBusyId('');
    }
  };

  const decideRequest = async (row: RefundRow, decision: 'approved' | 'rejected', note?: string) => {
    setMessage('');
    setError('');
    if (row.sample) {
      setRequests((list) => list.filter((r) => r.id !== row.id));
      setMessage(`Request ${decision} (sample data — nothing was sent).`);
      return;
    }
    try {
      setBusyId(row.id);
      await refundsApi.adminDecide(row.id, decision, note, token());
      setMessage(`Request ${decision}.`);
      await loadRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Decision failed');
    } finally {
      setBusyId('');
    }
  };

  const hasActiveFilters = search.trim() !== '' || status !== 'all' || scopeFilter !== 'all' || dateFrom !== '' || dateTo !== '' || minNet !== '' || maxNet !== '';

  const clearFilters = () => {
    setSearch('');
    setStatus('all');
    setScopeFilter('all');
    setDateFrom('');
    setDateTo('');
    setMinNet('');
    setMaxNet('');
  };

  const handleDownloadExcel = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (tab === 'splits') {
      if (!filteredSplits.length) return setError('Nothing to export for the current filters.');
      downloadSheet(
        `payout-splits-${stamp}.xlsx`,
        filteredSplits.map((s) => ({
          Order: s.order_number || s.order_id || '',
          Store: s.brand_name || s.brand_id || '',
          Scope: s.brand_scope,
          Gross: s.gross_amount,
          Commission: s.commission_amount,
          PspFee: s.psp_fee_amount,
          Net: s.net_amount,
          Refunded: s.refunded_amount,
          Status: s.payout_status,
          HoldReason: s.hold_reason || '',
          EligibleAt: s.payout_eligible_at || '',
          ApprovedAt: s.approved_at || '',
          CreatedAt: s.created_at || '',
          Sample: s.sample ? 'yes' : '',
        })),
        'Payout splits',
      );
      return setMessage(`Exported ${filteredSplits.length} payout split(s).`);
    }
    if (!filteredRequests.length) return setError('Nothing to export for the current filters.');
    downloadSheet(
      `refund-requests-${stamp}.xlsx`,
      filteredRequests.map((r) => ({
        Order: r.order_number || r.order_id || '',
        Store: r.brand_name || '',
        Scope: r.order_scope,
        Type: r.request_type,
        Amount: r.requested_amount,
        Reason: r.reason,
        Description: r.description || '',
        Status: r.status,
        CreatedAt: r.created_at || '',
        Sample: r.sample ? 'yes' : '',
      })),
      'Refund requests',
    );
    setMessage(`Exported ${filteredRequests.length} refund request(s).`);
  };

  const resultCount = tab === 'splits' ? filteredSplits.length : filteredRequests.length;
  const sampleShown = tab === 'splits' ? usingSample.splits : usingSample.requests;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] md:text-[1.7rem]">Payouts &amp; refunds</h1>
          <p className="mt-1 text-sm text-[#64748B]">Release seller earnings, hold disputed funds and decide refund requests.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownloadExcel}
            disabled={loading || resultCount === 0}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {icon('M12 4v11m0 0-4-4m4 4 4-4M5 19h14')}
            Export Excel
          </button>
          {tab === 'splits' ? (
            <button
              type="button"
              onClick={handleRunAuto}
              disabled={busyId === 'auto'}
              className="inline-flex h-10 items-center rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-black disabled:opacity-50"
            >
              {busyId === 'auto' ? 'Running…' : 'Run auto-release'}
            </button>
          ) : null}
        </div>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="In escrow" value={money(totals.escrow)} hint={`${totals.escrowN} payout${totals.escrowN === 1 ? '' : 's'} waiting for the return window`} tone="slate" icon={icon('M12 3 4 7v5c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V7z')} />
        <KpiCard label="Ready to release" value={money(totals.ready)} hint={`${totals.readyN} payout${totals.readyN === 1 ? '' : 's'} eligible now`} tone="blue" icon={icon('M5 12l4 4L19 6')} />
        <KpiCard label="On hold" value={money(totals.hold)} hint={`${totals.holdN} under review`} tone="amber" icon={icon('M10 9v6m4-6v6M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z')} />
        <KpiCard label="Paid out" value={money(totals.paid)} hint={`Commission earned ${money(totals.commission)}`} tone="green" icon={icon('M3 7h18v10H3zM7 12h.01M17 12h.01M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z')} />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-[#EEF2F7] p-1">
          {(
            [
              { id: 'splits', label: 'Payout splits' },
              { id: 'requests', label: 'Refund requests' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${tab === t.id ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'}`}
            >
              {t.label}
              {t.id === 'requests' && requests.length ? <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 text-[11px] text-amber-800">{requests.length}</span> : null}
            </button>
          ))}
        </div>
        {sampleShown ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 ring-1 ring-inset ring-violet-200">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />
            Showing sample data — no real {tab === 'splits' ? 'payouts' : 'refund requests'} yet
          </span>
        ) : null}
      </div>

      {/* Filters */}
      <section className="mb-4 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.9fr)_minmax(0,1.1fr)_auto]">
          <Field label="Search">
            <label className="relative block">
              <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <circle cx="11" cy="11" r="6.5" />
                <path strokeLinecap="round" d="m20 20-4-4" />
              </svg>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tab === 'splits' ? 'Order #, store, hold reason…' : 'Order #, store, reason…'}
                className={`${field} pl-9`}
              />
            </label>
          </Field>

          <Field label="Marketplace">
            <div className="flex h-10 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
              {['all', 'wholesale', 'retail'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setScopeFilter(s)}
                  className={`flex-1 rounded-[10px] px-2 text-xs font-semibold capitalize transition-colors ${
                    scopeFilter === s ? 'bg-white text-[#0F172A] shadow-sm ring-1 ring-[#E2E8F0]' : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Created between">
            <div className="flex h-10 items-center rounded-xl border border-[#E2E8F0] bg-white focus-within:border-[#0F172A] focus-within:ring-2 focus-within:ring-[#0F172A]/10">
              <ThemedDateInput bare value={dateFrom} max={dateTo || undefined} onChange={setDateFrom} ariaLabel="From date" placeholder="From" className="!text-[13px]" />
              <span className="text-[#CBD5E1]">→</span>
              <ThemedDateInput bare value={dateTo} min={dateFrom || undefined} onChange={setDateTo} ariaLabel="To date" placeholder="To" className="!text-[13px]" />
            </div>
          </Field>

          <Field label={tab === 'splits' ? 'Net amount (₺)' : 'Amount (₺)'}>
            <div className="flex h-10 items-center rounded-xl border border-[#E2E8F0] bg-white focus-within:border-[#0F172A] focus-within:ring-2 focus-within:ring-[#0F172A]/10">
              <input type="number" min={0} inputMode="decimal" value={minNet} onChange={(e) => setMinNet(e.target.value)} placeholder="Min" aria-label="Minimum amount" className="h-full min-w-0 flex-1 rounded-l-xl bg-transparent px-3 text-sm outline-none placeholder:text-[#94A3B8]" />
              <span className="text-[#CBD5E1]">–</span>
              <input type="number" min={0} inputMode="decimal" value={maxNet} onChange={(e) => setMaxNet(e.target.value)} placeholder="Max" aria-label="Maximum amount" className="h-full min-w-0 flex-1 rounded-r-xl bg-transparent px-3 text-sm outline-none placeholder:text-[#94A3B8]" />
            </div>
          </Field>

          <Field label="Rows">
            <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} className={`${field} w-full appearance-none pr-8 xl:w-20`} style={chevron}>
              {[5, 10, 25, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-[#F1F5F9] pt-4 lg:flex-row lg:items-center lg:justify-between">
          {tab === 'splits' ? (
            <StatusTabs
              value={status}
              onChange={setStatus}
              options={SPLIT_TABS.map((s) => ({ value: s, label: s === 'all' ? 'All' : STATUS_LABEL[s], count: tabCounts[s] || 0 }))}
            />
          ) : (
            <span />
          )}
          <div className="flex items-center gap-3 text-sm">
            <span className="text-[#64748B]">
              <b className="text-[#0F172A]">{resultCount}</b> {tab === 'splits' ? 'payout' : 'request'}
              {resultCount === 1 ? '' : 's'}
            </span>
            {hasActiveFilters ? (
              <button type="button" onClick={clearFilters} className="font-semibold text-[#0F172A] underline-offset-2 hover:underline">
                Clear filters
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {message ? <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</div> : null}
      {error ? <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div> : null}

      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="overflow-x-auto">
          {tab === 'splits' ? (
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Store</th>
                  <th className="px-4 py-3 text-right">Gross</th>
                  <th className="px-4 py-3 text-right">Fees</th>
                  <th className="px-4 py-3 text-right">Net to seller</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Eligible</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-t border-[#F1F5F9]">
                      {Array.from({ length: 8 }).map((__, c) => (
                        <td key={c} className="px-4 py-4">
                          <div className="h-4 animate-pulse rounded bg-[#EEF2F7]" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : filteredSplits.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-14 text-center">
                      <p className="font-semibold text-[#0F172A]">No payouts match these filters</p>
                      <button type="button" onClick={clearFilters} className="mt-1 text-sm text-[#64748B] underline">
                        Clear filters
                      </button>
                    </td>
                  </tr>
                ) : (
                  splitPager.slice.map((s) => (
                    <tr key={s.id} className="border-t border-[#F1F5F9] transition-colors hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3.5">
                        <span className="font-mono text-[13px] font-semibold text-[#0F172A]">#{s.order_number || s.order_id?.slice(0, 8) || '—'}</span>
                        <span className="block text-xs text-[#94A3B8]">{fmtDate(s.created_at)}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-medium text-[#0F172A]">{s.brand_name || (s.brand_id ? s.brand_id.slice(0, 8) : '—')}</span>
                        <span className="block text-xs capitalize text-[#94A3B8]">{s.brand_scope}</span>
                      </td>
                      <td className="px-4 py-3.5 text-right text-[#0F172A]">{money(s.gross_amount)}</td>
                      <td className="px-4 py-3.5 text-right text-[#64748B]" title={`Commission ${money(s.commission_amount)} · Card fee ${money(s.psp_fee_amount)}`}>
                        −{money(s.commission_amount + s.psp_fee_amount)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-[#0F172A]">{money(s.net_amount)}</td>
                      <td className="px-4 py-3.5">
                        <Chip status={s.payout_status} />
                        {s.hold_reason ? <span className="mt-1 block text-[11px] text-amber-700">{s.hold_reason.replace(/_/g, ' ')}</span> : null}
                        {s.sample ? <span className="mt-1 block text-[10px] font-semibold uppercase tracking-wide text-violet-500">Sample</span> : null}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-[#64748B]">{s.payout_status === 'approved' ? `Paid ${fmtDate(s.approved_at)}` : fmtDate(s.payout_eligible_at)}</td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          {s.payout_status === 'approvable' ? (
                            <button type="button" disabled={busyId === s.id} onClick={() => approve(s)} className="h-8 rounded-lg bg-[#0F172A] px-3 text-xs font-semibold text-white hover:bg-black disabled:opacity-50">
                              Release
                            </button>
                          ) : null}
                          {s.payout_status === 'on_hold' ? (
                            <button type="button" disabled={busyId === s.id} onClick={() => release(s)} className="h-8 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50">
                              Lift hold
                            </button>
                          ) : null}
                          {s.payout_status === 'pending' || s.payout_status === 'approvable' ? (
                            <button type="button" disabled={busyId === s.id} onClick={() => setHoldFor(s)} className="h-8 rounded-lg border border-amber-200 bg-white px-3 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50">
                              Hold
                            </button>
                          ) : null}
                          {['approved', 'refunded', 'cancelled'].includes(s.payout_status) ? <span className="text-xs text-[#CBD5E1]">—</span> : null}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Store</th>
                  <th className="px-4 py-3">Request</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Decision</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i} className="border-t border-[#F1F5F9]">
                      {Array.from({ length: 7 }).map((__, c) => (
                        <td key={c} className="px-4 py-4">
                          <div className="h-4 animate-pulse rounded bg-[#EEF2F7]" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-14 text-center">
                      <p className="font-semibold text-[#0F172A]">No open refund requests</p>
                      <p className="mt-1 text-sm text-[#64748B]">Buyers’ refund and withdrawal requests appear here for a decision.</p>
                    </td>
                  </tr>
                ) : (
                  requestPager.slice.map((r) => (
                    <tr key={r.id} className="border-t border-[#F1F5F9] align-top transition-colors hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3.5">
                        <span className="font-mono text-[13px] font-semibold text-[#0F172A]">#{r.order_number || r.order_id?.slice(0, 8) || '—'}</span>
                        <span className="block text-xs text-[#94A3B8]">{fmtDate(r.created_at)}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-medium text-[#0F172A]">{r.brand_name || '—'}</span>
                        <span className="block text-xs capitalize text-[#94A3B8]">{r.order_scope}</span>
                      </td>
                      <td className="px-4 py-3.5 capitalize text-[#0F172A]">{r.request_type === 'withdrawal' ? '14-day withdrawal' : `${r.request_type} refund`}</td>
                      <td className="px-4 py-3.5 text-right font-semibold text-[#0F172A]">{money(r.requested_amount)}</td>
                      <td className="max-w-[260px] px-4 py-3.5">
                        <span className="font-medium capitalize text-[#0F172A]">{r.reason.replace(/_/g, ' ')}</span>
                        {r.description ? <span className="block text-xs text-[#64748B]">{r.description}</span> : null}
                      </td>
                      <td className="px-4 py-3.5">
                        <Chip status={r.status} label={r.status.charAt(0).toUpperCase() + r.status.slice(1)} />
                        {r.sample ? <span className="mt-1 block text-[10px] font-semibold uppercase tracking-wide text-violet-500">Sample</span> : null}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button type="button" disabled={busyId === r.id} onClick={() => setApproveFor(r)} className="h-8 rounded-lg bg-[#0F172A] px-3 text-xs font-semibold text-white hover:bg-black disabled:opacity-50">
                            Approve &amp; refund
                          </button>
                          <button type="button" disabled={busyId === r.id} onClick={() => setRejectFor(r)} className="h-8 rounded-lg border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50">
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {!loading ? (
        tab === 'splits' ? (
          <AdminPagination page={splitPager.page} totalPages={splitPager.totalPages} total={splitPager.total} pageSize={splitPager.pageSize} onPageChange={splitPager.setPage} />
        ) : (
          <AdminPagination page={requestPager.page} totalPages={requestPager.totalPages} total={requestPager.total} pageSize={requestPager.pageSize} onPageChange={requestPager.setPage} />
        )
      ) : null}

      <ReasonDialog
        open={!!holdFor}
        title="Put this payout on hold?"
        confirmLabel="Hold payout"
        hint="The seller's money stays in escrow until you lift the hold."
        placeholder="e.g. Buyer opened a dispute about missing items"
        onCancel={() => setHoldFor(null)}
        onConfirm={(reason) => {
          const row = holdFor;
          setHoldFor(null);
          if (row) void hold(row, reason);
        }}
      />
      <ReasonDialog
        open={!!rejectFor}
        title="Reject this refund request?"
        confirmLabel="Reject request"
        hint="The buyer sees this note."
        placeholder="e.g. The return window has passed"
        onCancel={() => setRejectFor(null)}
        onConfirm={(reason) => {
          const row = rejectFor;
          setRejectFor(null);
          if (row) void decideRequest(row, 'rejected', reason);
        }}
      />
      <ConfirmDialog
        open={!!approveFor}
        title="Approve and refund?"
        text={approveFor ? `${money(approveFor.requested_amount)} goes back to the buyer for order #${approveFor.order_number || approveFor.order_id?.slice(0, 8)}, and the seller's payout is reduced.` : undefined}
        confirmLabel="Approve & refund"
        onCancel={() => setApproveFor(null)}
        onConfirm={() => {
          const row = approveFor;
          setApproveFor(null);
          if (row) void decideRequest(row, 'approved');
        }}
      />
    </div>
  );
}

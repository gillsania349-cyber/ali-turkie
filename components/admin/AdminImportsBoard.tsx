'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { tokenStorage } from '@/lib/auth';

type Kind = 'wholesale' | 'retail';

type ImportJob = {
  id: string;
  scope: Kind;
  brandId: string;
  brandName?: string | null;
  source: string;
  status: string;
  originalFilename?: string | null;
  apiBaseUrl?: string | null;
  detectedHeaders?: string[];
  columnMap?: Record<string, string>;
  rowCount: number;
  errorSummary?: string | null;
  adminNotes?: string | null;
  createdAt?: string;
  templateColumns?: string[];
};

type ImportRow = {
  id: string;
  rowIndex: number;
  raw: Record<string, any>;
  normalized: Record<string, any>;
  status: string;
  publishedProductId?: string | null;
};

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

function authHeader(): HeadersInit {
  const token = tokenStorage.getAccessToken();
  return token
    ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    : { 'Content-Type': 'application/json' };
}

function statusTone(status: string) {
  const s = String(status || '').toLowerCase();
  if (s === 'published') return 'bg-emerald-50 text-emerald-800 ring-emerald-200';
  if (s === 'rejected') return 'bg-rose-50 text-rose-800 ring-rose-200';
  if (s === 'mapping') return 'bg-amber-50 text-amber-900 ring-amber-200';
  if (s === 'ready' || s === 'approved') return 'bg-sky-50 text-sky-900 ring-sky-200';
  return 'bg-slate-100 text-slate-700 ring-slate-200';
}

function formatWhen(iso?: string) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function jobTitle(job: ImportJob) {
  return job.originalFilename || job.apiBaseUrl || job.source || 'Upload';
}

export default function AdminImportsBoard({ kind }: { kind: Kind }) {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'api' ? 'api' : 'files';
  const [tab, setTab] = useState<'files' | 'api'>(initialTab);
  const [jobs, setJobs] = useState<ImportJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ job: ImportJob; rows: ImportRow[] } | null>(null);
  const [columnMap, setColumnMap] = useState<Record<string, string>>({});
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = tokenStorage.getAccessToken();
      const res = await fetch(`${API}/admin/${kind}/imports?tab=${tab}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Failed to load bulk uploads');
      const data = await res.json();
      setJobs(Array.isArray(data.jobs) ? data.jobs : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [kind, tab]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const openJob = async (id: string) => {
    setSelectedId(id);
    setBusy(true);
    try {
      const res = await fetch(`${API}/admin/imports/${id}`, { headers: authHeader() });
      if (!res.ok) throw new Error('Failed to load upload');
      const data = await res.json();
      setDetail(data);
      setColumnMap(data.job?.columnMap || {});
      setSelectedRows(
        (data.rows || [])
          .filter((r: ImportRow) => r.status === 'pending')
          .map((r: ImportRow) => r.id),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to open upload');
    } finally {
      setBusy(false);
    }
  };

  const saveMap = async () => {
    if (!selectedId) return;
    setBusy(true);
    try {
      const res = await fetch(`${API}/admin/imports/${selectedId}/column-map`, {
        method: 'PATCH',
        headers: authHeader(),
        body: JSON.stringify({ columnMap }),
      });
      if (!res.ok) throw new Error('Could not save column map');
      const data = await res.json();
      setDetail(data);
      setColumnMap(data.job?.columnMap || {});
      window.dispatchEvent(new Event('admin:changed'));
      await loadJobs();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const approve = async (allPending = false) => {
    if (!selectedId) return;
    setBusy(true);
    try {
      const res = await fetch(`${API}/admin/imports/${selectedId}/approve`, {
        method: 'POST',
        headers: authHeader(),
        body: JSON.stringify(allPending ? { allPending: true } : { rowIds: selectedRows }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Approve failed');
      setDetail(data);
      window.dispatchEvent(new Event('admin:changed'));
      await loadJobs();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Approve failed');
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    if (!selectedId) return;
    setBusy(true);
    try {
      const res = await fetch(`${API}/admin/imports/${selectedId}/reject`, {
        method: 'POST',
        headers: authHeader(),
        body: JSON.stringify({ reason: rejectReason || 'Bulk upload rejected by admin' }),
      });
      if (!res.ok) throw new Error('Reject failed');
      const data = await res.json();
      setDetail(data);
      setRejectReason('');
      window.dispatchEvent(new Event('admin:changed'));
      await loadJobs();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Reject failed');
    } finally {
      setBusy(false);
    }
  };

  const templateCols = useMemo(
    () => detail?.job.templateColumns || ['name', 'unit_price', 'stock', 'sku'],
    [detail],
  );
  const headers = detail?.job.detectedHeaders || [];

  const pendingJobs = jobs.filter((j) =>
    ['pending', 'mapping', 'ready', 'approved'].includes(String(j.status).toLowerCase()),
  ).length;
  const totalRows = jobs.reduce((n, j) => n + (Number(j.rowCount) || 0), 0);
  const pendingRowCount = detail?.rows.filter((r) => r.status === 'pending').length || 0;
  const publishedRowCount = detail?.rows.filter((r) => r.status === 'published').length || 0;

  const scopeLabel = kind === 'wholesale' ? 'Wholesale' : 'Retail';

  return (
    <div className="min-h-full bg-[#F8FAFC]">
      <div className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-[1400px] px-6 py-6 md:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#94A3B8]">
                {scopeLabel} · Admin
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#0F172A] md:text-[1.75rem]">
                Bulk Uploads
              </h1>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#64748B]">
                Review seller CSV/Excel files and API pulls. Map columns when needed, then publish
                selected rows as draft products.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-center min-w-[88px]">
                <p className="text-lg font-semibold text-[#0F172A]">{pendingJobs}</p>
                <p className="text-[11px] font-medium text-[#64748B]">Awaiting</p>
              </div>
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-center min-w-[88px]">
                <p className="text-lg font-semibold text-[#0F172A]">{jobs.length}</p>
                <p className="text-[11px] font-medium text-[#64748B]">In list</p>
              </div>
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-center min-w-[88px]">
                <p className="text-lg font-semibold text-[#0F172A]">{totalRows}</p>
                <p className="text-[11px] font-medium text-[#64748B]">Rows</p>
              </div>
            </div>
          </div>

          <div className="mt-5 inline-flex rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] p-1">
            <button
              type="button"
              onClick={() => {
                setTab('files');
                setSelectedId(null);
                setDetail(null);
              }}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                tab === 'files'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Spreadsheet files
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('api');
                setSelectedId(null);
                setDetail(null);
              }}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                tab === 'api'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              API connections
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] px-6 py-6 md:px-8">
        {error ? (
          <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </p>
        ) : null}

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Job list */}
          <aside className="lg:col-span-4 xl:col-span-3">
            <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  {tab === 'api' ? 'API pulls' : 'File uploads'}
                </h2>
                <button
                  type="button"
                  onClick={() => loadJobs()}
                  className="text-xs font-semibold text-[#64748B] hover:text-[#0F172A]"
                >
                  Refresh
                </button>
              </div>

              {loading ? (
                <div className="space-y-3 p-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 animate-pulse rounded-xl bg-[#F1F5F9]" />
                  ))}
                </div>
              ) : jobs.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F1F5F9] text-[#94A3B8]">
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.75}
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                      />
                    </svg>
                  </div>
                  <p className="text-sm font-medium text-[#0F172A]">Nothing here yet</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    Seller {tab === 'api' ? 'API connections' : 'spreadsheet uploads'} will appear
                    here for review.
                  </p>
                </div>
              ) : (
                <ul className="max-h-[min(70vh,720px)] divide-y divide-[#F1F5F9] overflow-y-auto">
                  {jobs.map((job) => {
                    const active = selectedId === job.id;
                    return (
                      <li key={job.id}>
                        <button
                          type="button"
                          onClick={() => openJob(job.id)}
                          className={`w-full px-4 py-3.5 text-left transition-colors ${
                            active ? 'bg-sky-50/80' : 'hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="truncate text-sm font-semibold text-[#0F172A]">
                              {jobTitle(job)}
                            </p>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ring-1 ring-inset ${statusTone(job.status)}`}
                            >
                              {job.status}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-xs text-[#64748B]">
                            {job.brandName || 'Unknown brand'} · {job.rowCount} rows
                          </p>
                          <div className="mt-2 flex items-center gap-2">
                            <span className="rounded-md bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#475569]">
                              {job.source === 'api_pull' || job.source === 'api' ? 'API' : String(job.source || 'file').toUpperCase()}
                            </span>
                            {job.createdAt ? (
                              <span className="text-[11px] text-[#94A3B8]">{formatWhen(job.createdAt)}</span>
                            ) : null}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>

          {/* Detail */}
          <section className="lg:col-span-8 xl:col-span-9">
            <div className="min-h-[420px] overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
              {!detail ? (
                <div className="flex h-full min-h-[420px] flex-col items-center justify-center px-6 py-16 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] text-[#94A3B8]">
                    <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.75}
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                      />
                    </svg>
                  </div>
                  <p className="text-base font-semibold text-[#0F172A]">Select an upload to review</p>
                  <p className="mt-1 max-w-sm text-sm leading-relaxed text-[#64748B]">
                    Choose a job from the list. You can remap columns, approve product rows as
                    drafts, or reject the whole upload.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col">
                  <div className="border-b border-[#E2E8F0] bg-gradient-to-b from-white to-[#F8FAFC] px-5 py-4 md:px-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate text-lg font-semibold text-[#0F172A]">
                            {jobTitle(detail.job)}
                          </h2>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ${statusTone(detail.job.status)}`}
                          >
                            {detail.job.status}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#64748B]">
                          {detail.job.brandName || 'Brand'} · {detail.job.source}
                          {detail.job.createdAt ? ` · ${formatWhen(detail.job.createdAt)}` : ''}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2 text-xs text-[#64748B]">
                          <span className="rounded-lg bg-white px-2.5 py-1 ring-1 ring-[#E2E8F0]">
                            {detail.rows.length} rows
                          </span>
                          <span className="rounded-lg bg-white px-2.5 py-1 ring-1 ring-[#E2E8F0]">
                            {pendingRowCount} pending
                          </span>
                          <span className="rounded-lg bg-white px-2.5 py-1 ring-1 ring-[#E2E8F0]">
                            {publishedRowCount} published
                          </span>
                          <span className="rounded-lg bg-white px-2.5 py-1 ring-1 ring-[#E2E8F0]">
                            {selectedRows.length} selected
                          </span>
                        </div>
                        {detail.job.errorSummary ? (
                          <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                            {detail.job.errorSummary}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={saveMap}
                        className="h-10 rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40"
                      >
                        Save column map
                      </button>
                      <button
                        type="button"
                        disabled={busy || !selectedRows.length}
                        onClick={() => approve(false)}
                        className="h-10 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-40"
                      >
                        Approve selected
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => approve(true)}
                        className="h-10 rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-40"
                      >
                        Approve all pending
                      </button>
                    </div>
                  </div>

                  <div className="space-y-5 px-5 py-5 md:px-6">
                    <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-4">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#0F172A]">Column mapping</p>
                          <p className="text-xs text-[#64748B]">
                            Match seller headers to product fields. Required: name, unit_price.
                          </p>
                        </div>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {templateCols.map((col) => (
                          <label key={col} className="block text-xs font-semibold text-[#475569]">
                            <span className="mb-1 flex items-center gap-1.5">
                              {col}
                              {(col === 'name' || col === 'unit_price') && (
                                <span className="rounded bg-rose-100 px-1 py-px text-[9px] font-bold uppercase text-rose-700">
                                  req
                                </span>
                              )}
                            </span>
                            <select
                              value={columnMap[col] || ''}
                              onChange={(e) =>
                                setColumnMap((prev) => ({ ...prev, [col]: e.target.value }))
                              }
                              className="mt-0.5 h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-medium text-[#0F172A] outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10"
                            >
                              <option value="">Not mapped</option>
                              {headers.map((h) => (
                                <option key={h} value={h}>
                                  {h}
                                </option>
                              ))}
                            </select>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-sm font-semibold text-[#0F172A]">Product rows</p>
                        <p className="text-xs text-[#94A3B8]">
                          Approving creates draft products for the seller
                        </p>
                      </div>
                      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0]">
                        <div className="max-h-[420px] overflow-auto">
                          <table className="min-w-full text-left text-sm">
                            <thead className="sticky top-0 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                              <tr>
                                <th className="px-3 py-2.5">
                                  <input
                                    type="checkbox"
                                    className="rounded border-gray-300"
                                    checked={
                                      detail.rows.filter((r) => r.status === 'pending').length > 0 &&
                                      detail.rows
                                        .filter((r) => r.status === 'pending')
                                        .every((r) => selectedRows.includes(r.id))
                                    }
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setSelectedRows(
                                          detail.rows
                                            .filter((r) => r.status === 'pending')
                                            .map((r) => r.id),
                                        );
                                      } else setSelectedRows([]);
                                    }}
                                  />
                                </th>
                                <th className="px-3 py-2.5">#</th>
                                <th className="px-3 py-2.5">Name</th>
                                <th className="px-3 py-2.5">Price</th>
                                <th className="px-3 py-2.5">Stock</th>
                                <th className="px-3 py-2.5">SKU</th>
                                <th className="px-3 py-2.5">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F1F5F9] bg-white">
                              {detail.rows.map((row) => (
                                <tr
                                  key={row.id}
                                  className={
                                    selectedRows.includes(row.id) ? 'bg-emerald-50/40' : 'hover:bg-[#F8FAFC]'
                                  }
                                >
                                  <td className="px-3 py-2.5">
                                    <input
                                      type="checkbox"
                                      className="rounded border-gray-300"
                                      disabled={row.status !== 'pending'}
                                      checked={selectedRows.includes(row.id)}
                                      onChange={() =>
                                        setSelectedRows((prev) =>
                                          prev.includes(row.id)
                                            ? prev.filter((x) => x !== row.id)
                                            : [...prev, row.id],
                                        )
                                      }
                                    />
                                  </td>
                                  <td className="px-3 py-2.5 tabular-nums text-[#94A3B8]">
                                    {row.rowIndex + 1}
                                  </td>
                                  <td className="max-w-[220px] truncate px-3 py-2.5 font-medium text-[#0F172A]">
                                    {String(row.normalized?.name || '—')}
                                  </td>
                                  <td className="px-3 py-2.5 tabular-nums text-[#334155]">
                                    {String(row.normalized?.unit_price ?? '—')}
                                  </td>
                                  <td className="px-3 py-2.5 tabular-nums text-[#334155]">
                                    {String(row.normalized?.stock ?? '—')}
                                  </td>
                                  <td className="px-3 py-2.5 text-[#64748B]">
                                    {String(row.normalized?.sku || '—')}
                                  </td>
                                  <td className="px-3 py-2.5">
                                    <span
                                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ring-1 ring-inset ${statusTone(row.status)}`}
                                    >
                                      {row.status}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-rose-100 bg-rose-50/40 p-4">
                      <p className="mb-2 text-sm font-semibold text-[#0F172A]">Reject this upload</p>
                      <div className="flex flex-wrap items-end gap-2">
                        <input
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Reason shown to the seller"
                          className="h-10 min-w-[200px] flex-1 rounded-xl border border-rose-200 bg-white px-3 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-200"
                        />
                        <button
                          type="button"
                          disabled={busy || detail.job.status === 'rejected'}
                          onClick={reject}
                          className="h-10 rounded-xl border border-rose-200 bg-white px-4 text-sm font-semibold text-rose-800 hover:bg-rose-50 disabled:opacity-40"
                        >
                          Reject job
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

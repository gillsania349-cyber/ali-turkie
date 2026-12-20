'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { tokenStorage } from '@/lib/auth';
import AdminSubMerchantPanel from '@/components/payments/AdminSubMerchantPanel';
import { ConfirmDialog, PageHeader, ReasonDialog, SearchInput, StatusTabs, formatDate } from '@/components/dashboard/DashUi';

type Kind = 'wholesale' | 'retail';
type Status = 'pending' | 'approved' | 'rejected';
type Tab = 'all' | Status | 'reapproved';
type SectionKey = 'pending' | 'approved' | 'reapproved' | 'rejected';

interface Brand {
  id: string;
  brandName: string;
  displayName: string;
  description?: string;
  country: string;
  contactEmail: string;
  companyName?: string;
  taxNumber?: string;
  taxOffice?: string;
  authorizedPerson?: string;
  businessType?: string;
  phone?: string;
  website?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  categoryName?: string;
  status: Status;
  rejectionReason?: string | null;
  wasEverRejected?: boolean;
  lastRejectionReason?: string | null;
  totalProducts?: number;
  createdAt: string;
}

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const PAGE = 12;

const SECTIONS: Array<{ key: SectionKey; title: string; hint: string; accent: string }> = [
  {
    key: 'pending',
    title: 'Waiting for approval',
    hint: 'New applications — check the business details, then approve or reject.',
    accent: 'border-l-amber-400',
  },
  {
    key: 'approved',
    title: 'Approved stores',
    hint: 'Clean approvals — live on the marketplace and able to sell.',
    accent: 'border-l-emerald-500',
  },
  {
    key: 'reapproved',
    title: 'Rejected then approved',
    hint: 'Previously rejected, then approved later — review these sellers carefully.',
    accent: 'border-l-violet-500',
  },
  {
    key: 'rejected',
    title: 'Rejected',
    hint: 'Not live. The applicant can fix their details and apply again.',
    accent: 'border-l-rose-500',
  },
];

const CHIP: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  reapproved: 'bg-violet-50 text-violet-700 ring-violet-200',
};
const LABEL: Record<string, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  reapproved: 'Re-approved',
};

function matchesBrandSearch(b: Brand, q: string) {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return [
    b.displayName,
    b.brandName,
    b.contactEmail,
    b.companyName,
    b.phone,
    b.taxNumber,
    b.authorizedPerson,
    b.country,
    b.businessType,
    b.taxOffice,
    b.website,
    b.rejectionReason,
    b.lastRejectionReason,
  ].some((v) => String(v || '').toLowerCase().includes(needle));
}

function sectionRows(brands: Brand[], key: SectionKey) {
  if (key === 'pending') return brands.filter((b) => b.status === 'pending');
  if (key === 'rejected') return brands.filter((b) => b.status === 'rejected');
  if (key === 'reapproved') return brands.filter((b) => b.status === 'approved' && b.wasEverRejected);
  return brands.filter((b) => b.status === 'approved' && !b.wasEverRejected);
}

const svg = (d: string, cls = 'h-4 w-4') => (
  <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const EYE = 'M2.04 12.32a1 1 0 0 1 0-.64C3.42 7.51 7.36 4.5 12 4.5s8.57 3 9.96 7.18a1 1 0 0 1 0 .64C20.58 16.49 16.64 19.5 12 19.5s-8.57-3-9.96-7.18ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z';
const CHECK = 'M5 13l4 4L19 7';
const CROSS = 'M6 18 18 6M6 6l12 12';

function Logo({ brand, size = 'h-11 w-11' }: { brand: Brand; size?: string }) {
  return (
    <span className={`${size} flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-white text-base font-bold text-[#94A3B8]`}>
      {brand.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={brand.logoUrl} alt="" className="h-full w-full object-contain" />
      ) : (
        (brand.displayName || brand.brandName).charAt(0).toUpperCase()
      )}
    </span>
  );
}

function StatusChip({ status, wasEverRejected }: { status: Status; wasEverRejected?: boolean }) {
  const key = status === 'approved' && wasEverRejected ? 'reapproved' : status;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${CHIP[key] || CHIP.pending}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {LABEL[key] || status}
    </span>
  );
}

export default function AdminBrandsBoard({ kind }: { kind: Kind }) {
  const params = useSearchParams();
  const initial = params.get('status');
  const [tab, setTab] = useState<Tab>(
    initial === 'pending' || initial === 'approved' || initial === 'rejected' || initial === 'reapproved' ? initial : 'all',
  );
  const [search, setSearch] = useState('');
  const [sectionSearch, setSectionSearch] = useState<Record<SectionKey, string>>({
    pending: '',
    approved: '',
    reapproved: '',
    rejected: '',
  });
  const [country, setCountry] = useState('');
  const [page, setPage] = useState(1);
  const [brands, setBrands] = useState<Brand[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [countries, setCountries] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [viewing, setViewing] = useState<Brand | null>(null);
  const [rejecting, setRejecting] = useState<Brand | null>(null);
  const [approving, setApproving] = useState<Brand | null>(null);
  const [version, setVersion] = useState(0);

  // "All" loads everything (grouped into sections below); a status tab pages through that status.
  useEffect(() => {
    let cancelled = false;
    const q = new URLSearchParams({ page: String(tab === 'all' ? 1 : page), limit: String(tab === 'all' ? 100 : PAGE) });
    if (tab !== 'all') q.set('status', tab);
    if (search) q.set('search', search);
    if (country) q.set('country', country);
    fetch(`${API}/${kind}-brands/admin/all?${q}`, { headers: { Authorization: `Bearer ${tokenStorage.getAccessToken() || ''}` } })
      .then(async (r) => {
        if (!r.ok) throw new Error(r.status === 403 ? 'Admin access required.' : `Could not load brands (${r.status}).`);
        return r.json();
      })
      .then((d) => {
        if (cancelled) return;
        setBrands(d.brands || []);
        setTotal(d.total || 0);
        setCounts(d.statusCounts || {});
        setCountries(Array.isArray(d.countries) ? d.countries : []);
        setError('');
      })
      .catch((e) => {
        if (cancelled) return;
        setBrands([]);
        setError(e instanceof Error ? e.message : 'Could not load brands.');
      });
    return () => {
      cancelled = true;
    };
  }, [kind, tab, search, country, page, version]);

  const update = useCallback(
    async (brand: Brand, status: 'approved' | 'rejected', reason?: string) => {
      setBusyId(brand.id);
      setError('');
      setNotice('');
      try {
        const r = await fetch(`${API}/${kind}-brands/admin/${brand.id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenStorage.getAccessToken() || ''}` },
          body: JSON.stringify({ status, rejectionReason: reason }),
        });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || 'Could not update the brand.');
        setNotice(status === 'approved' ? `${brand.displayName} is approved and can start selling.` : `${brand.displayName} was rejected.`);
        setViewing((v) => (v && v.id === brand.id ? { ...v, status, rejectionReason: reason || null } : v));
        setVersion((n) => n + 1);
        window.dispatchEvent(new Event('admin:changed'));
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not update the brand.');
      } finally {
        setBusyId('');
      }
    },
    [kind],
  );

  const all =
    (counts.pending || 0) + (counts.approved || 0) + (counts.reapproved || 0) + (counts.rejected || 0);
  const title = kind === 'wholesale' ? 'Wholesale brands' : 'Retail brands';

  const actions = (b: Brand, compact = false) => (
    <div className="flex items-center justify-end gap-1.5">
      <button
        type="button"
        onClick={() => setViewing(b)}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
      >
        {svg(EYE)}
        {compact ? null : 'View'}
      </button>
      {b.status !== 'approved' ? (
        <button
          type="button"
          disabled={busyId === b.id}
          onClick={() => setApproving(b)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
        >
          {svg(CHECK)}
          Approve
        </button>
      ) : null}
      {b.status !== 'rejected' ? (
        <button
          type="button"
          disabled={busyId === b.id}
          onClick={() => setRejecting(b)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50"
        >
          {svg(CROSS)}
          {b.status === 'approved' ? 'Revoke' : 'Reject'}
        </button>
      ) : null}
    </div>
  );

  const table = (rows: Brand[]) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] text-left text-sm">
        <thead className="bg-[#F8FAFC] text-xs font-bold uppercase tracking-wide text-[#0F172A]">
          <tr>
            <th className="px-5 py-3.5">Brand</th>
            <th className="px-5 py-3.5">Company</th>
            <th className="px-5 py-3.5">Contact</th>
            <th className="px-5 py-3.5">Applied</th>
            <th className="px-5 py-3.5">Status</th>
            <th className="px-5 py-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.id} className="border-t border-[#F1F5F9] align-middle transition-colors hover:bg-[#F8FAFC]">
              <td className="px-5 py-3.5">
                <button type="button" onClick={() => setViewing(b)} className="flex items-center gap-3 text-left">
                  <Logo brand={b} />
                  <span className="min-w-0">
                    <span className="block font-semibold text-[#0F172A] hover:underline">{b.displayName}</span>
                    <span className="block text-xs text-[#94A3B8]">
                      @{b.brandName}
                      {b.status === 'approved' && b.totalProducts != null ? ` · ${b.totalProducts} products` : ''}
                    </span>
                  </span>
                </button>
              </td>
              <td className="px-5 py-3.5">
                <span className="block text-[#0F172A]">{b.companyName || '—'}</span>
                <span className="block text-xs text-[#94A3B8]">{b.taxNumber ? `Tax no. ${b.taxNumber}` : b.country}</span>
              </td>
              <td className="px-5 py-3.5">
                <a href={`mailto:${b.contactEmail}`} className="block max-w-[240px] truncate text-[#0F172A] hover:underline">
                  {b.contactEmail}
                </a>
                <span className="block text-xs text-[#94A3B8]">{b.phone || '—'}</span>
              </td>
              <td className="whitespace-nowrap px-5 py-3.5 text-[#64748B]">{formatDate(b.createdAt)}</td>
              <td className="px-5 py-3.5">
                <StatusChip status={b.status} wasEverRejected={b.wasEverRejected} />
                {b.status === 'rejected' && b.rejectionReason ? (
                  <span className="mt-1 block max-w-[200px] truncate text-xs text-rose-600" title={b.rejectionReason}>
                    “{b.rejectionReason}”
                  </span>
                ) : null}
                {b.status === 'approved' && b.wasEverRejected && b.lastRejectionReason ? (
                  <span className="mt-1 block max-w-[200px] truncate text-xs text-violet-700" title={b.lastRejectionReason}>
                    Was rejected: “{b.lastRejectionReason}”
                  </span>
                ) : null}
              </td>
              <td className="whitespace-nowrap px-5 py-3.5">{actions(b)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const skeleton = (
    <div className="space-y-3 p-5">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="h-11 w-11 animate-pulse rounded-xl bg-[#EEF2F7]" />
          <div className="h-4 flex-1 animate-pulse rounded bg-[#EEF2F7]" />
        </div>
      ))}
    </div>
  );

  const empty = (text: string) => <p className="px-5 py-10 text-center text-sm text-[#64748B]">{text}</p>;
  const totalPages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <div className="p-6 md:p-8">
      <PageHeader title={title} description="Review store applications and manage who can sell on the marketplace." />

      <div className="mb-5 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <StatusTabs
            value={tab}
            onChange={(v) => {
              setTab(v as Tab);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All', count: all },
              { value: 'pending', label: 'Waiting', count: counts.pending || 0 },
              { value: 'approved', label: 'Approved', count: counts.approved || 0 },
              { value: 'reapproved', label: 'Rejected→Approved', count: counts.reapproved || 0 },
              { value: 'rejected', label: 'Rejected', count: counts.rejected || 0 },
            ]}
          />
          {search || country || Object.values(sectionSearch).some(Boolean) ? (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCountry('');
                setSectionSearch({ pending: '', approved: '', reapproved: '', rejected: '' });
                setPage(1);
              }}
              className="text-sm font-semibold text-[#0F172A] underline-offset-2 hover:underline"
            >
              Clear filters
            </button>
          ) : null}
        </div>
        {tab !== 'all' ? (
          <div className="flex flex-col gap-2 rounded-2xl border border-[#E2E8F0] bg-white p-3 sm:flex-row sm:items-center">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search brand, company, email, phone, tax no…"
            />
            <label className="flex h-10 min-w-[11rem] items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm text-[#64748B] focus-within:border-[#3B82F6] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#3B82F6]/15">
              <span className="shrink-0 text-xs font-bold uppercase tracking-wide text-[#0F172A]">Country</span>
              <select
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value);
                  setPage(1);
                }}
                className="w-full bg-transparent font-semibold text-[#0F172A] outline-none"
              >
                <option value="">All countries</option>
                {countries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : (
          <label className="flex h-10 w-full max-w-xs items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#64748B] focus-within:border-[#3B82F6] focus-within:ring-2 focus-within:ring-[#3B82F6]/15">
            <span className="shrink-0 text-xs font-bold uppercase tracking-wide text-[#0F172A]">Country</span>
            <select
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                setPage(1);
              }}
              className="w-full bg-transparent font-semibold text-[#0F172A] outline-none"
            >
              <option value="">All countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {error ? <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      {notice ? <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}

      {tab === 'all' ? (
        <div className="space-y-8">
          {SECTIONS.map((sec) => {
            const baseRows = brands ? sectionRows(brands, sec.key) : [];
            const rows = baseRows.filter((b) => matchesBrandSearch(b, sectionSearch[sec.key]));
            return (
              <section
                key={sec.key}
                className={`overflow-hidden rounded-2xl border border-[#E2E8F0] border-l-4 ${sec.accent} bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]`}
              >
                <header className={`space-y-3 border-b border-[#F1F5F9] px-5 py-5 ${sec.key === 'pending' && baseRows.length ? 'bg-amber-50/50' : sec.key === 'reapproved' ? 'bg-violet-50/40' : ''}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="flex flex-wrap items-center gap-2.5 text-xl font-extrabold tracking-tight text-[#0F172A] sm:text-2xl">
                        {sec.title}
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${CHIP[sec.key]}`}>
                          {brands ? baseRows.length : '…'}
                        </span>
                      </h2>
                      <p className="mt-1 text-sm font-medium text-[#64748B]">{sec.hint}</p>
                    </div>
                    {baseRows.length > 5 ? (
                      <button type="button" onClick={() => setTab(sec.key)} className="text-sm font-bold text-[#0F172A] hover:underline">
                        Show all →
                      </button>
                    ) : null}
                  </div>
                  <SearchInput
                    value={sectionSearch[sec.key]}
                    onChange={(v) => setSectionSearch((prev) => ({ ...prev, [sec.key]: v }))}
                    placeholder={`Search in ${sec.title.toLowerCase()}…`}
                  />
                </header>
                {!brands
                  ? skeleton
                  : rows.length
                    ? table(rows.slice(0, 5))
                    : empty(
                        sectionSearch[sec.key]
                          ? 'No brands match this search.'
                          : sec.key === 'pending'
                            ? 'No applications waiting.'
                            : sec.key === 'reapproved'
                              ? 'No re-approved stores yet.'
                              : 'None yet.',
                      )}
              </section>
            );
          })}
        </div>
      ) : (
        <section
          className={`overflow-hidden rounded-2xl border border-[#E2E8F0] border-l-4 ${
            SECTIONS.find((s) => s.key === tab)?.accent || 'border-l-slate-400'
          } bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]`}
        >
          <header className="border-b border-[#F1F5F9] px-5 py-5">
            <h2 className="text-xl font-extrabold tracking-tight text-[#0F172A] sm:text-2xl">
              {SECTIONS.find((s) => s.key === tab)?.title || LABEL[tab] || tab}
            </h2>
            <p className="mt-1 text-sm font-medium text-[#64748B]">
              {SECTIONS.find((s) => s.key === tab)?.hint || 'Filtered brand applications.'}
            </p>
          </header>
          {!brands
            ? skeleton
            : brands.length
              ? table(brands)
              : empty(search || country ? 'No brands match your filters.' : `No ${LABEL[tab] || tab} brands.`)}
          {brands && totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-[#F1F5F9] px-5 py-3 text-sm text-[#64748B]">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="h-9 rounded-lg border border-[#E2E8F0] px-3 disabled:opacity-40">
                  Previous
                </button>
                <button type="button" disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="h-9 rounded-lg border border-[#E2E8F0] px-3 disabled:opacity-40">
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </section>
      )}

      {/* Detail drawer */}
      {viewing ? (
        <div className="fixed inset-0 z-[70] flex justify-end" role="dialog" aria-modal="true" aria-label={viewing.displayName}>
          <button type="button" className="absolute inset-0 bg-[#0F172A]/40" aria-label="Close" onClick={() => setViewing(null)} />
          <aside className="relative flex h-full w-full max-w-lg flex-col overflow-y-auto bg-white shadow-2xl">
            <div className="relative h-28 shrink-0 bg-[#EEF2F7]">
              {viewing.coverImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={viewing.coverImageUrl} alt="" className="h-full w-full object-cover" />
              ) : null}
              <button type="button" onClick={() => setViewing(null)} className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#0F172A] shadow" aria-label="Close">
                {svg(CROSS)}
              </button>
            </div>
            <div className="relative z-[1] -mt-8 flex items-start gap-3 px-6">
              <Logo brand={viewing} size="h-16 w-16 shadow-sm" />
              <div className="min-w-0 pt-9">
                <h2 className="truncate text-lg font-bold text-[#0F172A]">{viewing.displayName}</h2>
                <p className="text-sm text-[#64748B]">@{viewing.brandName}</p>
              </div>
              <div className="ml-auto shrink-0 pt-10">
                <StatusChip status={viewing.status} wasEverRejected={viewing.wasEverRejected} />
              </div>
            </div>

            <div className="flex-1 space-y-5 px-6 py-6">
              {viewing.status === 'rejected' && viewing.rejectionReason ? (
                <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  <b>Rejected:</b> {viewing.rejectionReason}
                </p>
              ) : null}
              {viewing.status === 'approved' && viewing.wasEverRejected ? (
                <p className="rounded-xl bg-violet-50 px-4 py-3 text-sm text-violet-800">
                  <b>Previously rejected</b>
                  {viewing.lastRejectionReason ? <>: {viewing.lastRejectionReason}</> : null}
                </p>
              ) : null}

              <section className="rounded-xl border border-[#E2E8F0] p-4">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Brand visuals</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="mb-1.5 text-xs text-[#94A3B8]">Logo</p>
                    <div className="flex h-24 items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                      {viewing.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={viewing.logoUrl} alt="" className="h-full w-full object-contain p-2" />
                      ) : (
                        <span className="text-xs font-medium text-[#CBD5E1]">Not uploaded</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="mb-1.5 text-xs text-[#94A3B8]">Banner</p>
                    <div className="flex h-24 items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                      {viewing.coverImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={viewing.coverImageUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-xs font-medium text-[#CBD5E1]">Not uploaded</span>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-[#E2E8F0] p-4">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Business details</p>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  {[
                    ['Company', viewing.companyName],
                    ['Business type', viewing.businessType],
                    ['Tax number', viewing.taxNumber],
                    ['Tax office', viewing.taxOffice],
                    ['Authorized person', viewing.authorizedPerson],
                    ['Category', viewing.categoryName],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-xs text-[#94A3B8]">{k}</dt>
                      <dd className={`break-words ${v ? 'text-[#0F172A]' : 'text-[#CBD5E1]'}`}>{v || 'Not provided'}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className="rounded-xl border border-[#E2E8F0] p-4">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Contact</p>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  <div className="col-span-2">
                    <dt className="text-xs text-[#94A3B8]">Email</dt>
                    <dd>
                      <a href={`mailto:${viewing.contactEmail}`} className="break-all text-[#0F172A] hover:underline">
                        {viewing.contactEmail}
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#94A3B8]">Phone</dt>
                    <dd className="text-[#0F172A]">{viewing.phone || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#94A3B8]">Country</dt>
                    <dd className="text-[#0F172A]">{viewing.country || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#94A3B8]">Applied</dt>
                    <dd className="text-[#0F172A]">{formatDate(viewing.createdAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#94A3B8]">Website</dt>
                    <dd>
                      {viewing.website ? (
                        <a href={viewing.website.startsWith('http') ? viewing.website : `https://${viewing.website}`} target="_blank" rel="noopener noreferrer" className="text-[#2563EB] hover:underline">
                          Open ↗
                        </a>
                      ) : (
                        <span className="text-[#0F172A]">—</span>
                      )}
                    </dd>
                  </div>
                </dl>
              </section>

              {viewing.description ? (
                <section>
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">About the store</p>
                  <p className="text-sm leading-relaxed text-[#334155]">{viewing.description}</p>
                </section>
              ) : null}

              {viewing.status === 'approved' ? <AdminSubMerchantPanel brandScope={kind === 'wholesale' ? 'wholesale_brand' : 'retail_brand'} brandId={viewing.id} /> : null}
            </div>

            <div className="sticky bottom-0 flex gap-2 border-t border-[#E2E8F0] bg-white px-6 py-4">
              {viewing.status !== 'approved' ? (
                <button
                  type="button"
                  disabled={busyId === viewing.id}
                  onClick={() => setApproving(viewing)}
                  className="h-11 flex-1 rounded-xl bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {viewing.status === 'rejected' ? 'Approve anyway' : 'Approve store'}
                </button>
              ) : null}
              {viewing.status !== 'rejected' ? (
                <button
                  type="button"
                  disabled={busyId === viewing.id}
                  onClick={() => setRejecting(viewing)}
                  className="h-11 flex-1 rounded-xl border border-rose-200 text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                >
                  {viewing.status === 'approved' ? 'Revoke approval' : 'Reject'}
                </button>
              ) : null}
            </div>
          </aside>
        </div>
      ) : null}

      <ConfirmDialog
        open={!!approving}
        title={`Approve ${approving?.displayName || 'this store'}?`}
        text="The store goes live and the seller can list and sell products right away."
        confirmLabel="Approve"
        onCancel={() => setApproving(null)}
        onConfirm={() => {
          const b = approving;
          setApproving(null);
          if (b) void update(b, 'approved');
        }}
      />
      <ReasonDialog
        open={!!rejecting}
        title={rejecting?.status === 'approved' ? `Revoke ${rejecting.displayName}?` : `Reject ${rejecting?.displayName || 'this store'}?`}
        confirmLabel={rejecting?.status === 'approved' ? 'Revoke' : 'Reject'}
        hint="The seller sees this reason and can fix their application."
        placeholder="e.g. Tax number doesn't match the company name"
        busy={!!rejecting && busyId === rejecting.id}
        onCancel={() => setRejecting(null)}
        onConfirm={(reason) => {
          const b = rejecting;
          setRejecting(null);
          if (b) void update(b, 'rejected', reason);
        }}
      />
    </div>
  );
}

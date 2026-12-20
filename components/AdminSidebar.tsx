'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { tokenStorage } from '@/lib/auth';
import LanguageSwitcher from '@/components/LanguageSwitcher';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export type AdminNotificationUser = {
  id: string;
  fullName: string | null;
  email: string;
  createdAt: string | null;
};

export type AdminNotificationBrand = {
  id: string;
  scope: 'wholesale' | 'retail';
  displayName: string;
  brandName?: string | null;
  contactEmail?: string | null;
  companyName?: string | null;
  createdAt: string | null;
};

export type AdminNotificationProduct = {
  id: string;
  scope: 'wholesale' | 'retail';
  name: string;
  brandName?: string | null;
  imageUrl?: string | null;
  createdAt: string | null;
};

export type AdminNotificationImport = {
  id: string;
  scope: 'wholesale' | 'retail';
  source: string;
  status: string;
  brandName?: string | null;
  label: string;
  rowCount: number;
  createdAt: string | null;
};

export type AdminCounts = {
  pendingWholesaleBrands: number;
  pendingRetailBrands: number;
  pendingUsers: number;
  pendingOrders: number;
  draftProducts: number;
  pendingDraftProducts?: number;
  pendingImportJobs?: number;
  pendingWholesaleImports?: number;
  pendingRetailImports?: number;
  reportedQuestions?: number;
  openSwapDisputes?: number;
  disputedLessons?: number;
  registeredUsers?: number;
  notifications?: {
    pendingUsers: AdminNotificationUser[];
    pendingBrands: AdminNotificationBrand[];
    newProducts?: AdminNotificationProduct[];
    pendingImports?: AdminNotificationImport[];
  };
};

/** Pending counts for sidebar badges; refreshed when an admin action fires `admin:changed`. */
export function useAdminCounts() {
  const [counts, setCounts] = useState<AdminCounts | null>(null);
  useEffect(() => {
    const load = () => {
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      fetch(`${API}/admin/summary`, { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && setCounts(d))
        .catch(() => {});
    };
    load();
    const interval = window.setInterval(load, 45000);
    window.addEventListener('admin:changed', load);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('admin:changed', load);
    };
  }, []);
  return counts;
}

function formatWhen(value?: string | null) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function initialOf(name?: string | null, email?: string | null) {
  return (name || email || 'A').trim().charAt(0).toUpperCase();
}

const ico = (d: ReactNode) => (
  <svg className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

const ICONS = {
  home: ico(<path d="M3 11.5 12 4l9 7.5M5 10v10h14V10" />),
  box: ico(<><path d="m3.5 8 8.5-4 8.5 4-8.5 4z" /><path d="M3.5 8v8l8.5 4 8.5-4V8M12 12v8" /></>),
  bag: ico(<><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>),
  play: ico(<><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><path d="m10 9 5 3-5 3z" /></>),
  users: ico(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" /></>),
  tag: ico(<><path d="M3 12V4h8l10 10-8 8L3 12Z" /><circle cx="7.5" cy="8.5" r="1.3" /></>),
  wallet: ico(<><rect x="3" y="6" width="18" height="13" rx="2.5" /><path d="M3 10h18M16 15h2" /></>),
  chev: ico(<path d="m6 9 6 6 6-6" />),
};

function Badge({ n }: { n?: number }) {
  if (!n) return null;
  return <span className="ml-auto min-w-5 rounded-full bg-[#F59E0B] px-1.5 py-0.5 text-center text-[10px] font-bold leading-none text-[#0B1220]">{n > 99 ? '99+' : n}</span>;
}

export function AdminIdentity() {
  const { user } = useAuth();
  const counts = useAdminCounts();
  const [open, setOpen] = useState(false);
  const pendingUsers = counts?.pendingUsers || 0;
  const pendingBrands = (counts?.pendingWholesaleBrands || 0) + (counts?.pendingRetailBrands || 0);
  const pendingProducts = counts?.pendingDraftProducts ?? counts?.draftProducts ?? 0;
  const pendingImports = counts?.pendingImportJobs || 0;
  const pending = pendingUsers + pendingBrands + pendingProducts + pendingImports;
  const userNotes = counts?.notifications?.pendingUsers || [];
  const brandNotes = counts?.notifications?.pendingBrands || [];
  const productNotes = counts?.notifications?.newProducts || [];
  const importNotes = counts?.notifications?.pendingImports || [];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-admin-bell]')) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  return (
    <div className="flex items-center gap-3">
      <div className="relative" data-admin-bell>
        <button
          type="button"
          aria-label="Notifications"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#64748B] shadow-sm ring-1 ring-[#E2E8F0] transition-colors hover:text-[#0F172A]"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
          </svg>
          {pending ? <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#F59E0B] ring-2 ring-white" /> : null}
        </button>

        {open ? (
          <div className="absolute right-0 top-[calc(100%+0.55rem)] z-50 w-[22rem] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xl shadow-slate-900/10">
            <div className="flex items-center justify-between border-b border-[#F1F5F9] px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">Notifications</p>
                <p className="text-xs text-[#64748B]">
                  {pending ? `${pending} awaiting review` : 'You are all caught up'}
                </p>
              </div>
              {pending ? (
                <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-bold text-[#92400E]">
                  {pending}
                </span>
              ) : null}
            </div>

            <div className="max-h-[26rem] overflow-y-auto">
              <div className="border-b border-[#F8FAFC] px-4 py-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Users registered
                  </p>
                  <Link
                    href="/admin/users?status=pending"
                    onClick={() => setOpen(false)}
                    className="text-[11px] font-semibold text-[#7A2E4A] hover:underline"
                  >
                    View all{pendingUsers ? ` (${pendingUsers})` : ''}
                  </Link>
                </div>
                {userNotes.length === 0 ? (
                  <p className="rounded-xl bg-[#F8FAFC] px-3 py-2.5 text-xs text-[#64748B]">
                    No pending user registrations.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {userNotes.map((note) => (
                      <li key={note.id}>
                        <Link
                          href="/admin/users?status=pending"
                          onClick={() => setOpen(false)}
                          className="flex items-start gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-[#F8FAFC]"
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-xs font-bold text-[#4338CA]">
                            {initialOf(note.fullName, note.email)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-[#0F172A]">
                              {note.fullName || note.email}
                            </span>
                            <span className="block truncate text-xs text-[#64748B]">{note.email}</span>
                          </span>
                          <span className="shrink-0 text-[10px] font-medium text-[#94A3B8]">
                            {formatWhen(note.createdAt)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border-b border-[#F8FAFC] px-4 py-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Brand requests
                  </p>
                  <Link
                    href="/admin/wholesale/brands?status=pending"
                    onClick={() => setOpen(false)}
                    className="text-[11px] font-semibold text-[#7A2E4A] hover:underline"
                  >
                    View all{pendingBrands ? ` (${pendingBrands})` : ''}
                  </Link>
                </div>
                {brandNotes.length === 0 ? (
                  <p className="rounded-xl bg-[#F8FAFC] px-3 py-2.5 text-xs text-[#64748B]">
                    No new brand applications.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {brandNotes.map((note) => (
                      <li key={`${note.scope}-${note.id}`}>
                        <Link
                          href={
                            note.scope === 'retail'
                              ? '/admin/retail/brands?status=pending'
                              : '/admin/wholesale/brands?status=pending'
                          }
                          onClick={() => setOpen(false)}
                          className="flex items-start gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-[#F8FAFC]"
                        >
                          <span
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                              note.scope === 'retail'
                                ? 'bg-sky-100 text-sky-800'
                                : 'bg-violet-100 text-violet-800'
                            }`}
                          >
                            {note.scope === 'retail' ? 'R' : 'W'}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-[#0F172A]">
                              {note.displayName}
                            </span>
                            <span className="block truncate text-xs text-[#64748B]">
                              {note.companyName || note.contactEmail || note.brandName || 'Brand application'}
                              {' · '}
                              {note.scope === 'retail' ? 'Retail' : 'Wholesale'}
                            </span>
                          </span>
                          <span className="shrink-0 text-[10px] font-medium text-[#94A3B8]">
                            {formatWhen(note.createdAt)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border-b border-[#F8FAFC] px-4 py-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    New products listed
                  </p>
                  <Link
                    href="/admin/wholesale/products?status=draft"
                    onClick={() => setOpen(false)}
                    className="text-[11px] font-semibold text-[#7A2E4A] hover:underline"
                  >
                    View all{pendingProducts ? ` (${pendingProducts})` : ''}
                  </Link>
                </div>
                {productNotes.length === 0 ? (
                  <p className="rounded-xl bg-[#F8FAFC] px-3 py-2.5 text-xs text-[#64748B]">
                    No new products waiting for review.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {productNotes.map((note) => (
                      <li key={`${note.scope}-${note.id}`}>
                        <Link
                          href={
                            note.scope === 'retail'
                              ? '/admin/retail/products?status=draft'
                              : '/admin/wholesale/products?status=draft'
                          }
                          onClick={() => setOpen(false)}
                          className="flex items-start gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-[#F8FAFC]"
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F1F5F9] text-[10px] font-bold text-[#475569]">
                            {note.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={note.imageUrl} alt="" className="h-full w-full object-cover" />
                            ) : (
                              (note.name || 'P').charAt(0).toUpperCase()
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-[#0F172A]">{note.name}</span>
                            <span className="block truncate text-xs text-[#64748B]">
                              {note.brandName || 'Product'}
                              {' · '}
                              {note.scope === 'retail' ? 'Retail' : 'Wholesale'}
                            </span>
                          </span>
                          <span className="shrink-0 text-[10px] font-medium text-[#94A3B8]">
                            {formatWhen(note.createdAt)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="px-4 py-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Bulk uploads
                  </p>
                  <Link
                    href="/admin/wholesale/imports"
                    onClick={() => setOpen(false)}
                    className="text-[11px] font-semibold text-[#7A2E4A] hover:underline"
                  >
                    View all{pendingImports ? ` (${pendingImports})` : ''}
                  </Link>
                </div>
                {importNotes.length === 0 ? (
                  <p className="rounded-xl bg-[#F8FAFC] px-3 py-2.5 text-xs text-[#64748B]">
                    No bulk uploads waiting.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {importNotes.map((note) => (
                      <li key={note.id}>
                        <Link
                          href={
                            note.scope === 'retail'
                              ? `/admin/retail/imports?tab=${note.source === 'api_pull' ? 'api' : 'files'}`
                              : `/admin/wholesale/imports?tab=${note.source === 'api_pull' ? 'api' : 'files'}`
                          }
                          onClick={() => setOpen(false)}
                          className="flex items-start gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-[#F8FAFC]"
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-[10px] font-bold text-sky-800">
                            {note.source === 'api_pull' ? 'API' : 'CSV'}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-[#0F172A]">{note.label}</span>
                            <span className="block truncate text-xs text-[#64748B]">
                              {note.brandName || 'Seller'} · {note.rowCount} rows ·{' '}
                              {note.scope === 'retail' ? 'Retail' : 'Wholesale'}
                            </span>
                          </span>
                          <span className="shrink-0 text-[10px] font-medium text-[#94A3B8]">
                            {formatWhen(note.createdAt)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0F172A] text-sm font-semibold text-white">
        {initialOf(user?.name, user?.email)}
      </div>
    </div>
  );
}

export default function AdminSidebar() {
  const pathname = usePathname() || '';
  const { user } = useAuth();
  const counts = useAdminCounts();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({
    wholesale: pathname.startsWith('/admin/wholesale'),
    retail: pathname.startsWith('/admin/retail'),
    social: pathname.startsWith('/admin/social'),
  });

  const links = [
    { href: '/admin', label: 'Overview', icon: ICONS.home, exact: true },
    { href: '/admin/users', label: 'Users', icon: ICONS.users, badge: counts?.pendingUsers },
    { href: '/admin/categories', label: 'Categories', icon: ICONS.tag },
    { href: '/admin/payouts', label: 'Payouts', icon: ICONS.wallet },
  ];

  const modules = [
    {
      key: 'wholesale',
      label: 'Wholesale',
      icon: ICONS.box,
      badge: counts?.pendingWholesaleBrands,
      items: [
        { label: 'Brands', href: '/admin/wholesale/brands', badge: counts?.pendingWholesaleBrands },
        { label: 'Products', href: '/admin/wholesale/products' },
        { label: 'Bulk Uploads', href: '/admin/wholesale/imports', badge: counts?.pendingWholesaleImports },
        { label: 'Orders', href: '/admin/wholesale/orders' },
        { label: 'Ads', href: '/admin/wholesale/ads' },
        { label: 'RFQs', href: '/admin/rfqs' },
      ],
    },
    {
      key: 'retail',
      label: 'Retail',
      icon: ICONS.bag,
      badge: counts?.pendingRetailBrands,
      items: [
        { label: 'Brands', href: '/admin/retail/brands', badge: counts?.pendingRetailBrands },
        { label: 'Products', href: '/admin/retail/products' },
        { label: 'Bulk Uploads', href: '/admin/retail/imports', badge: counts?.pendingRetailImports },
        { label: 'Orders', href: '/admin/retail/orders' },
        { label: 'Exchanges', href: '/admin/retail/exchanges' },
        { label: 'Ads', href: '/admin/retail/ads' },
      ],
    },
    {
      key: 'social',
      label: 'Social',
      icon: ICONS.play,
      items: [
        { label: 'Posts', href: '/admin/social/posts' },
        { label: 'Reported questions', href: '/admin/social/questions', badge: counts?.reportedQuestions },
        { label: 'Swap disputes', href: '/admin/social/disputes', badge: counts?.openSwapDisputes },
        { label: 'Lesson disputes', href: '/admin/social/lessons', badge: counts?.disputedLessons },
        { label: 'Users', href: '/admin/users' },
      ],
    },
  ];

  const item = (active: boolean) =>
    `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
      active ? 'bg-[#3B82F6] text-white shadow-sm' : 'text-[#94A3B8] hover:bg-white/5 hover:text-white'
    }`;

  const moduleBtn = (sectionActive: boolean, isOpen: boolean) =>
    `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
      sectionActive && !isOpen
        ? 'bg-[#3B82F6] text-white shadow-sm'
        : sectionActive
          ? 'bg-white/10 text-white'
          : 'text-[#94A3B8] hover:bg-white/5 hover:text-white'
    }`;

  const nav = (
    <>
      <Link
        href="/"
        className="flex items-center gap-3 px-5 pb-4 pt-6 transition-opacity hover:opacity-90"
        title="Back to website"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">{ICONS.box}</span>
        <span>
          <span className="block text-[15px] font-semibold leading-tight">Gedikpaşa</span>
          <span className="block text-xs text-[#94A3B8]">Admin panel</span>
        </span>
      </Link>
      <div className="px-5 pb-4">
        <LanguageSwitcher tone="dark" />
      </div>

      <nav className="admin-sidebar-scroll flex-1 overflow-y-auto px-3 py-2">
        <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#475569]">General</p>
        <ul className="space-y-1">
          {links.map((l) => {
            const active = l.exact ? pathname === l.href : pathname.startsWith(l.href);
            return (
              <li key={l.href}>
                <Link href={l.href} className={item(active)}>
                  {l.icon}
                  {l.label}
                  <Badge n={l.badge} />
                </Link>
              </li>
            );
          })}
        </ul>

        <p className="px-3 pb-2 pt-5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#475569]">Marketplaces</p>
        <ul className="space-y-1">
          {modules.map((m) => {
            const active = pathname.startsWith(`/admin/${m.key}`);
            const isOpen = open[m.key];
            return (
              <li key={m.key}>
                <button
                  type="button"
                  onClick={() => setOpen((p) => ({ ...p, [m.key]: !p[m.key] }))}
                  className={moduleBtn(active, isOpen)}
                >
                  {m.icon}
                  {m.label}
                  {!isOpen ? <Badge n={m.badge} /> : null}
                  <span className={`ml-auto transition-transform ${isOpen ? 'rotate-180' : ''} ${!isOpen && m.badge ? 'ml-2' : ''}`}>
                    {ICONS.chev}
                  </span>
                </button>
                {isOpen ? (
                  <ul className="mt-1 space-y-0.5 border-l border-white/10 py-1 pl-3 ml-5">
                    {m.items.map((it) => (
                      <li key={it.href}>
                        <Link
                          href={it.href}
                          className={`flex items-center rounded-lg px-3 py-2 text-sm transition-colors ${
                            pathname.startsWith(it.href)
                              ? 'bg-[#3B82F6]/20 font-medium text-white'
                              : 'text-[#94A3B8] hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          {it.label}
                          <Badge n={'badge' in it ? it.badge : undefined} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex items-center gap-3 border-t border-white/5 px-5 py-4">
        <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#1E293B] text-sm font-semibold">
          {initialOf(user?.name, user?.email)}
          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#0B1220] bg-[#22C55E]" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{user?.name || 'Admin'}</p>
          <p className="truncate text-xs text-[#94A3B8]">{user?.email}</p>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-[#0B1220] px-4 py-3 text-white lg:hidden">
        <button type="button" onClick={() => setMobileOpen(true)} className="rounded-lg p-2 hover:bg-white/10" aria-label="Open menu">
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <Link href="/" className="min-w-0 truncate text-sm font-semibold hover:opacity-90" title="Back to website">
          Gedikpaşa Admin
        </Link>
        <div className="shrink-0 scale-90 [&_button]:bg-white/10 [&_button]:text-white [&_button]:ring-white/20">
          <AdminIdentity />
        </div>
      </div>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" className="absolute inset-0 bg-black/50" aria-label="Close menu" onClick={() => setMobileOpen(false)} />
          <aside
            className="absolute left-0 top-0 flex h-full w-72 flex-col bg-[#0B1220] text-white shadow-2xl"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('a')) setMobileOpen(false);
            }}
          >
            {nav}
          </aside>
        </div>
      ) : null}

      <aside className="fixed left-0 top-0 z-30 hidden h-screen w-64 flex-col overflow-hidden bg-[#0B1220] text-white lg:flex">{nav}</aside>
    </>
  );
}

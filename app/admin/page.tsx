'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { tokenStorage } from '@/lib/auth';
import { formatTry } from '@/components/dashboard/DashUi';

type SummaryUser = {
  id: string;
  fullName: string | null;
  email: string;
  accountType: string;
  accountStatus: string;
  roles: string[];
  createdAt?: string | null;
};

type Summary = {
  registeredUsers: number;
  pendingUsers: number;
  wholesalers: number;
  retailers: number;
  customers: number;
  pendingWholesaleBrands: number;
  pendingRetailBrands: number;
  wholesaleBrands?: number;
  retailBrands?: number;
  approvedWholesaleBrands?: number;
  approvedRetailBrands?: number;
  socialPosts?: number;
  socialLivePosts?: number;
  socialProducts?: number;
  socialSellers?: number;
  recentUsers: SummaryUser[];
  wholesaleProducts?: number;
  retailProducts?: number;
  draftProducts?: number;
  wholesaleOrders?: number;
  retailOrders?: number;
  pendingOrders?: number;
  wholesaleSales?: number;
  retailSales?: number;
};

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const ROLE_CLASS: Record<string, string> = {
  Customer: 'bg-slate-100 text-slate-700',
  Wholesaler: 'bg-violet-100 text-violet-800',
  Retailer: 'bg-sky-100 text-sky-800',
  Admin: 'bg-[#0F172A] text-white',
};

function BarChart({
  bars,
}: {
  bars: Array<{ label: string; value: number; color: string; href?: string }>;
}) {
  const max = Math.max(...bars.map((b) => b.value), 1);
  return (
    <div className="space-y-4">
      {bars.map((bar) => {
        const pct = Math.round((bar.value / max) * 100);
        const inner = (
          <>
            <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
              <span className="font-medium text-[#334155]">{bar.label}</span>
              <span className="tabular-nums font-semibold text-[#0F172A]">{bar.value.toLocaleString()}</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-[#EEF2F7]">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${pct}%`, background: bar.color }}
              />
            </div>
          </>
        );
        return bar.href ? (
          <Link key={bar.label} href={bar.href} className="block rounded-xl hover:opacity-90">
            {inner}
          </Link>
        ) : (
          <div key={bar.label}>{inner}</div>
        );
      })}
    </div>
  );
}

function DonutChart({
  segments,
  centerLabel,
  centerValue,
}: {
  segments: Array<{ label: string; value: number; color: string }>;
  centerLabel: string;
  centerValue: string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = 54;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const arcs = segments.map((seg) => {
    const len = (seg.value / total) * c;
    const arc = { ...seg, len, offset };
    offset += len;
    return arc;
  });

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle cx="70" cy="70" r={r} fill="none" stroke="#E2E8F0" strokeWidth="14" />
          {arcs.map((arc) =>
            arc.value > 0 ? (
              <circle
                key={arc.label}
                cx="70"
                cy="70"
                r={r}
                fill="none"
                stroke={arc.color}
                strokeWidth="14"
                strokeDasharray={`${arc.len} ${c - arc.len}`}
                strokeDashoffset={-arc.offset}
                strokeLinecap="butt"
              />
            ) : null,
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="text-2xl font-bold tabular-nums text-[#0F172A]">{centerValue}</p>
          <p className="text-[11px] font-medium uppercase tracking-wide text-[#94A3B8]">{centerLabel}</p>
        </div>
      </div>
      <ul className="w-full space-y-2 sm:max-w-[200px]">
        {segments.map((seg) => (
          <li
            key={seg.label}
            className="flex items-center justify-between gap-3 rounded-lg bg-white/80 px-2.5 py-1.5 text-sm ring-1 ring-[#E8EEF5]/70"
          >
            <span className="flex items-center gap-2 text-[#475569]">
              <span className="h-2.5 w-2.5 rounded-full shadow-sm" style={{ background: seg.color }} />
              {seg.label}
            </span>
            <span className="tabular-nums font-semibold text-[#0F172A]">{seg.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AdminDashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const token = tokenStorage.getAccessToken();
        const response = await fetch(`${API}/admin/summary`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!response.ok) throw new Error('Failed to load dashboard');
        setSummary(await response.json());
      } catch (err: any) {
        setError(err.message || 'Failed to load dashboard');
      }
    };
    load();
  }, []);

  const s = summary;
  const users = s?.registeredUsers ?? 0;
  const wholesalers = s?.wholesalers ?? 0;
  const retailers = s?.retailers ?? 0;
  const customers = s?.customers ?? 0;
  const admins = Math.max(0, users - wholesalers - retailers - customers);
  const wsBrands = s?.wholesaleBrands ?? 0;
  const rtBrands = s?.retailBrands ?? 0;
  const socialPosts = s?.socialPosts ?? 0;
  const socialProducts = s?.socialProducts ?? 0;
  const socialSellers = s?.socialSellers ?? 0;

  const kpis = useMemo(
    () => [
      {
        label: 'Registered users',
        value: s ? users.toLocaleString() : '—',
        hint: s ? `${s.pendingUsers} pending approval` : 'Loading',
        href: '/admin/users',
        color: 'bg-sky-50 text-sky-700',
        icon: (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
          </svg>
        ),
      },
      {
        label: 'Wholesalers',
        value: s ? wholesalers.toLocaleString() : '—',
        hint: s ? `${s.pendingWholesaleBrands} brands pending` : 'Loading',
        href: '/admin/wholesale/brands',
        color: 'bg-violet-50 text-violet-700',
        icon: (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
          </svg>
        ),
      },
      {
        label: 'Retailers',
        value: s ? retailers.toLocaleString() : '—',
        hint: s ? `${s.pendingRetailBrands} brands pending` : 'Loading',
        href: '/admin/retail/brands',
        color: 'bg-sky-50 text-sky-700',
        icon: (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
          </svg>
        ),
      },
      {
        label: 'Social',
        value: s ? socialPosts.toLocaleString() : '—',
        hint: s
          ? `${socialProducts} listings · ${socialSellers} sellers · ${s.socialLivePosts || 0} live posts`
          : 'Loading',
        href: '/admin/social/posts',
        color: 'bg-rose-50 text-rose-700',
        icon: (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
            <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
            <path d="m10 9 5 3-5 3z" />
          </svg>
        ),
      },
    ],
    [s, users, wholesalers, retailers, socialPosts, socialProducts, socialSellers],
  );

  const marketplace = [
    {
      label: 'Wholesale + retail products',
      value: s ? String((s.wholesaleProducts || 0) + (s.retailProducts || 0)) : '—',
      hint: s ? `${s.wholesaleProducts || 0} wholesale · ${s.retailProducts || 0} retail` : '',
      href: '/admin/wholesale/products',
    },
    {
      label: 'Social listings',
      value: s ? String(socialProducts) : '—',
      hint: s ? `${socialSellers} social sellers · ${socialPosts} posts` : '',
      href: '/admin/social/posts',
    },
    {
      label: 'Orders & sales',
      value: s ? formatTry((s.wholesaleSales || 0) + (s.retailSales || 0)) : '—',
      hint: s
        ? `${(s.wholesaleOrders || 0) + (s.retailOrders || 0)} orders · WS + retail`
        : '',
      href: '/admin/wholesale/orders',
    },
  ];

  return (
    <div className="px-5 pb-12 pt-7 md:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#94A3B8]">
            Overview
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] md:text-[1.75rem]">
            Marketplace control
          </h1>
          <p className="mt-1 max-w-xl text-sm text-[#64748B]">
            Registrations and activity across wholesale, retail, and social — one admin panel for all three channels.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/users"
            className="inline-flex h-10 items-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            Manage users
          </Link>
          <Link
            href="/admin/social/posts"
            className="inline-flex h-10 items-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            Social posts
          </Link>
          <Link
            href="/admin/wholesale/brands?status=pending"
            className="inline-flex h-10 items-center rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-[#1E293B]"
          >
            Review brands
          </Link>
        </div>
      </div>

      {error ? (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <Link
            key={kpi.label}
            href={kpi.href}
            className="rounded-2xl border border-[#E8EEF5] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-[#CBD5E1] hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium text-[#64748B]">{kpi.label}</p>
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${kpi.color}`}>
                {kpi.icon}
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-[#0F172A]">{kpi.value}</p>
            <p className="mt-1 text-xs font-medium text-[#94A3B8]">{kpi.hint}</p>
          </Link>
        ))}
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className="rounded-2xl border border-[#E8EEF5] bg-gradient-to-br from-white to-[#F8FAFC] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] xl:col-span-1">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-[#0F172A]">User mix</h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">Registered accounts by role</p>
          </div>
          <DonutChart
            centerLabel="Users"
            centerValue={s ? String(users) : '—'}
            segments={[
              { label: 'Customers', value: customers, color: '#94A3B8' },
              { label: 'Wholesalers', value: wholesalers, color: '#3B82F6' },
              { label: 'Retailers', value: retailers, color: '#14B8A6' },
              { label: 'Admins', value: admins, color: '#334155' },
            ]}
          />
        </section>

        <section className="rounded-2xl border border-[#E8EEF5] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] xl:col-span-1">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-[#0F172A]">Registrations</h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">Users, sellers, and social activity</p>
          </div>
          <BarChart
            bars={[
              { label: 'All users', value: users, color: '#0F172A', href: '/admin/users' },
              {
                label: 'Wholesalers',
                value: wholesalers,
                color: '#7C3AED',
                href: '/admin/users?role=wholesaler',
              },
              {
                label: 'Retailers',
                value: retailers,
                color: '#0EA5E9',
                href: '/admin/users?role=retailer',
              },
              {
                label: 'Social sellers',
                value: socialSellers,
                color: '#E11D48',
                href: '/admin/social/posts',
              },
            ]}
          />
        </section>

        <section className="rounded-2xl border border-[#E8EEF5] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] xl:col-span-1">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-[#0F172A]">Channels</h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">Wholesale · Retail · Social</p>
          </div>
          <BarChart
            bars={[
              {
                label: 'Wholesale brands',
                value: wsBrands,
                color: '#7C3AED',
                href: '/admin/wholesale/brands',
              },
              {
                label: 'Retail brands',
                value: rtBrands,
                color: '#0EA5E9',
                href: '/admin/retail/brands',
              },
              {
                label: 'Social posts',
                value: socialPosts,
                color: '#E11D48',
                href: '/admin/social/posts',
              },
              {
                label: 'Social listings',
                value: socialProducts,
                color: '#FB7185',
                href: '/admin/social/posts',
              },
            ]}
          />
        </section>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {marketplace.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-2xl border border-[#E8EEF5] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-[#CBD5E1]"
          >
            <p className="text-sm font-medium text-[#64748B]">{card.label}</p>
            <p className="mt-2 text-2xl font-bold text-[#0F172A]">{card.value}</p>
            <p className="mt-1 text-xs text-[#94A3B8]">{card.hint}</p>
          </Link>
        ))}
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#E8EEF5] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">Recent registrations</h2>
            <p className="text-xs text-[#94A3B8]">Latest accounts across the marketplace</p>
          </div>
          <Link
            href="/admin/users"
            className="text-sm font-semibold text-[#3B82F6] hover:text-[#2563EB]"
          >
            View all users →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-[#F1F5F9] text-left text-[11px] font-semibold uppercase tracking-wide text-[#94A3B8]">
                <th className="px-5 py-3">User</th>
                <th className="px-4 py-3">Roles</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right"> </th>
              </tr>
            </thead>
            <tbody>
              {(s?.recentUsers || []).map((user) => {
                const name = user.fullName || 'Unnamed user';
                const roles = (
                  user.roles?.length
                    ? user.roles
                    : user.accountType.split(',').map((part) => part.trim())
                ).filter(Boolean);
                return (
                  <tr key={user.id} className="border-b border-[#F8FAFC] last:border-0">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F1F5F9] text-sm font-semibold text-[#0F172A]">
                          {name.trim().charAt(0).toUpperCase()}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-medium text-[#0F172A]">{name}</span>
                          <span className="block truncate text-xs text-[#94A3B8]">{user.email}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {(roles.length ? roles : ['Customer']).map((role) => (
                          <span
                            key={role}
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${ROLE_CLASS[role] || 'bg-slate-100 text-slate-600'}`}
                          >
                            {role}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          user.accountStatus === 'approved'
                            ? 'bg-emerald-100 text-emerald-700'
                            : user.accountStatus === 'rejected' || user.accountStatus === 'blocked'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {user.accountStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href="/admin/users"
                        className="text-xs font-semibold text-[#64748B] hover:text-[#0F172A]"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {s && (s.recentUsers || []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-sm text-[#64748B]">
                    No registered users yet.
                  </td>
                </tr>
              ) : null}
              {!s ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-sm text-[#64748B]">
                    Loading overview…
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

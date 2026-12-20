'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { tokenStorage } from '@/lib/auth';
import { EmptyState, KpiCard, PageHeader, StatusChip, TableShell, formatDate, formatTry } from '@/components/dashboard/DashUi';
import { isLowStock, useSellerProducts } from '@/components/dashboard/SellerProducts';

type Section = 'wholesale' | 'retail';

type Analytics = {
  kpis: { totalRevenue: number; totalOrders: number; previousRevenue: number; averageOrderValue: number };
  topProducts: Array<{ productId: string; name: string; image: string; revenue: number; packs: number }>;
  recentOrders: Array<{ id: string; orderNumber: string; customerName: string | null; status: string; createdAt: string; brandRevenue: number }>;
  ordersByStatus: Record<string, number>;
};

type Brand = { id?: string; displayName?: string; brandName?: string; status?: string; rejectionReason?: string | null };

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const CFG = {
  wholesale: {
    brand: '/wholesale-brands/my-brand',
    analytics: '/wholesale/orders/brand/analytics?dateRange=last-30-days',
    base: '/wholesale/dashboard',
    register: '/wholesale/brands/register',
    add: '/wholesale/dashboard/products/add',
    unit: 'packs',
  },
  retail: {
    brand: '/retail-brands/my-brand',
    analytics: '/retail/orders/brand/analytics?dateRange=last-30-days',
    base: '/retail/dashboard',
    register: '/retail/brands/register',
    add: '/retail/dashboard/products/new',
    unit: 'items',
  },
};

const icon = (d: string) => (
  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

export default function SellerOverview({ section }: { section: Section }) {
  const router = useRouter();
  const cfg = CFG[section];
  const { products } = useSellerProducts(section);
  const [brand, setBrand] = useState<Brand | null | undefined>(undefined);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);

  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
    fetch(`${API}${cfg.brand}`, { headers })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => setBrand(b && b.id ? b : null))
      .catch(() => setBrand(null));
    fetch(`${API}${cfg.analytics}`, { headers })
      .then((r) => (r.ok ? r.json() : null))
      .then((a) => setAnalytics(a))
      .catch(() => setAnalytics(null));
  }, [cfg]);

  if (brand === null) {
    return (
      <TableShell>
        <EmptyState
          title="You don't have a store yet"
          text={`Open a ${section} store to list products and receive orders. Approval usually takes a business day.`}
          action={
            <Link href={cfg.register} className="inline-flex h-10 items-center rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white">
              Open my store
            </Link>
          }
        />
      </TableShell>
    );
  }

  const live = products?.filter((p) => p.status === 'active').length ?? 0;
  const low = products?.filter(isLowStock) ?? [];
  const pending = analytics?.ordersByStatus?.pending ?? 0;
  const revenue = analytics?.kpis.totalRevenue ?? 0;
  const prev = analytics?.kpis.previousRevenue ?? 0;
  const trend = prev > 0 ? Math.round(((revenue - prev) / prev) * 100) : null;
  const loading = (v: unknown) => (v == null ? <span className="inline-block h-7 w-16 animate-pulse rounded bg-[#EEF2F7] align-middle" /> : null);
  const brandStatus = String(brand?.status || '').toLowerCase();

  return (
    <div>
      <PageHeader
        title={`Welcome back${brand?.displayName ? `, ${brand.displayName}` : ''}`}
        description="Here's how your store is doing in the last 30 days."
        action={
          <div className="flex gap-2">
            <Link href={`${cfg.base}/orders`} className="inline-flex h-10 items-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]">
              View orders
            </Link>
            <Link
              href={cfg.add}
              prefetch={false}
              onClick={(e) => {
                if (section !== 'wholesale') return;
                e.preventDefault();
                router.push(`${cfg.add}?new=${Date.now()}`);
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-black"
            >
              <span className="text-lg leading-none">+</span> Add product
            </Link>
          </div>
        }
      />

      {brand && brandStatus && brandStatus !== 'approved' ? (
        <div
          className={`mb-6 rounded-2xl border px-5 py-4 text-sm ${
            brandStatus === 'rejected' ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          <b>{brandStatus === 'rejected' ? 'Your store application was not approved.' : 'Your store is waiting for approval.'}</b>{' '}
          {brandStatus === 'rejected'
            ? brand.rejectionReason || 'Update your details in Settings and we will review it again.'
            : 'You can prepare products now — they go live once the store is approved.'}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Live products"
          value={products ? live : loading(null)}
          hint={products ? `${products.length} in total` : undefined}
          tone="blue"
          icon={icon('m3.5 8 8.5-4 8.5 4-8.5 4zM3.5 8v8l8.5 4 8.5-4V8M12 12v8')}
        />
        <KpiCard
          label="Orders to accept"
          value={analytics ? pending : loading(null)}
          hint={pending ? <Link href={`${cfg.base}/orders`} className="font-semibold text-amber-600 hover:underline">Review now →</Link> : 'All caught up'}
          tone="amber"
          icon={icon('M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6')}
        />
        <KpiCard
          label="Revenue · 30 days"
          value={analytics ? formatTry(revenue) : loading(null)}
          hint={
            analytics
              ? trend == null
                ? `${analytics.kpis.totalOrders} order${analytics.kpis.totalOrders === 1 ? '' : 's'}`
                : <span className={trend >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}% vs previous 30 days</span>
              : undefined
          }
          tone="green"
          icon={icon('M4 20V10M10 20V4M16 20v-7M22 20H2')}
        />
        <KpiCard
          label="Low stock"
          value={products ? low.length : loading(null)}
          hint={low.length ? <Link href={`${cfg.base}/products`} className="font-semibold text-rose-600 hover:underline">Restock →</Link> : 'Stock looks healthy'}
          tone="rose"
          icon={icon('M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z')}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <TableShell>
          <div className="flex items-center justify-between border-b border-[#F1F5F9] px-5 py-4">
            <h2 className="font-semibold text-[#0F172A]">Recent orders</h2>
            <Link href={`${cfg.base}/orders`} className="text-sm font-semibold text-[#64748B] hover:text-[#0F172A]">
              See all
            </Link>
          </div>
          {!analytics ? (
            <div className="space-y-3 p-5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-[#EEF2F7]" />
              ))}
            </div>
          ) : analytics.recentOrders.length === 0 ? (
            <EmptyState title="No orders yet" text="New orders appear here the moment a buyer checks out." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <tbody>
                  {analytics.recentOrders.map((o) => (
                    <tr key={o.id} className="border-t border-[#F1F5F9] first:border-t-0 hover:bg-[#F8FAFC]">
                      <td className="px-5 py-3">
                        <Link href={`${cfg.base}/orders/${o.id}`} className="font-mono text-[13px] font-semibold text-[#0F172A] hover:underline">
                          #{o.orderNumber}
                        </Link>
                        <p className="text-xs text-[#94A3B8]">{o.customerName || 'Guest'}</p>
                      </td>
                      <td className="px-5 py-3 text-[#64748B]">{formatDate(o.createdAt)}</td>
                      <td className="px-5 py-3 text-right font-semibold text-[#0F172A]">{formatTry(o.brandRevenue)}</td>
                      <td className="px-5 py-3 text-right">
                        <StatusChip status={o.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TableShell>

        <div className="space-y-6">
          <TableShell>
            <div className="border-b border-[#F1F5F9] px-5 py-4">
              <h2 className="font-semibold text-[#0F172A]">Best sellers</h2>
            </div>
            {analytics && analytics.topProducts.length ? (
              <ul>
                {analytics.topProducts.map((p, i) => (
                  <li key={p.productId} className="flex items-center gap-3 border-t border-[#F1F5F9] px-5 py-3 first:border-t-0">
                    <span className="w-4 text-xs font-bold text-[#94A3B8]">{i + 1}</span>
                    <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-[#F1F5F9]">
                      {p.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.image} alt="" className="h-full w-full object-cover" />
                      ) : null}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#0F172A]">{p.name}</p>
                      <p className="text-xs text-[#94A3B8]">
                        {p.packs} {p.packs === 1 ? cfg.unit.slice(0, -1) : cfg.unit}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-[#0F172A]">{formatTry(p.revenue)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-6 text-sm text-[#94A3B8]">{analytics ? 'Sales will rank your products here.' : 'Loading…'}</p>
            )}
          </TableShell>

          {low.length ? (
            <TableShell>
              <div className="border-b border-[#F1F5F9] px-5 py-4">
                <h2 className="font-semibold text-[#0F172A]">Running low</h2>
              </div>
              <ul>
                {low.slice(0, 5).map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 border-t border-[#F1F5F9] px-5 py-3 first:border-t-0">
                    <Link
                      href={section === 'wholesale' ? `/wholesale/dashboard/products/${p.id}/edit` : `/retail/dashboard/products/${p.id}/edit`}
                      className="truncate text-sm font-medium text-[#0F172A] hover:underline"
                    >
                      {p.name}
                    </Link>
                    <span className={`shrink-0 text-xs font-semibold ${p.stock === 0 ? 'text-rose-600' : 'text-amber-600'}`}>
                      {p.stock === 0 ? 'Out of stock' : `${p.stock} left`}
                    </span>
                  </li>
                ))}
              </ul>
            </TableShell>
          ) : null}
        </div>
      </div>
    </div>
  );
}

'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { brandApi, getSellerNotificationSummary, retailBrandApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';
import LanguageSwitcher from '@/components/LanguageSwitcher';

type Section = 'wholesale' | 'retail';
type Brand = { id: string; displayName?: string; brandName?: string; logoUrl?: string | null; status?: string };
type NotifSummary = { notificationsUnread: number; messagesUnread: number; productsAttention: number };

const ico = (d: ReactNode) => (
  <svg
    className="h-[18px] w-[18px] shrink-0"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {d}
  </svg>
);

const ICONS: Record<string, ReactNode> = {
  overview: ico(
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="4.5" rx="1.5" />
      <rect x="13.5" y="11" width="7" height="9.5" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
    </>,
  ),
  products: ico(
    <>
      <path d="m3.5 8 8.5-4 8.5 4-8.5 4z" />
      <path d="M3.5 8v8l8.5 4 8.5-4V8M12 12v8" />
    </>,
  ),
  orders: ico(
    <>
      <path d="M7 3h7l5 5v13H7z" />
      <path d="M14 3v5h5M10 13h6M10 17h6" />
    </>,
  ),
  description: ico(
    <>
      <path d="M7 3h7l5 5v13H7z" />
      <path d="M14 3v5h5M10 12h6M10 15.5h4" />
    </>,
  ),
  exchanges: ico(<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5" />),
  payouts: ico(
    <>
      <rect x="3" y="6" width="18" height="13" rx="2.5" />
      <path d="M3 10h18M16 15h2" />
    </>,
  ),
  analytics: ico(<path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />),
  advertise: ico(
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
      <path d="M12 8.2l1.15 2.35 2.6.38-1.88 1.83.44 2.58L12 14.15l-2.31 1.19.44-2.58-1.88-1.83 2.6-.38z" />
    </>,
  ),
  redeem: ico(
    <>
      <rect x="3.5" y="6" width="17" height="12" rx="2" />
      <path d="M3.5 10h17M9 6v12M15 13.5h2" />
    </>,
  ),
  messages: ico(
    <>
      <path d="M21 12a8.5 8.5 0 0 1-8.5 8.5H7l-4 3V12A8.5 8.5 0 1 1 21 12Z" />
      <path d="M8 11h8M8 14.5h5" />
    </>,
  ),
  notifications: ico(
    <>
      <path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5" />
      <path d="M9.5 17a2.5 2.5 0 0 0 5 0" />
    </>,
  ),
  settings: ico(
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </>,
  ),
  track: ico(
    <>
      <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </>,
  ),
  heart: ico(<path d="M12 20s-7-4.4-9.2-8.6C1.3 8.6 3 5 6.6 5c2 0 3.4 1.1 5.4 3 2-1.9 3.4-3 5.4-3C21 5 22.7 8.6 21.2 11.4 19 15.6 12 20 12 20Z" />),
  help: ico(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.7M12 17h.01" />
    </>,
  ),
  profile: ico(
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>,
  ),
  store: ico(
    <>
      <path d="M4 10h16v10H4z" />
      <path d="M3 10 5 4h14l2 6M9 20v-5h6v5" />
    </>,
  ),
};

const NAV: Record<
  Section,
  Array<{ href: string; label: string; icon: string; exact?: boolean; badgeKey?: keyof NotifSummary }>
> = {
  wholesale: [
    { href: '/wholesale/dashboard', label: 'Overview', icon: 'overview', exact: true },
    { href: '/wholesale/dashboard/products', label: 'Products', icon: 'products', badgeKey: 'productsAttention' },
    { href: '/wholesale/dashboard/orders', label: 'Orders', icon: 'orders' },
    { href: '/wholesale/dashboard/rfqs', label: 'RFQ requests', icon: 'description' },
    { href: '/wholesale/dashboard/notifications', label: 'Notifications', icon: 'notifications', badgeKey: 'notificationsUnread' },
    { href: '/wholesale/dashboard/messages', label: 'Messages', icon: 'messages', badgeKey: 'messagesUnread' },
    { href: '/wholesale/dashboard/analytics', label: 'Analytics', icon: 'analytics' },
    { href: '/wholesale/dashboard/campaigns', label: 'Advertise', icon: 'advertise' },
    { href: '/wholesale/dashboard/redeem-codes', label: 'Redeem codes', icon: 'redeem' },
    { href: '/wholesale/dashboard/payouts', label: 'Payouts', icon: 'payouts' },
    { href: '/wholesale/dashboard/settings', label: 'Settings', icon: 'settings' },
  ],
  retail: [
    { href: '/retail/dashboard', label: 'Overview', icon: 'overview', exact: true },
    { href: '/retail/dashboard/products', label: 'Products', icon: 'products', badgeKey: 'productsAttention' },
    { href: '/retail/dashboard/orders', label: 'Orders', icon: 'orders' },
    { href: '/retail/dashboard/notifications', label: 'Notifications', icon: 'notifications', badgeKey: 'notificationsUnread' },
    { href: '/retail/dashboard/messages', label: 'Messages', icon: 'messages', badgeKey: 'messagesUnread' },
    { href: '/retail/dashboard/questions', label: 'Product questions', icon: 'messages' },
    { href: '/retail/dashboard/exchanges', label: 'Exchanges', icon: 'exchanges' },
    { href: '/retail/dashboard/campaigns', label: 'Advertise', icon: 'advertise' },
    { href: '/retail/dashboard/redeem-codes', label: 'Redeem codes', icon: 'redeem' },
    { href: '/retail/dashboard/payouts', label: 'Payouts', icon: 'payouts' },
    { href: '/retail/dashboard/settings', label: 'Settings', icon: 'settings' },
  ],
};

/** Buyer-side account pages, shown inside the same panel (one place for everything). */
const ACCOUNT_NAV: Record<Section, Array<{ href: string; label: string; icon: string }>> = {
  wholesale: [
    { href: '/wholesale/dashboard/profile', label: 'Saved details', icon: 'profile' },
    { href: '/wholesale/dashboard/applications', label: 'Applications', icon: 'store' },
    { href: '/wholesale/dashboard/my-orders', label: 'My orders', icon: 'orders' },
    { href: '/wholesale/dashboard/track-order', label: 'Track an order', icon: 'track' },
    { href: '/wholesale/dashboard/favorites', label: 'Favorites', icon: 'heart' },
    { href: '/wholesale/dashboard/help', label: 'Help & Support', icon: 'help' },
  ],
  retail: [
    { href: '/retail/dashboard/profile', label: 'Saved details', icon: 'profile' },
    { href: '/retail/dashboard/applications', label: 'Applications', icon: 'store' },
  ],
};

function SellerNavBody({
  section,
  pathname,
  name,
  logoUrl,
  storeHref,
  notifTotal,
  summary,
  showBadges,
}: {
  section: Section;
  pathname: string;
  name: string;
  logoUrl?: string | null;
  storeHref: string;
  notifTotal: number;
  summary: NotifSummary;
  showBadges: boolean;
}) {
  return (
    <>
      <div className="border-b border-[#E2E8F0] px-5 pb-5 pt-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm font-bold text-[#0F172A]">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              name.charAt(0).toUpperCase()
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold leading-tight text-[#0F172A]">{name}</p>
            <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-[#94A3B8]">
              {section} seller
            </p>
          </div>
          {notifTotal > 0 ? (
            <span className="rounded-full bg-[#0F172A] px-2 py-0.5 text-[10px] font-bold text-white">
              {notifTotal > 99 ? '99+' : notifTotal}
            </span>
          ) : null}
        </div>
      </div>

      <nav className="gp-panel-scroll flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">
          Menu
        </p>
        <ul className="space-y-0.5">
          {NAV[section].map((item) => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            const badge = showBadges && item.badgeKey ? summary[item.badgeKey] : 0;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#0F172A] text-white shadow-sm'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                  }`}
                >
                  {ICONS[item.icon]}
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {badge > 0 ? (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                        active ? 'bg-white/20 text-white' : 'bg-[#0F172A] text-white'
                      }`}
                    >
                      {badge > 99 ? '99+' : badge}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>

        <p className="mb-2 mt-6 px-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">
          My account
        </p>
        <ul className="space-y-0.5">
          {ACCOUNT_NAV[section].map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#0F172A] text-white shadow-sm'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                  }`}
                >
                  {ICONS[item.icon]}
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="space-y-1 border-t border-[#E2E8F0] p-3">
        <div className="px-3 pb-2">
          <LanguageSwitcher />
        </div>
        <Link
          href={storeHref}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
        >
          {ICONS.store}
          View my store
        </Link>
        <Link
          href={`/${section}`}
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs text-[#94A3B8] hover:text-[#0F172A]"
        >
          ← Back to marketplace
        </Link>
      </div>
    </>
  );
}

/** Seller dashboard navigation for wholesale and retail (desktop rail + mobile drawer). */
export default function SellerSidebar({ section }: { section: Section }) {
  const pathname = usePathname() || '';
  const { isAuthenticated } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [brand, setBrand] = useState<Brand | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [summary, setSummary] = useState<NotifSummary>({
    notificationsUnread: 0,
    messagesUnread: 0,
    productsAttention: 0,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  const refreshSummary = useCallback(() => {
    const token = tokenStorage.getAccessToken();
    if (!isAuthenticated || !token) return;
    getSellerNotificationSummary(section, token)
      .then((data) => {
        const row = data as Partial<NotifSummary> | null;
        setSummary({
          notificationsUnread: Number(row?.notificationsUnread || 0),
          messagesUnread: Number(row?.messagesUnread || 0),
          productsAttention: Number(row?.productsAttention || 0),
        });
      })
      .catch(() => {});
  }, [isAuthenticated, section]);

  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!isAuthenticated || !token) return;
    const api = section === 'retail' ? retailBrandApi : brandApi;
    api
      .getMyBrand(token)
      .then((b) => {
        const row = b as Brand | null;
        if (row && row.id) setBrand(row);
      })
      .catch(() => {});
  }, [isAuthenticated, section]);

  useEffect(() => {
    refreshSummary();
    const timer = window.setInterval(refreshSummary, 30000);
    const onFocus = () => refreshSummary();
    window.addEventListener('focus', onFocus);
    window.addEventListener('seller:notifications', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('seller:notifications', onFocus);
    };
  }, [refreshSummary]);

  useEffect(() => {
    document.body.classList.add('has-seller-bar');
    return () => document.body.classList.remove('has-seller-bar');
  }, []);

  const fallbackName = section === 'retail' ? 'Retail store' : 'Wholesale store';
  const name = mounted && brand ? brand.displayName || brand.brandName || fallbackName : fallbackName;
  const logoUrl = mounted ? brand?.logoUrl : null;
  const storeHref =
    mounted && brand?.brandName
      ? `/${section}/brands/${encodeURIComponent(brand.brandName)}`
      : `/${section}`;
  const notifTotal = mounted ? summary.notificationsUnread + summary.messagesUnread : 0;

  const navProps = {
    section,
    pathname,
    name,
    logoUrl,
    storeHref,
    notifTotal,
    summary,
    showBadges: mounted,
  };

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-[#E2E8F0] bg-white px-4 text-[#0F172A] lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="rounded-lg p-2 hover:bg-[#F1F5F9]"
          aria-label="Open menu"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <span className="truncate px-3 text-sm font-semibold">{name}</span>
        <Link href={storeHref} className="rounded-lg p-2 hover:bg-[#F1F5F9]" aria-label="View my store">
          {ICONS.store}
        </Link>
      </div>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className="absolute left-0 top-0 flex h-full w-72 flex-col border-r border-[#E2E8F0] bg-white shadow-xl"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('a')) setMobileOpen(false);
            }}
          >
            <SellerNavBody {...navProps} />
          </aside>
        </div>
      ) : null}

      <aside className="fixed left-0 top-0 z-20 hidden h-screen w-64 flex-col border-r border-[#E2E8F0] bg-white lg:flex">
        <SellerNavBody {...navProps} />
      </aside>
    </>
  );
}

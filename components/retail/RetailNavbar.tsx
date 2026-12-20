'use client';

import { FormEvent, useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useSiteChrome } from '@/components/site/site-chrome';
import { useLocale } from '@/contexts/LocaleContext';
import { tokenStorage } from '@/lib/auth';
import { useSelector } from 'react-redux';
import { RootState } from '@/store/store';
import { CAT_NAV } from '@/lib/retail/occasions';
import SwapHoverPanel from '@/components/retail/SwapHoverPanel';
import { loadFavs, subscribeFavs } from '@/lib/retail/favs';
import SizeFinderModal from '@/components/retail/SizeFinderModal';
import RetailCartDrawer from '@/components/retail/RetailCartDrawer';

type NavActive = 'home' | 'explore' | 'categories' | 'swap' | 'favourites' | 'orders' | 'cart' | 'account';

function SideIcon({ name }: { name: 'home' | 'explore' | 'categories' | 'swap' | 'heart' | 'receipt' | 'settings' | 'user' }) {
  const common = {
    className: 'ico',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };

  switch (name) {
    case 'home':
      return (
        <svg {...common}>
          <path d="M4 10.5 12 3.5l8 7V20a1.5 1.5 0 0 1-1.5 1.5H14v-6h-4v6H5.5A1.5 1.5 0 0 1 4 20v-9.5Z" />
        </svg>
      );
    case 'explore':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3 6.3-2.1Z" />
        </svg>
      );
    case 'categories':
      return (
        <svg {...common} className="ico grid">
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" />
        </svg>
      );
    case 'swap':
      return (
        <svg {...common}>
          <path d="M4 8h13l-3.5-3.5" />
          <path d="M20 16H7l3.5 3.5" />
        </svg>
      );
    case 'heart':
      return (
        <svg {...common}>
          <path d="M12 20.4s-7.2-4.4-9-8.8C1.7 8.3 3.9 5.2 7.2 5.2c1.9 0 3.3 1 4.5 2.5 1.2-1.5 2.6-2.5 4.5-2.5 3.3 0 5.5 3.1 4.2 6.4-1.8 4.4-9.2 8.8-9.2 8.8Z" />
        </svg>
      );
    case 'receipt':
      return (
        <svg {...common}>
          <path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z" />
          <path d="M9 8h6M9 11.5h6" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <path d="M12 15.4a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8Z" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.86 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      );
    case 'user':
      return (
        <svg className="ico user" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 12.2A4.1 4.1 0 1 0 12 4a4.1 4.1 0 0 0 0 8.2Zm0 1.8c-4.6 0-8.2 2.4-8.2 5.4V21h16.4v-1.6c0-3-3.6-5.4-8.2-5.4Z" />
        </svg>
      );
    default:
      return null;
  }
}

function TopIcon({ paths, filled }: { paths: string[]; filled?: boolean }) {
  return (
    <svg className={`ico${filled ? ' fill' : ''}`} viewBox="0 0 24 24" aria-hidden="true">
      {paths.map((p) => (
        <path key={p} d={p} />
      ))}
    </svg>
  );
}

function RetailNavbarLegacy({ chrome = 'default' }: { chrome?: 'default' | 'auth' }) {
  const pathname = usePathname() || '';
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [retailBrand, setRetailBrand] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [search, setSearch] = useState('');
  const { locale: lang, setLocale: changeLang } = useLocale();
  const isAuthChrome = chrome === 'auth' || pathname.startsWith('/auth/');
  const retailLoginHref = '/auth/login?redirect=%2Fretail';

  // Settings popup (gear in the sidebar) — matches the mock's settings menu
  const [setOpen, setSetOpen] = useState(false);
  const [setPos, setSetPos] = useState<{ left: number; bottom: number }>({ left: 82, bottom: 12 });
  const [hasFit, setHasFit] = useState(false);
  const [sizeOpen, setSizeOpen] = useState(false);
  const setMenuRef = useRef<HTMLDivElement>(null);
  const openSettings = (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    setSetPos({ left: r.right + 10, bottom: Math.max(12, window.innerHeight - r.bottom) });
    try {
      setHasFit(!!localStorage.getItem('gp_fit'));
    } catch {
      setHasFit(false);
    }
    setSetOpen((v) => !v);
  };
  useEffect(() => {
    if (!setOpen) return;
    const onDoc = (ev: MouseEvent) => {
      if (setMenuRef.current && !setMenuRef.current.contains(ev.target as Node)) setSetOpen(false);
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setSetOpen(false);
    };
    document.addEventListener('click', onDoc);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDoc);
      window.removeEventListener('keydown', onKey);
    };
  }, [setOpen]);

  const [favCount, setFavCount] = useState(0);
  useEffect(() => {
    const sync = () => setFavCount(loadFavs().length);
    sync();
    return subscribeFavs(sync);
  }, []);

  // Swap flyout: opens on hover/focus of the Swap icon, stays open while the panel is hovered
  const [swapOpen, setSwapOpen] = useState(false);
  const swapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showSwap = useCallback(() => {
    if (swapTimer.current) clearTimeout(swapTimer.current);
    setSwapOpen(true);
  }, []);
  const hideSwap = useCallback(() => {
    if (swapTimer.current) clearTimeout(swapTimer.current);
    swapTimer.current = setTimeout(() => setSwapOpen(false), 280);
  }, []);
  const closeSwapNow = useCallback(() => {
    if (swapTimer.current) clearTimeout(swapTimer.current);
    setSwapOpen(false);
  }, []);
  useEffect(() => () => {
    if (swapTimer.current) clearTimeout(swapTimer.current);
  }, []);

  const [cartOpen, setCartOpen] = useState(false);
  const closeCart = useCallback(() => setCartOpen(false), []);

  const cartItemCount = useSelector((state: RootState) => {
    const isGuest = !tokenStorage.getAccessToken();
    return isGuest
      ? state.retailCart.guestItems.reduce((sum, item) => sum + item.quantity, 0)
      : state.retailCart.items.reduce((sum, item) => sum + item.quantity, 0);
  });

  useEffect(() => {
    const fetchRetailBrand = async () => {
      if (!isAuthenticated || !user) {
        setRetailBrand(null);
        return;
      }
      try {
        setIsAdmin(user.isAdmin || false);
        const token = tokenStorage.getAccessToken();
        if (!token) return;
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/retail-brands/my-brand`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (response.ok) {
          const brand = await response.json();
          setRetailBrand(brand?.id ? brand : null);
        }
      } catch {
        setRetailBrand(null);
      }
    };
    fetchRetailBrand();
  }, [isAuthenticated, user]);

  const active: NavActive =
    pathname.startsWith('/retail/categories')
      ? 'categories'
      : pathname.startsWith('/retail/favourites')
        ? 'favourites'
        : pathname.startsWith('/retail/products')
        ? 'explore'
        : pathname.startsWith('/retail/cart')
          ? 'cart'
          : pathname.startsWith('/retail/orders')
            ? 'orders'
            : pathname.startsWith('/retail/swap') || pathname.startsWith('/retail/dashboard/exchanges')
              ? 'swap'
              : pathname === '/retail' || pathname === '/retail/'
                ? 'home'
                : 'home';

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    router.push(q ? `/retail/products?search=${encodeURIComponent(q)}` : '/retail/products');
  };

  const accountMenu = showUserDropdown ? (
    <div className="fixed right-4 top-28 z-[280] w-64 bg-[var(--surf)] rounded-xl shadow-[var(--sh2)] border border-[var(--line)] lg:right-8">
      <div className="p-4 border-b border-[var(--line)]">
        <p className="text-sm font-semibold text-[var(--ink)]">
          {(user as any)?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'}
        </p>
        <p className="text-xs text-[var(--muted)] mt-1">{user?.email}</p>
      </div>
      <div className="py-2">
        {isAdmin && (
          <Link
            href="/admin"
            className="block px-4 py-2 text-sm text-[var(--berry)] font-medium hover:bg-[var(--berry-pale)]"
            onClick={() => setShowUserDropdown(false)}
          >
            Admin Panel
          </Link>
        )}
        <Link
          href="/retail/orders"
          className="block px-4 py-2 text-sm text-[var(--ink2)] hover:bg-[var(--surf2)]"
          onClick={() => setShowUserDropdown(false)}
        >
          My Orders
        </Link>
        <Link
          href={retailBrand?.status === 'approved' ? '/retail/dashboard' : '/retail/brands/register'}
          className="block px-4 py-2 text-sm text-[var(--ink2)] hover:bg-[var(--surf2)]"
          onClick={() => setShowUserDropdown(false)}
        >
          {retailBrand?.status === 'approved' ? 'Manage Brand' : 'Sell on Gedikpascha'}
        </Link>
        <button
          onClick={() => {
            logout();
            setShowUserDropdown(false);
          }}
          className="w-full text-left px-4 py-2 text-sm text-[var(--berry-dk)] hover:bg-[var(--berry-pale)]"
        >
          Logout
        </button>
      </div>
    </div>
  ) : null;

  return (
    <>
      {!isAuthChrome ? (
        <>
          <div className="gp-sidebar-hotzone" aria-hidden="true" />
          <nav className="gp-sidebar" aria-label="Main">
            <Link href="/retail" className="gp-logo-mark" aria-label="Gedikpascha home">
              G
            </Link>
            <Link href="/retail" className={`gp-s-item ${active === 'home' ? 'active' : ''}`}>
              <SideIcon name="home" />
              <span className="lbl">Home</span>
            </Link>
            <Link href="/retail/products" className={`gp-s-item ${active === 'explore' ? 'active' : ''}`}>
              <SideIcon name="explore" />
              <span className="lbl">Explore</span>
            </Link>
            <Link href="/retail/categories" className={`gp-s-item ${active === 'categories' ? 'active' : ''}`}>
              <SideIcon name="categories" />
              <span className="lbl">Categories</span>
            </Link>
            <Link
              href="/retail/swap"
              className={`gp-s-item ${active === 'swap' ? 'active' : ''}`}
              onMouseEnter={showSwap}
              onMouseLeave={hideSwap}
              onFocus={showSwap}
              onBlur={hideSwap}
              aria-expanded={swapOpen}
            >
              <SideIcon name="swap" />
              <span className="lbl">Swap</span>
            </Link>
            <Link href="/retail/favourites" className={`gp-s-item ${active === 'favourites' ? 'active' : ''}`}>
              <SideIcon name="heart" />
              <span className="lbl">Favourites</span>
            </Link>
            <Link href="/retail/orders" className={`gp-s-item ${active === 'orders' ? 'active' : ''}`}>
              <SideIcon name="receipt" />
              <span className="lbl">My Orders</span>
            </Link>

            <div className="gp-sb-bot">
              <div className="gp-sb-div" />
              <button
                type="button"
                className={`gp-s-item${setOpen ? ' on' : ''}`}
                onClick={openSettings}
                aria-haspopup="menu"
                aria-expanded={setOpen}
              >
                <SideIcon name="settings" />
                <span className="lbl">Settings</span>
              </button>
              {isAuthenticated ? (
                <button type="button" className="gp-s-avatar" onClick={() => setShowUserDropdown((v) => !v)}>
                  <SideIcon name="user" />
                  <span className="lbl">Account</span>
                </button>
              ) : (
                <Link href={retailLoginHref} className="gp-s-avatar">
                  <SideIcon name="user" />
                  <span className="lbl">Sign in</span>
                </Link>
              )}
            </div>
          </nav>

          <SwapHoverPanel
            open={swapOpen}
            href="/retail/swap"
            onMouseEnter={showSwap}
            onMouseLeave={hideSwap}
            onClose={closeSwapNow}
          />

          {setOpen ? (
            <div
              ref={setMenuRef}
              className="gp-set-menu"
              role="menu"
              aria-label="Settings"
              style={{ left: setPos.left, bottom: setPos.bottom }}
            >
              <div className="sm-hd">Settings</div>
              <div className="set-row">
                <span>Language</span>
                <div className="gp-lang-sw" role="group" aria-label="Language">
                  <button type="button" className={lang === 'tr' ? 'on' : undefined} onClick={() => changeLang('tr')}>
                    TR
                  </button>
                  <button type="button" className={lang === 'en' ? 'on' : undefined} onClick={() => changeLang('en')}>
                    EN
                  </button>
                </div>
              </div>
              <div className="sm-sep" />
              <button
                type="button"
                className="sm-it"
                role="menuitem"
                onClick={() => {
                  setSetOpen(false);
                  setSizeOpen(true);
                }}
              >
                <svg className="ico" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 17 17 3l4 4L7 21z" />
                  <path d="m7 13 2 2M10 10l2 2M13 7l2 2" />
                </svg>
                <span>{hasFit ? 'My shoe size' : 'Find my size'}</span>
              </button>
              <div className="sm-sep" />
              <Link href="/retail/orders" className="sm-it" role="menuitem" onClick={() => setSetOpen(false)}>
                <svg className="ico" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 7 12 3l9 4v10l-9 4-9-4z" />
                  <path d="m3 7 9 4 9-4M12 11v10" />
                </svg>
                <span>My Orders</span>
              </Link>
              <Link href="/retail/favourites" className="sm-it" role="menuitem" onClick={() => setSetOpen(false)}>
                <svg className="ico" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.8 3.9 4.5 7.3 4.5c2 0 3.5 1.1 4.7 2.7 1.2-1.6 2.7-2.7 4.7-2.7 3.4 0 5.7 3.3 4.5 6.7-1.7 4.7-9.2 9.3-9.2 9.3z" />
                </svg>
                <span>Favourites</span>
              </Link>
            </div>
          ) : null}
          <SizeFinderModal open={sizeOpen} onClose={() => setSizeOpen(false)} />

          <div className="gp-ann">
            <span>
              🚚 <b>Free shipping</b> on orders over ₺500
            </span>
            <span className="gp-ann-sep">·</span>
            <span>
              New here? Code <b>HOSGELDIN100</b> takes ₺100 off your first order over ₺1.000
            </span>
            <span className="gp-ann-sep">·</span>
            <span>14-day free returns</span>
          </div>
        </>
      ) : null}

      {accountMenu}

      <header className="gp-topbar">
        <Link href="/retail" className="gp-logo">
          Gedikpascha <span>RETAIL</span>
        </Link>

        <form className="gp-sw" role="search" onSubmit={onSearch}>
          <span className="gp-si-ico">
            <TopIcon paths={['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z', 'm20 20-3.5-3.5']} />
          </span>
          <input
            className="gp-si"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shoes, brands, beauty and clothing…"
            aria-label="Search"
          />
        </form>

        <div className="gp-nav-acts">
          <Link href="/retail/brands/register" className="gp-sell-link">
            Sell on Gedikpascha
          </Link>
          <Link href="/retail/favourites" className="gp-ab" aria-label="Favourites">
            <TopIcon
              filled
              paths={[
                'M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.8 3.9 4.5 7.3 4.5c2 0 3.5 1.1 4.7 2.7 1.2-1.6 2.7-2.7 4.7-2.7 3.4 0 5.7 3.3 4.5 6.7-1.7 4.7-9.2 9.3-9.2 9.3z',
              ]}
            />
            <span className="gp-ab-lbl">Favourites</span>
            {favCount > 0 && <span className="gp-abadge">{favCount > 99 ? '99+' : favCount}</span>}
          </Link>
          <button type="button" className="gp-ab" aria-label="Cart" onClick={() => setCartOpen(true)}>
            <TopIcon paths={['M3 4h2.2l2.3 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.2L20.5 8H6.1', 'M9.5 20a1.3 1.3 0 1 0 0.01 0', 'M17 20a1.3 1.3 0 1 0 0.01 0']} />
            <span className="gp-ab-lbl">Cart</span>
            {cartItemCount > 0 && <span className="gp-abadge">{cartItemCount > 99 ? '99+' : cartItemCount}</span>}
          </button>
          <div className="gp-lang-sw" role="group" aria-label="Language">
            <button type="button" className={lang === 'tr' ? 'on' : undefined} onClick={() => changeLang('tr')}>
              TR
            </button>
            <button type="button" className={lang === 'en' ? 'on' : undefined} onClick={() => changeLang('en')}>
              EN
            </button>
          </div>
          {isAuthenticated ? (
            <button
              type="button"
              className="gp-nav-user"
              onClick={() => setShowUserDropdown((v) => !v)}
              aria-label="Account"
            >
              <TopIcon paths={['M12 12a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4Z', 'M4.5 20.2c1.7-3.4 4.4-5.1 7.5-5.1s5.8 1.7 7.5 5.1']} />
            </button>
          ) : isAuthChrome ? (
            <Link href={retailLoginHref} className="gp-signin-chip" aria-current="page">
              Sign In
            </Link>
          ) : (
            <Link href={retailLoginHref} className="gp-nav-user" aria-label="Sign in">
              <TopIcon paths={['M12 12a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4Z', 'M4.5 20.2c1.7-3.4 4.4-5.1 7.5-5.1s5.8 1.7 7.5 5.1']} />
            </Link>
          )}
        </div>
      </header>

      {!isAuthChrome ? (
        <>
          <nav className="gp-cat-nav" aria-label="Categories">
            {CAT_NAV.map((item) => (
              <Link key={item.href + item.label} href={item.href} className={item.highlight ? 'hl' : undefined}>
                {item.label}
              </Link>
            ))}
          </nav>

          <nav className="gp-tabbar" aria-label="Main">
            <Link href="/retail" className={`gp-tb-item ${active === 'home' ? 'active' : ''}`}>
              <TopIcon paths={['M3 10.5 12 3l9 7.5', 'M5 9.5V21h14V9.5']} />
              <span>Home</span>
            </Link>
            <Link href="/retail/products" className={`gp-tb-item ${active === 'explore' ? 'active' : ''}`}>
              <TopIcon paths={['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'm15.5 8.5-2 5-5 2 2-5z']} />
              <span>Explore</span>
            </Link>
            <Link href="/retail/categories" className={`gp-tb-item ${active === 'categories' ? 'active' : ''}`}>
              <TopIcon paths={['M3.5 3.5h7v7h-7z', 'M13.5 3.5h7v7h-7z', 'M3.5 13.5h7v7h-7z', 'M13.5 13.5h7v7h-7z']} />
              <span>Categories</span>
            </Link>
            <button
              type="button"
              className={`gp-tb-item ${active === 'cart' || cartOpen ? 'active' : ''}`}
              onClick={() => setCartOpen(true)}
            >
              <TopIcon paths={['M3 4h2.2l2.3 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.2L20.5 8H6.1']} />
              <span>Cart</span>
              {cartItemCount > 0 && <span className="gp-abadge">{cartItemCount > 99 ? '99+' : cartItemCount}</span>}
            </button>
            {isAuthenticated ? (
              <button type="button" className="gp-tb-item" onClick={() => setShowUserDropdown((v) => !v)}>
                <TopIcon paths={['M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z', 'M4 21c1.3-4 4.4-6 8-6s6.7 2 8 6']} />
                <span>Account</span>
              </button>
            ) : (
              <Link href={retailLoginHref} className="gp-tb-item">
                <TopIcon paths={['M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z', 'M4 21c1.3-4 4.4-6 8-6s6.7 2 8 6']} />
                <span>Account</span>
              </Link>
            )}
          </nav>

          <RetailCartDrawer open={cartOpen} onClose={closeCart} />
        </>
      ) : null}
    </>
  );
}

/** Hidden while the shared storefront header (SiteHeaderShell) is shown. */
export default function RetailNavbar(props: { chrome?: 'default' | 'auth' }) {
  const siteChrome = useSiteChrome();
  if (siteChrome) return null;
  return <RetailNavbarLegacy {...props} />;
}

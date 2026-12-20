'use client';
import { useInPanel } from '@/components/dashboard/panel-embed-context';
import { useSiteChrome } from '@/components/site/site-chrome';

import Link from 'next/link';
import { Suspense, useState, useEffect, useRef } from 'react';
import WholesaleNavCategories from '@/components/wholesale/WholesaleNavCategories';
import { useRouter, usePathname } from 'next/navigation';
import { useSelector } from 'react-redux';
import { useAuth } from '@/contexts/AuthContext';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import AuthRequiredModal from '@/components/ui/AuthRequiredModal';
import SearchBar from '@/components/SearchBar';
import { brandApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';
import { selectCartTotalItems } from '@/store/slices/cartSlice';
import { fetchFavouritesCount, selectFavouritesCount } from '@/store/slices/favouritesSlice';
import { fetchCategories, selectCategoriesFor, shouldFetchCategoriesFor } from '@/store/slices/categoriesSlice';
import SectionSwitcher from '@/components/SectionSwitcher';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import WholesaleCategoryMenu from '@/components/wholesale/WholesaleCategoryMenu';
import WsIcon from '@/components/wholesale/WsIcon';
import { useLocale } from '@/contexts/LocaleContext';

/**
 * Hidden when the page is shown inside the seller panel (it has its own sidebar),
 * and while the shared storefront header (SiteHeaderShell) is shown.
 */
export default function Navbar() {
  const inPanel = useInPanel();
  const siteChrome = useSiteChrome();
  return inPanel || siteChrome ? null : <NavbarContent />;
}

function NavbarContent() {
  const router = useRouter();
  const pathname = usePathname();
  const isWholesale = pathname?.startsWith('/wholesale') ?? false;
  const dispatch = useAppDispatch();
  const { user, isAuthenticated, logout, isLoading: authLoading } = useAuth();
  const { t, locale } = useLocale();
  const cartItemCount = useSelector(selectCartTotalItems);
  const favouritesCount = useAppSelector(selectFavouritesCount);
  const tr = (en: string, trText: string) => (locale === 'tr' ? trText : en);
  const navLinks = [
    { href: '/wholesale/products', label: t('nav.allProducts') },
    { href: '/wholesale/brands', label: t('nav.brands') },
    { href: '/wholesale/popular', label: t('nav.popular') },
    { href: '/wholesale/new-arrivals', label: t('nav.new'), badge: t('nav.newBadge') },
    { href: '/wholesale/sale', label: t('nav.sale'), sale: true },
    { href: '/wholesale/rfq', label: tr('Request a quote', 'Teklif iste') },
  ];
  // Desktop strip: categories sit on the left, these short links on the right.
  // (All products lives under "All categories"; Request a quote is the RFQ button in the header.)
  const quickLinks = [
    { href: '/wholesale/new-arrivals', label: t('nav.new'), badge: t('nav.newBadge') },
    { href: '/wholesale/popular', label: tr('Best sellers', 'Çok satanlar') },
    { href: '/wholesale/brands', label: t('nav.brands') },
    { href: '/wholesale/sale', label: t('nav.sale'), sale: true },
  ];
  const isActiveLink = (href: string) => pathname === href || Boolean(pathname?.startsWith(`${href}/`));
  const categories = useAppSelector(selectCategoriesFor('wholesale'));
  const shouldFetch = useAppSelector(shouldFetchCategoriesFor('wholesale'));
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarClosing, setIsSidebarClosing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [hasApprovedBrand, setHasApprovedBrand] = useState(false);
  const [hasWholesaleBrand, setHasWholesaleBrand] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [hoveredCategoryId, setHoveredCategoryId] = useState<string | null>(null);
  const categoryCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openCategories = () => {
    if (categoryCloseTimer.current) {
      clearTimeout(categoryCloseTimer.current);
      categoryCloseTimer.current = null;
    }
    setIsCategoriesOpen(true);
    setHoveredCategoryId((current) => current || categories[0]?.id || null);
  };

  const scheduleCloseCategories = () => {
    if (categoryCloseTimer.current) clearTimeout(categoryCloseTimer.current);
    setIsCategoriesOpen(false);
  };

  // The categories menu opens on click; it closes on an outside click, Escape or a page change.
  const categoriesRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isCategoriesOpen) return;
    const onDown = (e: MouseEvent) => {
      if (categoriesRef.current && !categoriesRef.current.contains(e.target as Node)) scheduleCloseCategories();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') scheduleCloseCategories();
    };
    // Scrolling the page closes it, so it never stays stuck over the content on small screens.
    const openedAt = window.scrollY;
    const onScroll = () => {
      if (Math.abs(window.scrollY - openedAt) > 8) scheduleCloseCategories();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCategoriesOpen]);
  useEffect(() => {
    setIsCategoriesOpen(false);
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (categoryCloseTimer.current) clearTimeout(categoryCloseTimer.current);
    };
  }, []);

  // The favourites badge needs the count on every wholesale page, not only on /favorites.
  useEffect(() => {
    if (isWholesale && isAuthenticated && !authLoading) {
      dispatch(fetchFavouritesCount());
    }
  }, [dispatch, isWholesale, isAuthenticated, authLoading]);

  // Fetch categories on mount
  useEffect(() => {
    if (shouldFetch) {
      dispatch(fetchCategories('wholesale'));
    }
  }, [dispatch, shouldFetch]);

  const handleLogout = () => {
    logout();
    setIsProfileDropdownOpen(false);
    router.push('/');
  };

  const handleSellClick = (e: React.MouseEvent) => {
    if (!isAuthenticated) {
      e.preventDefault();
      setShowAuthModal(true);
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.profile-dropdown-container')) {
        setIsProfileDropdownOpen(false);
      }
    };

    if (isProfileDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isProfileDropdownOpen]);

  const handleCloseSidebar = () => {
    setIsSidebarClosing(true);
    setTimeout(() => {
      setIsMobileMenuOpen(false);
      setIsSidebarClosing(false);
      setSelectedCategory(null);
      setSelectedSubcategory(null);
    }, 300);
  };

  // Check if user has an approved brand
  useEffect(() => {
    // Don't check until auth is fully loaded
    if (authLoading) {
      return;
    }

    const checkApprovedBrand = async () => {
      if (!isAuthenticated || !user) {
        setHasApprovedBrand(false);
        setHasWholesaleBrand(false);
        return;
      }

      try {
        const token = tokenStorage.getAccessToken();
        if (!token) {
          setHasApprovedBrand(false);
          setHasWholesaleBrand(false);
          return;
        }

        // API call - token is automatically added by axios interceptor
        const brand = await brandApi.getMyBrand(token) as { status?: string; message?: string } | null;

        // Check if brand exists and has approved status
        if (brand && typeof brand === 'object' && brand !== null) {
          // Handle case where API returns { message: '...' } for no brand
          if (brand.message && !brand.status) {
            setHasApprovedBrand(false);
            setHasWholesaleBrand(false);
            return;
          }

          // Any status at all means a registration already exists.
          const brandStatus = brand.status;
          setHasWholesaleBrand(Boolean(brandStatus));
          setHasApprovedBrand(
            Boolean(brandStatus) &&
              String(brandStatus).toLowerCase().trim() === 'approved',
          );
        } else {
          setHasApprovedBrand(false);
          setHasWholesaleBrand(false);
        }
      } catch {
        // No brand, or the lookup failed — offer registration rather than
        // hiding it on the strength of a network error.
        setHasApprovedBrand(false);
        setHasWholesaleBrand(false);
      }
    };

    checkApprovedBrand();

    // Also listen for auth changes to re-check
    const handleAuthChange = () => {
      if (!authLoading) {
        checkApprovedBrand();
      }
    };

    window.addEventListener('authChange', handleAuthChange);

    return () => {
      window.removeEventListener('authChange', handleAuthChange);
    };
  }, [isAuthenticated, user, authLoading]);

  return (
    <>
      {/* Top Utility Bar — also hosts the marketplace switcher, so the header
          does not stack two near-identical strips. */}
      <div
        className={
          isWholesale
            ? 'bg-[linear-gradient(90deg,#111114_0%,#26262C_100%)] text-white'
            : 'bg-[#FAFAFA] border-b border-gray-100'
        }
      >
        <div className="px-3 sm:px-4 lg:pl-[112px] lg:pr-10">
          <div className="flex items-center justify-between gap-4 h-11 text-sm">
            <div className="min-w-0 overflow-x-auto">
              <SectionSwitcher inline tone={isWholesale ? 'purple' : 'light'} />
            </div>
            <div className="hidden md:flex items-center gap-2 shrink-0">
              <Link
                href="/wholesale/coupons"
                className={
                  isWholesale
                    ? 'group inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-white/95 transition-all duration-200 hover:bg-white/15 hover:text-white'
                    : 'text-[#64748B] hover:text-[#0F172A] transition-colors'
                }
              >
                {isWholesale && <WsIcon name="sale" className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />}
                {t('nav.coupons')}
              </Link>
              {/* Hidden once the user already sells here — they would only be
                  sent to a registration form for a brand they already have. */}
              {!hasWholesaleBrand && (
                <Link
                  href="/wholesale/brands/register"
                  onClick={handleSellClick}
                  className={
                    isWholesale
                      ? 'group inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-white/95 transition-all duration-200 hover:bg-white/15 hover:text-white cursor-pointer'
                      : 'text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer'
                  }
                >
                  {isWholesale && <WsIcon name="storefront" className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />}
                  {t('nav.sell')}
                </Link>
              )}
              <Link
                href="/wholesale/advertise"
                className={
                  isWholesale
                    ? 'group inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-white/95 transition-all duration-200 hover:bg-white/15 hover:text-white'
                    : 'text-[#64748B] hover:text-[#0F172A] transition-colors'
                }
              >
                {isWholesale && <WsIcon name="campaign" className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />}
                {t('nav.advertise')}
              </Link>
              {isWholesale && (
                <Link
                  href="/wholesale/track-order"
                  className="group inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-white/95 transition-all duration-200 hover:bg-white/15 hover:text-white"
                >
                  <WsIcon name="local_shipping" className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                  {tr('Track order', 'Sipariş takibi')}
                </Link>
              )}
              <Link
                href="/wholesale/help"
                className={
                  isWholesale
                    ? 'group inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-white/95 transition-all duration-200 hover:bg-white/15 hover:text-white'
                    : 'text-[#64748B] hover:text-[#0F172A] transition-colors'
                }
              >
                {isWholesale && <WsIcon name="headset_mic" className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />}
                {t('nav.help')}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <nav
        className={
          isWholesale
            ? 'sticky top-0 z-50 bg-white'
            : 'sticky top-0 z-50 bg-white border-b border-gray-100'
        }
      >
        <div className={isWholesale ? 'wholesale-shell' : 'max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8'}>
          <div className="flex min-w-0 items-center gap-2 sm:gap-4 h-16 md:h-[72px]">
            {/* Mobile Menu Icon */}
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden -ml-1 p-1.5 sm:p-2 text-[#0F172A] flex-shrink-0 cursor-pointer"
              aria-label="Open menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* Logo */}
            <div className="flex-shrink-0">
              <Link href={isWholesale ? '/wholesale' : '/'}>
                <h1
                  className={
                    isWholesale
                      ? 'text-lg sm:text-xl md:text-2xl font-black text-[#1F2937] tracking-tight'
                      : 'text-lg sm:text-xl md:text-2xl font-bold text-[#0F172A]'
                  }
                >
                  {isWholesale ? (
                    <>
                      Gedik<span className="text-[var(--ws-acc)]">paşa</span>
                    </>
                  ) : (
                    'Gedikpascha'
                  )}
                </h1>
              </Link>
            </div>

            {/* Spacer for mobile - pushes user actions to right */}
            <div className="min-w-0 flex-1 md:hidden"></div>

            {/* Search Bar - Hidden on mobile, visible on tablet+ */}
            <div className="hidden md:flex flex-1 max-w-2xl mx-4 lg:mx-8 items-center gap-3">
              <SearchBar className="w-full flex-1" wholesale={isWholesale} />
              {isWholesale && (
                <Link
                  href="/wholesale/rfq"
                  title={tr(
                    'Ask suppliers for a custom quantity, payment terms or private label',
                    'Özel miktar, ödeme vadesi veya özel üretim için tedarikçiden teklif isteyin',
                  )}
                  className="ws-rfq-btn hidden lg:flex"
                >
                  <WsIcon name="description" className="h-4 w-4" />
                  {t('nav.rfq')}
                </Link>
              )}
            </div>

            {/* User Actions */}
            <div className={`flex gap-1.5 sm:gap-3 md:gap-5 flex-shrink-0 md:ml-auto ${isWholesale ? 'items-center' : 'items-end'}`}>
              <div className="flex items-center self-center">
                <LanguageSwitcher />
              </div>
              {/* Mobile Search Icon */}
              <button
                onClick={() => setIsMobileSearchOpen(true)}
                className="md:hidden p-1.5 sm:p-2 text-[#64748B] hover:text-[#0F172A]"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>

              {/* My Favorites */}
              <Link href="/wholesale/favorites" className={isWholesale ? 'ws-nav-act hidden sm:flex' : 'hidden sm:flex items-center gap-2 transition-colors relative text-[#64748B] hover:text-[#0F172A]'}>
                <span className="relative">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  {isWholesale && favouritesCount > 0 && (
                    <span className="ws-nav-badge">{favouritesCount > 99 ? '99+' : favouritesCount}</span>
                  )}
                </span>
                <span className={isWholesale ? undefined : 'text-sm font-medium'}>{t('nav.favorites')}</span>
              </Link>

              {/* My cart */}
              <Link href="/wholesale/cart" className={isWholesale ? 'ws-nav-act flex' : 'flex items-center gap-2 transition-colors relative text-[#64748B] hover:text-[#0F172A]'}>
                <div className="relative">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  {cartItemCount > 0 && (
                    <span className={isWholesale ? 'ws-nav-badge' : 'absolute -top-2 -right-2 text-white text-[10px] font-bold rounded-full min-w-5 h-5 px-1 flex items-center justify-center bg-red-500'}>
                      {cartItemCount > 99 ? '99+' : cartItemCount}
                    </span>
                  )}
                </div>
                <span className={isWholesale ? 'hidden sm:block' : 'hidden sm:block text-sm font-medium'}>{t('nav.cart')}</span>
              </Link>

              {/* Log in / Profile — after cart */}
              {isAuthenticated && user ? (
                <div className="relative profile-dropdown-container hidden sm:block">
                  <button
                    type="button"
                    onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                    aria-haspopup="menu"
                    aria-expanded={isProfileDropdownOpen}
                    className="gp-acct-trigger"
                  >
                    <span className="gp-acct-avatar" aria-hidden="true">
                      {(user.name || user.email || 'U').trim().charAt(0).toUpperCase()}
                    </span>
                    <span className="gp-acct-label">{tr('My account', 'Hesabım')}</span>
                  </button>

                  {isProfileDropdownOpen && (
                    <div className="gp-acct-menu" role="menu">
                      <div className="gp-acct-head">
                        <span className="gp-acct-avatar gp-acct-avatar--lg" aria-hidden="true">
                          {(user.name || user.email || 'U').trim().charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <b>{user.name || user.email?.split('@')[0] || 'User'}</b>
                          <span>{user.email || ''}</span>
                        </div>
                      </div>
                      <div className="gp-acct-list">
                        {[
                          { href: hasApprovedBrand ? '/wholesale/dashboard/my-orders' : '/wholesale/orders', icon: 'description', label: t('nav.orders') },
                          { href: hasApprovedBrand ? '/wholesale/dashboard/track-order' : '/wholesale/track-order', icon: 'local_shipping', label: tr('Track order', 'Sipariş takibi') },
                          { href: hasApprovedBrand ? '/wholesale/dashboard/favorites' : '/wholesale/favorites', icon: 'favorite', label: t('nav.favorites') },
                          // Sellers find their profile inside the Manage Wholesale Panel.
                          {
                            href: hasApprovedBrand ? '/wholesale/dashboard/profile' : '/wholesale/account',
                            icon: 'verified_user',
                            label: tr('Profile & saved details', 'Profil ve kayıtlı bilgiler'),
                          },
                          { href: hasApprovedBrand ? '/wholesale/dashboard/applications' : '/wholesale/account?tab=applications', icon: 'storefront', label: tr('Applications', 'Başvurular') },
                        ].map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            role="menuitem"
                            onClick={() => setIsProfileDropdownOpen(false)}
                            className="gp-acct-item"
                          >
                            <WsIcon name={item.icon} />
                            {item.label}
                          </Link>
                        ))}
                        {hasApprovedBrand || user.isAdmin ? <div className="gp-acct-sep" /> : null}
                        {hasApprovedBrand && (
                          <Link href="/wholesale/dashboard" role="menuitem" onClick={() => setIsProfileDropdownOpen(false)} className="gp-acct-item">
                            <WsIcon name="storefront" />
                            {t('nav.wholesalePanel')}
                          </Link>
                        )}
                        {user.isAdmin && (
                          <Link href="/admin" role="menuitem" onClick={() => setIsProfileDropdownOpen(false)} className="gp-acct-item">
                            <WsIcon name="tune" />
                            {t('nav.admin')}
                          </Link>
                        )}
                        <div className="gp-acct-sep" />
                        <button type="button" role="menuitem" onClick={handleLogout} className="gp-acct-item gp-acct-item--out">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l4-4-4-4M14 12H4" />
                          </svg>
                          {t('nav.logout')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Link href={isWholesale ? '/auth/login?redirect=%2Fwholesale' : '/auth/login'} className={isWholesale ? 'ws-nav-act hidden sm:flex' : 'hidden sm:flex items-center gap-2 text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer'}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className={isWholesale ? undefined : 'text-sm font-medium'}>{t('nav.login')}</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Navigation Bar */}
        <div className={isWholesale ? 'ws-cat-strip hidden md:block' : 'border-t border-gray-100 hidden md:block'}>
          <div className={isWholesale ? 'wholesale-shell' : 'max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8'}>
            <div
              className={`flex items-center relative ${isWholesale ? 'gap-2 h-[56px]' : 'gap-8 h-[42px]'}`}
              ref={categoriesRef}
            >
              {/* All Categories */}
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={isCategoriesOpen}
                  aria-haspopup="menu"
                  onClick={() => (isCategoriesOpen ? scheduleCloseCategories() : openCategories())}
                  className={
                    isWholesale
                      ? `ws-allcats-btn${isCategoriesOpen ? ' is-open' : ''}`
                      : 'flex items-center gap-2 text-sm font-medium text-[#0F172A] transition-colors whitespace-nowrap flex-shrink-0 cursor-pointer'
                  }
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                  <span>{isWholesale ? tr('All categories', 'Tüm kategoriler') : 'ALL CATEGORIES'}</span>
                  {isWholesale && (
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  )}
                </button>
              </div>

              {/* Dropdown sits flush under this bar so the pointer can move into it */}
              {/* Stays mounted so it can fade / slide in and out smoothly. */}
              {categories.length > 0 && (
                <div
                  aria-hidden={!isCategoriesOpen}
                  className={`absolute left-0 right-0 top-full z-50 origin-top pt-1 transition-[opacity,transform,visibility] duration-200 ease-out motion-reduce:transition-none ${
                    isCategoriesOpen ? 'visible translate-y-0 scale-100 opacity-100' : 'pointer-events-none invisible -translate-y-2 scale-[0.99] opacity-0'
                  }`}
                >
                <WholesaleCategoryMenu
                  categories={categories}
                  hoveredCategoryId={hoveredCategoryId}
                  onHover={setHoveredCategoryId}
                  locale={locale}
                  shopLabel={locale === 'tr' ? 'Alışverişe başla' : 'Shop Now'}
                />
                </div>
              )}

              {isWholesale ? (
                <>
                  {/* Main categories with hover menus (Fashion, Beauty, Footwear…) */}
                  {categories.length > 0 ? (
                    <Suspense fallback={null}>
                      <WholesaleNavCategories categories={categories} />
                    </Suspense>
                  ) : null}

                  {/* Quick links, grouped on the right like most shops */}
                  <nav className="ws-quicklinks" aria-label={tr('Shop highlights', 'Öne çıkanlar')}>
                    {quickLinks.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className={`ws-quicklink${link.sale ? ' is-sale' : ''}${isActiveLink(link.href) ? ' active' : ''}`}
                        aria-current={isActiveLink(link.href) ? 'page' : undefined}
                      >
                        {link.sale ? <WsIcon name="sell" className="h-4 w-4" /> : null}
                        {link.label}
                        {link.badge ? <span className="ws-cn-badge">{link.badge}</span> : null}
                      </Link>
                    ))}
                  </nav>
                  <span className="ws-strip-trust">
                    <WsIcon name="verified_user" className="h-4 w-4" />
                    {tr('Verified suppliers', 'Doğrulanmış tedarikçiler')}
                  </span>
                </>
              ) : (
                <div className="ws-cat-nav-list flex-1">
                  {navLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`${link.sale ? 'ws-cn-sale ' : ''}${isActiveLink(link.href) ? 'active' : ''}`}
                      aria-current={isActiveLink(link.href) ? 'page' : undefined}
                    >
                      {link.label}
                      {link.badge ? <span className="ws-cn-badge">{link.badge}</span> : null}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        {isWholesale && (
          <div className="ws-cat-strip md:hidden">
            <div className="ws-cat-nav-list ws-cat-nav-list--mobile">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`${link.sale ? 'ws-cn-sale ' : ''}${isActiveLink(link.href) ? 'active' : ''}`}
                >
                  {link.label}
                  {link.badge ? <span className="ws-cn-badge">{link.badge}</span> : null}
                </Link>
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* Mobile Sidebar Menu */}
      {isMobileMenuOpen && (
        <>
          {/* Overlay */}
          <div
            className={`fixed inset-0 bg-black/50 z-[60] md:hidden transition-opacity duration-300 ${isSidebarClosing ? 'opacity-0' : 'opacity-100'
              }`}
            onClick={handleCloseSidebar}
          />

          {/* Sidebar */}
          <div className={`fixed left-0 top-0 bottom-0 w-80 bg-white z-[60] md:hidden flex flex-col overflow-y-auto ${isSidebarClosing ? 'mobile-sidebar-exit' : 'mobile-sidebar-enter'
            }`}>
            {!selectedCategory ? (
              <>
                {/* Top Dark Section - Only show when no category selected */}
                <div className="bg-[#0F172A] text-white px-6 py-6 flex-shrink-0 border-b border-[#1e293b]">
                  <div className="mb-6">
                    <h2 className="text-2xl font-serif tracking-wider uppercase" style={{ fontFamily: 'Georgia, serif', letterSpacing: '0.15em' }}>Gedikpascha</h2>
                  </div>
                  <div className="space-y-5">
                    {isAuthenticated ? (
                      <>
                        <Link
                          href="/profile"
                          onClick={handleCloseSidebar}
                          className="flex items-center justify-between text-white hover:text-gray-300 transition-colors text-sm cursor-pointer"
                        >
                          <span>My Profile</span>
                          <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                          </svg>
                        </Link>
                        <Link
                          href="/wholesale/favorites"
                          onClick={handleCloseSidebar}
                          className="flex items-center justify-between text-white hover:text-gray-300 transition-colors text-sm cursor-pointer"
                        >
                          <span>{t('nav.favorites')}</span>
                          <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                          </svg>
                        </Link>
                        <Link
                          href="/wholesale/orders"
                          onClick={handleCloseSidebar}
                          className="flex items-center justify-between text-white hover:text-gray-300 transition-colors text-sm cursor-pointer"
                        >
                          <span>My Orders</span>
                          <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                          </svg>
                        </Link>
                        {hasApprovedBrand && (
                          <Link
                            href="/wholesale/dashboard"
                            onClick={handleCloseSidebar}
                            className="flex items-center justify-between text-white hover:text-gray-300 transition-colors text-sm cursor-pointer font-medium"
                          >
                            <span>Manage Wholesale Panel</span>
                            <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                            </svg>
                          </Link>
                        )}
                        <div className="border-t border-[#1e293b] my-2"></div>
                        <button
                          onClick={() => {
                            handleLogout();
                            handleCloseSidebar();
                          }}
                          className="w-full flex items-center justify-between text-white hover:text-gray-300 transition-colors text-sm cursor-pointer"
                        >
                          <span>Log out</span>
                          <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                          </svg>
                        </button>
                      </>
                    ) : (
                      <>
                        <Link href={isWholesale ? '/auth/signup?redirect=%2Fwholesale' : '/auth/signup'} className="flex items-center justify-between text-white hover:text-gray-300 transition-colors text-sm cursor-pointer">
                          <span>Sign up to buy</span>
                          <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                          </svg>
                        </Link>
                        <Link href={isWholesale ? '/auth/login?redirect=%2Fwholesale' : '/auth/login'} className="flex items-center justify-between text-white hover:text-gray-300 transition-colors text-sm cursor-pointer">
                          <span>Sign in</span>
                          <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                          </svg>
                        </Link>
                      </>
                    )}
                    {!hasWholesaleBrand && (
                      <Link
                        href="/wholesale/brands/register"
                        onClick={(e) => {
                          handleSellClick(e);
                          if (isAuthenticated) {
                            handleCloseSidebar();
                          }
                        }}
                        className="flex items-center justify-between text-white hover:text-gray-300 transition-colors text-sm cursor-pointer"
                      >
                        <span>Sell on Gedikpascha</span>
                        <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                      </Link>
                    )}
                  </div>
                </div>

                {/* Bottom White Section - Categories */}
                <div className="px-6 py-4 space-y-1">
                  <h3 className="text-sm font-semibold text-[#0F172A] mb-4">Categories</h3>
                  {categories.map((category) => (
                    <button
                      key={category.id}
                      onClick={() => {
                        if (category.subcategories && category.subcategories.length > 0) {
                          setSelectedCategory(category.id);
                        } else {
                          handleCloseSidebar();
                          router.push(`/wholesale/products?category=${category.slug}`);
                        }
                      }}
                      className="w-full flex items-center justify-between px-4 py-3 text-[#0F172A] hover:bg-[#FAFAFA] transition-colors text-left"
                    >
                      <span className="text-sm">{category.name}</span>
                      {category.subcategories && category.subcategories.length > 0 && (
                        <svg className="w-5 h-5 text-[#64748B]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              // Subcategories List - Full Sidebar Width
              (() => {
                const currentCategory = categories.find(c => c.id === selectedCategory);
                if (!currentCategory) return null;

                return (
                  <div className="px-6 py-4">
                    <div className="flex items-center gap-4 mb-6">
                      <button
                        onClick={() => setSelectedCategory(null)}
                        className="text-[#0F172A]"
                      >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                        </svg>
                      </button>
                      <h2 className="text-lg font-semibold text-[#0F172A]">{currentCategory.name}</h2>
                    </div>

                    <div className="space-y-1">
                      {/* View all in category link */}
                      <Link
                        href={`/wholesale/products?category=${currentCategory.slug}`}
                        onClick={handleCloseSidebar}
                        className="block px-4 py-3 text-[#0F172A] hover:bg-[#FAFAFA] transition-colors text-sm font-medium"
                      >
                        View all {currentCategory.name}
                      </Link>
                      <div className="border-t border-gray-200 my-2"></div>

                      {/* Subcategories */}
                      {currentCategory.subcategories?.map((sub) => (
                        <Link
                          key={sub.id}
                          href={`/wholesale/products?category=${currentCategory.slug}&subcategory=${sub.slug}`}
                          onClick={handleCloseSidebar}
                          className="block px-4 py-3 text-[#0F172A] hover:bg-[#FAFAFA] transition-colors text-sm"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        </>
      )}

      {/* Auth Required Modal */}
      <AuthRequiredModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        title="Create an account first"
        message="Create an account first. We email a 6-digit code, and submitting it signs you in so you can open the seller form."
        signupPath="/auth/signup?redirect=/wholesale/brands/register"
        loginPath="/auth/login?redirect=/wholesale/brands/register"
        emphasize="signup"
      />

      {/* Mobile Search Overlay */}
      {isMobileSearchOpen && (
        <div className="fixed inset-0 z-[70] md:hidden">
          {/* Overlay */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setIsMobileSearchOpen(false)}
          />
          {/* Search Panel */}
          <div className="absolute top-0 left-0 right-0 bg-white p-4 shadow-xl">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsMobileSearchOpen(false)}
                className="p-2 text-[#64748B] hover:text-[#0F172A]"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <SearchBar
                className="flex-1"
                placeholder="Search products, brands..."
                isMobile={true}
                onClose={() => setIsMobileSearchOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}


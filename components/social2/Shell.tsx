'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeftRight,
  Bell,
  BookOpen,
  Camera,
  ChevronDown,
  Clapperboard,
  Compass,
  Globe,
  GraduationCap,
  Hash,
  Home,
  Image as ImageIcon,
  LogOut,
  MapPin,
  MessageCircle,
  Moon,
  Monitor,
  Package,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Sun,
  Tag,
  UserRound,
  Circle,
} from 'lucide-react';
import { Toaster } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useLocale } from '@/contexts/LocaleContext';
import { sapi } from '@/lib/social2/api';
import { money } from '@/lib/social2/format';
import { useDebounced, useT } from '@/lib/social2/hooks';
import { SocialProvider, useSocial } from './SocialContext';
import SiteHeaderShell from '@/components/site/SiteHeaderShell';
import { useSiteChrome } from '@/components/site/site-chrome';
import { Avatar, Menu, Modal } from './ui';

type NavItem = { href: string; en: string; tr: string; icon: ReactNode; grp: string; match: (p: string) => boolean; badge?: number; dot?: boolean; live?: boolean };

function useNav(): NavItem[] {
  const { counts, me } = useSocial();
  return [
    { href: '/social', en: 'Home', tr: 'Ana Sayfa', icon: <Home size={23} />, grp: 'var(--g-social)', match: (p) => p === '/social' },
    {
      href: '/social/explore',
      en: 'Explore',
      tr: 'Keşfet',
      icon: <Compass size={23} />,
      grp: 'var(--g-social)',
      match: (p) => p.startsWith('/social/explore') || p.startsWith('/social/reels') || p.startsWith('/social/live') || p.startsWith('/social/search'),
      live: true,
    },
    { href: '/social/shop', en: 'Shop', tr: 'Mağaza', icon: <ShoppingBag size={23} />, grp: 'var(--g-shop)', match: (p) => p.startsWith('/social/shop') || p.startsWith('/social/product') },
    { href: '/social/exchange', en: 'Swap', tr: 'Takas', icon: <ArrowLeftRight size={23} />, grp: 'var(--g-shop)', match: (p) => p.startsWith('/social/exchange'), badge: counts.swap_offers },
    { href: '/social/learn', en: 'Learn', tr: 'Öğren', icon: <GraduationCap size={24} />, grp: 'var(--g-learn)', match: (p) => p.startsWith('/social/learn'), badge: counts.lessons },
    { href: '/social/messages', en: 'Messages', tr: 'Mesajlar', icon: <MessageCircle size={23} />, grp: 'var(--g-you)', match: (p) => p.startsWith('/social/messages'), badge: counts.messages },
    {
      href: me ? `/social/profile/${me.username}` : '/social/account',
      en: 'Profile',
      tr: 'Profil',
      icon: me ? <Avatar person={me} size={26} /> : <UserRound size={23} />,
      grp: 'var(--g-you)',
      match: (p) => (me ? p === `/social/profile/${me.username}` : false) || p.startsWith('/social/account') || p.startsWith('/social/settings'),
    },
  ];
}

/* ---------------- Sell or share ---------------- */

export function SellPicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT();
  const router = useRouter();
  const items = [
    { k: 'listing', icon: <Tag size={20} />, en: 'Sell an item', tr: 'Ürün sat', den: 'Shows in the Shop until it’s sold', dtr: 'Satılana kadar Mağaza’da görünür', href: '/social/create?type=listing' },
    { k: 'post', icon: <ImageIcon size={20} />, en: 'Post', tr: 'Gönderi', den: 'Photos or a text post for your followers', dtr: 'Takipçilerin için fotoğraf ya da yazı', href: '/social/create?type=post' },
    { k: 'reel', icon: <Clapperboard size={20} />, en: 'Reel', tr: 'Reel', den: 'A short vertical video', dtr: 'Kısa dikey video', href: '/social/create?type=reel' },
    { k: 'story', icon: <Circle size={20} />, en: 'Story', tr: 'Hikâye', den: 'Disappears after 24 hours', dtr: '24 saat sonra kaybolur', href: '/social/create?type=story' },
    { k: 'item', icon: <Camera size={20} />, en: 'Add to my items', tr: 'Eşyama ekle', den: 'Just a photo; decide later', dtr: 'Sadece fotoğraf; sonra karar ver', href: '/social/create?type=item' },
    { k: 'teach', icon: <BookOpen size={20} />, en: 'Teach a lesson', tr: 'Ders ver', den: 'Your teacher profile in Learn', dtr: 'Öğren’de hoca profilin', href: '/social/learn/teach' },
  ];
  return (
    <Modal open={open} onClose={onClose} title={t('Sell or share', 'Sat veya paylaş')}>
      <div className="g-sell-grid">
        {items.map((i) => (
          <button
            key={i.k}
            className="g-sell-opt"
            onClick={() => {
              onClose();
              router.push(i.href);
            }}
          >
            <span className="g-sell-opt-ico">{i.icon}</span>
            <span>
              <b>{t(i.en, i.tr)}</b>
              <small>{t(i.den, i.dtr)}</small>
            </span>
          </button>
        ))}
      </div>
    </Modal>
  );
}

/* ---------------- Global search ---------------- */

function GlobalSearch() {
  const { t, locale } = useT();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [found, setRes] = useState<Awaited<ReturnType<typeof sapi.search>> | null>(null);
  const [active, setActive] = useState(-1);
  const debounced = useDebounced(q, 220);
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, []);

  const res = debounced.trim() ? found : null;
  useEffect(() => {
    if (!debounced.trim()) return;
    let alive = true;
    sapi.search(debounced).then((r) => alive && setRes(r)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [debounced]);

  const rows = useMemo(() => {
    if (!res || !q.trim()) return [];
    const out: { href: string; node: ReactNode; group: string }[] = [];
    out.push({ group: 'shop', href: `/social/shop?q=${encodeURIComponent(q)}`, node: <><ShoppingBag size={18} /> <span>{t('Search the Shop for', 'Mağaza’da ara:')} <b>“{q}”</b>{res.products_total ? <span className="g-muted"> · {res.products_total}</span> : null}</span></> });
    for (const p of res.products.slice(0, 4))
      out.push({
        group: 'shop',
        href: `/social/product/${p.id}`,
        node: (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="g-sp-thumb" src={p.images[0]} alt="" />
            <span className="g-grow g-ellipsis">{p.title}</span>
            <b>{money(p.price, locale)}</b>
          </>
        ),
      });
    for (const u of res.people.slice(0, 4))
      out.push({ group: 'people', href: `/social/profile/${u.username}`, node: <><Avatar person={u} size={34} /><span className="g-grow"><b>@{u.username}</b><br /><span className="g-muted g-small">{u.display_name}</span></span></> });
    for (const tag of res.tags.slice(0, 3)) out.push({ group: 'tags', href: `/social/explore?tag=${encodeURIComponent(tag.tag.slice(1))}`, node: <><span className="g-sp-thumb" style={{ display: 'grid', placeItems: 'center' }}><Hash size={18} /></span><span className="g-grow">{tag.tag}</span><span className="g-muted g-small">{tag.count}</span></> });
    for (const p of res.places.slice(0, 2)) out.push({ group: 'places', href: `/social/explore?place=${encodeURIComponent(p.place)}`, node: <><span className="g-sp-thumb" style={{ display: 'grid', placeItems: 'center' }}><MapPin size={18} /></span><span className="g-grow">{p.place}</span></> });
    out.push({ group: 'all', href: `/social/explore?q=${encodeURIComponent(q)}`, node: <><Search size={18} /><span>{t('See all results', 'Tüm sonuçları gör')}</span></> });
    return out;
  }, [res, q, t, locale]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const groupTitle: Record<string, string> = { shop: t('Shop', 'Mağaza'), people: t('People', 'Kişiler'), tags: t('Tags', 'Etiketler'), places: t('Places', 'Yerler') };
  let lastGroup = '';

  return (
    <div className="g-search" ref={ref}>
      <Search size={18} />
      <input
        ref={inputRef}
        value={q}
        placeholder={t('Search posts, items, people, #tags or places', 'Gönderi, ürün, kişi, #etiket veya yer ara')}
        aria-label={t('Search', 'Ara')}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((a) => Math.min(rows.length - 1, a + 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => Math.max(-1, a - 1));
          } else if (e.key === 'Enter') {
            if (active >= 0 && rows[active]) go(rows[active].href);
            else if (q.trim()) go(`/social/explore?q=${encodeURIComponent(q.trim())}`);
          } else if (e.key === 'Escape') setOpen(false);
        }}
      />
      {!q && <kbd>/</kbd>}
      {open && rows.length > 0 && (
        <div className="g-search-pop" role="listbox">
          {rows.map((r, i) => {
            const head = r.group !== lastGroup && groupTitle[r.group] && r.group !== 'shop' ? <h6>{groupTitle[r.group]}</h6> : null;
            lastGroup = r.group;
            return (
              <div key={i}>
                {head}
                <a href={r.href} data-active={i === active} onClick={(e) => (e.preventDefault(), go(r.href))} role="option" aria-selected={i === active}>
                  {r.node}
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------------- Top bar ---------------- */


function TopBar() {
  const { t, locale } = useT();
  const { setLocale } = useLocale();
  const { me, counts, theme, setTheme } = useSocial();
  const { isAuthenticated, logout } = useAuth();
  const router = useRouter();
  return (
    <header className="g-topbar">
      <div className="g-topbar-in">
        <Link href="/social" className="g-brand" aria-label="Gedikpascha Social">
          <span className="g-brand-mark">G</span>
          <span>Gedikpascha</span>
        </Link>
        <div className="g-only-mobile">
          <Menu
            align="left"
            trigger={(p) => (
              <button className="g-sec-btn" {...p}>
                {t('Social', 'Sosyal')} <ChevronDown size={16} />
              </button>
            )}
          >
            <Link href="/wholesale">{t('Wholesale', 'Toptan')}</Link>
            <Link href="/retail">{t('Retail', 'Perakende')}</Link>
            <Link href="/social">{t('Social', 'Sosyal')}</Link>
          </Menu>
        </div>
        <GlobalSearch />
        <div className="g-top-actions">
          <Link href="/social/explore?focus=search" className="g-icon-btn g-only-mobile" aria-label={t('Search', 'Ara')}>
            <Search size={21} />
          </Link>
          <button className="g-lang" onClick={() => setLocale(locale === 'tr' ? 'en' : 'tr')} aria-label={t('Language', 'Dil')}>
            <Globe size={16} />
            {locale === 'tr' ? 'TR' : 'EN'}
          </button>
          {isAuthenticated ? (
            <>
              <Link href="/social/notifications" className="g-icon-btn" aria-label={t('Notifications', 'Bildirimler')}>
                <Bell size={21} />
                {counts.notifications > 0 && <span className="g-badge">{counts.notifications > 9 ? '9+' : counts.notifications}</span>}
              </Link>
              <Link href="/social/messages" className="g-icon-btn g-only-mobile" aria-label={t('Messages', 'Mesajlar')}>
                <MessageCircle size={21} />
                {counts.messages > 0 && <span className="g-badge dot" />}
              </Link>
              <Link href="/social/cart" className="g-icon-btn" aria-label={t('Cart', 'Sepet')}>
                <ShoppingCart size={21} />
                {counts.cart > 0 && <span className="g-badge">{counts.cart}</span>}
              </Link>
              <Menu
                width={250}
                trigger={(p) => (
                  <button className="g-avatar-btn" aria-label={t('Account menu', 'Hesap menüsü')} {...p}>
                    <Avatar person={me} size={34} />
                  </button>
                )}
              >
                {me && (
                  <Link href={`/social/profile/${me.username}`} style={{ padding: 10 }}>
                    <Avatar person={me} size={38} />
                    <span>
                      <b>{me.display_name}</b>
                      <br />
                      <span className="g-muted g-small">@{me.username}</span>
                    </span>
                  </Link>
                )}
                <hr />
                <Link href="/social/account">
                  <UserRound size={18} /> {t('My account', 'Hesabım')}
                  {counts.tasks > 0 && <span className="g-count-pill" style={{ marginLeft: 'auto' }}>{counts.tasks}</span>}
                </Link>
                <Link href="/social/account?s=orders">
                  <Package size={18} /> {t('My orders', 'Siparişlerim')}
                </Link>
                <Link href="/social/settings">
                  <Settings size={18} /> {t('Settings', 'Ayarlar')}
                </Link>
                <hr />
                <div style={{ display: 'flex', gap: 4, padding: '4px 6px' }} role="group" aria-label={t('Appearance', 'Görünüm')}>
                  {(
                    [
                      ['light', <Sun key="s" size={15} />, t('Light', 'Açık')],
                      ['dark', <Moon key="m" size={15} />, t('Dark', 'Koyu')],
                      ['system', <Monitor key="c" size={15} />, t('Auto', 'Sistem')],
                    ] as const
                  ).map(([k, icon, label]) => (
                    <button
                      key={k}
                      onClick={(e) => {
                        e.stopPropagation();
                        setTheme(k);
                      }}
                      className={`g-chip ${theme === k ? 'on' : ''}`}
                      style={{ flex: 1, justifyContent: 'center', height: 32, padding: 0, fontSize: 12.5 }}
                    >
                      {icon}
                      {label}
                    </button>
                  ))}
                </div>
                <hr />
                <button
                  onClick={() => {
                    logout();
                    router.push('/social');
                  }}
                >
                  <LogOut size={18} /> {t('Log out', 'Çıkış yap')}
                </button>
              </Menu>
            </>
          ) : (
            <>
              <Link className="g-btn g-btn-soft g-btn-sm" href={`/auth/login?redirect=/social`}>
                {t('Log in', 'Giriş yap')}
              </Link>
              <Link className="g-btn g-btn-ink g-btn-sm g-hide-mobile" href="/auth/signup">
                {t('Sign up', 'Kaydol')}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

/* ---------------- Side + bottom nav ---------------- */

function SideNav({ onSell }: { onSell: () => void }) {
  const { t } = useT();
  const pathname = usePathname();
  const nav = useNav();
  return (
    <aside className="g-side" aria-label={t('Main menu', 'Ana menü')}>
      {nav.map((n) => {
        const on = n.match(pathname);
        return (
          <Link key={n.en} href={n.href} aria-current={on ? 'page' : undefined} style={{ ['--grp' as string]: n.grp }} title={t(n.en, n.tr)}>
            {n.icon}
            {n.badge ? <span className="g-badge">{n.badge > 9 ? '9+' : n.badge}</span> : null}
            {n.live && !on ? <span className="g-live-pip" aria-hidden /> : null}
            <span>{t(n.en, n.tr)}</span>
          </Link>
        );
      })}
      <button className="g-side-item g-sell" onClick={onSell} style={{ width: 72 }}>
        <Plus size={22} />
        <span>{t('Sell', 'Sat')}</span>
      </button>
    </aside>
  );
}

function BottomNav({ onSell }: { onSell: () => void }) {
  const { t } = useT();
  const pathname = usePathname();
  const { counts } = useSocial();
  const items = [
    { href: '/social', en: 'Home', tr: 'Ana Sayfa', icon: <Home size={22} />, grp: 'var(--g-social)', on: pathname === '/social' },
    { href: '/social/explore', en: 'Explore', tr: 'Keşfet', icon: <Compass size={22} />, grp: 'var(--g-social)', on: /^\/social\/(explore|reels|live)/.test(pathname) },
    { href: '/social/shop', en: 'Shop', tr: 'Mağaza', icon: <ShoppingBag size={22} />, grp: 'var(--g-shop)', on: /^\/social\/(shop|product)/.test(pathname) },
    { href: '#sell', en: 'Sell', tr: 'Sat', icon: null, grp: '', on: false },
    { href: '/social/exchange', en: 'Swap', tr: 'Takas', icon: <ArrowLeftRight size={22} />, grp: 'var(--g-shop)', on: pathname.startsWith('/social/exchange'), dot: counts.swap_offers > 0 },
    { href: '/social/learn', en: 'Learn', tr: 'Öğren', icon: <GraduationCap size={23} />, grp: 'var(--g-learn)', on: pathname.startsWith('/social/learn'), dot: counts.lessons > 0 },
  ];
  return (
    <nav className="g-bottom" aria-label={t('Main menu', 'Ana menü')}>
      {items.map((i) =>
        i.href === '#sell' ? (
          <a
            key="sell"
            href="#sell"
            className="g-bottom-sell"
            onClick={(e) => {
              e.preventDefault();
              onSell();
            }}
          >
            <span className="g-sell-ico">
              <Plus size={20} />
            </span>
            {t(i.en, i.tr)}
          </a>
        ) : (
          <Link key={i.href} href={i.href} aria-current={i.on ? 'page' : undefined} style={{ ['--grp' as string]: i.grp }}>
            {i.icon}
            {i.dot && <span className="g-badge dot" />}
            {t(i.en, i.tr)}
          </Link>
        ),
      )}
    </nav>
  );
}

function ThemeRoot({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useSocial();
  const siteChrome = useSiteChrome();
  // The shared storefront header is light-only; dark mode stays for the seller area.
  return (
    <div className={`gs${siteChrome ? ' gs--site' : ''}`} data-theme={siteChrome ? 'light' : resolvedTheme}>
      {children}
    </div>
  );
}

/** Opens the Sell picker from links like /social?sell=1. */
function SellParam({ onOpen }: { onOpen: () => void }) {
  const params = useSearchParams();
  useEffect(() => {
    if (params.get('sell') === '1') onOpen();
  }, [params, onOpen]);
  return null;
}

/**
 * Lines every social page up with the Retail button of the header switcher: measures how far that
 * button sits from the main column's left edge and hands it to the CSS as --g-start.
 */
function useAlignUnderRetail(enabled: boolean) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const main = ref.current;
    if (!enabled || !main) return;
    const update = () => {
      const pill = document.querySelector<HTMLElement>('.gps-wsw-it[data-w="p"]');
      if (!pill) {
        main.classList.remove('g-main--aligned');
        return;
      }
      const start = pill.getBoundingClientRect().left - main.getBoundingClientRect().left - parseFloat(getComputedStyle(main).paddingLeft || '0');
      main.style.setProperty('--g-start', `${Math.max(0, Math.round(start))}px`);
      main.classList.add('g-main--aligned');
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(main);
    ro.observe(document.documentElement);
    window.addEventListener('resize', update);
    document.fonts?.ready.then(update).catch(() => {});
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [enabled]);
  return ref;
}

function ShellInner({ children }: { children: ReactNode }) {
  const [sell, setSell] = useState(false);
  const { resolvedTheme } = useSocial();
  const siteChrome = useSiteChrome();
  const openSell = useCallback(() => setSell(true), []);
  const mainRef = useAlignUnderRetail(Boolean(siteChrome));
  return (
    <ThemeRoot>
      {siteChrome ? (
        // The shared header's world tabs and category bar replace the old top bar and side menu.
        <main className="g-main g-main--site" id="main" ref={mainRef}>
          {children}
        </main>
      ) : (
        <>
          <TopBar />
          <div className="g-layout">
            <SideNav onSell={() => setSell(true)} />
            <main className="g-main" id="main">
              {children}
            </main>
          </div>
          <BottomNav onSell={() => setSell(true)} />
        </>
      )}
      <SellPicker open={sell} onClose={() => setSell(false)} />
      <Suspense fallback={null}>
        <SellParam onOpen={openSell} />
      </Suspense>
      <Toaster position="top-center" theme={siteChrome ? 'light' : resolvedTheme} richColors closeButton />
    </ThemeRoot>
  );
}

export function SocialShell({ children }: { children: ReactNode }) {
  return (
    <SocialProvider>
      <SiteHeaderShell world="s">
        <ShellInner>{children}</ShellInner>
      </SiteHeaderShell>
    </SocialProvider>
  );
}

'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { useSelector } from 'react-redux';
import {
  ArrowRight,
  Bell,
  Check,
  Headphones,
  Heart,
  Lock,
  Megaphone,
  Menu,
  MessageCircle,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tag,
  Truck,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLocale } from '@/contexts/LocaleContext';
import { useUi } from '@/components/i18n/UiText';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectCartTotalItems } from '@/store/slices/cartSlice';
import { fetchFavouritesCount, selectFavouritesCount } from '@/store/slices/favouritesSlice';
import type { RootState } from '@/store/store';
import { tokenStorage } from '@/lib/auth';
import { loadFavs, subscribeFavs } from '@/lib/retail/favs';
import AuthRequiredModal from '@/components/ui/AuthRequiredModal';
import RetailCartDrawer from '@/components/retail/RetailCartDrawer';
import SizeFinderModal from '@/components/retail/SizeFinderModal';
import { useSocial } from '@/components/social2/SocialContext';
import { WORLD_ANIM_KEY, WORLD_HOME, type World } from './site-chrome';
import { WorldGlyph } from './WorldGlyph';
import SiteSearch from './SiteSearch';
import CategoryBar from './CategoryBar';
import { useSellerStatus } from './useSellerStatus';
import { playWorldWipe } from './world-wipe';

/* ---------------- small pieces ---------------- */

export function SiteLogo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="gps-logo" aria-label="Gedikpascha">
      <span className="gps-logo-mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      Gedikpascha
    </Link>
  );
}

function Count({ n }: { n: number }) {
  if (!n) return null;
  return <em className="gps-cnt">{n > 99 ? '99+' : n}</em>;
}

/* ---------------- utility strip ---------------- */

/** Links of the black strip on top; the phone menu lists the same ones. */
function useUtilityLinks() {
  const ui = useUi();
  const retail = (usePathname() || '').startsWith('/retail');
  const base = retail ? '/retail' : '/wholesale';
  return [
    {
      href: '/wholesale/coupons',
      label: ui('My Discount Coupons', 'İndirim kuponlarım'),
      icon: <Tag size={14} />,
    },
    {
      href: `${base}/brands/register`,
      label: ui('Sell on Gedikpascha', 'Gedikpascha’da satış yap'),
      icon: <Store size={14} />,
    },
    {
      href: `${base}/advertise`,
      label: ui('Advertise products', 'Ürünlerinin reklamını ver'),
      icon: <Megaphone size={14} />,
    },
    {
      href: '/wholesale/track-order',
      label: ui('Track order', 'Sipariş takibi'),
      icon: <Truck size={14} />,
    },
    {
      href: '/wholesale/help',
      label: ui('Help & Support', 'Yardım ve destek'),
      icon: <Headphones size={14} />,
    },
  ];
}

function UtilityBar() {
  const ui = useUi();
  const messages = [
    {
      icon: <ShieldCheck size={13} />,
      text: ui('Suppliers are verified and invoiced', 'Toptancılar doğrulanmış ve faturalı'),
    },
    {
      icon: <Lock size={13} />,
      text: ui(
        'Your payment is protected until the item reaches you',
        'Ödemen Gedikpascha güvencesinde; ürün eline ulaşınca satıcıya geçer',
      ),
    },
    {
      icon: <Truck size={13} />,
      text: ui('Wholesale, retail and second-hand in one marketplace', 'Toptan, perakende ve ikinci el tek çarşıda'),
    },
  ];
  const links = useUtilityLinks();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setInterval(() => setI((v) => (v + 1) % messages.length), 4200);
    return () => window.clearInterval(t);
  }, [messages.length]);

  return (
    <div className="gps-util">
      <div className="gps-wrap gps-util-in">
        <div className="gps-util-l" aria-live="polite">
          {messages.map((m, k) => (
            <span key={k} className={`gps-tk${k === i ? ' on' : ''}`} aria-hidden={k !== i}>
              {m.icon}
              {m.text}
            </span>
          ))}
        </div>
        <nav className="gps-util-r">
          {links.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.icon}
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}

/* ---------------- counts per world ---------------- */

function useRetailFavCount() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const sync = () => setN(loadFavs().length);
    sync();
    return subscribeFavs(sync);
  }, []);
  return n;
}

function useRetailCartCount() {
  return useSelector((state: RootState) => {
    const isGuest = !tokenStorage.getAccessToken();
    const list = isGuest ? state.retailCart.guestItems : state.retailCart.items;
    return list.reduce((sum, item) => sum + item.quantity, 0);
  });
}

/* ---------------- pop-ups ---------------- */

function SellPop({ onNeedAuth }: { onNeedAuth: () => void }) {
  const ui = useUi();
  const { isAuthenticated } = useAuth();
  const seller = useSellerStatus();
  const rows: Array<{
    w: World;
    world: string;
    title: string;
    text: string;
    href: string;
  }> = [
    {
      w: 't',
      world: ui('Wholesale', 'Toptan'),
      title: seller.wholesaleRegistered ? ui('Wholesale panel', 'Toptan panelim') : ui('Become a supplier', 'Toptancı ol'),
      text: ui('Sell series and cases to shops', 'Seri ve koli sat, dükkânlara ulaş'),
      href: seller.wholesaleRegistered ? '/wholesale/dashboard' : '/wholesale/brands/register',
    },
    {
      w: 'p',
      world: ui('Retail', 'Perakende'),
      title: seller.retailRegistered ? ui('Retail panel', 'Mağaza panelim') : ui('Open your store', 'Mağazanı aç'),
      text: ui('Sell your brand piece by piece', 'Markanı tek parça satışa aç'),
      href: seller.retailRegistered ? '/retail/dashboard' : '/retail/brands/register',
    },
    {
      w: 's',
      world: ui('Social', 'Sosyal'),
      title: ui('Post a listing', 'İlan ver'),
      text: ui('Sell or swap what is in your closet', 'Dolabındakini sat ya da takasla'),
      href: '/social?sell=1',
    },
  ];
  return (
    <div className="gps-pop gps-sell-pop" role="menu">
      <p className="gps-pop-k">{ui('Where will you sell?', 'Nerede satacaksın?')}</p>
      {rows.map((r) => (
        <Link
          key={r.w}
          href={r.href}
          role="menuitem"
          className="gps-sell-row"
          data-w={r.w}
          onClick={(e) => {
            if (!isAuthenticated) {
              e.preventDefault();
              onNeedAuth();
            }
          }}
        >
          <span className="gps-sell-ic">
            <WorldGlyph world={r.w} size={18} />
          </span>
          <span>
            <em className="gps-sell-w">{r.world}</em>
            <b>{r.title}</b>
            <small>{r.text}</small>
          </span>
        </Link>
      ))}
    </div>
  );
}

function AccountPop({ world, onSizeFinder }: { world: World; onSizeFinder: () => void }) {
  const ui = useUi();
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const seller = useSellerStatus();
  const here = WORLD_HOME[world];

  if (!isAuthenticated || !user) {
    return (
      <div className="gps-pop gps-acc-pop" role="menu">
        <Link className="gps-btn gps-btn-dark" href={`/auth/login?redirect=${encodeURIComponent(here)}`}>
          {ui('Sign in', 'Giriş yap')}
        </Link>
        <Link className="gps-btn gps-btn-line" href={`/auth/signup?redirect=${encodeURIComponent(here)}`}>
          {ui('Create account', 'Üye ol')}
        </Link>
        <p className="gps-pop-note">
          <b>{ui('One account, three panels.', 'Tek üyelik, üç ayrı panel.')}</b>{' '}
          {ui(
            'Wholesale buying, retail orders and social listings are kept apart; one cart never mixes with another.',
            'Toptan alımların, perakende siparişlerin ve sosyal ilanların ayrı yönetilir; birinin sepeti ötekine karışmaz.',
          )}
        </p>
      </div>
    );
  }

  const worldLinks: Array<{ href: string; label: string; icon: ReactNode }> =
    world === 't'
      ? [
          {
            href: seller.wholesaleApproved ? '/wholesale/dashboard/my-orders' : '/wholesale/orders',
            label: ui('My orders', 'Siparişlerim'),
            icon: <Package size={16} />,
          },
          {
            href: seller.wholesaleApproved ? '/wholesale/dashboard/track-order' : '/wholesale/track-order',
            label: ui('Track order', 'Sipariş takibi'),
            icon: <Truck size={16} />,
          },
          {
            href: seller.wholesaleApproved ? '/wholesale/dashboard/favorites' : '/wholesale/favorites',
            label: ui('Favourites', 'Favorilerim'),
            icon: <Heart size={16} />,
          },
          {
            href: seller.wholesaleApproved ? '/wholesale/dashboard/profile' : '/wholesale/account',
            label: ui('Profile & saved details', 'Profil ve kayıtlı bilgiler'),
            icon: <UserRound size={16} />,
          },
        ]
      : world === 'p'
        ? [
            {
              href: '/retail/orders',
              label: ui('My orders', 'Siparişlerim'),
              icon: <Package size={16} />,
            },
            {
              href: '/retail/favourites',
              label: ui('Favourites', 'Favorilerim'),
              icon: <Heart size={16} />,
            },
          ]
        : [
            {
              href: '/social/account',
              label: ui('My account', 'Hesabım'),
              icon: <UserRound size={16} />,
            },
            {
              href: '/social/account?s=orders',
              label: ui('My orders', 'Siparişlerim'),
              icon: <Package size={16} />,
            },
            {
              href: '/social/settings',
              label: ui('Settings', 'Ayarlar'),
              icon: <ShieldCheck size={16} />,
            },
          ];

  const panels: Array<{ w: World; href: string; label: string }> = [
    {
      w: 't',
      href: seller.wholesaleRegistered ? '/wholesale/dashboard' : '/wholesale/orders',
      label: seller.wholesaleRegistered ? ui('Wholesale panel', 'Toptan panelim') : ui('Wholesale orders', 'Toptan siparişlerim'),
    },
    {
      w: 'p',
      href: seller.retailApproved ? '/retail/dashboard' : '/retail/orders',
      label: seller.retailApproved ? ui('Retail panel', 'Mağaza panelim') : ui('Retail orders', 'Perakende siparişlerim'),
    },
    {
      w: 's',
      href: '/social/account?s=items',
      label: ui('My listings and offers', 'İlanlarım ve tekliflerim'),
    },
  ];

  return (
    <div className="gps-pop gps-acc-pop" role="menu">
      <div className="gps-acc-who">
        <span className="gps-acc-av">{(user.name || user.email || 'G').trim().charAt(0).toUpperCase()}</span>
        <span className="min-w-0">
          <b>{user.name || user.email?.split('@')[0]}</b>
          <small>{user.email}</small>
        </span>
      </div>
      <ul className="gps-pop-links">
        {worldLinks.map((l) => (
          <li key={l.href}>
            <Link href={l.href} role="menuitem">
              {l.icon}
              {l.label}
            </Link>
          </li>
        ))}
        {world === 'p' ? (
          <li>
            <button type="button" role="menuitem" onClick={onSizeFinder}>
              <Check size={16} />
              {ui('Size finder', 'Numara bulucu')}
            </button>
          </li>
        ) : null}
      </ul>
      <ul className="gps-pop-links gps-pop-links--panels">
        {panels.map((p) => (
          <li key={p.w}>
            <Link href={p.href} role="menuitem" data-w={p.w}>
              <i className="gps-dot" />
              {p.label}
            </Link>
          </li>
        ))}
        {user.isAdmin ? (
          <li>
            <Link href="/admin" role="menuitem">
              <i className="gps-dot gps-dot--ink" />
              {ui('Admin panel', 'Yönetim paneli')}
            </Link>
          </li>
        ) : null}
      </ul>
      <button
        type="button"
        className="gps-btn gps-btn-line gps-btn-sm gps-acc-out"
        onClick={() => {
          logout();
          router.push('/');
        }}
      >
        {ui('Sign out', 'Çıkış yap')}
      </button>
    </div>
  );
}

function CartPop({ world, count, onOpen }: { world: World; count: number; onOpen: () => void }) {
  const ui = useUi();
  return (
    <div className="gps-pop gps-cart-pop">
      <div className="gps-cp-h">
        {ui('My cart', 'Sepetim')}
        <span>
          {count} {ui('items', 'ürün')}
        </span>
      </div>
      {count === 0 ? (
        <div className="gps-cp-empty">
          <ShoppingBag size={30} strokeWidth={1.6} aria-hidden="true" />
          <p>
            {ui(
              'Your cart is empty. Add series, single pieces and listings here.',
              'Sepetin boş. Toptan serileri, tek parçaları ve ilanları buraya ekleyebilirsin.',
            )}
          </p>
        </div>
      ) : (
        <div className="gps-cp-f">
          <button type="button" className="gps-btn gps-btn-dark" data-w={world} onClick={onOpen}>
            {ui('View cart', 'Sepete git')}
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------- header actions ---------------- */

/** TR / EN switch, shown as a segmented control beside the Sell button. */
function LangSwitch() {
  const { locale, setLocale } = useLocale();
  return (
    <div className="gps-lang" role="group" aria-label="Dil · Language">
      <button
        type="button"
        className={locale === 'tr' ? 'on' : undefined}
        aria-pressed={locale === 'tr'}
        onClick={() => setLocale('tr')}
        lang="tr"
      >
        TR
      </button>
      <button
        type="button"
        className={locale === 'en' ? 'on' : undefined}
        aria-pressed={locale === 'en'}
        onClick={() => setLocale('en')}
        lang="en"
      >
        EN
      </button>
    </div>
  );
}

function SocialIcons() {
  const ui = useUi();
  const { counts } = useSocial();
  return (
    <>
      <div className="gps-act gps-act--icon">
        <Link href="/social/notifications" aria-label={ui('Notifications', 'Bildirimler')}>
          <Bell size={21} strokeWidth={1.8} />
          <Count n={counts.notifications} />
        </Link>
      </div>
      <div className="gps-act gps-act--icon gps-act--msg">
        <Link href="/social/messages" aria-label={ui('Messages', 'Mesajlar')}>
          <MessageCircle size={21} strokeWidth={1.8} />
          <Count n={counts.messages} />
        </Link>
      </div>
    </>
  );
}

function SocialCartCount({ children }: { children: (n: number) => ReactNode }) {
  const { counts } = useSocial();
  return <>{children(counts.cart)}</>;
}

function HeaderActions({ world, home = false }: { world: World; home?: boolean }) {
  const ui = useUi();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, isAuthenticated, isLoading } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [retailCartOpen, setRetailCartOpen] = useState(false);
  const [sizeOpen, setSizeOpen] = useState(false);
  const wsCart = useAppSelector(selectCartTotalItems);
  const wsFavs = useAppSelector(selectFavouritesCount);
  const rtCart = useRetailCartCount();
  const rtFavs = useRetailFavCount();

  // The wholesale favourites badge needs the count on every wholesale page.
  useEffect(() => {
    if (world === 't' && isAuthenticated && !isLoading) dispatch(fetchFavouritesCount());
  }, [dispatch, world, isAuthenticated, isLoading]);

  const favHref = world === 'p' ? '/retail/favourites' : world === 's' ? '/social/account?s=saved' : '/wholesale/favorites';
  const favCount = world === 'p' ? rtFavs : world === 't' ? wsFavs : 0;
  const openCart = () => {
    // The retail drawer's styles live in the retail section, so the bridge page opens the cart page.
    if (home) router.push('/retail/cart');
    else if (world === 'p') setRetailCartOpen(true);
    else router.push(world === 's' ? '/social/cart' : '/wholesale/cart');
  };

  const cartButton = (n: number) => (
    <div className="gps-act">
      <button type="button" onClick={openCart} aria-label={ui('My cart', 'Sepetim')}>
        <ShoppingBag size={22} strokeWidth={1.8} />
        <Count n={n} />
      </button>
      <CartPop world={world} count={n} onOpen={openCart} />
    </div>
  );

  return (
    <div className="gps-acts">
      <LangSwitch />
      <div className="gps-act gps-act--sell">
        <button type="button" className="gps-btn-sell" aria-haspopup="menu">
          <Plus size={16} strokeWidth={2.4} />
          {ui('Sell', 'Sat')}
        </button>
        <SellPop onNeedAuth={() => setAuthOpen(true)} />
      </div>

      <div className="gps-act gps-act--acc">
        <button type="button" aria-haspopup="menu">
          <UserRound size={22} strokeWidth={1.8} />
          <span className="gps-two">
            <small>{ui('My account', 'Hesabım')}</small>
            {isAuthenticated && user ? user.name?.split(' ')[0] || ui('Account', 'Hesap') : ui('Sign in', 'Giriş yap')}
          </span>
        </button>
        <AccountPop world={world} onSizeFinder={() => (home ? router.push('/retail') : setSizeOpen(true))} />
      </div>

      {world === 's' ? <SocialIcons /> : null}

      {world !== 's' ? (
        <div className="gps-act gps-act--icon">
          <Link href={favHref} aria-label={ui('My favourites', 'Favorilerim')}>
            <Heart size={22} strokeWidth={1.8} />
            <Count n={favCount} />
          </Link>
        </div>
      ) : null}

      {world === 's' ? <SocialCartCount>{(n) => cartButton(n)}</SocialCartCount> : cartButton(world === 'p' ? rtCart : wsCart)}

      <AuthRequiredModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        title={ui('Sign in to sell', 'Satmak için giriş yap')}
        message={ui(
          'Create a free account or sign in to open a store, become a supplier or post a listing.',
          'Mağaza açmak, toptancı olmak ya da ilan vermek için ücretsiz üye ol veya giriş yap.',
        )}
      />
      {world === 'p' && !home ? (
        <>
          <RetailCartDrawer open={retailCartOpen} onClose={() => setRetailCartOpen(false)} />
          <SizeFinderModal open={sizeOpen} onClose={() => setSizeOpen(false)} />
        </>
      ) : null}
    </div>
  );
}

/* ---------------- the three world tabs ---------------- */

function WorldTabs({ world }: { world: World | null }) {
  const ui = useUi();
  const router = useRouter();
  // The clicked bar lights up at once (tint + underline slide in) while the next page loads.
  const [picked, setPicked] = useState<World | null>(null);
  // After a bar click, the new page replays the prototype's flash + pulse on the bars.
  const [enter, setEnter] = useState(false);
  useEffect(() => {
    setPicked(null);
    let from: string | null = null;
    try {
      from = sessionStorage.getItem(WORLD_ANIM_KEY);
      sessionStorage.removeItem(WORLD_ANIM_KEY);
    } catch {
      /* storage blocked */
    }
    if (!from || from === world) return;
    setEnter(true);
    const t = window.setTimeout(() => setEnter(false), 1300);
    return () => window.clearTimeout(t);
  }, [world]);
  const active = picked || world;
  const tabs: Array<{ w: World; name: string; sub: string; note: string }> = [
    {
      w: 't',
      name: ui('Wholesale', 'Toptan'),
      sub: ui('For your shop · series and cases', 'Mağazan için · seri ve paket'),
      note: ui('Verified, invoiced suppliers', 'Doğrulanmış, faturalı toptancılar'),
    },
    {
      w: 'p',
      name: ui('Retail', 'Perakende'),
      sub: ui('For yourself · single pieces', 'Kendin için · tek parça'),
      note: ui('Brand stores, fast delivery', 'Marka mağazaları, hızlı kargo'),
    },
    {
      w: 's',
      name: ui('Social', 'Sosyal'),
      sub: ui('From people · second-hand, swap, live', 'İnsanlardan · ikinci el, takas, canlı'),
      note: ui('Live shopping and swaps', 'Canlı yayın ve takas'),
    },
  ];
  const go = (e: MouseEvent<HTMLAnchorElement>, t: (typeof tabs)[number]) => {
    if (t.w === world) return;
    // New tab / window clicks keep the browser's normal behaviour.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    setPicked(t.w);
    try {
      sessionStorage.setItem(WORLD_ANIM_KEY, world || 'home');
    } catch {
      /* storage blocked */
    }
    const href = WORLD_HOME[t.w];
    const played = playWorldWipe({
      world: t.w,
      from: e.currentTarget,
      name: t.name,
      sub: t.sub,
      iconSvg: e.currentTarget.querySelector('.gps-wt-ic svg, .gps-wsw-ic svg')?.outerHTML,
      href,
      navigate: () => router.push(href),
    });
    if (played) e.preventDefault();
  };

  // Inside a world: a small segmented switcher, rendered at the start of the category row.
  if (world) {
    return (
      <nav className="gps-wsw" aria-label={ui('Marketplaces', 'Pazaryerleri')}>
        {tabs.map((t) => {
          const on = t.w === active;
          return (
            <Link
              key={t.w}
              href={WORLD_HOME[t.w]}
              className={`gps-wsw-it${on ? ' on' : ''}`}
              data-w={t.w}
              title={t.sub}
              aria-current={t.w === world ? 'page' : undefined}
              onClick={(e) => go(e, t)}
            >
              <span className="gps-wsw-ic">
                <WorldGlyph world={t.w} size={14} />
              </span>
              <span className="gps-wsw-lb">{t.name}</span>
              {t.w === 's' ? <i className="gps-wsw-live" aria-hidden="true" /> : null}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="gps-worlds">
      <div className="gps-wrap">
        <nav
          className={`gps-worlds-in${enter ? ' gps-enter' : ''}${picked ? ' gps-picking' : ''}`}
          aria-label={ui('Marketplaces', 'Pazaryerleri')}
        >
          {tabs.map((t) => {
            const on = t.w === active;
            return (
              <Link
                key={t.w}
                href={WORLD_HOME[t.w]}
                className={`gps-wt${on ? ' on' : ''}`}
                data-w={t.w}
                aria-current={t.w === world ? 'page' : undefined}
                onClick={(e) => go(e, t)}
              >
                <span className="gps-wt-ic">
                  <WorldGlyph world={t.w} size={20} />
                </span>
                <span className="gps-wt-tx">
                  <b>{t.name}</b>
                  <small>{t.sub}</small>
                  <em>{t.note}</em>
                </span>
                {on ? (
                  <span className="gps-wt-ck" aria-hidden="true">
                    <Check size={14} strokeWidth={3} />
                  </span>
                ) : (
                  <ArrowRight className="gps-wt-go" size={18} aria-hidden="true" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

/* ---------------- mobile drawer ---------------- */

function MobileMenu({ world, open, onClose }: { world: World | null; open: boolean; onClose: () => void }) {
  const utility = useUtilityLinks();
  const ui = useUi();
  const pathname = usePathname();
  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const groups: Record<World, Array<[string, string]>> = {
    t: [
      ['/wholesale/products', ui('All products', 'Tüm ürünler')],
      ['/wholesale/new-arrivals', ui('New arrivals', 'Yeni gelenler')],
      ['/wholesale/popular', ui('Best sellers', 'Çok satanlar')],
      ['/wholesale/sale', ui('Sale', 'İndirim')],
      ['/wholesale/brands', ui('Suppliers', 'Toptancılar')],
      ['/wholesale/rfq', ui('Request a quote', 'Teklif iste')],
    ],
    p: [
      ['/retail/products', ui('Explore', 'Keşfet')],
      ['/retail/categories', ui('Categories', 'Kategoriler')],
      ['/retail/products?sort=sale', ui('Deals', 'Fırsatlar')],
      ['/retail/brands', ui('Brands', 'Markalar')],
      ['/retail/swap', ui('Swap', 'Takas')],
    ],
    s: [
      ['/social', ui('Home', 'Ana sayfa')],
      ['/social/explore', ui('Explore', 'Keşfet')],
      ['/social/shop', ui('Shop', 'Mağaza')],
      ['/social/live', ui('Live', 'Canlı yayınlar')],
      ['/social/exchange', ui('Swap', 'Takas')],
      ['/social/learn', ui('Learn', 'Öğren')],
      ['/social/messages', ui('Messages', 'Mesajlar')],
    ],
  };

  return (
    <div className={`gps-mm${open ? ' open' : ''}`} aria-hidden={!open}>
      <button type="button" className="gps-mm-ov" aria-label={ui('Close menu', 'Menüyü kapat')} onClick={onClose} tabIndex={-1} />
      <aside className="gps-mm-panel" role="dialog" aria-modal="true" aria-label={ui('Menu', 'Menü')}>
        <div className="gps-mm-h">
          <SiteLogo />
          <button type="button" onClick={onClose} aria-label={ui('Close menu', 'Menüyü kapat')}>
            <X size={22} />
          </button>
        </div>
        <div className="gps-mm-lang">
          <span>{ui('Language', 'Dil')}</span>
          <LangSwitch />
        </div>
        <div className="gps-mm-worlds">
          {(['t', 'p', 's'] as World[]).map((w) => (
            <Link key={w} href={WORLD_HOME[w]} data-w={w} className={w === world ? 'on' : undefined}>
              <span className="gps-wt-ic">
                <WorldGlyph world={w} size={16} />
              </span>
              {w === 't' ? ui('Wholesale', 'Toptan') : w === 'p' ? ui('Retail', 'Perakende') : ui('Social', 'Sosyal')}
            </Link>
          ))}
        </div>
        <ul className="gps-mm-links">
          {groups[world || 'p'].map(([href, label]) => (
            <li key={href}>
              <Link href={href}>
                {label}
                <ArrowRight size={16} />
              </Link>
            </li>
          ))}
        </ul>
        <ul className="gps-mm-links gps-mm-links--soft">
          {utility.map((l) => (
            <li key={l.href}>
              <Link href={l.href}>{l.label}</Link>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

/* ---------------- header ---------------- */

/** `world` is null on the bridge page (/), which belongs to no world. */
export default function SiteHeader({ world }: { world: World | null }) {
  const ui = useUi();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  return (
    <>
      <UtilityBar />
      <header className="gps-hdr">
        <div className="gps-wrap gps-hdr-in">
          <button type="button" className="gps-burger" aria-label={ui('Open menu', 'Menüyü aç')} onClick={() => setMenuOpen(true)}>
            <Menu size={22} />
          </button>
          <SiteLogo />
          <SiteSearch world={world || 'p'} home={!world} />
          <HeaderActions world={world || 'p'} home={!world} />
        </div>
      </header>
      {world ? <CategoryBar world={world} lead={<WorldTabs world={world} />} /> : <WorldTabs world={null} />}
      <MobileMenu world={world} open={menuOpen} onClose={closeMenu} />
    </>
  );
}

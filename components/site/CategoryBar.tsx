'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeftRight, BadgeCheck, ChevronRight, FileText, LayoutGrid, MessageCircle, Plus, Zap } from 'lucide-react';
import { useUi } from '@/components/i18n/UiText';
import { TranslatedText } from '@/components/i18n/TranslatedText';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCategories, selectCategoriesFor, shouldFetchCategoriesFor } from '@/store/slices/categoriesSlice';
import { useSocial } from '@/components/social2/SocialContext';
import { MegaCats, MegaItem, type MegaLink } from './MegaNav';
import type { World } from './site-chrome';

const isOn = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/** The marketplace switcher, placed at the start of the category row so the header has one bar, not two. */
function Lead({ lead }: { lead?: ReactNode }) {
  if (!lead) return null;
  return (
    <>
      <div className="gps-cat-lead">
        {lead}
        <span className="gps-cat-div" aria-hidden="true" />
      </div>
    </>
  );
}

const rowClass = (lead?: ReactNode) => `gps-cat-in${lead ? ' gps-cat-in--lead' : ''}`;

/* ---------------- wholesale ---------------- */

function WholesaleBar({ lead }: { lead?: ReactNode }) {
  const ui = useUi();
  const pathname = usePathname() || '';
  const dispatch = useAppDispatch();
  const categories = useAppSelector(selectCategoriesFor('wholesale'));
  const shouldFetch = useAppSelector(shouldFetchCategoriesFor('wholesale'));

  useEffect(() => {
    if (shouldFetch) dispatch(fetchCategories('wholesale'));
  }, [dispatch, shouldFetch]);

  type Cat = {
    name: string;
    slug: string;
    subcategories?: Array<{ id: string; name: string }>;
  };
  const cats = categories as unknown as Cat[];
  const menu = (re: RegExp) => {
    const c = cats.find((x) => re.test(x.name));
    if (!c) return undefined;
    const href = `/wholesale/products?category=${c.slug}`;
    return {
      href,
      links: (c.subcategories || []).map((s) => ({
        href: `${href}&subcategoryId=${s.id}`,
        label: <TranslatedText text={s.name} />,
      })),
    };
  };
  const real = {
    ayakkabi: menu(/foot|shoe|ayakkab/i),
    kozmetik: menu(/beaut|cosm|kozm/i),
  };

  const all: MegaLink[] = [
    {
      href: '/wholesale/new-arrivals',
      label: ui('New arrivals', 'Yeni gelenler'),
      strong: true,
    },
    {
      href: '/wholesale/popular',
      label: ui('Best sellers', 'Çok satanlar'),
      strong: true,
    },
    { href: '/wholesale/sale', label: ui('Sale', 'İndirim'), strong: true },
    ...cats.flatMap((c) => [
      {
        href: `/wholesale/products?category=${c.slug}`,
        label: <TranslatedText text={c.name} />,
        strong: true,
      },
      ...(c.subcategories || []).slice(0, 8).map((s) => ({
        href: `/wholesale/products?category=${c.slug}&subcategoryId=${s.id}`,
        label: <TranslatedText text={s.name} />,
      })),
    ]),
  ];

  return (
    <div className={rowClass(lead)}>
      <Lead lead={lead} />
      <MegaItem
        w="t"
        first
        href="/wholesale/products"
        all="/wholesale/products"
        icon={<LayoutGrid size={15} />}
        label={ui('All categories', 'Tüm kategoriler')}
        links={all}
        img="1587293852726-70cdb56c2866"
        promo={[
          ui('Winter series in stock', 'Kış serileri depoda'),
          ui('From verified suppliers, invoiced', 'Doğrulanmış toptancılardan, faturalı'),
        ]}
      />
      <MegaCats w="t" real={real} />
      <span className="gps-cat-sp" />
      <Link href="/wholesale/rfq" className={`gps-ci${isOn(pathname, '/wholesale/rfq') ? ' on' : ''}`}>
        <FileText size={15} />
        {ui('Request a quote', 'Teklif iste')}
      </Link>
      <Link href="/wholesale/brands" className={`gps-ci${isOn(pathname, '/wholesale/brands') ? ' on' : ''}`}>
        <BadgeCheck size={15} />
        {ui('Suppliers', 'Toptancılar')}
      </Link>
    </div>
  );
}

/* ---------------- retail ---------------- */

function RetailBar({ lead }: { lead?: ReactNode }) {
  const ui = useUi();
  const pathname = usePathname() || '';
  return (
    <div className={rowClass(lead)}>
      <Lead lead={lead} />
      <Link href="/retail/categories" className={`gps-ci${isOn(pathname, '/retail/categories') ? ' on' : ''}`}>
        <LayoutGrid size={15} />
        {ui('All categories', 'Tüm kategoriler')}
      </Link>
      <MegaCats w="p" />
      <span className="gps-cat-sp" />
      <Link href="/retail/products?sort=sale" className="gps-ci hot">
        <Zap size={15} />
        {ui('Deals', 'Fırsatlar')}
      </Link>
      <Link href="/retail/swap" className={`gps-ci swap${isOn(pathname, '/retail/swap') ? ' on' : ''}`}>
        <ArrowLeftRight size={15} />
        {ui('Swap your items', 'Eşyanı takasla')}
      </Link>
    </div>
  );
}

/* ---------------- social ---------------- */

function SocialBar({ lead }: { lead?: ReactNode }) {
  const ui = useUi();
  const pathname = usePathname() || '';
  const { counts } = useSocial();
  const links: MegaLink[] = [
    { href: '/social?feed=1', label: ui('Community', 'Topluluk') },
    { href: '/social/explore', label: ui('Explore', 'Keşfet') },
    { href: '/social/reels', label: ui('Reels', 'Reels') },
    { href: '/social/shop', label: ui('Shop', 'Mağaza') },
    {
      href: '/social/exchange',
      label: ui('Swap', 'Takas'),
      badge: counts.swap_offers,
    },
    {
      href: '/social/learn',
      label: ui('Learn', 'Öğren'),
      badge: counts.lessons,
    },
    {
      href: '/social/messages',
      label: ui('Messages', 'Mesajlar'),
      badge: counts.messages,
    },
  ];
  return (
    <div className={rowClass(lead)}>
      <Lead lead={lead} />
      <MegaItem
        w="s"
        first
        href="/social/explore"
        all="/social/shop"
        icon={<LayoutGrid size={15} />}
        label={ui('Discover', 'Keşfet')}
        links={links}
        img="1520006403909-838d6b92c22e"
        promo={[
          ui('Posting is free', 'İlan vermek ücretsiz'),
          ui('Take a photo, set a price, collect offers', 'Fotoğrafla, fiyat koy, teklifleri topla'),
        ]}
      />
      <MegaCats w="s" />
      <span className="gps-cat-sp" />
      <Link href="/social/messages" className={`gps-ci${pathname.startsWith('/social/messages') ? ' on' : ''}`}>
        <MessageCircle size={15} />
        {ui('Messages', 'Mesajlar')}
        {counts.messages ? <em className="gps-ci-badge">{counts.messages > 9 ? '9+' : counts.messages}</em> : null}
      </Link>
      <Link href="/social/live" className={`gps-ci live${pathname.startsWith('/social/live') ? ' on' : ''}`}>
        <i className="gps-livedot" aria-hidden="true" />
        {ui('Live now', 'Canlı yayınlar')}
      </Link>
      <Link href={`${pathname || '/social'}?sell=1`} className="gps-ci">
        <Plus size={15} />
        {ui('Post a listing', 'İlan ver')}
      </Link>
    </div>
  );
}

/**
 * With the switcher in front, the row is longer than the page, so it scrolls sideways.
 * A right arrow shows when there is more to see (a mouse can't swipe), and the wheel scrolls it too.
 */
function useRowScroll(enabled: boolean) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ left: false, right: false, lead: 0 });

  const measure = useCallback(() => {
    const row = wrapRef.current?.querySelector<HTMLElement>('.gps-cat-in');
    if (!row) return;
    const lead = row.querySelector<HTMLElement>('.gps-cat-lead')?.offsetWidth ?? 0;
    const max = row.scrollWidth - row.clientWidth;
    const next = { left: row.scrollLeft > 2, right: row.scrollLeft < max - 2, lead };
    setEdge((prev) => (prev.left === next.left && prev.right === next.right && prev.lead === next.lead ? prev : next));
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const row = wrapRef.current?.querySelector<HTMLElement>('.gps-cat-in');
    if (!row) return;
    measure();
    const onWheel = (e: WheelEvent) => {
      // Turn a plain vertical wheel into sideways scrolling, only while the row can still move.
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const max = row.scrollWidth - row.clientWidth;
      if (max <= 0) return;
      if ((e.deltaY < 0 && row.scrollLeft <= 0) || (e.deltaY > 0 && row.scrollLeft >= max)) return;
      e.preventDefault();
      row.scrollLeft += e.deltaY;
    };
    const ro = new ResizeObserver(measure);
    ro.observe(row);
    Array.from(row.children).forEach((c) => ro.observe(c));
    row.addEventListener('scroll', measure, { passive: true });
    row.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      ro.disconnect();
      row.removeEventListener('scroll', measure);
      row.removeEventListener('wheel', onWheel);
    };
  }, [enabled, measure]);

  const nudge = (dir: 1 | -1) => {
    const row = wrapRef.current?.querySelector<HTMLElement>('.gps-cat-in');
    if (row) row.scrollBy({ left: dir * Math.max(200, (row.clientWidth - edge.lead) * 0.7), behavior: 'smooth' });
  };
  return { wrapRef, edge, nudge };
}

export default function CategoryBar({ world, lead }: { world: World; lead?: ReactNode }) {
  const ui = useUi();
  const { wrapRef, edge, nudge } = useRowScroll(Boolean(lead));
  return (
    <nav className="gps-catnav" aria-label={ui('Categories', 'Kategoriler')}>
      <div className={`gps-wrap${lead ? ' gps-cat-wrap' : ''}`} ref={wrapRef}>
        {world === 't' ? <WholesaleBar lead={lead} /> : world === 'p' ? <RetailBar lead={lead} /> : <SocialBar lead={lead} />}
        {lead && edge.right ? (
          <button
            type="button"
            className="gps-cat-arr gps-cat-arr--r"
            onClick={() => nudge(1)}
            aria-label={ui('Scroll categories right', 'Kategorileri sağa kaydır')}
          >
            <ChevronRight size={18} />
          </button>
        ) : null}
      </div>
    </nav>
  );
}

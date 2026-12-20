'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import {
  ArrowLeftRight,
  ClipboardList,
  Compass,
  GraduationCap,
  Heart,
  Home,
  LayoutGrid,
  MessageCircle,
  PlaySquare,
  Plus,
  Radio,
  Shirt,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useUi } from '@/components/i18n/UiText';
import type { World } from './site-chrome';

type Item = { href: string; en: string; tr: string; icon: ReactNode; match: (p: string) => boolean; live?: boolean };

const starts = (...prefixes: string[]) => (p: string) => prefixes.some((x) => p === x || p.startsWith(x + '/'));

const ITEMS: Record<World, Item[][]> = {
  t: [
    [
      { href: '/wholesale', en: 'Home', tr: 'Ana sayfa', icon: <Home size={20} />, match: (p) => p === '/wholesale' },
      { href: '/wholesale/products', en: 'Explore', tr: 'Keşfet', icon: <Compass size={20} />, match: starts('/wholesale/products', '/wholesale/search', '/wholesale/popular') },
      { href: '/wholesale/new-arrivals', en: 'New', tr: 'Yeni', icon: <Sparkles size={20} />, match: starts('/wholesale/new-arrivals') },
      { href: '/wholesale/brands', en: 'Suppliers', tr: 'Tedarikçiler', icon: <LayoutGrid size={20} />, match: starts('/wholesale/brands') },
    ],
    [
      { href: '/wholesale/favorites', en: 'Favourites', tr: 'Favoriler', icon: <Heart size={20} />, match: starts('/wholesale/favorites') },
      { href: '/wholesale/orders', en: 'My orders', tr: 'Siparişlerim', icon: <Truck size={20} />, match: starts('/wholesale/orders', '/wholesale/track-order') },
      { href: '/wholesale/rfq', en: 'Request quote', tr: 'Teklif iste', icon: <ClipboardList size={20} />, match: starts('/wholesale/rfq') },
    ],
  ],
  p: [
    [
      { href: '/retail', en: 'Home', tr: 'Ana sayfa', icon: <Home size={20} />, match: (p) => p === '/retail' },
      { href: '/retail/products', en: 'Explore', tr: 'Keşfet', icon: <Compass size={20} />, match: starts('/retail/products') },
      { href: '/retail/categories', en: 'Categories', tr: 'Kategoriler', icon: <LayoutGrid size={20} />, match: starts('/retail/categories') },
      { href: '/retail/swap', en: 'Swap', tr: 'Takas', icon: <ArrowLeftRight size={20} />, match: starts('/retail/swap') },
    ],
    [
      { href: '/retail/favourites', en: 'Favourites', tr: 'Favoriler', icon: <Heart size={20} />, match: starts('/retail/favourites') },
      { href: '/retail/orders', en: 'My orders', tr: 'Siparişlerim', icon: <Truck size={20} />, match: starts('/retail/orders') },
    ],
  ],
  s: [
    [
      { href: '/social', en: 'Feed', tr: 'Akış', icon: <PlaySquare size={20} />, match: (p) => p === '/social' },
      { href: '/social/explore', en: 'Explore', tr: 'Keşfet', icon: <Compass size={20} />, match: starts('/social/explore', '/social/reels', '/social/search') },
      { href: '/social/live', en: 'Live', tr: 'Canlı', icon: <Radio size={20} />, match: starts('/social/live'), live: true },
      { href: '/social/exchange', en: 'Swap', tr: 'Takas', icon: <ArrowLeftRight size={20} />, match: starts('/social/exchange') },
      { href: '/social/learn', en: 'Learn', tr: 'Öğren', icon: <GraduationCap size={20} />, match: starts('/social/learn') },
    ],
    [
      { href: '/social/closet', en: 'My closet', tr: 'Dolabım', icon: <Shirt size={20} />, match: starts('/social/closet') },
      { href: '/social/messages', en: 'Messages', tr: 'Mesajlar', icon: <MessageCircle size={20} />, match: starts('/social/messages') },
    ],
  ],
};

const SELL: Record<World, string> = {
  t: '/wholesale/brands/register',
  p: '/retail/brands/register',
  s: '/social?sell=1',
};

/** Left icon rail for the storefront worlds: icon tile with the label under it. */
export default function WorldRail({ world }: { world: World }) {
  const ui = useUi();
  const pathname = usePathname() || '';
  const groups = ITEMS[world];
  return (
    <aside className="gpr" data-w={world} aria-label={ui('Section menu', 'Bölüm menüsü')}>
      <nav className="gpr-in">
        {groups.map((group, gi) => (
          <div className="gpr-grp" key={gi}>
            {group.map((it) => {
              const on = it.match(pathname);
              return (
                <Link key={it.href} href={it.href} className="gpr-it" aria-current={on ? 'page' : undefined}>
                  <span className="gpr-ico">
                    {it.icon}
                    {it.live ? <i className="gpr-live" aria-hidden /> : null}
                  </span>
                  <span className="gpr-lb">{ui(it.en, it.tr)}</span>
                </Link>
              );
            })}
          </div>
        ))}
        <Link href={SELL[world]} className="gpr-it gpr-sell">
          <span className="gpr-ico">
            <Plus size={20} />
          </span>
          <span className="gpr-lb">{ui('Sell', 'Sat')}</span>
        </Link>
      </nav>
    </aside>
  );
}

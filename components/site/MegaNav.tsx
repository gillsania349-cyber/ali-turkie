'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useUi } from '@/components/i18n/UiText';
import { Ph } from './world-home';
import { WorldGlyph } from './WorldGlyph';
import type { World } from './site-chrome';

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=600&h=440&q=72`;

/** "English|Turkish|search word" */
type L = string;
export type MegaCat = {
  key: string;
  en: string;
  tr: string;
  links: Record<World, L[]>;
  /** where the category name and "See all" go */
  q: string;
  retailHref?: string;
  img: string;
  promo: [string, string, string, string];
};

/** Categories, links and promo cards of the v4.15 menu. */
export const MEGA: MegaCat[] = [
  {
    key: 'kadin', en: 'Women', tr: 'Kadın', q: 'kadın', retailHref: '/retail/products?gender=kadin', img: '1618244985759-a8a1dc26bce3',
    promo: ['Coat season', 'Kaban sezonu', 'Series, single pieces and second-hand', 'Seri, tek parça ve ikinci el'],
    links: {
      t: ['Dress series|Elbise serileri|elbise', 'Knitwear packs|Triko paketleri|triko', 'Blouse and shirt series|Bluz ve gömlek serileri|gömlek', 'Mixed case|Karma koli|karma', 'Plus-size series|Büyük beden serileri|büyük beden'],
      p: ['Dresses|Elbise|elbise', 'Blouses and shirts|Bluz ve gömlek|gömlek', 'Coats and jackets|Mont ve kaban|mont', 'Trousers and skirts|Pantolon ve etek|pantolon', 'Plus size|Büyük beden|büyük beden'],
      s: ['Second-hand dresses|İkinci el elbise|elbise', 'With tags|Etiketli ürünler|etiketli', 'Open to swap|Takasa açık|@/social/exchange', 'Live now|Canlı yayında|@/social/live'],
    },
  },
  {
    key: 'erkek', en: 'Men', tr: 'Erkek', q: 'erkek', retailHref: '/retail/products?gender=erkek', img: '1776843370483-4f793bc14739',
    promo: ['Suede and leather jackets', 'Süet ve deri ceketler', 'Up to 30% off', '%30’a varan indirim'],
    links: {
      t: ['Shirt series|Gömlek serileri|gömlek', 'T-shirt packs|Tişört paketleri|tişört', 'Tracksuit packs|Eşofman paketleri|eşofman', 'Coat series|Mont serileri|mont', 'Mixed case|Karma koli|karma'],
      p: ['Shirts|Gömlek|gömlek', 'T-shirts and polos|Tişört ve polo|tişört', 'Jackets and coats|Ceket ve mont|ceket', 'Trousers and jeans|Pantolon ve kot|pantolon', 'Shoes|Ayakkabı|@/retail/products?kategori=ayakkabi&gender=erkek'],
      s: ['Second-hand jackets|İkinci el ceket|ceket', 'Vintage|Vintage|vintage', 'Open to swap|Takasa açık|@/social/exchange', 'Live now|Canlı yayında|@/social/live'],
    },
  },
  {
    key: 'cocuk', en: 'Kids and baby', tr: 'Çocuk ve bebek', q: 'çocuk', retailHref: '/retail/products?gender=cocuk', img: '1766918780914-e19d9de76d85',
    promo: ['Baby sets', 'Bebek setleri', 'Organic cotton, pack of 3', 'Organik pamuk, 3’lü paket'],
    links: {
      t: ['Baby set packs|Bebek set paketleri|bebek', 'Kids’ tracksuit series|Çocuk eşofman serileri|çocuk', 'School series|Okul serileri|okul', 'Mixed case|Karma koli|karma'],
      p: ['Baby|Bebek|bebek', 'Girls|Kız çocuk|kız', 'Boys|Erkek çocuk|erkek çocuk', 'Kids’ shoes|Çocuk ayakkabı|@/retail/products?kategori=ayakkabi&gender=cocuk'],
      s: ['Gently used baby items|Az kullanılmış bebek ürünleri|bebek', 'Open to swap|Takasa açık|@/social/exchange', 'Toys and books|Oyuncak ve kitap|oyuncak'],
    },
  },
  {
    key: 'ayakkabi', en: 'Shoes', tr: 'Ayakkabı', q: 'ayakkabı', retailHref: '/retail/products?kategori=ayakkabi', img: '1616406432452-07bc5938759d',
    promo: ['Loafer week', 'Loafer haftası', 'Series, single pairs and second-hand', 'Seri, tek çift ve ikinci el'],
    links: {
      t: ['Assorted 6-piece series|6’lı asorti seriler|asorti', 'Women’s shoe series|Kadın ayakkabı serileri|women', 'Men’s shoe series|Erkek ayakkabı serileri|men', 'Kids’ shoe series|Çocuk ayakkabı serileri|çocuk', 'Boot series|Bot ve çizme serileri|bot'],
      p: ['Sneakers|Sneaker|sneaker', 'Loafers and classics|Loafer ve makosen|classic', 'Boots|Bot ve çizme|boot', 'Heels|Topuklu|heel', 'Slippers and sandals|Terlik ve sandalet|sandal', 'Outdoor|Outdoor|outdoor'],
      s: ['Second-hand shoes|İkinci el ayakkabı|ayakkabı', 'Vintage|Vintage|vintage', 'Open to swap|Takasa açık|@/social/exchange', 'Live now|Canlı yayında|@/social/live'],
    },
  },
  {
    key: 'canta', en: 'Bags and accessories', tr: 'Çanta ve aksesuar', q: 'çanta', retailHref: '/retail/products?search=bag', img: '1598532163257-ae3c6b2524b6',
    promo: ['Leather bags', 'Deri çantalar', 'Genuine leather, made in Gedikpaşa', 'Hakiki deri, Gedikpaşa üretimi'],
    links: {
      t: ['12-piece bag cases|12’li çanta kolileri|çanta', 'Wallet packs|Cüzdan paketleri|cüzdan', 'Belt series|Kemer serileri|kemer', 'Scarf and shawl packs|Şal ve eşarp paketleri|şal'],
      p: ['Handbags|El çantası|el çantası', 'Shoulder bags|Omuz çantası|omuz çantası', 'Backpacks|Sırt çantası|sırt çantası', 'Wallets|Cüzdan|cüzdan', 'Belts|Kemer|kemer'],
      s: ['Second-hand bags|İkinci el çanta|çanta', 'Vintage accessories|Vintage aksesuar|vintage', 'Open to swap|Takasa açık|@/social/exchange'],
    },
  },
  {
    key: 'dis', en: 'Outerwear', tr: 'Dış giyim', q: 'mont', img: '1591047139829-d91aecb6caea',
    promo: ['Winter coats', 'Kış montları', 'New wholesale series', 'Toptanda yeni seriler'],
    links: {
      t: ['Puffer series|Mont serileri|mont', 'Coat series|Kaban serileri|kaban', 'Leather jacket series|Deri ceket serileri|deri ceket', 'Raincoat packs|Yağmurluk paketleri|yağmurluk'],
      p: ['Puffers|Mont|mont', 'Coats|Kaban|kaban', 'Leather jackets|Deri ceket|deri ceket', 'Denim jackets|Kot ceket|kot ceket', 'Gilets|Yelek|yelek'],
      s: ['Second-hand coats|İkinci el mont|mont', 'Coats to swap|Takaslık mont|@/social/exchange', 'Live now|Canlı yayında|@/social/live'],
    },
  },
  {
    key: 'kozmetik', en: 'Cosmetics', tr: 'Kozmetik', q: 'kozmetik', retailHref: '/retail/products?kategori=guzellik', img: '1608571423902-eed4a5ad8108',
    promo: ['Skin care', 'Cilt bakımı', 'Daily care, trusted brands', 'Günlük bakım, güvenilir markalar'],
    links: {
      t: ['Cosmetics cases|Kozmetik kolileri|kozmetik', 'Perfume series|Parfüm serileri|parfüm', 'Skin care packs|Cilt bakım paketleri|cilt'],
      p: ['Skin care|Cilt bakımı|cilt', 'Make-up|Makyaj|makyaj', 'Perfume|Parfüm|parfüm', 'Hair care|Saç bakımı|saç', 'Personal care|Kişisel bakım|bakım'],
      s: ['Unopened items|Açılmamış ürünler|kozmetik', 'Open to swap|Takasa açık|@/social/exchange'],
    },
  },
  {
    key: 'spor', en: 'Sportswear', tr: 'Spor ve eşofman', q: 'spor', img: '1556821840-3a63f95609a7',
    promo: ['Sweatshirt season', 'Sweatshirt sezonu', 'Tracksuits, leggings and more', 'Eşofman, tayt ve daha fazlası'],
    links: {
      t: ['Tracksuit packs|Eşofman takım paketleri|eşofman', 'Legging series|Tayt serileri|tayt', 'Sports T-shirt packs|Spor tişört paketleri|spor'],
      p: ['Tracksuits|Eşofman takımı|eşofman', 'Sweatshirts|Sweatshirt|sweatshirt', 'Leggings|Tayt|tayt', 'Sports shoes|Spor ayakkabı|sneaker'],
      s: ['Second-hand sportswear|İkinci el spor giyim|spor', 'Open to swap|Takasa açık|@/social/exchange'],
    },
  },
];

const search = (w: World, q: string) =>
  w === 't' ? `/wholesale/products?search=${encodeURIComponent(q)}` : w === 'p' ? `/retail/products?search=${encodeURIComponent(q)}` : `/social/explore?q=${encodeURIComponent(q)}`;

export type MegaLink = { href: string; label: ReactNode; strong?: boolean; badge?: number };

/**
 * One item of the category bar with its hover panel: world icon and title, link
 * columns, and a photo card on the right. Links close the panel.
 */
export function MegaItem({
  w,
  href,
  label,
  icon,
  title,
  links,
  all,
  img,
  promo,
  on,
  first,
}: {
  w: World;
  href: string;
  label: ReactNode;
  icon?: ReactNode;
  title?: ReactNode;
  links: MegaLink[];
  all?: string;
  img: string;
  promo: [string, string];
  on?: boolean;
  first?: boolean;
}) {
  const ui = useUi();
  const pathname = usePathname();
  const [shut, setShut] = useState(false);
  useEffect(() => setShut(false), [pathname]);
  const close = () => {
    setShut(true);
    (document.activeElement as HTMLElement | null)?.blur?.();
  };
  const name = w === 't' ? ui('Wholesale', 'Toptan') : w === 'p' ? ui('Retail', 'Perakende') : ui('Social', 'Sosyal');
  const note =
    w === 't' ? ui('series, packs, cases', 'seri, paket, koli') : w === 'p' ? ui('single pieces, fast delivery', 'tek parça, hızlı kargo') : ui('second-hand, swap, live', 'ikinci el, takas, canlı');
  return (
    <div className={`gps-mi${shut ? ' shut' : ''}${first ? ' first' : ''}`} data-w={w} onMouseLeave={() => setShut(false)}>
      <Link href={href} className={`gps-ci${on ? ' on' : ''}`} aria-haspopup="true" onClick={close}>
        {icon}
        {label}
      </Link>
      <div className="gps-mg">
        <div className="gps-mg-col">
          <div className="gps-mg-h">
            <span className="ico">
              <WorldGlyph world={w} size={14} />
            </span>
            <span>
              <b>{title ?? label}</b>
              <small>
                {name} · {note}
              </small>
            </span>
          </div>
          <ul>
            {links.map((l, i) => (
              <li key={`${l.href}-${i}`}>
                <Link href={l.href} onClick={close}>
                  {l.strong ? <b>{l.label}</b> : l.label}
                  {l.badge ? <em className="gps-ci-badge">{l.badge > 9 ? '9+' : l.badge}</em> : null}
                </Link>
              </li>
            ))}
            {all ? (
              <li>
                <Link href={all} onClick={close}>
                  <b>{ui('See all', 'Tümünü gör')}</b>
                </Link>
              </li>
            ) : null}
          </ul>
        </div>
        <Link href={all || href} className="gps-mg-promo" onClick={close} tabIndex={-1}>
          <Ph src={photo(img)} alt="" />
          <span>
            {promo[0]}
            <small>{promo[1]}</small>
          </span>
        </Link>
      </div>
    </div>
  );
}

/** The category items of one world. `real` swaps a menu's links for the shop's own categories. */
/** Social leaves out Sportswear; the other worlds show every group. */
export function MegaCats({ w, real }: { w: World; real?: Record<string, { href: string; links: MegaLink[] } | undefined> }) {
  const ui = useUi();
  return (
    <>
      {MEGA.filter((c) => !(w === 's' && c.key === 'spor')).map((c) => {
        const own = real?.[c.key];
        const href = own?.href || (w === 'p' && c.retailHref) || search(w, c.q);
        const links: MegaLink[] = own?.links.length
          ? own.links
          : c.links[w].map((l) => {
              const [en, tr, q] = l.split('|');
              return { label: ui(en, tr), href: q.startsWith('@') ? q.slice(1) : search(w, q) };
            });
        return (
          <MegaItem key={c.key} w={w} href={href} all={href} label={ui(c.en, c.tr)} links={links} img={c.img} promo={[ui(c.promo[0], c.promo[1]), ui(c.promo[2], c.promo[3])]} />
        );
      })}
    </>
  );
}

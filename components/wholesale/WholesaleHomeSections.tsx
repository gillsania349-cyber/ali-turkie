'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import { BadgeCheck, Boxes, Heart, MapPin, Plus } from 'lucide-react';
import { useUi } from '@/components/i18n/UiText';
import { useAuth } from '@/contexts/AuthContext';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchNewArrivals, selectNewArrivals, shouldFetchNewArrivals } from '@/store/slices/newArrivalsSlice';
import { fetchFeaturedBrands, selectFeaturedBrands, shouldFetchFeaturedBrands } from '@/store/slices/featuredBrandsSlice';
import { selectFavouritedIds, toggleFavourite } from '@/store/slices/favouritesSlice';
import { addToCart } from '@/store/slices/cartSlice';
import { OPEN_CART_EVENT } from '@/components/wholesale/WholesaleCartDrawer';
import { toggleWishlist, useWishlist } from '@/lib/wholesale/wishlist';
import { getWholesaleProductImageUrl } from '@/lib/wholesale/product-images';
import { useCheckFavourites } from '@/hooks/useFavourites';
import { CatCircles, Ph, SecHead, SellBand } from '@/components/site/world-home';
import '@/app/gp-world.css';

/*
 * Wholesale home sections in the v4.15 storefront design (categories, new
 * series, featured suppliers, become-a-supplier band). Ported from the
 * reference WholesaleWorldHome; each sits in a .gp-site scope so the
 * storefront styles in gp-site.css / gp-world.css apply.
 */

const U = (id: string, w: number, h?: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ''}&q=72`;

const I = {
  koli: '1766040923580-16ad32fae8b4',
  telefon2: '1625669981647-dc396c990a6d',
  depoRaf: '1587293852726-70cdb56c2866',
  lfSiyah: '1760616172899-0681b97a2de3',
  lfKahve: '1616406432452-07bc5938759d',
  oxford: '1777987601431-8d27d2039cc4',
  cRaf: '1780452386786-a9cbf904ea55',
  cKahve: '1598532163257-ae3c6b2524b6',
  cSiyah: '1614179689702-355944cd0918',
  kazakRaf: '1582719188393-bb71ca45dbb9',
  tKatli: '1562157873-818bc0726f68',
  mDeriRaf: '1760533091973-1262bf57d244',
  mDeri: '1551028719-00167b16eac5',
  bot3: '1615420733091-6b320329987b',
  elRaf: '1560506840-ec148e82a604',
  bebek1: '1766918780914-e19d9de76d85',
  eSiyah: '1579572331145-5e53b299c64e',
};

const tl = (n: number) => `₺${Math.round(n).toLocaleString('tr-TR')}`;
const initials = (s: string) =>
  s
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toLocaleUpperCase('tr-TR'))
    .join('');

/** Storefront style scope: display: contents, so the page layout is untouched. */
function Scope({ children }: { children: ReactNode }) {
  return (
    <div className="gp-site gp-site--scope" data-world="t">
      <div className="gpw">{children}</div>
    </div>
  );
}

/* ---------------- categories ---------------- */

export function WholesaleCategoryCircles() {
  const ui = useUi();
  const s = (q: string) => `/wholesale/products?search=${encodeURIComponent(q)}`;
  return (
    <Scope>
      <CatCircles
        more={{ href: '/wholesale/products', label: ui('All categories', 'Tüm kategoriler') }}
        items={[
          { label: ui('Shoe series', 'Ayakkabı serileri'), href: s('ayakkabı'), img: U(I.lfSiyah, 200, 200) },
          { label: ui('Bag cases', 'Çanta kolileri'), href: s('çanta'), img: U(I.cRaf, 200, 200) },
          { label: ui('Knit packs', 'Triko paketleri'), href: s('triko'), img: U(I.kazakRaf, 200, 200) },
          { label: ui('T-shirt packs', 'Tişört paketleri'), href: s('tişört'), img: U(I.tKatli, 200, 200) },
          { label: ui('Leather jackets', 'Deri ceket'), href: s('ceket'), img: U(I.mDeriRaf, 200, 200) },
          { label: ui('Dress series', 'Elbise serileri'), href: s('elbise'), img: U(I.elRaf, 200, 200) },
          { label: ui('Baby sets', 'Bebek setleri'), href: s('bebek'), img: U(I.bebek1, 200, 200) },
          { label: ui('Tracksuit packs', 'Eşofman paketleri'), href: s('eşofman'), img: U(I.eSiyah, 200, 200) },
          { label: ui('Mixed case', 'Karma koli'), href: s('koli'), img: U(I.koli, 200, 200) },
          { label: ui('Live launch', 'Canlı açılış'), href: '/social/live', img: U(I.telefon2, 200, 200), live: true },
        ]}
      />
    </Scope>
  );
}

/* ---------------- new series ---------------- */

type Group = 'shoe' | 'bag' | 'wear' | 'kid';
const GROUP_RE: Record<Group, RegExp> = {
  shoe: /foot|shoe|sneaker|boot|loafer|ayakkab|bot\b/i,
  bag: /bag|çanta|canta|wallet|cüzdan|accessor|aksesuar/i,
  wear: /cloth|apparel|wear|giyim|dress|elbise|shirt|tişört|jacket|ceket|mont|knit|triko|hoodie|eşofman/i,
  kid: /kid|child|baby|çocuk|bebek/i,
};

type Series = {
  id: string;
  slug?: string;
  href: string;
  img?: string | null;
  pack: string;
  tag: string;
  sup: string;
  name: string;
  meta: string;
  price: number;
  tier: string;
  group?: Group;
};

function SeriesCard({ s }: { s: Series }) {
  const ui = useUi();
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAuth();
  const favIds = useAppSelector(selectFavouritedIds);
  const wishlist = useWishlist();
  const [added, setAdded] = useState(false);
  const faved = isAuthenticated ? favIds.has(s.id) : wishlist.some((w) => w.id === s.id);

  const onFav = useCallback(
    (e: MouseEvent) => {
      e.preventDefault();
      if (isAuthenticated) dispatch(toggleFavourite(s.id));
      else toggleWishlist({ id: s.id, slug: s.slug, name: s.name, brand: s.sup, price: tl(s.price), image: s.img || '', rating: 0, reviewCount: 0 });
    },
    [dispatch, isAuthenticated, s],
  );

  const onAdd = () => {
    dispatch(
      addToCart({
        productId: s.id,
        quantity: 1,
        unitPrice: s.price,
        packPrice: s.price,
        productName: s.name,
        productSlug: s.slug,
        productImage: s.img || '',
        brandName: s.sup,
        packQuantity: 1,
      }),
    );
    window.dispatchEvent(new Event(OPEN_CART_EVENT));
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  };

  return (
    <article className="gpw-card" data-w="t">
      <div className="gpw-imgwrap">
        <Link href={s.href} tabIndex={-1} aria-hidden="true">
          <Ph src={s.img} alt={s.name} />
        </Link>
        <div className="gpw-badges">
          <span className="gpw-bd gpw-bd-t">{s.pack}</span>
          <span className="gpw-bd">{s.tag}</span>
        </div>
        <button
          type="button"
          className={`gpw-fav${faved ? ' on' : ''}`}
          aria-pressed={faved}
          aria-label={ui('Add to favourites', 'Favorilere ekle')}
          onClick={onFav}
        >
          <Heart size={18} fill={faved ? 'currentColor' : 'none'} />
        </button>
        <button type="button" className={`gpw-quick${added ? ' done' : ''}`} onClick={onAdd}>
          <Boxes size={16} />
          {added ? ui('Added', 'Eklendi') : ui('Add series to cart', 'Seriyi sepete ekle')}
        </button>
      </div>
      <div className="gpw-cb">
        <span className="gpw-sup">
          <BadgeCheck size={14} />
          {s.sup}
        </span>
        <Link href={s.href} className="gpw-nm">
          {s.name}
        </Link>
        <span className="gpw-meta">{s.meta}</span>
        <span className="gpw-pr">
          <strong>{tl(s.price)}</strong>
          <small>{ui('/ piece', '/ adet')}</small>
        </span>
        <span className="gpw-tier">{s.tier}</span>
      </div>
    </article>
  );
}

export function WholesaleNewSeries() {
  const ui = useUi();
  const dispatch = useAppDispatch();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const products = useAppSelector(selectNewArrivals) as unknown as Array<Record<string, any>>;
  const fetchNew = useAppSelector(shouldFetchNewArrivals);
  const [chip, setChip] = useState<'all' | Group>('all');

  useEffect(() => {
    if (fetchNew) dispatch(fetchNewArrivals());
  }, [dispatch, fetchNew]);
  useCheckFavourites(useMemo(() => products.map((p) => String(p.id)), [products]));

  const series: Series[] = useMemo(
    () =>
      products.map((p) => {
        const base = Number(p.wholesale_price || 0);
        const off = Number(p.sale_percentage || 0);
        const price = off > 0 ? base * (1 - off / 100) : base;
        const moq = Math.max(1, Number(p.min_order_quantity || 1));
        const fixed = p.has_fixed_pack === true || p.has_fixed_pack === 'true';
        const text = `${p.category_name || ''} ${p.name || ''}`;
        const brand = p.brand_name || p.wholesale_brands?.display_name || p.wholesale_brands?.brand_name || 'Gedikpascha';
        return {
          id: String(p.id),
          slug: p.slug,
          href: `/wholesale/products/${p.slug || p.id}`,
          img: getWholesaleProductImageUrl(p as Parameters<typeof getWholesaleProductImageUrl>[0]),
          pack: fixed ? ui('Fixed pack', 'Sabit koli') : moq > 1 ? ui(`${moq}-piece series`, `${moq}’li seri`) : ui('Flexible', 'Esnek seri'),
          tag: off > 0 ? ui(`${off}% off`, `%${off} indirim`) : ui('New', 'Yeni'),
          sup: String(brand),
          name: String(p.name || ''),
          meta: [p.category_name, moq > 1 ? ui(`min. ${moq} pcs`, `en az ${moq} adet`) : null].filter(Boolean).join(' · '),
          price,
          tier: moq > 1 ? ui(`Series of ${moq}: ${tl(price * moq)}`, `${moq}’li seri ${tl(price * moq)}`) : ui('Invoiced sale', 'Faturalı satış'),
          group: (Object.keys(GROUP_RE) as Group[]).find((g) => GROUP_RE[g].test(text)),
        };
      }),
    [products, ui],
  );

  const grid = (chip === 'all' ? series : series.filter((s) => s.group === chip)).slice(0, 10);
  const chips: Array<['all' | Group, string]> = [
    ['all', ui('All', 'Tümü')],
    ['shoe', ui('Shoes', 'Ayakkabı')],
    ['bag', ui('Bags', 'Çanta')],
    ['wear', ui('Clothing', 'Giyim')],
    ['kid', ui('Kids', 'Çocuk')],
  ];

  if (!series.length) return null;
  return (
    <Scope>
      <section className="gpw-sec gpw-sec--band">
        <div className="gps-wrap">
          <SecHead
            title={ui('New series', 'Yeni gelen seriler')}
            sub={ui(
              'Series, packs and cases from verified, invoiced suppliers. The bigger the series, the lower the unit price.',
              'Doğrulanmış, faturalı toptancılardan seri, paket ve koliler. Seri büyüdükçe birim fiyat düşer.',
            )}
            more={{ href: '/wholesale/new-arrivals', label: ui('All series', 'Tüm seriler') }}
          />
          <div className="gpw-chips" data-w="t">
            {chips.map(([k, label]) => (
              <button key={k} type="button" className={`gpw-chip${chip === k ? ' on' : ''}`} aria-pressed={chip === k} onClick={() => setChip(k)}>
                {label}
              </button>
            ))}
          </div>
          {grid.length ? (
            <div className="gpw-grid5">
              {grid.map((s) => (
                <SeriesCard key={s.id} s={s} />
              ))}
            </div>
          ) : (
            <p className="gpw-meta">{ui('No series in this group yet.', 'Bu grupta henüz seri yok.')}</p>
          )}
        </div>
      </section>
    </Scope>
  );
}

/* ---------------- featured suppliers ---------------- */

const SAMPLE_COVER = [I.lfSiyah, I.lfKahve, I.oxford].map((x) => U(x, 300));

export function WholesaleFeaturedSuppliers() {
  const ui = useUi();
  const dispatch = useAppDispatch();
  const brands = useAppSelector(selectFeaturedBrands);
  const fetchBrands = useAppSelector(shouldFetchFeaturedBrands);
  useEffect(() => {
    if (fetchBrands) dispatch(fetchFeaturedBrands());
  }, [dispatch, fetchBrands]);

  const suppliers = brands.slice(0, 4).map((b) => {
    const name = b.displayName || b.brandName;
    const ph = [b.coverImageUrl, SAMPLE_COVER[1], SAMPLE_COVER[2]].map((x, i) => x || SAMPLE_COVER[i]);
    return {
      key: b.id,
      href: `/wholesale/brands/${encodeURIComponent(b.brandName || b.displayName)}`,
      ini: initials(name),
      logo: b.logoUrl,
      name,
      loc: b.country || ui('Gedikpaşa, Istanbul', 'Gedikpaşa, İstanbul'),
      r: b.rating ? Number(b.rating).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : '–',
      n: (b.ratingCount || 0).toLocaleString('tr-TR'),
      prod: b.totalProducts || 0,
      ph,
      tags: [b.categoryName, ui('Invoiced', 'Faturalı'), ui('Verified', 'Doğrulanmış')].filter(Boolean) as string[],
    };
  });

  if (!suppliers.length) return null;
  return (
    <Scope>
      <section className="gpw-sec">
        <div className="gps-wrap">
          <SecHead
            title={ui('Featured suppliers', 'Öne çıkan toptancılar')}
            sub={ui(
              'From Gedikpaşa, Merter and Zeytinburnu; makers with verified ID and tax certificate.',
              'Gedikpaşa, Merter ve Zeytinburnu’ndan; kimliği ve vergi levhası doğrulanmış üreticiler.',
            )}
            more={{ href: '/wholesale/brands', label: ui('All suppliers', 'Tüm toptancılar') }}
          />
          <div className="gpw-sup-g">
            {suppliers.map((b) => (
              <article key={b.key} className="gpw-spc">
                <Link href={b.href} className="gpw-spc-cov" tabIndex={-1} aria-hidden="true">
                  {b.ph.map((src, i) => (
                    <Ph key={i} src={src} />
                  ))}
                </Link>
                <div className="gpw-spc-b">
                  <div className="gpw-spc-logo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {b.logo ? <img src={b.logo} alt="" /> : b.ini}
                  </div>
                  <h4>
                    <Link href={b.href}>{b.name}</Link>
                    <BadgeCheck size={16} />
                  </h4>
                  <p className="gpw-spc-loc">
                    <MapPin size={13} />
                    {b.loc}
                  </p>
                  <div className="gpw-spc-stats">
                    <div>
                      <b>★ {b.r}</b>
                      {b.n} {ui('ratings', 'puan')}
                    </div>
                    <div>
                      <b>{ui('Verified', 'Doğrulandı')}</b>
                      {ui('supplier', 'toptancı')}
                    </div>
                    <div>
                      <b>{b.prod}</b>
                      {ui('series', 'seri')}
                    </div>
                  </div>
                  <div className="gpw-spc-tags">
                    {b.tags.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                  <div className="gpw-spc-act">
                    <Link className="gps-btn gps-btn-t" href={b.href}>
                      {ui('Visit store', 'Mağazaya git')}
                    </Link>
                    <Link className="gps-btn gps-btn-line" href={b.href}>
                      <Plus size={15} strokeWidth={2.4} />
                      {ui('Follow', 'Takip et')}
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </Scope>
  );
}

/* ---------------- become a supplier ---------------- */

export function WholesaleSupplierBand() {
  const ui = useUi();
  return (
    <Scope>
      <SellBand
        world="t"
        img={U(I.depoRaf, 1100)}
        title={ui('Become a supplier', 'Toptancı ol')}
        text={ui(
          'Sell your series and cases to shops all over Türkiye. Once verified you can publish your first series the same day.',
          'Serilerini ve kolilerini Türkiye’nin dört bir yanındaki dükkânlara sat. Doğrulandıktan sonra ilk serini aynı gün yayına alabilirsin.',
        )}
        points={[
          ui('Verified in 1 day with your tax certificate', 'Vergi levhanla 1 günde doğrulama'),
          ui('Series, packs and tiered prices', 'Seri, paket ve kademeli fiyat'),
          ui('Live wholesale launches', 'Toptan canlı yayın açılışları'),
          ui('Invoiced sales and shipping deals', 'Faturalı satış ve kargo anlaşmaları'),
        ]}
        cta={ui('Apply as a supplier', 'Toptancı başvurusu yap')}
        href="/wholesale/brands/register"
      />
    </Scope>
  );
}

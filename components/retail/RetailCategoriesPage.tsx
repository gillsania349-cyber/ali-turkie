'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import DemoProductCard from '@/components/retail/DemoProductCard';
import {
  MAIN_CATEGORIES,
  bestsellers,
  brandList,
  countBrands,
  countCat,
  countDeals,
  countNew,
  countSub,
  dealProducts,
  getCategory,
  newProducts,
  subTileImage,
  type GenderFilter,
} from '@/lib/retail/categories';
import { brandLabel as brandName } from '@/lib/retail/occasions';
import { useRetailCatalog } from '@/lib/retail/use-catalog';

type ViewId = 'ayakkabi' | 'guzellik' | 'giyim' | 'deals' | 'new' | 'brands';

const OCCASION_VIEWS: Array<{ id: ViewId; label: string; deal?: boolean }> = [
  { id: 'deals', label: 'Deals', deal: true },
  { id: 'new', label: 'New in' },
  { id: 'brands', label: 'Brands' },
];

export default function RetailCategoriesPage() {
  const [view, setView] = useState<ViewId>('deals');
  const [subId, setSubId] = useState<string | null>(null);
  const [gender, setGender] = useState<GenderFilter>('all');
  const { products: catalog, loaded } = useRetailCatalog();

  const isCat = view === 'ayakkabi' || view === 'guzellik' || view === 'giyim';
  const cat = isCat ? getCategory(view) : null;
  const dealsN = countDeals(catalog);
  const newsN = countNew(catalog);
  const brandsN = countBrands(catalog);

  const tiles = useMemo(() => {
    if (!cat) return [];
    const all = {
      id: null as string | null,
      label: `All ${cat.label.toLowerCase()}`,
      count: countCat(catalog, cat.id, gender),
      img: subTileImage(catalog, cat.id, null),
    };
    const rest = cat.subs.map((s) => ({
      id: s.id as string | null,
      label: s.label,
      count: countSub(catalog, cat.id, s.id, gender),
      img: subTileImage(catalog, cat.id, s.id),
    }));
    return [all, ...rest];
  }, [catalog, cat, gender]);

  const products = useMemo(() => {
    if (view === 'deals') return dealProducts(catalog, 10);
    if (view === 'new') return newProducts(catalog, 10);
    if (view === 'brands') return [];
    return bestsellers(catalog, view, subId, gender, 8);
  }, [catalog, view, subId, gender]);

  const brands = useMemo(() => (view === 'brands' ? brandList(catalog) : []), [catalog, view]);

  const sectionMeta = (() => {
    if (view === 'deals')
      return {
        title: 'Deals',
        blurb: 'Discounted products across every category.',
        see: { href: '/retail/products?sort=sale', label: 'See all →' },
      };
    if (view === 'new')
      return {
        title: 'New in',
        blurb: 'Fresh drops from Gedikpaşa makers and brands.',
        see: { href: '/retail/products?new=1', label: 'See all →' },
      };
    if (view === 'brands')
      return {
        title: 'Brands',
        blurb: 'Official stores and makers on Gedikpascha.',
        see: { href: '/retail/brands', label: 'See all →' },
      };
    return {
      title: cat!.label,
      blurb: cat!.blurb,
      see: {
        href:
          subId != null
            ? `/retail/products?category=${encodeURIComponent(view)}&search=${encodeURIComponent(subId)}`
            : `/retail/products?category=${encodeURIComponent(view)}`,
        label: `See all ${countCat(catalog, view)} →`,
      },
    };
  })();

  const occasionCount = (id: ViewId) => {
    if (id === 'deals') return dealsN;
    if (id === 'new') return newsN;
    return brandsN;
  };

  return (
    <main className="gp-page gp-cats">
      <div className="gp-cats-top">
        <div className="gp-cats-crumbs">
          <Link href="/retail">Home</Link> / Categories
        </div>
        <h1>Categories</h1>
      </div>

      <div className="gp-cats-layout">
        <aside className="gp-cats-side" aria-label="Category filters">
          <nav className="gp-cats-nav" aria-label="Main categories">
            {MAIN_CATEGORIES.map((c) => {
              const on = view === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`gp-cats-nav-item${on ? ' on' : ''}`}
                  aria-current={on ? 'page' : undefined}
                  onClick={() => {
                    setView(c.id as ViewId);
                    setSubId(null);
                    setGender('all');
                  }}
                >
                  <span>{c.label}</span>
                  <em>{countCat(catalog, c.id)}</em>
                </button>
              );
            })}

            <div className="gp-cats-nav-label">Shop by occasion</div>
            {OCCASION_VIEWS.map((o) => {
              const on = view === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  className={`gp-cats-nav-item${on ? ' on' : ''}${o.deal && !on ? ' deal' : ''}`}
                  aria-current={on ? 'page' : undefined}
                  onClick={() => {
                    setView(o.id);
                    setSubId(null);
                    setGender('all');
                  }}
                >
                  <span>{o.label}</span>
                  <em>{occasionCount(o.id)}</em>
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="gp-cats-main">
          <header className="gp-cats-hdr">
            <div className="gp-cats-hdr-top">
              <div>
                <h2>{sectionMeta.title}</h2>
                <p>{sectionMeta.blurb}</p>
              </div>
              <Link href={sectionMeta.see.href} className="gp-cats-see">
                {sectionMeta.see.label}
              </Link>
            </div>

            {cat?.genders?.length ? (
              <div className="gp-cats-genders" role="group" aria-label="Shop by gender">
                {cat.genders.map((g) => {
                  const on = gender === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      className={`gp-cats-pill${on ? ' on' : ''}`}
                      aria-pressed={on}
                      onClick={() => setGender(on ? 'all' : g.id)}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </header>

          {isCat ? (
            <div className="gp-cats-tiles">
              {tiles.map((t) => {
                const on = t.id === subId || (t.id === null && subId === null);
                return (
                  <button
                    key={t.id ?? 'all'}
                    type="button"
                    className={`gp-cats-tile${on ? ' on' : ''}`}
                    onClick={() => setSubId(t.id)}
                  >
                    <span className="gp-cats-tile-img">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {t.img ? <img src={t.img} alt="" loading="lazy" /> : null}
                    </span>
                    <span className="gp-cats-tile-name">{t.label}</span>
                    <span className="gp-cats-tile-count">
                      {t.count} product{t.count === 1 ? '' : 's'}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}

          {view === 'brands' ? (
            <div className="gp-cats-brands">
              {brands.map((b) => (
                <Link
                  key={b.key}
                  href={`/retail/products?search=${encodeURIComponent(b.key)}`}
                  className="gp-cats-brand"
                >
                  <span className="gp-cats-brand-img">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={b.img} alt="" loading="lazy" />
                  </span>
                  <span className="gp-cats-brand-name">{brandName(b.key)}</span>
                  <span className="gp-cats-brand-count">
                    {b.count} product{b.count === 1 ? '' : 's'}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <section
              className={`gp-cats-products${view === 'deals' || view === 'new' ? ' wide' : ''}`}
              aria-label={sectionMeta.title}
            >
              {isCat ? <h3>Bestsellers</h3> : null}
              <div className={`gp-grid-cards${view === 'deals' || view === 'new' ? ' gp-cats-grid5' : ''}`}>
                {!loaded ? (
                  <div className="gp-empty">Loading products…</div>
                ) : products.length > 0 ? (
                  products.map((p) => <DemoProductCard key={p.id} product={p} />)
                ) : (
                  <div className="gp-empty">No products in this filter yet.</div>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}

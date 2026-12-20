'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { type DemoProduct } from '@/lib/retail/occasions';
import { fetchRetailCatalog } from '@/lib/retail/map-api-product';
import DemoProductCard from '@/components/retail/DemoProductCard';
import SizeFinderModal from '@/components/retail/SizeFinderModal';

type CatChip = 'ayakkabi' | 'guzellik' | 'giyim' | null;
type SortKey = 'rec' | 'best' | 'new' | 'price-asc' | 'price-desc' | 'rating';

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: 'rec', label: 'Recommended' },
  { value: 'best', label: 'Bestselling' },
  { value: 'new', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
];

const CATEGORIES: Array<[string, string]> = [
  ['ayakkabi', 'Footwear'],
  ['guzellik', 'Beauty'],
  ['giyim', 'Clothing'],
  ['diger', 'Other'],
];

const PRICE_RANGES: Array<[string, string, number, number]> = [
  ['0-500', 'Under ₺500', 0, 500],
  ['500-1000', '₺500 – ₺1.000', 500, 1000],
  ['1000-2000', '₺1.000 – ₺2.000', 1000, 2000],
  ['2000-3000', '₺2.000 – ₺3.000', 2000, 3000],
  ['3000+', 'Over ₺3.000', 3000, Infinity],
];

const GENDERS: Array<[string, string]> = [
  ['kadin', 'Women'],
  ['erkek', 'Men'],
  ['cocuk', 'Kids'],
  ['unisex', 'Unisex'],
];

const COLORS: Array<[string, string, string]> = [
  ['siyah', 'Black', '#1f1b1d'],
  ['beyaz', 'White', '#f3f2ee'],
  ['kahve', 'Brown', '#6b4428'],
  ['taba', 'Tan', '#b07a45'],
  ['bej', 'Beige', '#d9c7a7'],
  ['gri', 'Grey', '#8d8f93'],
  ['mavi', 'Blue', '#4a78b8'],
  ['kirmizi', 'Red', '#c0282d'],
  ['bordo', 'Burgundy', '#6d1f2f'],
  ['pembe', 'Pink', '#e7a1b4'],
  ['yesil', 'Green', '#4f7a4a'],
  ['sari', 'Yellow', '#e2b93b'],
  ['gumus', 'Silver', '#c4c6ca'],
  ['turuncu', 'Orange', '#e07b39'],
  ['desenli', 'Pattern', 'linear-gradient(135deg,#e7a1b4 0 33%,#e2b93b 33% 66%,#4a78b8 66%)'],
];

const MATERIALS: Array<[string, string]> = [
  ['deri', 'Leather'],
  ['suet', 'Suede'],
  ['tekstil', 'Textile / Mesh'],
  ['kanvas', 'Canvas'],
  ['sentetik', 'Synthetic'],
  ['pamuk', 'Cotton'],
  ['denim', 'Denim'],
  ['keten', 'Linen'],
];

type FilterKey = 'cat' | 'sale' | 'new' | 'price' | 'gender' | 'color' | 'material' | 'brand';

function inPrice(p: DemoProduct, key: string) {
  const r = PRICE_RANGES.find((x) => x[0] === key);
  return !r || (p.price >= r[2] && p.price < r[3]);
}

/** Unisex items also show under Women and Men. */
function genderOk(p: DemoProduct, gs: string[]) {
  if (!gs.length) return true;
  if (p.gender && gs.includes(p.gender)) return true;
  return p.gender === 'unisex' && gs.some((g) => g === 'kadin' || g === 'erkek');
}

const toggleIn = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export default function RetailExplorePage() {
  const searchParams = useSearchParams();
  const [catalog, setCatalog] = useState<DemoProduct[]>([]);
  const [loaded, setLoaded] = useState(false);

  const initialCat = (searchParams.get('kategori') || searchParams.get('category') || '') as CatChip | '';
  const initialSale = searchParams.get('sale') === '1' || searchParams.get('sort') === 'sale';
  const initialNew = searchParams.get('new') === '1' || searchParams.get('filter') === 'new';
  const initialSearch = searchParams.get('search') || '';

  const [cat, setCat] = useState<CatChip>(
    initialCat === 'ayakkabi' || initialCat === 'guzellik' || initialCat === 'giyim' ? initialCat : null,
  );
  const [sale, setSale] = useState(initialSale);
  const [isNew, setIsNew] = useState(initialNew);
  const [sort, setSort] = useState<SortKey>('rec');
  const [sortOpen, setSortOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sizeOpen, setSizeOpen] = useState(false);
  const [price, setPrice] = useState('');
  const [genders, setGenders] = useState<string[]>([]);
  const [colors, setColors] = useState<string[]>([]);
  const [mats, setMats] = useState<string[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const params: Record<string, string> = { limit: '100' };
      if (initialSearch) params.search = initialSearch;
      if (initialSale) params.filter = 'sale';
      const products = await fetchRetailCatalog(params);
      if (cancelled) return;
      setCatalog(products);
      setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [initialSearch, initialSale]);

  useEffect(() => {
    if (!sortOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) setSortOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSortOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      window.removeEventListener('keydown', onKey);
    };
  }, [sortOpen]);

  /** Does a product pass every active filter? `skip` ignores one group, so each option can show its own count. */
  const match = useCallback(
    (p: DemoProduct, skip?: FilterKey) => {
      const q = initialSearch.trim().toLowerCase();
      if (skip !== 'cat' && cat && p.cat !== cat) return false;
      if (skip !== 'sale' && sale && !(p.old && p.old > p.price)) return false;
      if (skip !== 'new' && isNew && !p.isNew) return false;
      if (skip !== 'price' && price && !inPrice(p, price)) return false;
      if (skip !== 'gender' && !genderOk(p, genders)) return false;
      if (skip !== 'color' && colors.length && !p.colors.some((c) => colors.includes(c.key))) return false;
      if (skip !== 'material' && mats.length && !(p.material && mats.includes(p.material))) return false;
      if (skip !== 'brand' && brands.length && !brands.includes(p.brand)) return false;
      if (
        q &&
        !(p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) || p.sub.toLowerCase().includes(q))
      )
        return false;
      return true;
    },
    [cat, sale, isNew, price, genders, colors, mats, brands, initialSearch],
  );

  const cnt = (skip: FilterKey, fn: (p: DemoProduct) => boolean) => catalog.filter((p) => match(p, skip) && fn(p)).length;

  const brandList = useMemo(
    () => [...new Set(catalog.map((p) => p.brand))].sort((a, b) => a.localeCompare(b, 'tr')),
    [catalog],
  );

  const filtered = useMemo(() => {
    const list = catalog.filter((p) => match(p));

    switch (sort) {
      case 'best':
        list.sort((a, b) => b.sold - a.sold);
        break;
      case 'new':
        list.sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew) || b.sold - a.sold);
        break;
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        list.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
        break;
      default:
        list.sort((a, b) => b.sold - a.sold);
    }

    return list;
  }, [catalog, match, sort]);

  const toggleCat = (next: CatChip) => setCat((cur) => (cur === next ? null : next));

  const clearAll = () => {
    setCat(null);
    setSale(false);
    setIsNew(false);
    setPrice('');
    setGenders([]);
    setColors([]);
    setMats([]);
    setBrands([]);
    setSort('rec');
  };

  return (
    <main className="gp-page gp-explore">
      <div className="gp-pg-hdr">
        <div className="crumbs">
          <Link href="/retail">Home</Link>
          <span> / </span>
          <span>Explore</span>
        </div>
        <h1>Explore</h1>
      </div>

      <div className={`disc-layout${filtersOpen ? ' sidebar-open' : ''}`}>
        <aside className={`disc-sidebar${filtersOpen ? ' open' : ''}`} aria-label="Filters">
          <div className="disc-sidebar-inner">
            <div className="disc-sidebar-top">
              <b>Filters</b>
              <div className="disc-sidebar-acts">
                <button type="button" className="pdp-link" onClick={clearAll}>
                  Clear all
                </button>
                <button
                  type="button"
                  className="disc-x"
                  onClick={() => setFiltersOpen(false)}
                  aria-label="Close filters"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="fgroup">
              <div className="fgroup-ttl">Category</div>
              <button type="button" className={`f-cat-row${cat ? '' : ' on'}`} onClick={() => setCat(null)}>
                All categories <span className="fcount">({cnt('cat', () => true)})</span>
              </button>
              {CATEGORIES.filter(([k]) => k !== 'diger' || catalog.some((p) => p.cat === 'diger')).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  className={`f-cat-row${cat === k ? ' on' : ''}`}
                  onClick={() => setCat(cat === k ? null : (k as CatChip))}
                >
                  {label} <span className="fcount">({cnt('cat', (p) => p.cat === k)})</span>
                </button>
              ))}
            </div>

            <div className="fgroup">
              <div className="fgroup-ttl">Deals</div>
              <FilterCheck on={sale} label="On sale" n={cnt('sale', (p) => !!(p.old && p.old > p.price))} onChange={() => setSale((v) => !v)} />
              <FilterCheck on={isNew} label="New in" n={cnt('new', (p) => !!p.isNew)} onChange={() => setIsNew((v) => !v)} />
            </div>

            <div className="fgroup">
              <div className="fgroup-ttl">Price</div>
              <label className="fcheck">
                <input type="radio" name="fprice" checked={!price} onChange={() => setPrice('')} /> All prices
              </label>
              {PRICE_RANGES.map(([key, label]) => {
                const n = cnt('price', (p) => inPrice(p, key));
                return (
                  <label key={key} className={`fcheck${n ? '' : ' dim'}`}>
                    <input type="radio" name="fprice" checked={price === key} onChange={() => setPrice(key)} /> {label}
                    <span className="fcount">({n})</span>
                  </label>
                );
              })}
            </div>

            {cat !== 'guzellik' ? (
              <div className="fgroup">
                <div className="fgroup-ttl">Gender</div>
                {GENDERS.map(([g, label]) => (
                  <FilterCheck
                    key={g}
                    on={genders.includes(g)}
                    label={label}
                    n={cnt('gender', (p) => genderOk(p, [g]))}
                    onChange={() => setGenders((l) => toggleIn(l, g))}
                  />
                ))}
              </div>
            ) : null}

            <div className="fgroup">
              <div className="fgroup-ttl">Colour</div>
              <div className="f-colors">
                {COLORS.map(([k, label, hex]) => (
                  <button
                    key={k}
                    type="button"
                    className={`f-color${colors.includes(k) ? ' on' : ''}`}
                    style={{ background: hex }}
                    title={label}
                    aria-label={label}
                    aria-pressed={colors.includes(k)}
                    onClick={() => setColors((l) => toggleIn(l, k))}
                  />
                ))}
              </div>
            </div>

            {cat !== 'guzellik' ? (
              <div className="fgroup">
                <div className="fgroup-ttl">Material</div>
                {MATERIALS.map(([k, label]) => (
                  <FilterCheck
                    key={k}
                    on={mats.includes(k)}
                    label={label}
                    n={cnt('material', (p) => p.material === k)}
                    onChange={() => setMats((l) => toggleIn(l, k))}
                  />
                ))}
              </div>
            ) : null}

            {brandList.length ? (
              <div className="fgroup">
                <div className="fgroup-ttl">Brand</div>
                {brandList.map((b) => (
                  <FilterCheck
                    key={b}
                    on={brands.includes(b)}
                    label={b}
                    n={cnt('brand', (p) => p.brand === b)}
                    onChange={() => setBrands((l) => toggleIn(l, b))}
                  />
                ))}
              </div>
            ) : null}

            <div className="dsb-foot">
              <button type="button" className="gp-btn-dark" onClick={() => setFiltersOpen(false)}>
                Show {filtered.length} products
              </button>
            </div>
          </div>
        </aside>

        {filtersOpen ? <div className="dsb-ov" onClick={() => setFiltersOpen(false)} /> : null}

        <div className="disc-main">
          <div className="disc-filters">
            <button
              type="button"
              className="dfilt-all"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((v) => !v)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
                <circle cx="9" cy="6" r="2" fill="var(--surf)" />
                <circle cx="15" cy="12" r="2" fill="var(--surf)" />
                <circle cx="9" cy="18" r="2" fill="var(--surf)" />
              </svg>
              Filters
            </button>

            <div className={`dfilt-sort${sortOpen ? ' open' : ''}`} ref={sortRef}>
              <button
                type="button"
                className="dfilt-sort-btn"
                aria-haspopup="listbox"
                aria-expanded={sortOpen}
                aria-label="Sort products"
                onClick={() => setSortOpen((v) => !v)}
              >
                <span className="dfilt-sort-txt">
                  <em>Sort</em>
                  {SORT_OPTIONS.find((o) => o.value === sort)?.label || 'Recommended'}
                </span>
                <svg className="dfilt-sort-chev" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M5 7.5 10 12.5 15 7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {sortOpen ? (
                <ul className="dfilt-sort-menu" role="listbox" aria-label="Sort options">
                  {SORT_OPTIONS.map((opt) => (
                    <li key={opt.value} role="option" aria-selected={sort === opt.value}>
                      <button
                        type="button"
                        className={sort === opt.value ? 'on' : undefined}
                        onClick={() => {
                          setSort(opt.value);
                          setSortOpen(false);
                        }}
                      >
                        {opt.label}
                        {sort === opt.value ? (
                          <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
                            <path d="M4.5 10.5 8 14l7.5-8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        ) : null}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="dfilt-chips">
              <button type="button" className={`fchip${cat === 'ayakkabi' ? ' on' : ''}`} onClick={() => toggleCat('ayakkabi')}>
                Footwear
              </button>
              <button type="button" className={`fchip${cat === 'guzellik' ? ' on' : ''}`} onClick={() => toggleCat('guzellik')}>
                Beauty
              </button>
              <button type="button" className={`fchip${cat === 'giyim' ? ' on' : ''}`} onClick={() => toggleCat('giyim')}>
                Clothing
              </button>
              <button type="button" className={`fchip deal${sale ? ' on' : ''}`} onClick={() => setSale((v) => !v)}>
                On sale
              </button>
              <button type="button" className={`fchip${isNew ? ' on' : ''}`} onClick={() => setIsNew((v) => !v)}>
                New in
              </button>
              <button type="button" className="fchip mysize" onClick={() => setSizeOpen(true)}>
                <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                  <path d="M3 17 17 3l4 4L7 21z" fill="none" stroke="currentColor" strokeWidth="1.8" />
                  <path d="m7 13 2 2M10 10l2 2M13 7l2 2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                </svg>
                Find my size
              </button>
            </div>
          </div>

          <div className="disc-count">
            {filtered.length} product{filtered.length === 1 ? '' : 's'}
            {initialSearch ? ` for “${initialSearch}”` : ''}
          </div>

          {!loaded ? (
            <div className="disc-empty">
              <p>Loading products…</p>
            </div>
          ) : filtered.length ? (
            <div className="disc-masonry">
              {filtered.map((p) => (
                <DemoProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="disc-empty">
              <h2>No products match</h2>
              <p>Try removing a filter or searching for something else.</p>
              <button type="button" className="gp-btn-dark" onClick={clearAll}>
                Clear all filters
              </button>
            </div>
          )}
        </div>
      </div>

      <SizeFinderModal open={sizeOpen} onClose={() => setSizeOpen(false)} />
    </main>
  );
}

function FilterCheck({ on, label, n, onChange }: { on: boolean; label: string; n: number; onChange: () => void }) {
  return (
    <label className={`fcheck${n || on ? '' : ' dim'}`}>
      <input type="checkbox" checked={on} onChange={onChange} /> {label}
      <span className="fcount">({n})</span>
    </label>
  );
}

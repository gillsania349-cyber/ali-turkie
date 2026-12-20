'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import ThemedSelect from '@/components/ui/ThemedSelect';
import WsIcon from '@/components/wholesale/WsIcon';
import { categoryIcon } from '@/components/wholesale/category-icon';
import { TranslatedText } from '@/components/i18n/TranslatedText';
import { useUi } from '@/components/i18n/UiText';
import { useLocale } from '@/contexts/LocaleContext';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const OPEN_SECTIONS_KEY = 'gp-brand-filter-sections';

type Facets = {
  total: number;
  price: { min: number | null; max: number | null };
  onSale: number;
  inStock: number;
  newArrivals: number;
  rating: { atLeast4: number; atLeast3: number };
  packModes: { fixed: number; flex: number };
  moq: Array<{ value: number; count: number }>;
  categories: Array<{ id: string; name: string; slug: string; count: number }>;
};

interface WholesaleBrandProductFiltersProps {
  brandName: string;
  isMobile?: boolean;
  // Older props are still accepted; the panel reads the live URL instead.
  currentSortBy?: string;
  currentFilter?: string;
  currentPriceRange?: string;
  currentMinOrder?: string;
  currentCategory?: string;
  currentColors?: string[];
  currentSizes?: string[];
  brandCategories?: { id: string; name: string; slug: string }[];
}

const PRICE_BANDS: Array<{ value: string; lo: number; hi: number | null }> = [
  { value: '0-100', lo: 0, hi: 100 },
  { value: '100-300', lo: 100, hi: 300 },
  { value: '300-500', lo: 300, hi: 500 },
  { value: '500-1000', lo: 500, hi: 1000 },
  { value: '1000-', lo: 1000, hi: null },
];

const MOQ_OPTIONS: Array<{ value: string; test: (moq: number) => boolean; en: string; tr: string }> = [
  { value: '1', test: (m) => m <= 1, en: 'From 1 unit', tr: '1 adetten' },
  { value: '6', test: (m) => m <= 6, en: '≤ 6 units', tr: '≤ 6 adet' },
  { value: '12', test: (m) => m <= 12, en: '≤ 12 units', tr: '≤ 12 adet' },
  { value: '24', test: (m) => m >= 24, en: '24+ bulk', tr: '24+ toplu' },
];

const FILTER_KEYS = ['category', 'priceRange', 'minOrder', 'packMode', 'filter', 'rating', 'inStock'] as const;

/**
 * Filter panel on a supplier's store page. It asks the backend what this
 * supplier's catalog actually contains and only offers filters that would
 * narrow the results — a supplier with one category gets no category filter.
 */
export default function WholesaleBrandProductFilters({ brandName, isMobile = false }: WholesaleBrandProductFiltersProps) {
  const ui = useUi();
  const { locale } = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [facets, setFacets] = useState<Facets | null>(null);
  const [facetsFailed, setFacetsFailed] = useState(false);
  // Optimistic values so a click highlights immediately, before the URL catches up.
  const [pending, setPending] = useState<Record<string, string>>({});
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({ category: true });
  const [sheetOpen, setSheetOpen] = useState(false);
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');

  const urlKey = searchParams.toString();

  useEffect(() => {
    setPending({});
  }, [urlKey]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE_URL}/wholesale-brands/name/${encodeURIComponent(brandName)}/facets`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: Facets) => {
        if (!cancelled) setFacets(data);
      })
      .catch(() => {
        if (!cancelled) setFacetsFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [brandName]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(OPEN_SECTIONS_KEY);
      if (saved) setOpenSections({ category: true, ...JSON.parse(saved) });
    } catch {
      // keep defaults
    }
  }, []);

  useEffect(() => {
    if (!sheetOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [sheetOpen]);

  const current = useCallback(
    (key: string) => (key in pending ? pending[key] : searchParams.get(key) || ''),
    [pending, searchParams],
  );

  // Mirror a custom "min-max" price into the inputs; preset bands leave them empty.
  const priceRange = current('priceRange');
  useEffect(() => {
    const preset = PRICE_BANDS.some((b) => b.value === priceRange);
    const [min = '', max = ''] = priceRange && !preset ? priceRange.split('-') : [];
    setPriceMin(min);
    setPriceMax(max);
  }, [priceRange]);

  const navigate = (updates: Record<string, string>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete('page');
    setPending((prev) => ({ ...prev, ...updates }));
    router.push(`/wholesale/brands/${encodeURIComponent(brandName)}?${next.toString()}`, { scroll: false });
  };

  const setParam = (key: string, value: string) => navigate({ [key]: value });
  const toggleParam = (key: string, value: string) => setParam(key, current(key) === value ? '' : value);

  const clearAll = () => navigate(Object.fromEntries(FILTER_KEYS.map((k) => [k, ''])));

  const toggleSection = (key: string) =>
    setOpenSections((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(OPEN_SECTIONS_KEY, JSON.stringify(next));
      } catch {
        // storage unavailable
      }
      return next;
    });

  const total = facets?.total ?? 0;
  const narrows = (count: number) => count > 0 && count < total;
  const money = (v: number) => `₺${v.toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US')}`;

  // ── Which filters are worth showing for this supplier
  const priceBands = useMemo(() => {
    const min = facets?.price.min;
    const max = facets?.price.max;
    if (min == null || max == null || max <= min) return [];
    return PRICE_BANDS.filter((band) => {
      const overlaps = band.lo <= max && (band.hi == null || band.hi >= min);
      const coversAll = band.lo <= min && (band.hi == null || band.hi >= max);
      return overlaps && !coversAll;
    });
  }, [facets]);
  const showPrice = Boolean(facets && facets.price.min != null && facets.price.max != null && facets.price.max > facets.price.min);

  const moqOptions = useMemo(
    () =>
      MOQ_OPTIONS.filter((o) => {
        const count = (facets?.moq ?? []).filter((m) => o.test(m.value)).reduce((sum, m) => sum + m.count, 0);
        return narrows(count);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [facets],
  );

  const showCategory = (facets?.categories.length ?? 0) > 1;
  const showPack = Boolean(facets && facets.packModes.fixed > 0 && facets.packModes.flex > 0);
  const showSale = Boolean(facets && narrows(facets.onSale));
  const showNew = Boolean(facets && narrows(facets.newArrivals));
  const ratingOptions = facets
    ? [
        { value: '4', count: facets.rating.atLeast4 },
        { value: '3', count: facets.rating.atLeast3 },
      ].filter((r, i, all) => narrows(r.count) && (i === 0 || r.count !== all[i - 1].count))
    : [];
  const showStock = Boolean(facets && narrows(facets.inStock));

  const activeCount = FILTER_KEYS.filter((k) => current(k)).length;

  const section = (key: string, title: string, body: ReactNode, badge = 0) => (
    <section className={`wsf-section${openSections[key] ? '' : ' is-collapsed'}`} key={key}>
      <button type="button" className="wsf-section-head" onClick={() => toggleSection(key)} aria-expanded={Boolean(openSections[key])}>
        <span>
          {title}
          {badge ? <em>{badge}</em> : null}
        </span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {openSections[key] ? <div className="wsf-section-body">{body}</div> : null}
    </section>
  );

  const chip = (active: boolean, label: ReactNode, onClick: () => void, key: string) => (
    <button key={key} type="button" className={`wsf-chip${active ? ' on' : ''}`} onClick={onClick} aria-pressed={active}>
      {label}
    </button>
  );

  const applyCustomPrice = () => {
    if (!priceMin && !priceMax) setParam('priceRange', '');
    else setParam('priceRange', `${priceMin || 0}-${priceMax}`);
  };

  const sortOptions = [
    { value: '', label: ui('Recommended', 'Önerilen') },
    { value: 'newest', label: ui('Newest first', 'En yeni') },
    { value: 'popular', label: ui('Most popular', 'En popüler') },
    { value: 'price-asc', label: ui('Price: low to high', 'Fiyat: artan') },
    { value: 'price-desc', label: ui('Price: high to low', 'Fiyat: azalan') },
  ];

  const nothingToFilter =
    facets && !showCategory && !showPrice && !moqOptions.length && !showPack && !showSale && !showNew && !ratingOptions.length && !showStock;

  const panel = (
    <div className="wsf">
      <div className="wsf-head">
        <div>
          <h2>{ui('Filters', 'Filtreler')}</h2>
          <span>
            {activeCount > 0
              ? ui(`${activeCount} active`, `${activeCount} aktif`)
              : facets
                ? ui(`${total} products in this store`, `Bu mağazada ${total} ürün`)
                : ui('Narrow down this store', 'Mağazayı daraltın')}
          </span>
        </div>
        {activeCount > 0 ? (
          <button type="button" className="wsf-clear" onClick={clearAll}>
            {ui('Clear all', 'Temizle')}
          </button>
        ) : null}
      </div>

      {total > 1 || !facets
        ? section(
            'sort',
            ui('Sort by', 'Sırala'),
            <ThemedSelect
              ariaLabel={ui('Sort products', 'Ürünleri sırala')}
              value={current('sortBy')}
              onChange={(v) => setParam('sortBy', v)}
              options={sortOptions}
            />,
            current('sortBy') ? 1 : 0,
          )
        : null}

      {!facets && !facetsFailed ? (
        <div className="wsf-section-body wsf-skel-list" style={{ paddingTop: '1rem' }}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="ws-shimmer" />
          ))}
        </div>
      ) : null}

      {showCategory
        ? section(
            'category',
            ui('Category', 'Kategori'),
            <ul className="wsf-cats">
              <li>
                <button type="button" className={!current('category') ? 'on' : ''} onClick={() => setParam('category', '')}>
                  <span className="wsf-cat-ico">
                    <WsIcon name="grid_view" />
                  </span>
                  <span className="wsf-cat-name">{ui('All categories', 'Tüm kategoriler')}</span>
                  <span className="wsf-cat-count">{total}</span>
                </button>
              </li>
              {facets!.categories.map((cat) => (
                <li key={cat.id}>
                  <button type="button" className={current('category') === cat.slug ? 'on' : ''} onClick={() => setParam('category', cat.slug)}>
                    <span className="wsf-cat-ico">
                      <WsIcon name={categoryIcon(cat.name)} />
                    </span>
                    <span className="wsf-cat-name">
                      <TranslatedText text={cat.name} />
                    </span>
                    <span className="wsf-cat-count">{cat.count}</span>
                  </button>
                </li>
              ))}
            </ul>,
            current('category') ? 1 : 0,
          )
        : null}

      {showSale || showNew
        ? section(
            'show',
            ui('Show', 'Göster'),
            <div className="wsf-chips">
              {chip(!current('filter'), ui('Everything', 'Tümü'), () => setParam('filter', ''), 'all')}
              {showSale ? chip(current('filter') === 'sale', ui(`On sale (${facets!.onSale})`, `İndirimde (${facets!.onSale})`), () => toggleParam('filter', 'sale'), 'sale') : null}
              {showNew
                ? chip(current('filter') === 'new-arrivals', ui(`New (${facets!.newArrivals})`, `Yeni (${facets!.newArrivals})`), () => toggleParam('filter', 'new-arrivals'), 'new')
                : null}
            </div>,
            current('filter') ? 1 : 0,
          )
        : null}

      {showPrice
        ? section(
            'price',
            ui('Unit price', 'Birim fiyat'),
            <>
              <p className="wsf-range-note">
                {ui('This store:', 'Bu mağaza:')} {money(facets!.price.min!)} – {money(facets!.price.max!)}
              </p>
              {priceBands.length ? (
                <div className="wsf-chips">
                  {priceBands.map((band) =>
                    chip(
                      priceRange === band.value,
                      band.hi == null ? `${money(band.lo)}+` : `${money(band.lo)} – ${money(band.hi)}`,
                      () => toggleParam('priceRange', band.value),
                      band.value,
                    ),
                  )}
                </div>
              ) : null}
              <form
                className="wsf-range"
                onSubmit={(e) => {
                  e.preventDefault();
                  applyCustomPrice();
                }}
              >
                <label>
                  <span>₺</span>
                  <input
                    inputMode="numeric"
                    placeholder={String(Math.floor(facets!.price.min!))}
                    value={priceMin}
                    onChange={(e) => setPriceMin(e.target.value.replace(/\D/g, ''))}
                    aria-label={ui('Minimum price', 'En düşük fiyat')}
                  />
                </label>
                <i>–</i>
                <label>
                  <span>₺</span>
                  <input
                    inputMode="numeric"
                    placeholder={String(Math.ceil(facets!.price.max!))}
                    value={priceMax}
                    onChange={(e) => setPriceMax(e.target.value.replace(/\D/g, ''))}
                    aria-label={ui('Maximum price', 'En yüksek fiyat')}
                  />
                </label>
                <button type="submit" aria-label={ui('Apply price', 'Fiyatı uygula')}>
                  <WsIcon name="arrow" />
                </button>
              </form>
            </>,
            priceRange ? 1 : 0,
          )
        : null}

      {moqOptions.length
        ? section(
            'moq',
            ui('Minimum order (MOQ)', 'Minimum sipariş (MOQ)'),
            <div className="wsf-chips">
              {chip(!current('minOrder'), ui('Any', 'Fark etmez'), () => setParam('minOrder', ''), 'any')}
              {moqOptions.map((o) => chip(current('minOrder') === o.value, ui(o.en, o.tr), () => toggleParam('minOrder', o.value), o.value))}
            </div>,
            current('minOrder') ? 1 : 0,
          )
        : null}

      {showPack
        ? section(
            'pack',
            ui('Buying mode', 'Alım şekli'),
            <div className="wsf-chips">
              {chip(!current('packMode'), ui('All', 'Tümü'), () => setParam('packMode', ''), 'all')}
              {chip(current('packMode') === 'flex', ui(`Flexible (${facets!.packModes.flex})`, `Esnek (${facets!.packModes.flex})`), () => toggleParam('packMode', 'flex'), 'flex')}
              {chip(current('packMode') === 'fixed', ui(`Fixed pack (${facets!.packModes.fixed})`, `Sabit koli (${facets!.packModes.fixed})`), () => toggleParam('packMode', 'fixed'), 'fixed')}
            </div>,
            current('packMode') ? 1 : 0,
          )
        : null}

      {ratingOptions.length
        ? section(
            'rating',
            ui('Rating', 'Puan'),
            <div className="wsf-stars">
              {ratingOptions.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  className={current('rating') === r.value ? 'on' : ''}
                  onClick={() => toggleParam('rating', r.value)}
                  aria-pressed={current('rating') === r.value}
                >
                  <span className="wsf-star-row" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <svg key={n} viewBox="0 0 24 24" className={n <= Number(r.value) ? 'full' : ''}>
                        <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
                      </svg>
                    ))}
                  </span>
                  {ui('& up', 've üzeri')} <span className="wsf-cat-count">{r.count}</span>
                </button>
              ))}
            </div>,
            current('rating') ? 1 : 0,
          )
        : null}

      {showStock
        ? section(
            'stock',
            ui('Availability', 'Stok'),
            <div className="wsf-switches">
              <button
                type="button"
                role="switch"
                aria-checked={current('inStock') === 'true'}
                className={`wsf-switch${current('inStock') === 'true' ? ' on' : ''}`}
                onClick={() => toggleParam('inStock', 'true')}
              >
                <span className="wsf-switch-copy">
                  <b>{ui('Ready to ship', 'Hemen kargoda')}</b>
                  <small>{ui(`${facets!.inStock} of ${total} in stock`, `${total} üründen ${facets!.inStock} stokta`)}</small>
                </span>
                <span className="wsf-switch-track">
                  <span />
                </span>
              </button>
            </div>,
            current('inStock') ? 1 : 0,
          )
        : null}

      {nothingToFilter ? (
        <p className="wsf-note">
          {ui(
            'All products in this store share the same price, MOQ and category — nothing else to filter.',
            'Bu mağazadaki tüm ürünler aynı fiyat, MOQ ve kategoride — başka filtre yok.',
          )}
        </p>
      ) : null}
    </div>
  );

  if (isMobile) {
    return (
      <div className="lg:hidden">
        <button type="button" onClick={() => setSheetOpen(true)} className="wsf-mobile-btn">
          <WsIcon name="tune" />
          <span>{ui('Filters', 'Filtreler')}</span>
          {activeCount > 0 ? <em>{activeCount}</em> : null}
        </button>
        {sheetOpen ? (
          <div className="wsf-sheet" role="dialog" aria-modal="true" aria-label={ui('Filters', 'Filtreler')}>
            <button type="button" className="wsf-sheet-overlay" aria-label={ui('Close', 'Kapat')} onClick={() => setSheetOpen(false)} />
            <div className="wsf-sheet-panel">
              <div className="wsf-sheet-body">{panel}</div>
              <div className="wsf-sheet-foot">
                <button type="button" className="wsf-sheet-ghost" onClick={clearAll}>
                  {ui('Clear', 'Temizle')}
                </button>
                <button type="button" className="wsf-sheet-cta" onClick={() => setSheetOpen(false)}>
                  {ui('Show products', 'Ürünleri göster')}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return panel;
}

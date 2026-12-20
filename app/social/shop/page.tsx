'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import { Bell, ChevronDown, ChevronLeft, MapPin, SlidersHorizontal, Star, X, SearchX } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { money, tCategory, tColor, tCondition, tGender, tType } from '@/lib/social2/format';
import { useData, useMediaQuery, useT } from '@/lib/social2/hooks';
import type { Taxonomy } from '@/lib/social2/types';
import { useSocial } from '@/components/social2/SocialContext';
import { LocationPicker } from '@/components/social2/LocationPicker';
import { ShipNotice } from '@/components/social2/ShipNotice';
import { CardsSkeleton, Empty, Menu, Modal, ProductCard } from '@/components/social2/ui';

type Params = Record<string, string>;
const LIST_KEYS = ['type', 'size', 'brand', 'color', 'condition', 'gender', 'deals'];

function useFilters() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const params: Params = useMemo(() => Object.fromEntries(sp.entries()), [sp]);
  const set = (patch: Record<string, string | string[] | null | undefined>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      const val = Array.isArray(v) ? v.join(',') : v;
      if (!val) next.delete(k);
      else next.set(k, val);
    }
    router.replace(`${pathname}${next.toString() ? `?${next}` : ''}`, { scroll: false });
  };
  const list = (k: string) => (params[k] ? params[k].split(',') : []);
  const toggle = (k: string, v: string) => {
    const cur = list(k);
    set({ [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] });
  };
  return { params, set, list, toggle };
}

function Group({ title, children, open: initial = true }: { title: string; children: React.ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <section className="g-fgroup">
      <button className="g-fgroup-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        {title}
        <ChevronDown size={16} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />
      </button>
      {open && <div className="g-fgroup-body">{children}</div>}
    </section>
  );
}

function CheckRow({ label, count, checked, onChange, disabled }: { label: string; count?: number; checked: boolean; onChange: () => void; disabled?: boolean }) {
  return (
    <label className={`g-check-row ${disabled ? 'disabled' : ''}`}>
      <input type="checkbox" className="g-check" checked={checked} onChange={onChange} disabled={disabled && !checked} />
      <span className="g-grow">{label}</span>
      {count != null && <small>{count}</small>}
    </label>
  );
}

function PriceForm({ min: min0, max: max0, onApply }: { min: string; max: string; onApply: (min: string, max: string) => void }) {
  const { t } = useT();
  const [min, setMin] = useState(min0);
  const [max, setMax] = useState(max0);
  return (
    <form
      className="g-price-form"
      onSubmit={(e) => {
        e.preventDefault();
        onApply(min, max);
      }}
    >
      <input className="g-input g-input-sm" inputMode="numeric" placeholder={t('Min', 'En az')} value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))} aria-label={t('Minimum price', 'En az fiyat')} />
      <input className="g-input g-input-sm" inputMode="numeric" placeholder={t('Max', 'En çok')} value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))} aria-label={t('Maximum price', 'En çok fiyat')} />
      <button className="g-btn g-btn-soft g-btn-sm">{t('Apply', 'Uygula')}</button>
    </form>
  );
}

type Facets = NonNullable<Awaited<ReturnType<typeof sapi.shop>>>['facets'];

function FilterBody({ tax, facets, f }: { tax: Taxonomy | undefined; facets: Facets | undefined; f: ReturnType<typeof useFilters> }) {
  const { t, locale } = useT();
  const { me } = useSocial();
  const cat = f.params.category;
  const tree = cat && tax ? tax.type_tree[cat] : null;
  const typeCount = new Map((facets?.type ?? []).map((x) => [x.value, x.count]));
  const [brandQ, setBrandQ] = useState('');
  const sizes = facets?.size ?? [];
  const brands = (facets?.brand ?? []).filter((b) => !brandQ || b.value.toLocaleLowerCase('tr-TR').includes(brandQ.toLocaleLowerCase('tr-TR')));
  const priceRanges = cat === 'Ayakkabı' ? [[0, 1500], [1500, 3000], [3000, 0]] : cat === 'Giyim' ? [[0, 1000], [1000, 1500], [1500, 0]] : [[0, 1000], [1000, 2500], [2500, 0]];
  const types = f.list('type');
  return (
    <div className="g-fbody">
      {tree && (
        <Group title={t('Type', 'Tür')}>
          {tree.map(([group, list]) => {
            const shown = list.filter((x) => typeCount.has(x) || types.includes(x));
            if (!shown.length) return null;
            const all = shown.every((x) => types.includes(x));
            const some = shown.some((x) => types.includes(x));
            return (
              <div key={group} className="g-tree">
                {list.length > 1 && (
                  <label className="g-check-row strong">
                    <input
                      type="checkbox"
                      className="g-check"
                      checked={all}
                      ref={(el) => {
                        if (el) el.indeterminate = some && !all;
                      }}
                      onChange={() => f.set({ type: all ? types.filter((x) => !shown.includes(x)) : [...new Set([...types, ...shown])] })}
                    />
                    <span className="g-grow">{tType(group, locale)}</span>
                  </label>
                )}
                <div style={{ paddingLeft: list.length > 1 ? 22 : 0 }}>
                  {shown.map((x) => (
                    <CheckRow key={x} label={tType(x, locale)} count={typeCount.get(x)} checked={types.includes(x)} onChange={() => f.toggle('type', x)} />
                  ))}
                </div>
              </div>
            );
          })}
        </Group>
      )}
      {sizes.length > 0 && (
        <Group title={cat === 'Ayakkabı' ? t('Shoe size', 'Numara') : t('Size', 'Beden')}>
          <div className="g-chips">
            {sizes
              .slice()
              .sort((a, b) => (isNaN(+a.value) ? 0 : +a.value) - (isNaN(+b.value) ? 0 : +b.value))
              .map((s) => (
                <button key={s.value} className={`g-chip ${f.list('size').includes(s.value) ? 'on' : ''}`} onClick={() => f.toggle('size', s.value)}>
                  {s.value}
                </button>
              ))}
          </div>
        </Group>
      )}
      <Group title={t('Gender', 'Cinsiyet')} open={Boolean(f.params.gender)}>
        {(facets?.gender ?? []).map((g) => (
          <CheckRow key={g.value} label={tGender(g.value, locale)} count={g.count} checked={f.list('gender').includes(g.value)} onChange={() => f.toggle('gender', g.value)} />
        ))}
      </Group>
      <Group title={t('Price', 'Fiyat')}>
        {facets?.price_range && (
          <p className="g-help" style={{ marginBottom: 8 }}>
            {t('Prices here', 'Bu bölümde fiyatlar')} {money(facets.price_range.min, locale)} – {money(facets.price_range.max, locale)}
          </p>
        )}
        <div className="g-chips" style={{ marginBottom: 10 }}>
          {priceRanges.map(([a, b]) => {
            const on = (f.params.min || '0') === String(a) && (f.params.max || '0') === String(b);
            return (
              <button key={`${a}-${b}`} className={`g-chip ${on ? 'on' : ''}`} onClick={() => f.set({ min: a ? String(a) : null, max: b ? String(b) : null })}>
                {!a ? `≤ ${money(b, locale)}` : !b ? `${money(a, locale)}+` : `${money(a, locale)}–${money(b, locale)}`}
              </button>
            );
          })}
        </div>
        <PriceForm key={`${f.params.min ?? ''}-${f.params.max ?? ''}`} min={f.params.min || ''} max={f.params.max || ''} onApply={(min, max) => f.set({ min: min || null, max: max || null })} />
      </Group>
      <Group title={t('Condition', 'Durum')}>
        {(tax?.conditions ?? []).map((c) => {
          const n = facets?.condition.find((x) => x.value === c)?.count ?? 0;
          return <CheckRow key={c} label={tCondition(c, locale)} count={n} checked={f.list('condition').includes(c)} onChange={() => f.toggle('condition', c)} disabled={!n} />;
        })}
      </Group>
      {!!facets?.color.length && (
        <Group title={t('Colour', 'Renk')} open={Boolean(f.params.color)}>
          <div className="g-chips">
            {facets.color.map((c) => (
              <button key={c.value} className={`g-chip ${f.list('color').includes(c.value) ? 'on' : ''}`} onClick={() => f.toggle('color', c.value)}>
                {tColor(c.value, locale)} <small>{c.count}</small>
              </button>
            ))}
          </div>
        </Group>
      )}
      {!!facets?.brand.length && (
        <Group title={t('Brand', 'Marka')} open={Boolean(f.params.brand)}>
          {(facets.brand.length > 8) && (
            <input className="g-input g-input-sm" style={{ marginBottom: 8 }} placeholder={t('Search brand', 'Marka ara')} value={brandQ} onChange={(e) => setBrandQ(e.target.value)} />
          )}
          {[...brands.filter((b) => f.list('brand').includes(b.value)), ...brands.filter((b) => !f.list('brand').includes(b.value))].slice(0, 30).map((b) => (
            <CheckRow key={b.value} label={b.value} count={b.count} checked={f.list('brand').includes(b.value)} onChange={() => f.toggle('brand', b.value)} />
          ))}
        </Group>
      )}
      <Group title={t('Deals', 'Fırsatlar')} open={Boolean(f.params.deals)}>
        {[
          ['offers', t('Open to offers', 'Teklife açık')],
          ['swap', t('Open to swap', 'Takasa açık')],
          ['discount', t('Discounted', 'İndirimde')],
          ['ships_today', t('Ships today', 'Bugün kargoda')],
        ].map(([k, label]) => (
          <CheckRow key={k} label={label} checked={f.list('deals').includes(k)} onChange={() => f.toggle('deals', k)} />
        ))}
      </Group>
      <Group title={t('Seller', 'Satıcı')} open={Boolean(f.params.verified || f.params.following || f.params.rating)}>
        <CheckRow label={t('Verified', 'Doğrulanmış')} checked={f.params.verified === '1'} onChange={() => f.set({ verified: f.params.verified === '1' ? null : '1' })} />
        {me && <CheckRow label={t('People I follow', 'Takip ettiklerim')} checked={f.params.following === '1'} onChange={() => f.set({ following: f.params.following === '1' ? null : '1' })} />}
        <div className="g-chips" style={{ marginTop: 8 }}>
          {['', '4', '4.5'].map((r) => (
            <button key={r} className={`g-chip ${(f.params.rating || '') === r ? 'on' : ''}`} onClick={() => f.set({ rating: r || null })}>
              {r ? `★ ${r.replace('.', locale === 'tr' ? ',' : '.')}+` : t('Any', 'Hepsi')}
            </button>
          ))}
        </div>
      </Group>
      <Group title={t('Location', 'Konum')} open={Boolean(f.params.nearby || f.params.my_city || f.params.hand)}>
        <CheckRow label={t('Near me (~10 km)', 'Yakınımda (~10 km)')} checked={f.params.nearby === '1'} onChange={() => f.set({ nearby: f.params.nearby === '1' ? null : '1' })} disabled={!me?.district} />
        <CheckRow label={t('My city', 'Şehrim')} checked={f.params.my_city === '1'} onChange={() => f.set({ my_city: f.params.my_city === '1' ? null : '1' })} disabled={!me?.district} />
        <CheckRow label={t('Hand delivery', 'Elden teslim')} checked={f.params.hand === '1'} onChange={() => f.set({ hand: f.params.hand === '1' ? null : '1' })} disabled={!me?.district} />
        <p className="g-help" style={{ marginTop: 6 }}>
          {t('Sellers who hide their name never appear in city filters by neighbourhood.', 'Adını gizleyen satıcıların semti hiçbir filtrede görünmez.')}
        </p>
      </Group>
    </div>
  );
}

function activeChips(params: Params, locale: 'en' | 'tr', t: (en: string, tr: string) => string) {
  const out: { key: string; value?: string; label: string }[] = [];
  for (const k of LIST_KEYS)
    for (const v of (params[k] || '').split(',').filter(Boolean)) {
      const label =
        k === 'type' ? tType(v, locale) : k === 'condition' ? tCondition(v, locale) : k === 'gender' ? tGender(v, locale) : k === 'color' ? tColor(v, locale) : k === 'deals' ? ({ offers: t('Open to offers', 'Teklife açık'), swap: t('Open to swap', 'Takasa açık'), discount: t('Discounted', 'İndirimde'), ships_today: t('Ships today', 'Bugün kargoda') } as Record<string, string>)[v] ?? v : k === 'size' ? `${t('Size', 'Beden')} ${v}` : v;
      out.push({ key: k, value: v, label });
    }
  if (params.min || params.max) out.push({ key: 'price', label: `${params.min ? money(+params.min, locale) : '₺0'} – ${params.max ? money(+params.max, locale) : '∞'}` });
  if (params.nearby) out.push({ key: 'nearby', label: t('Near me', 'Yakınımda') });
  if (params.hand) out.push({ key: 'hand', label: t('Hand delivery', 'Elden teslim') });
  if (params.my_city) out.push({ key: 'my_city', label: t('My city', 'Şehrim') });
  if (params.verified) out.push({ key: 'verified', label: t('Verified', 'Doğrulanmış') });
  if (params.following) out.push({ key: 'following', label: t('Following', 'Takip ettiklerim') });
  if (params.rating) out.push({ key: 'rating', label: `★ ${params.rating}+` });
  return out;
}

function ShopInner() {
  const { t, locale } = useT();
  const f = useFilters();
  const { me, requireAuth } = useSocial();
  const isMobile = useMediaQuery('(max-width: 760px)');
  const { data: tax } = useData('taxonomy', () => sapi.taxonomy());
  const key = `shop:${JSON.stringify(f.params)}:${me?.district ?? ''}`;
  const { data, loading, error } = useData(key, () => sapi.shop({ ...f.params, limit: 60 }));
  // The filter panel opens by itself once a category is picked; the Filters button overrides it.
  const [panelPref, setPanel] = useState<boolean | null>(null);
  const [sheet, setSheet] = useState(false);
  const [loc, setLoc] = useState(false);
  const cat = f.params.category || '';
  const panel = panelPref ?? Boolean(cat);
  const chips = activeChips(f.params, locale, t);
  const tree = cat && tax ? tax.type_tree[cat] : null;
  const typeCount = new Map((data?.facets.type ?? []).map((x) => [x.value, x.count]));
  const group = f.params.group;

  const saveSearch = async () => {
    if (!requireAuth()) return;
    const label = [cat && tCategory(cat, locale), ...chips.map((c) => c.label), f.params.q && `“${f.params.q}”`].filter(Boolean).join(' · ') || t('All items', 'Tüm ürünler');
    try {
      await sapi.saveSearch(label, f.params);
      toast.success(t('Search saved — we’ll let you know about new items.', 'Arama kaydedildi; yeni ürün gelince haber vereceğiz.'), {
        action: { label: t('Saved searches', 'Kayıtlı aramalar'), onClick: () => (location.href = '/social/account?s=searches') },
      });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const clearChip = (c: { key: string; value?: string }) => {
    if (c.key === 'price') f.set({ min: null, max: null });
    else if (c.value) f.toggle(c.key, c.value);
    else f.set({ [c.key]: null });
  };

  return (
    <div className="g-page g-shop">
      <ShipNotice />
      <div className="g-ph" style={{ marginBottom: 10 }}>
        <h1>
          {cat ? tCategory(cat, locale) : t('Shop', 'Mağaza')}
          {data && <small>{t(`${data.total} items`, `${data.total} ürün`)}</small>}
        </h1>
        {f.params.q && (
          <div className="g-chip outline pill">
            “{f.params.q}”
            <button onClick={() => f.set({ q: null })} aria-label={t('Clear search', 'Aramayı temizle')}>
              <X size={14} />
            </button>
          </div>
        )}
      </div>

      <div className="g-tabs" style={{ marginBottom: 14 }}>
        <button role="tab" aria-selected={!cat} onClick={() => f.set({ category: null, type: null, group: null, size: null })}>
          {t('All', 'Tümü')}
        </button>
        {(tax?.categories ?? []).filter((c) => (data?.facets.categories.find((x) => x.value === c)?.count ?? 1) > 0 || c === cat).map((c) => (
          <button role="tab" key={c} aria-selected={cat === c} onClick={() => f.set({ category: c, type: null, group: null, size: null, brand: null, color: null })}>
            {tCategory(c, locale)}
          </button>
        ))}
      </div>

      {tree && tree.length > 1 && (
        <div className="g-chips scroll" style={{ marginBottom: 14 }}>
          {group ? (
            <>
              <button className="g-chip pill outline" onClick={() => f.set({ group: null, type: null })}>
                <ChevronLeft size={15} /> {t('All', 'Tümü')}
              </button>
              {(tree.find((g) => g[0] === group)?.[1] ?? [])
                .filter((x) => typeCount.has(x))
                .map((x) => (
                  <button key={x} className={`g-chip pill ${f.list('type').length === 1 && f.list('type')[0] === x ? 'on' : ''}`} onClick={() => f.set({ type: x })}>
                    {tType(x, locale)}
                  </button>
                ))}
            </>
          ) : (
            tree
              .filter(([, list]) => list.some((x) => typeCount.has(x)))
              .map(([g, list]) => (
                <button key={g} className="g-chip pill outline" onClick={() => f.set({ group: g, type: list.filter((x) => typeCount.has(x)) })}>
                  {tType(g, locale)}
                </button>
              ))
          )}
        </div>
      )}

      <div className="g-shop-toolbar">
        <div className="g-chips scroll g-grow">
          <button className="g-chip" onClick={() => (requireAuth() ? setLoc(true) : null)}>
            <MapPin size={15} /> {me?.district || t('Location', 'Konum')} <ChevronDown size={14} />
          </button>
          <button className={`g-chip ${f.params.nearby ? 'on' : ''}`} onClick={() => (me?.district ? f.set({ nearby: f.params.nearby ? null : '1' }) : requireAuth() && setLoc(true))}>
            {t('Near me', 'Yakınımda')}
          </button>
          <button className={`g-chip ${f.params.hand ? 'on' : ''}`} onClick={() => (me?.district ? f.set({ hand: f.params.hand ? null : '1' }) : requireAuth() && setLoc(true))}>
            {t('Hand delivery', 'Elden teslim')}
          </button>
          <Menu
            align="left"
            width={220}
            trigger={(p) => (
              <button className={`g-chip ${f.params.condition ? 'on' : ''}`} {...p}>
                {t('Condition', 'Durum')} <ChevronDown size={14} />
              </button>
            )}
          >
            {(tax?.conditions ?? []).map((c) => (
              <button key={c} onClick={() => f.toggle('condition', c)}>
                <input type="checkbox" className="g-check" readOnly checked={f.list('condition').includes(c)} /> {tCondition(c, locale)}
              </button>
            ))}
          </Menu>
          <button className={`g-chip ${f.params.rating === '4.5' ? 'on' : ''}`} onClick={() => f.set({ rating: f.params.rating === '4.5' ? null : '4.5' })}>
            <Star size={14} /> {locale === 'tr' ? '4,5+' : '4.5+'}
          </button>
          {(['swap', 'offers', 'discount'] as const).map((k) => (
            <button key={k} className={`g-chip ${f.list('deals').includes(k) ? 'on' : ''}`} onClick={() => f.toggle('deals', k)}>
              {k === 'swap' ? t('Open to swap', 'Takasa açık') : k === 'offers' ? t('Open to offers', 'Teklife açık') : t('Discounted', 'İndirimde')}
            </button>
          ))}
        </div>
        <div className="g-row" style={{ flexShrink: 0 }}>
          <button className="g-btn g-btn-soft" onClick={() => (isMobile ? setSheet(true) : setPanel(!panel))}>
            <SlidersHorizontal size={17} /> {t('Filters', 'Filtreler')}
            {chips.length > 0 && <span className="g-count-pill grey">{chips.length}</span>}
          </button>
          <select className="g-select g-shop-sort" value={f.params.sort || 'recommended'} onChange={(e) => f.set({ sort: e.target.value === 'recommended' ? null : e.target.value })} aria-label={t('Sort', 'Sırala')}>
            <option value="recommended">{t('Recommended', 'Önerilen')}</option>
            <option value="newest">{t('Newest', 'En yeni')}</option>
            <option value="price_asc">{t('Price: low to high', 'Fiyat: artan')}</option>
            <option value="price_desc">{t('Price: high to low', 'Fiyat: azalan')}</option>
            <option value="popular">{t('Most popular', 'En popüler')}</option>
            {me?.district && <option value="nearest">{t('Nearest', 'En yakın')}</option>}
          </select>
        </div>
      </div>

      {(chips.length > 0 || f.params.q || cat) && (
        <div className="g-chips scroll" style={{ margin: '4px 0 16px' }}>
          {chips.map((c) => (
            <button key={`${c.key}${c.value ?? ''}`} className="g-chip pill outline" onClick={() => clearChip(c)}>
              {c.label} <X size={13} />
            </button>
          ))}
          {chips.length > 1 && (
            <button className="g-text-btn muted g-small" onClick={() => f.set(Object.fromEntries([...LIST_KEYS, 'min', 'max', 'nearby', 'hand', 'my_city', 'verified', 'following', 'rating', 'group'].map((k) => [k, null])))}>
              {t('Clear all', 'Temizle')}
            </button>
          )}
          <button className="g-text-btn g-small" onClick={() => void saveSearch()} style={{ whiteSpace: 'nowrap' }}>
            <Bell size={15} /> {t('Save search', 'Aramayı kaydet')}
          </button>
        </div>
      )}

      <div className={`g-shop-body ${panel && !isMobile ? 'with-panel' : ''}`}>
        {panel && !isMobile && (
          <aside className="g-fpanel">
            <div className="g-between" style={{ marginBottom: 6 }}>
              <b>{t('Filters', 'Filtreler')}</b>
              <button className="g-text-btn muted g-small" onClick={() => setPanel(false)}>
                <ChevronLeft size={15} /> {t('Hide', 'Gizle')}
              </button>
            </div>
            <FilterBody tax={tax} facets={data?.facets} f={f} />
          </aside>
        )}
        <div style={{ minWidth: 0 }}>
          {loading && !data ? (
            <CardsSkeleton n={10} />
          ) : error ? (
            <Empty icon={<SearchX size={26} />} title={t('Couldn’t load the shop', 'Mağaza yüklenemedi')} body={errorMessage(error)} />
          ) : !data?.items.length ? (
            <Empty
              icon={<SearchX size={26} />}
              title={t('No items match', 'Bu seçimle ürün yok')}
              body={t('Try fewer filters, or save the search and we’ll tell you when something arrives.', 'Filtreleri azalt ya da aramayı kaydet; gelince haber verelim.')}
              action={
                <button className="g-btn g-btn-ink" onClick={() => void saveSearch()}>
                  <Bell size={16} /> {t('Notify me when it arrives', 'Gelince haber ver')}
                </button>
              }
            />
          ) : (
            <div className="g-grid-cards">
              {data.items.map((l) => (
                <ProductCard key={l.id} listing={l} />
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={sheet}
        onClose={() => setSheet(false)}
        title={t('Filters', 'Filtreler')}
        footer={
          <>
            <button className="g-btn g-btn-soft" onClick={() => f.set(Object.fromEntries([...LIST_KEYS, 'min', 'max', 'nearby', 'hand', 'my_city', 'verified', 'following', 'rating'].map((k) => [k, null])))}>
              {t('Clear', 'Temizle')}
            </button>
            <button className="g-btn g-btn-ink" onClick={() => setSheet(false)} disabled={!data?.total}>
              {data?.total ? t(`Show ${data.total} items`, `${data.total} ürünü göster`) : t('No items with this choice', 'Bu seçimle ürün yok')}
            </button>
          </>
        }
      >
        <FilterBody tax={tax} facets={data?.facets} f={f} />
      </Modal>
      <LocationPicker open={loc} onClose={() => setLoc(false)} />
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<CardsSkeleton />}>
      <ShopInner />
    </Suspense>
  );
}

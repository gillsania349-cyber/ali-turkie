'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WsIcon from '@/components/wholesale/WsIcon';
import ThemedSelect from '@/components/ui/ThemedSelect';
import { TranslatedText } from '@/components/i18n/TranslatedText';
import { localizeUnits, useUi } from '@/components/i18n/UiText';
import { useLocale } from '@/contexts/LocaleContext';
import { useAppDispatch } from '@/store/hooks';
import { addToCart } from '@/store/slices/cartSlice';
import { OPEN_CART_EVENT } from '@/components/wholesale/WholesaleCartDrawer';
import { getWholesaleProductImageUrl } from '@/lib/wholesale/product-images';
import { inferWholesaleB2BMeta } from '@/lib/wholesale/b2b-card';
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

type Period = 'week' | 'month' | 'all';
type Mode = '' | 'flex' | 'fixed';

type Row = {
  id: string;
  slug: string;
  name: string;
  image: string | null;
  category: string;
  brand: string;
  price: number;
  salePct: number;
  orders: number;
  fixed: boolean;
  moq: string;
  unit: string;
};

/**
 * Popular products as a ranked list. Rank comes from real orders in the chosen
 * period, then all-time sales, then newest — never invented numbers.
 */
export default function WholesalePopularList({ categories }: { categories: Array<{ id: string; name: string; slug: string }> }) {
  const ui = useUi();
  const { locale } = useLocale();
  const dispatch = useAppDispatch();
  const [period, setPeriod] = useState<Period>('week');
  const [mode, setMode] = useState<Mode>('');
  const [category, setCategory] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ sortBy: 'popular', ordersWindow: period, limit: '30' });
    if (mode) params.set('packMode', mode);
    if (category) params.set('category', category);
    fetch(`${API_BASE_URL}/wholesale-products?${params.toString()}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data) => {
        const list = Array.isArray(data?.products) ? data.products : [];
        setError(false);
        setRows(
          list.map((p: Record<string, unknown>) => {
            const meta = inferWholesaleB2BMeta(p);
            return {
              id: String(p.id),
              slug: String(p.slug || p.id),
              name: String(p.name || ''),
              image: getWholesaleProductImageUrl(p as Parameters<typeof getWholesaleProductImageUrl>[0]) || null,
              category: String(p.category_name || ''),
              brand: String(p.brand_name || ''),
              price: Number(p.wholesale_price) || 0,
              salePct: Number(p.sale_percentage) || 0,
              orders: Number(p.recent_orders) || 0,
              fixed: meta.mode === 'fixed',
              moq: meta.moqLabel,
              unit: meta.priceUnit,
            };
          }),
        );
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setError(true);
          setRows([]);
        }
      });
    return () => controller.abort();
  }, [period, mode, category]);

  const money = (v: number) => `₺${v.toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US', { maximumFractionDigits: 2 })}`;
  const periodLabel = useMemo(
    () => ({
      week: ui('this week', 'bu hafta'),
      month: ui('this month', 'bu ay'),
      all: ui('all time', 'tüm zamanlar'),
    }),
    [ui],
  );
  const finalPrice = (r: Row) => (r.salePct > 0 ? r.price * (1 - r.salePct / 100) : r.price);

  const cartPayload = (r: Row) => ({
    productId: r.id,
    quantity: 1,
    unitPrice: finalPrice(r),
    packPrice: finalPrice(r),
    productName: r.name,
    productSlug: r.slug,
    productImage: r.image || undefined,
    brandName: r.brand,
    packQuantity: 1,
  });

  return (
    <>
      <Navbar />
      <section className="ws-info-hero ws-info-hero--compact">
        <div className="wholesale-shell ws-info-hero-inner">
          <nav className="ws-info-crumbs" aria-label="Breadcrumb">
            <Link href="/wholesale">{ui('Home', 'Anasayfa')}</Link>
            <span>/</span>
            <span>{ui('Popular products', 'Popüler ürünler')}</span>
          </nav>
          <span className="ws-info-tag">
            <WsIcon name="sell" />
            {ui('Ranked by orders', 'Sipariş sayısına göre')}
          </span>
          <h1>{ui('Popular products', 'Popüler ürünler')}</h1>
          <p>
            {ui(
              'What businesses order most. Filter by period, buying mode and category.',
              'İşletmelerin en çok sipariş ettikleri. Döneme, alım şekline ve kategoriye göre filtreleyin.',
            )}
          </p>
        </div>
      </section>

      <main className="wholesale-shell ws-pop">
        <div className="ws-pop-controls">
          <div className="ws-plist-seg" role="tablist" aria-label={ui('Period', 'Dönem')}>
            {(['week', 'month', 'all'] as Period[]).map((p) => (
              <button key={p} type="button" role="tab" aria-selected={period === p} className={period === p ? 'on' : ''} onClick={() => setPeriod(p)}>
                {p === 'week' ? ui('This week', 'Bu hafta') : p === 'month' ? ui('This month', 'Bu ay') : ui('All time', 'Tüm zamanlar')}
              </button>
            ))}
          </div>
          <div className="ws-plist-seg" role="tablist" aria-label={ui('Buying mode', 'Alım şekli')}>
            {([
              ['', ui('All', 'Tümü'), 'grid_view'],
              ['flex', ui('Flexible', 'Esnek'), 'tune'],
              ['fixed', ui('Fixed pack', 'Sabit koli'), 'inventory_2'],
            ] as Array<[Mode, string, string]>).map(([value, label, icon]) => (
              <button key={value || 'all'} type="button" role="tab" aria-selected={mode === value} className={mode === value ? 'on' : ''} onClick={() => setMode(value)}>
                <WsIcon name={icon} />
                {label}
              </button>
            ))}
          </div>
          <ThemedSelect
            className="ws-pop-cat"
            ariaLabel={ui('Category', 'Kategori')}
            prefix={ui('Category', 'Kategori')}
            align="right"
            value={category}
            onChange={setCategory}
            options={[{ value: '', label: ui('All categories', 'Tüm kategoriler') }, ...categories.map((c) => ({ value: c.slug, label: c.name }))]}
          />
        </div>

        {rows === null ? (
          <ol className="ws-pop-list">
            {Array.from({ length: 6 }).map((_, i) => (
              <li key={i} className="ws-pop-row ws-pop-row--skel">
                <span className="ws-shimmer" />
              </li>
            ))}
          </ol>
        ) : rows.length === 0 ? (
          <div className="ws-pop-empty">
            {error
              ? ui('Could not load products. Please try again.', 'Ürünler yüklenemedi. Lütfen tekrar deneyin.')
              : ui('No products match these filters.', 'Bu filtrelere uyan ürün yok.')}
          </div>
        ) : (
          <ol className="ws-pop-list">
            {rows.map((r, index) => (
              <li key={r.id} className={`ws-pop-row${index < 3 ? ` is-top is-top-${index + 1}` : ''}`}>
                <span className="ws-pop-rank" aria-label={`#${index + 1}`}>
                  {index + 1}
                </span>
                <Link href={`/wholesale/products/${r.slug}`} className="ws-pop-thumb">
                  {r.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.image} alt="" loading="lazy" />
                  ) : null}
                </Link>
                <div className="ws-pop-info">
                  <Link href={`/wholesale/products/${r.slug}`} className="ws-pop-name">
                    <TranslatedText text={r.name} />
                  </Link>
                  <div className="ws-pop-meta">
                    <span className={`ws-pop-mode${r.fixed ? ' is-fixed' : ''}`}>{r.fixed ? ui('Fixed pack', 'Sabit koli') : ui('Flexible', 'Esnek')}</span>
                    {r.category ? (
                      <span>
                        <TranslatedText text={r.category} />
                      </span>
                    ) : null}
                    {r.brand ? <span>{r.brand}</span> : null}
                  </div>
                  {r.orders > 0 ? (
                    <p className="ws-pop-orders">
                      <span className="ws-pop-trend" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                          <path d="m3 17 6-6 4 4 8-8" />
                          <path d="M15 7h6v6" />
                        </svg>
                      </span>
                      <b>
                        {r.orders.toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US')}{' '}
                        {locale === 'tr' ? 'sipariş' : r.orders === 1 ? 'order' : 'orders'}
                      </b>{' '}
                      {periodLabel[period]}
                    </p>
                  ) : null}
                </div>
                <div className="ws-pop-buy">
                  <div className="ws-pop-price">
                    <b>{money(finalPrice(r))}</b>
                    <small>/{localizeUnits(r.unit, locale)}</small>
                    {r.salePct > 0 ? <s>{money(r.price)}</s> : null}
                  </div>
                  <span className="ws-pop-moq">MOQ: {localizeUnits(r.moq, locale)}</span>
                  <div className="ws-pop-actions">
                    <button
                      type="button"
                      className="ws-pop-add"
                      onClick={() => {
                        dispatch(addToCart(cartPayload(r)));
                        window.dispatchEvent(new Event(OPEN_CART_EVENT));
                      }}
                    >
                      {r.fixed ? ui('Add pack', 'Koliyi ekle') : ui('Add to cart', 'Sepete ekle')}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}

        <p className="ws-pop-foot">
          {ui(
            'Ranking uses real orders in the selected period; products without orders yet follow by all-time sales, then newest.',
            'Sıralama seçilen dönemdeki gerçek siparişlere göredir; henüz siparişi olmayan ürünler toplam satış ve yeniliğe göre sıralanır.',
          )}
        </p>
      </main>
      <Footer />
    </>
  );
}

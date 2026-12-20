'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { useUi } from '@/components/i18n/UiText';
import { useLocale } from '@/contexts/LocaleContext';
import WsIcon from '@/components/wholesale/WsIcon';
import {
  fetchFeaturedBrands,
  selectFeaturedBrands,
  selectFeaturedBrandsInitialized,
  selectFeaturedBrandsLoading,
  shouldFetchFeaturedBrands,
} from '@/store/slices/featuredBrandsSlice';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_CARDS = 16;

/** Featured suppliers: tabs (verified / new) over a grid of supplier cards. */
export default function WholesaleStatStrip() {
  const ui = useUi();
  const { locale } = useLocale();
  const dispatch = useAppDispatch();
  const brands = useAppSelector(selectFeaturedBrands);
  const loading = useAppSelector(selectFeaturedBrandsLoading);
  const initialized = useAppSelector(selectFeaturedBrandsInitialized);
  const shouldFetch = useAppSelector(shouldFetchFeaturedBrands);
  const [tab, setTab] = useState<'verified' | 'new'>('verified');

  useEffect(() => {
    if (shouldFetch) dispatch(fetchFeaturedBrands());
  }, [dispatch, shouldFetch]);

  const { verified, fresh } = useMemo(() => {
    const byProducts = [...brands].sort((a, b) => (b.totalProducts ?? 0) - (a.totalProducts ?? 0));
    return {
      verified: byProducts,
      fresh: byProducts.filter((b) => !b.rating),
    };
  }, [brands]);

  if (initialized && !loading && brands.length === 0) return null;

  const list = (tab === 'new' && fresh.length ? fresh : verified).slice(0, MAX_CARDS);
  // Repeat short lists so one lap is wider than the screen, then double it for a seamless loop.
  const lap = list.length ? Array.from({ length: Math.max(1, Math.ceil(8 / list.length)) }, () => list).flat() : [];
  const track = [...lap, ...lap];
  const fmt = (n: number) => n.toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US');

  const badgeFor = (rating: number | null | undefined, products: number) => {
    if (rating && rating >= 4.5) return ui('Gold supplier', 'Altın Tedarikçi');
    if (products >= 20) return ui('Large catalogue', 'Geniş Katalog');
    if (!rating) return ui('New supplier', 'Yeni Tedarikçi');
    return ui('Verified supplier', 'Doğrulanmış Tedarikçi');
  };

  return (
    <section className="wsx-sup" aria-labelledby="wsx-sup-title">
      <div className="wsx-sup-head">
        <h2 id="wsx-sup-title">
          <WsIcon name="storefront" />
          {ui('Featured stores', 'Öne çıkan mağazalar')}
        </h2>
        <Link href="/wholesale/brands" className="wsx-sup-all">
          {ui('View all', 'Tümünü Gör')} →
        </Link>
      </div>

      <div className="wsx-sup-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'verified'}
          className={tab === 'verified' ? 'is-on' : ''}
          onClick={() => setTab('verified')}
        >
          <WsIcon name="verified" />
          {ui('Verified suppliers', 'Doğrulanmış Tedarikçiler')}
        </button>
        {fresh.length > 0 ? (
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'new'}
            className={tab === 'new' ? 'is-on' : ''}
            onClick={() => setTab('new')}
          >
            <WsIcon name="campaign" />
            {ui('New joiners', 'Yeni Katılanlar')}
            <span className="wsx-sup-count">
              {fresh.length} {ui('new', 'yeni')}
            </span>
          </button>
        ) : null}
      </div>

      <div className="wsx-stores-viewport">
        <div
          key={tab}
          className={`wsx-stores-track${loading || !initialized ? ' is-static' : ''}`}
          style={{ animationDuration: `${Math.max(24, lap.length * 5)}s` }}
        >
        {loading || !initialized
          ? Array.from({ length: 4 }).map((_, i) => <span key={i} className="wsx-sup-card wsx-sup-card--skel ws-shimmer" />)
          : track.map((brand, index) => {
              const name = brand.displayName || brand.brandName;
              const category = brand.categoryName || (brand.category && !UUID_RE.test(brand.category) ? brand.category : '');
              const products = brand.totalProducts ?? 0;
              const copy = index >= list.length;
              return (
                <Link
                  key={`${brand.id}-${index}`}
                  href={`/wholesale/brands/${encodeURIComponent(brand.brandName || brand.displayName)}`}
                  className="wsx-sup-card"
                  aria-hidden={copy || undefined}
                  tabIndex={copy ? -1 : undefined}
                >
                  <span className="wsx-sup-logo">
                    {brand.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={brand.logoUrl} alt="" loading="lazy" />
                    ) : (
                      <span>{name.charAt(0).toUpperCase()}</span>
                    )}
                  </span>
                  <span className="wsx-sup-body">
                    <span className="wsx-sup-name">
                      <span className="wsx-sup-name-text">{name}</span>
                      <WsIcon name="verified" className="wsx-sup-check" />
                    </span>
                    <span className="wsx-sup-meta">
                      {brand.rating ? (
                        <>
                          <span className="wsx-sup-star">★</span>
                          {brand.rating.toFixed(1)} ({fmt(brand.ratingCount || 0)}) ·{' '}
                        </>
                      ) : null}
                      {fmt(products)} {products === 1 ? ui('product', 'ürün') : ui('products', 'ürün')}
                      {category ? <> · {category}</> : null}
                    </span>
                    <span className="wsx-sup-badge">{badgeFor(brand.rating, products)}</span>
                  </span>
                </Link>
              );
            })}
        </div>
      </div>
    </section>
  );
}

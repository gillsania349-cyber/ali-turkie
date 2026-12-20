'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { useUi } from '@/components/i18n/UiText';
import {
  fetchFeaturedBrands,
  selectFeaturedBrands,
  selectFeaturedBrandsInitialized,
  selectFeaturedBrandsLoading,
  shouldFetchFeaturedBrands,
} from '@/store/slices/featuredBrandsSlice';

export default function FeaturedBrands() {
  const ui = useUi();
  const dispatch = useAppDispatch();
  const brands = useAppSelector(selectFeaturedBrands);
  const loading = useAppSelector(selectFeaturedBrandsLoading);
  const initialized = useAppSelector(selectFeaturedBrandsInitialized);
  const shouldFetch = useAppSelector(shouldFetchFeaturedBrands);
  const [tab, setTab] = useState<'verified' | 'new'>('verified');

  useEffect(() => {
    if (shouldFetch) dispatch(fetchFeaturedBrands());
  }, [dispatch, shouldFetch]);

  if (initialized && !loading && brands.length === 0) return null;

  const verified = brands.slice(0, 4);
  const newcomers = brands.slice(4, 8);

  return (
    <>
      <div className="ws-sec-hdr">
        <Link href="/wholesale/brands" className="ws-sec-ttl">
          <span className="material-symbols-outlined">storefront</span>
          {ui('Suppliers', 'Tedarikçiler')}
        </Link>
        <Link href="/wholesale/brands" className="ws-sec-more">
          {ui('View all', 'Tümünü gör')}
        </Link>
      </div>
      <div className="ws-supp-tabs">
        <button
          type="button"
          className={`ws-supp-tab${tab === 'verified' ? ' active' : ''}`}
          onClick={() => setTab('verified')}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
            verified
          </span>
          {ui('Verified suppliers', 'Doğrulanmış Tedarikçiler')}
        </button>
        {newcomers.length > 0 ? (
          <button
            type="button"
            className={`ws-supp-tab${tab === 'new' ? ' active' : ''}`}
            onClick={() => setTab('new')}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
              auto_awesome
            </span>
            {ui('New arrivals', 'Yeni Katılanlar')}
          </button>
        ) : null}
      </div>

      {loading || !initialized ? (
        <div className="ws-supp-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 ws-shimmer rounded" />
          ))}
        </div>
      ) : tab === 'verified' ? (
        <div className="ws-supp-grid">
          {verified.map((brand) => (
            <Link
              key={brand.id}
              href={`/wholesale/brands/${encodeURIComponent(brand.brandName || brand.displayName)}`}
              className="ws-supp-card"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="ws-supp-logo"
                alt=""
                src={brand.logoUrl || brand.coverImageUrl || '/placeholder-product.png'}
              />
              <div>
                <div className="ws-supp-name">
                  {brand.displayName || brand.brandName}
                  <span className="material-symbols-outlined text-[14px] text-[var(--ws-grn)]">
                    verified
                  </span>
                </div>
                <div className="ws-supp-meta">{brand.country || ui('Turkey', 'Türkiye')}</div>
                <span className="ws-supp-tag">{ui('Verified', 'Doğrulanmış')}</span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="ws-maker-grid">
          {newcomers.map((brand, index) => (
            <Link key={brand.id} href={`/wholesale/brands/${encodeURIComponent(brand.brandName || brand.displayName)}`} className="ws-maker-card">
              <div className="ws-maker-img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  alt=""
                  src={brand.coverImageUrl || brand.logoUrl || '/placeholder-product.png'}
                />
                {index % 2 === 0 ? <div className="ws-maker-new">{ui('Just joined', 'Yeni Katıldı')}</div> : null}
              </div>
              <div className="ws-maker-body">
                <div className="tag">{ui('Supplier', 'Tedarikçi')}</div>
                <h3>{brand.displayName || brand.brandName}</h3>
                <p>{brand.country || ui('Gedikpaşa wholesale catalog', 'Gedikpaşa toptan kataloğu')}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

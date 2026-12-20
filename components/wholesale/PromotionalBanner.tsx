'use client';

import { useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  fetchPopularProducts,
  selectPopularProducts,
  selectPopularProductsInitialized,
  selectPopularProductsLoading,
  shouldFetchPopularProducts,
} from '@/store/slices/popularProductsSlice';
import { getWholesaleProductImageUrl } from '@/lib/wholesale/product-images';

export default function PromotionalBanner() {
  const dispatch = useAppDispatch();
  const products = useAppSelector(selectPopularProducts);
  const loading = useAppSelector(selectPopularProductsLoading);
  const initialized = useAppSelector(selectPopularProductsInitialized);
  const shouldFetch = useAppSelector(shouldFetchPopularProducts);

  useEffect(() => {
    if (shouldFetch) {
      dispatch(fetchPopularProducts());
    }
  }, [dispatch, shouldFetch]);

  const imageUrls = useMemo(() => {
    const urls = products
      .map((p) => getWholesaleProductImageUrl(p))
      .filter((u): u is string => Boolean(u));
    return urls.length >= 4 ? urls.slice(0, 4) : urls;
  }, [products]);

  const showImages = !loading && initialized && imageUrls.length >= 4;

  if (!showImages) {
    return (
      <section className="bg-[var(--ws-acc-dk)] py-12 md:py-16 relative overflow-hidden">
        <div className="wholesale-shell text-center">
          <h2 className="text-3xl md:text-4xl font-black text-white mb-4">
            Toptan ayakkabı ve daha fazlası
          </h2>
          <p className="text-white/80 mb-6 max-w-lg mx-auto">
            {loading || !initialized
              ? 'Ürünler yükleniyor…'
              : 'Katalogdaki gerçek ürünler burada görünecek.'}
          </p>
          <Link
            href="/wholesale/products?category=footwear"
            className="inline-block bg-white text-[var(--ws-acc-dk)] font-bold px-8 py-3 rounded-xl hover:bg-white/90 transition-colors"
          >
            Ayakkabıları gör
          </Link>
        </div>
      </section>
    );
  }

  const [topLeft, topRight, bottomLeft, bottomRight] = imageUrls;

  return (
    <section className="bg-[var(--ws-acc-dk)] py-12 md:py-16 lg:py-20 xl:py-24 relative overflow-hidden">
      <div className="wholesale-shell relative w-full min-h-[420px] md:min-h-[520px] flex items-center justify-center">
        <div className="absolute top-4 left-4 md:top-8 md:left-8 w-28 h-28 md:w-44 md:h-44 rounded-lg overflow-hidden shadow-xl opacity-90">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={topLeft} alt="" className="w-full h-full object-cover" />
        </div>
        <div className="absolute top-4 right-4 md:top-8 md:right-8 w-28 h-28 md:w-44 md:h-44 rounded-lg overflow-hidden shadow-xl opacity-90">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={topRight} alt="" className="w-full h-full object-cover" />
        </div>
        <div className="absolute bottom-4 left-4 md:bottom-8 md:left-8 w-28 h-28 md:w-44 md:h-44 rounded-lg overflow-hidden shadow-xl opacity-90">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={bottomLeft} alt="" className="w-full h-full object-cover" />
        </div>
        <div className="absolute bottom-4 right-4 md:bottom-8 md:right-8 w-28 h-28 md:w-44 md:h-44 rounded-lg overflow-hidden shadow-xl opacity-90">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={bottomRight} alt="" className="w-full h-full object-cover" />
        </div>

        <div className="relative z-10 text-center py-8 px-4 max-w-2xl">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-6 leading-tight">
            Mağazanız için
            <br />
            <span className="underline decoration-white decoration-2 underline-offset-4">gerçek toptan ürünler</span>
          </h2>
          <Link
            href="/wholesale/products?category=footwear"
            className="inline-block bg-white text-[var(--ws-acc-dk)] font-bold px-8 py-3.5 rounded-xl hover:bg-white/90 transition-colors text-lg"
          >
            Ayakkabı kataloğuna git
          </Link>
        </div>
      </div>
    </section>
  );
}

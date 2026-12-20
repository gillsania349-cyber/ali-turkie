'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useUi } from '@/components/i18n/UiText';
import { advertisingApi, type FeaturedAdProduct } from '@/lib/advertising/api';

/** Image-only Featured product strip for the wholesale homepage. */
export default function WholesaleFeaturedStrip() {
  const ui = useUi();
  const [products, setProducts] = useState<FeaturedAdProduct[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    advertisingApi
      .featuredProducts(16, 'wholesale')
      .then((list) => {
        if (!cancelled) setProducts(list);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (products !== null && products.length === 0) return null;

  return (
    <section className="mt-5 pb-1 pt-5" aria-labelledby="wsx-featured-title">
      <div className="mb-3.5">
        <h2 id="wsx-featured-title" className="m-0 text-[1.15rem] font-bold tracking-tight text-[#0F172A]">
          {ui('Featured', 'Öne çıkan')}
        </h2>
        <p className="mt-1 text-sm text-[#64748B]">
          {ui('Highlighted products from paid website campaigns', 'Ücretli site kampanyalarından öne çıkan ürünler')}
        </p>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2 [-webkit-overflow-scrolling:touch] [scrollbar-width:thin]">
        {products === null
          ? Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="aspect-square w-[min(42vw,168px)] shrink-0 animate-pulse rounded-xl bg-[#E2E8F0]"
                aria-hidden
              />
            ))
          : products.map((p) => (
              <Link
                key={p.id}
                href={`/wholesale/products/${encodeURIComponent(p.slug || p.id)}`}
                className="relative aspect-square w-[min(42vw,168px)] shrink-0 overflow-hidden rounded-xl bg-[#F1F5F9]"
                title={p.name}
              >
                <span className="absolute left-2 top-2 z-[1] rounded bg-[#0F172A]/85 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                  {ui('Featured', 'Öne çıkan')}
                </span>
                {p.imageUrl ? (
                  <Image
                    src={p.imageUrl}
                    alt={p.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 40vw, 180px"
                    unoptimized
                  />
                ) : (
                  <span className="block h-full w-full bg-gradient-to-br from-[#E2E8F0] to-[#F8FAFC]" />
                )}
              </Link>
            ))}
      </div>
    </section>
  );
}

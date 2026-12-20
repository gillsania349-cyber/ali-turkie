'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { advertisingApi, type FeaturedAdProduct } from '@/lib/advertising/api';

/** Image-only Featured product strip for the retail homepage. */
export default function RetailFeaturedStrip() {
  const [products, setProducts] = useState<FeaturedAdProduct[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    advertisingApi
      .featuredProducts(16, 'retail')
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
    <section className="gp-sec" aria-labelledby="retail-featured-title">
      <div className="sec-hdr">
        <div>
          <div id="retail-featured-title" className="sec-ttl">
            Featured
          </div>
          <div className="sec-sub">Highlighted products from paid retail campaigns</div>
        </div>
        <Link className="gp-sec-more" href="/retail/products">
          View all →
        </Link>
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
                href={`/retail/products/${encodeURIComponent(p.slug || p.id)}`}
                className="relative aspect-square w-[min(42vw,168px)] shrink-0 overflow-hidden rounded-xl bg-[#F1F5F9]"
                title={p.name}
              >
                <span className="absolute left-2 top-2 z-[1] rounded bg-[#0F172A]/85 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                  Featured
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

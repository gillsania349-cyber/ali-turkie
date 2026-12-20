'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import DemoProductCard from '@/components/retail/DemoProductCard';
import { mapApiRetailProduct, type ApiRetailProduct } from '@/lib/retail/map-api-product';
import { useUi } from '@/components/i18n/UiText';

type Related = ApiRetailProduct & { retail_brand_id?: string };

/**
 * "Similar products" and "More from <store>" under a product (retail HTML mock),
 * in the same cards as the rest of the shop. Both come from the product's own
 * related list: same category first, then the same store.
 */
export default function RetailMoreProducts({
  related,
  categoryId,
  brandId,
  brandName,
  brandHref,
}: {
  related: Related[];
  categoryId?: string | null;
  brandId?: string | null;
  brandName: string;
  brandHref?: string;
}) {
  const ui = useUi();
  const { similar, fromBrand } = useMemo(() => {
    const sameStore = (p: Related) => Boolean(brandId && (p.retail_brand_id === brandId || p.retail_brands?.id === brandId));
    const sameCategory = (p: Related) => Boolean(categoryId && p.category_id === categoryId);
    // Similar: same category, other stores first, then anything else related. More from the store: the rest of its products.
    const ranked = [...related].sort((x, y) => Number(sameStore(x)) - Number(sameStore(y)) || Number(sameCategory(y)) - Number(sameCategory(x)));
    const similar = ranked.slice(0, 6);
    const fromBrand = related.filter((p) => sameStore(p) && !similar.includes(p)).slice(0, 6);
    return { similar: similar.map(mapApiRetailProduct), fromBrand: fromBrand.map(mapApiRetailProduct) };
  }, [related, categoryId, brandId]);

  if (!similar.length && !fromBrand.length) return null;

  return (
    <>
      {similar.length ? (
        <section className="pdp-more" aria-labelledby="pdp-similar">
          <div className="pdp-more-hdr">
            <h2 id="pdp-similar" className="pdp-more-ttl">
              {ui('Similar products', 'Benzer ürünler')}
            </h2>
          </div>
          <div className="gp-grid-cards pdp-more-row">
            {similar.map((p) => (
              <DemoProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}
      {fromBrand.length ? (
        <section className="pdp-more" aria-labelledby="pdp-from-brand">
          <div className="pdp-more-hdr">
            <h2 id="pdp-from-brand" className="pdp-more-ttl">
              {ui(`More from ${brandName}`, `${brandName} mağazasından daha fazlası`)}
            </h2>
            {brandHref ? (
              <Link className="pdp-more-link" href={brandHref}>
                {ui('Visit store', 'Mağazaya git')} →
              </Link>
            ) : null}
          </div>
          <div className="gp-grid-cards pdp-more-row">
            {fromBrand.map((p) => (
              <DemoProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

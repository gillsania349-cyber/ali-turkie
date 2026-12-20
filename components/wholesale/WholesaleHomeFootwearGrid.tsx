'use client';

import { useEffect, useMemo, useState } from 'react';
import DragCarousel from '@/components/wholesale/ui/DragCarousel';
import ProductCard, { ProductCardProps } from '@/components/ProductCard';
import { transformWholesaleProductForCard } from '@/lib/wholesale/product-card-mapper';
import {
  getWholesaleProductImageUrl,
  isDemoWholesaleProductName,
} from '@/lib/wholesale/product-images';
import { normalizeWholesaleProductList } from '@/lib/wholesale/product-list';
import { useUi } from '@/components/i18n/UiText';

export default function WholesaleHomeFootwearGrid() {
  const ui = useUi();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
    fetch(`${apiUrl}/wholesale-products?limit=24`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const list = normalizeWholesaleProductList(data?.products ?? data);
        setProducts(
          list.filter(
            (p: any) =>
              !isDemoWholesaleProductName(p.name) && Boolean(getWholesaleProductImageUrl(p)),
          ),
        );
      })
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  const cards: ProductCardProps[] = useMemo(
    () => products.map((p) => transformWholesaleProductForCard(p)),
    [products],
  );

  const catalog = cards.slice(0, 18);
  const fixedCards = cards.filter((c) => c.wholesaleB2B?.mode === 'fixed').slice(0, 12);

  const slide = 'clamp(200px, calc((100% - 5 * 14px) / 6), 260px)';

  return (
    <>
      <DragCarousel
        id="esnekKatalog"
        icon="storefront"
        title={ui('Wholesale catalog', 'Toptan katalog')}
        subtitle={ui('Fresh stock from verified suppliers — drag to browse', 'Doğrulanmış tedarikçilerden yeni stok — kaydırarak gezin')}
        href="/wholesale/products"
        moreLabel={ui('View all', 'Tümünü gör')}
        itemWidth={slide}
      >
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="aspect-[3/4] ws-shimmer rounded-xl" />)
          : catalog.map((product) => <ProductCard key={product.id} {...product} />)}
      </DragCarousel>

      {!loading && fixedCards.length > 0 ? (
        <DragCarousel
          id="sabitKatalog"
          icon="inventory_2"
          title={ui('Fixed packs', 'Sabit koliler')}
          subtitle={ui('Ready-made packs with tiered pricing', 'Kademeli fiyatlı hazır koliler')}
          href="/wholesale/products?packMode=fixed"
          moreLabel={ui('View all', 'Tümünü gör')}
          itemWidth={slide}
        >
          {fixedCards.map((product) => (
            <ProductCard key={`fixed-${product.id}`} {...product} />
          ))}
        </DragCarousel>
      ) : null}
    </>
  );
}

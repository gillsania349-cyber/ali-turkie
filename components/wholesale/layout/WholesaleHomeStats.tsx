'use client';

import { useEffect, useState } from 'react';
import { useAppSelector } from '@/store/hooks';
import { selectCategoriesFor } from '@/store/slices/categoriesSlice';
import { useUi } from '@/components/i18n/UiText';
import { useLocale } from '@/contexts/LocaleContext';
import WsIcon from '@/components/wholesale/WsIcon';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const BRAND_PAGE = 100;

type Counts = { products: number | null; suppliers: number | null };

export default function WholesaleHomeStats() {
  const ui = useUi();
  const { locale } = useLocale();
  const categories = useAppSelector(selectCategoriesFor('wholesale'));
  const [counts, setCounts] = useState<Counts>({ products: null, suppliers: null });

  useEffect(() => {
    const controller = new AbortController();
    const getJson = (path: string) =>
      fetch(`${API_BASE_URL}${path}`, { signal: controller.signal })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null);

    Promise.all([
      getJson('/wholesale-products?limit=1'),
      getJson(`/wholesale-brands/approved?limit=${BRAND_PAGE}`),
    ]).then(([products, brands]) => {
      if (controller.signal.aborted) return;
      setCounts({
        products: typeof products?.pagination?.total === 'number' ? products.pagination.total : null,
        suppliers: Array.isArray(brands?.brands) ? brands.brands.length : null,
      });
    });

    return () => controller.abort();
  }, []);

  const fmt = (value: number | null, cap?: number) => {
    if (value == null) return '—';
    const shown = value.toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US');
    return cap && value >= cap ? `${shown}+` : shown;
  };

  const stats = [
    { icon: 'verified_user', tone: 'violet', value: fmt(counts.suppliers, BRAND_PAGE), label: ui('Verified suppliers', 'Doğrulanmış tedarikçi'), hint: ui('ID & tax checked', 'Kimlik ve vergi kontrollü') },
    { icon: 'inventory_2', tone: 'indigo', value: fmt(counts.products), label: ui('Wholesale products', 'Toptan ürün'), hint: ui('Live in the catalog', 'Katalogda yayında') },
    { icon: 'grid_view', tone: 'fuchsia', value: categories.length ? String(categories.length) : '—', label: ui('Main categories', 'Ana kategori'), hint: ui('From fashion to food', 'Modadan gıdaya') },
    { icon: 'swap', tone: 'emerald', value: '2', label: ui('Buying modes', 'Alım şekli'), hint: ui('Flexible & fixed pack', 'Esnek & sabit koli') },
    { icon: 'headset_mic', tone: 'amber', value: '7/24', label: ui('Business support', 'Kurumsal destek'), hint: ui('B2B advisors on call', 'B2B danışman desteği') },
  ];

  return (
    <section className="wsx-stats" aria-label={ui('Marketplace at a glance', 'Pazaryeri özet')}>
      {stats.map((stat) => (
        <div key={stat.icon} className={`wsx-stat wsx-stat--${stat.tone}`}>
          <span className="wsx-stat-ico">
            <WsIcon name={stat.icon} />
          </span>
          <div className="wsx-stat-copy">
            <b>{stat.value}</b>
            <span>{stat.label}</span>
            <small>{stat.hint}</small>
          </div>
        </div>
      ))}
    </section>
  );
}

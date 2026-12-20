'use client';

import { useEffect, useRef, useState } from 'react';
import RetailReviews from './RetailReviews';
import RetailQuestions from './RetailQuestions';
import { TranslatedText } from '@/components/i18n/TranslatedText';
import { useUi } from '@/components/i18n/UiText';

type Tab = 'details' | 'reviews' | 'questions' | 'shipping';

interface ProductInfoTabsProps {
  product: {
    id: string;
    name: string;
    description?: string;
    shortDescription?: string;
    infoSections?: Array<{ title: string; items: string[] }>;
    sku: string;
    reviewCount?: number;
    brand: { displayName: string };
    variations?: Array<{ variation_type: string; name: string; is_available: boolean }>;
  };
}

/** Unique option values per variation type ("color_size" + "Navy - 40" → color: Navy, size: 40). */
function variationRows(variations: NonNullable<ProductInfoTabsProps['product']['variations']>) {
  const groups = new Map<string, string[]>();
  for (const v of variations) {
    const types = String(v.variation_type || '').split('_').filter(Boolean);
    const names = String(v.name || '').split(' - ');
    types.forEach((type, i) => {
      const value = (i < types.length - 1 ? names[i] : names.slice(i).join(' - '))?.trim();
      if (!value) return;
      const list = groups.get(type) || [];
      if (!list.includes(value)) list.push(value);
      groups.set(type, list);
    });
  }
  return [...groups.entries()].map(([type, values]) => ({ type, values }));
}

/** Details / Reviews / Shipping & returns under the product (retail HTML mock). */
export default function ProductInfoTabs({ product }: ProductInfoTabsProps) {
  const ui = useUi();
  const [tab, setTab] = useState<Tab>('details');
  const [reviewCount, setReviewCount] = useState(product.reviewCount || 0);
  const [questionCount, setQuestionCount] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  // "Read reviews ↓" next to the rating opens this tab.
  useEffect(() => {
    const open = () => {
      setTab('reviews');
      requestAnimationFrame(() => rootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    };
    window.addEventListener('gp-open-reviews', open);
    if (window.location.hash === '#reviews') open();
    return () => window.removeEventListener('gp-open-reviews', open);
  }, []);

  const sections = (product.infoSections || []).filter((s) => s.title || s.items?.length);
  const tabs: Array<[Tab, string]> = [
    ['details', ui('Details', 'Detaylar')],
    ['reviews', `${ui('Reviews', 'Değerlendirmeler')} (${reviewCount})`],
    ['questions', `${ui('Questions', 'Sorular')} (${questionCount})`],
    ['shipping', ui('Shipping & returns', 'Kargo ve iade')],
  ];

  return (
    <div className="pdp-tabs scroll-mt-24" ref={rootRef}>
      <div className="pdp-tab-links" role="tablist">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={`pdp-tab${tab === id ? ' active' : ''}`} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      <div className="pdp-tab-panel pdp-tab-panel--wide" hidden={tab !== 'details'}>
        <div className="pdp-details">
          <div className="pdp-details-main">
            <h3 className="pdp-sec-ttl">{ui('Description', 'Açıklama')}</h3>
            {product.description ? (
              <p style={{ whiteSpace: 'pre-wrap' }}>
                <TranslatedText text={product.description} />
              </p>
            ) : product.shortDescription ? (
              <p>
                <TranslatedText text={product.shortDescription} />
              </p>
            ) : (
              <p className="pdp-empty">{ui('No description available for this product.', 'Bu ürün için açıklama yok.')}</p>
            )}
            {sections.map((section, i) => (
              <div key={`${section.title}-${i}`}>
                {section.title ? (
                  <h3>
                    <TranslatedText text={section.title} />
                  </h3>
                ) : null}
                {section.items?.length ? (
                  <ul>
                    {section.items.map((item, j) => (
                      <li key={j}>
                        <TranslatedText text={item} />
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}

            <ul className="pdp-assure">
              <li>
                <b>{ui('Fast delivery', 'Hızlı teslimat')}</b>
                <span>{ui('Within 2–4 business days', '2–4 iş günü içinde')}</span>
              </li>
              <li>
                <b>{ui('Free returns', 'Ücretsiz iade')}</b>
                <span>{ui('14 days, in the original box', '14 gün, orijinal kutusunda')}</span>
              </li>
              <li>
                <b>{ui('Sold by', 'Satıcı')}</b>
                <span>{product.brand.displayName}</span>
              </li>
            </ul>
          </div>

          <aside className="pdp-spec-card">
            <h3 className="pdp-spec-head">{ui('Product details', 'Ürün bilgileri')}</h3>
            <dl>
              <div>
                <dt>{ui('Brand', 'Marka')}</dt>
                <dd>{product.brand.displayName}</dd>
              </div>
              {product.sku ? (
                <div>
                  <dt>{ui('Reference', 'Referans')}</dt>
                  <dd className="mono">{product.sku}</dd>
                </div>
              ) : null}
              {variationRows(product.variations || []).map((row) => (
                <div key={row.type}>
                  <dt className="cap">
                    <TranslatedText text={row.type} />
                  </dt>
                  <dd>{row.values.join(', ')}</dd>
                </div>
              ))}
              <div>
                <dt>{ui('Condition', 'Durum')}</dt>
                <dd>{ui('New', 'Yeni')}</dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>

      {/* Kept mounted so the review count in the tab label is loaded straight away. */}
      <div className="pdp-tab-panel" hidden={tab !== 'reviews'}>
        <RetailReviews productId={product.id} productName={product.name} onCount={setReviewCount} />
      </div>

      {/* Kept mounted so the count in the tab label is loaded straight away. */}
      <div className="pdp-tab-panel" hidden={tab !== 'questions'}>
        <RetailQuestions productId={product.id} onCount={setQuestionCount} />
      </div>

      <div className="pdp-tab-panel" hidden={tab !== 'shipping'}>
        <ul>
          <li>{ui('Delivered within 2–4 business days.', '2–4 iş günü içinde teslimat.')}</li>
          <li>{ui('Free shipping on orders over ₺500.', '₺500 üzeri siparişlerde ücretsiz kargo.')}</li>
          <li>{ui('14-day free returns — unworn, in the original box.', '14 gün ücretsiz iade — kullanılmamış, orijinal kutusunda.')}</li>
          <li>
            {ui('Sold and shipped by', 'Satıcı ve gönderici:')} {product.brand.displayName}.
          </li>
        </ul>
      </div>
    </div>
  );
}

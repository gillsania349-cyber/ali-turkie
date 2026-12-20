'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { TranslatedText } from '@/components/i18n/TranslatedText';
import { useUi } from '@/components/i18n/UiText';

type Tab = 'details' | 'shipping' | 'reviews';

interface ProductTabsProps {
  selectedColor?: string;
  selectedVariant?: string;
  productDescription?: string;
  shortDescription?: string;
  productDetails?: Array<{ key: string; value: string }>;
  /** Basic facts shown at the top of the details table (brand, category, SKU…). */
  facts?: Array<{ key: string; value: string | null | undefined }>;
  shippingInfo?: string;
  estimatedDeliveryDays?: string | number | null;
  sizeChart?: any;
  reviewCount?: number;
  /** The reviews section, shown in the Reviews tab. */
  reviews?: ReactNode;
}

/** Details / Shipping / Reviews under the wholesale product. */
export default function ProductTabs({
  productDescription,
  shortDescription,
  productDetails,
  facts,
  shippingInfo,
  estimatedDeliveryDays,
  sizeChart,
  reviewCount,
  reviews,
}: ProductTabsProps) {
  const ui = useUi();
  const [activeTab, setActiveTab] = useState<Tab>('details');
  const [showAllRows, setShowAllRows] = useState(false);
  const ROW_LIMIT = 10;

  // "(N reviews)" next to the stars links to #reviews: open that tab.
  useEffect(() => {
    const open = () => {
      if (window.location.hash === '#reviews') setActiveTab('reviews');
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, []);

  const FACT_TR: Record<string, string> = {
    Brand: 'Marka',
    Category: 'Kategori',
    SKU: 'Stok kodu',
    'Model code': 'Model kodu',
    Barcode: 'Barkod',
    'Minimum order': 'Minimum sipariş',
  };
  const rows: Array<{ key: string; value: string; fixed?: boolean }> = [
    ...(facts || [])
      .filter((f) => f.value != null && String(f.value).trim() !== '')
      .map((f) => ({ key: ui(f.key, FACT_TR[f.key] || f.key), value: String(f.value), fixed: true })),
    ...(productDetails || []),
  ];

  const minOrder = (facts || []).find((f) => f.key === 'Minimum order')?.value;
  const assurances = [
    minOrder
      ? { title: ui('Minimum order', 'Minimum sipariş'), text: String(minOrder) }
      : { title: ui('Wholesale pricing', 'Toptan fiyat'), text: ui('Better prices on larger orders', 'Büyük siparişlerde daha iyi fiyat') },
    {
      title: ui('Delivery', 'Teslimat'),
      text: estimatedDeliveryDays
        ? ui(`Within ${estimatedDeliveryDays} days`, `${estimatedDeliveryDays} gün içinde`)
        : ui('Ships after the order is confirmed', 'Sipariş onayından sonra gönderilir'),
    },
    { title: ui('Direct from supplier', 'Doğrudan tedarikçiden'), text: ui('Message the store any time', 'Mağazaya istediğiniz zaman yazın') },
  ];

  const tabs: Array<[Tab, string]> = [
    ['details', ui('Details', 'Detaylar')],
    ['shipping', ui('Shipping', 'Kargo')],
    ['reviews', `${ui('Reviews', 'Değerlendirmeler')}${reviewCount ? ` (${reviewCount})` : ''}`],
  ];

  const shippingBlock = (
    <div className="space-y-3 text-sm leading-relaxed text-[#475569]">
      {shippingInfo ? (
        <p className="whitespace-pre-wrap">
          <TranslatedText text={shippingInfo} />
        </p>
      ) : null}
      <ul className="space-y-2.5">
        {[
          estimatedDeliveryDays
            ? ui(`Delivered within ${estimatedDeliveryDays} days.`, `${estimatedDeliveryDays} gün içinde teslimat.`)
            : ui('Ships from the supplier’s warehouse after the order is confirmed.', 'Sipariş onaylandıktan sonra tedarikçinin deposundan gönderilir.'),
          ui('Shipping cost is shown at checkout.', 'Kargo ücreti ödeme adımında gösterilir.'),
          ui('Questions about delivery? Message the supplier from their store page.', 'Teslimat hakkında sorunuz mu var? Mağaza sayfasından tedarikçiye yazın.'),
        ].map((t) => (
          <li key={t} className="flex gap-2.5">
            <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#94A3B8]" />
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="mt-12 scroll-mt-24" id="reviews">
      <div className="border-b border-gray-200">
        <div className="flex items-center gap-8 overflow-x-auto" role="tablist">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`whitespace-nowrap border-b-2 px-1 pb-4 text-sm font-semibold transition-colors ${
                activeTab === id ? 'border-[#18181B] text-[#0F172A]' : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        {activeTab === 'details' && (
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(320px,1fr)] lg:gap-12">
            <div className="min-w-0">
              <h3 className="mb-3 text-base font-bold text-[#0F172A]">{ui('Description', 'Açıklama')}</h3>
              {productDescription || shortDescription ? (
                <p className="whitespace-pre-wrap text-sm leading-7 text-[#475569]">
                  <TranslatedText text={(productDescription || shortDescription) as string} />
                </p>
              ) : (
                <p className="text-sm italic text-[#64748B]">{ui('No description yet.', 'Henüz açıklama yok.')}</p>
              )}

              <ul className="mt-6 grid gap-2.5 sm:grid-cols-3">
                {assurances.map((a) => (
                  <li key={a.title} className="flex flex-col gap-0.5 rounded-xl border border-gray-200 bg-[#FAFAFA] px-4 py-3">
                    <span className="text-[13px] font-semibold text-[#0F172A]">{a.title}</span>
                    <span className="text-xs leading-snug text-[#64748B]">{a.text}</span>
                  </li>
                ))}
              </ul>

              {sizeChart ? (
                <div className="mt-8">
                  <h3 className="mb-3 text-base font-bold text-[#0F172A]">{ui('Size chart', 'Beden tablosu')}</h3>
                  <SizeChart sizeChart={sizeChart} />
                </div>
              ) : null}

              <div className="mt-8 border-t border-gray-200 pt-6">
                <h3 className="mb-3 text-base font-bold text-[#0F172A]">{ui('Shipping', 'Kargo')}</h3>
                {shippingBlock}
              </div>
            </div>

            <aside className="overflow-hidden rounded-2xl border border-gray-200 bg-white lg:sticky lg:top-24">
              <h3 className="border-b border-gray-200 bg-[#FAFAFA] px-5 py-3 text-sm font-bold text-[#0F172A]">
                {ui('Product details', 'Ürün bilgileri')}
              </h3>
              {rows.length ? (
                <dl className="divide-y divide-gray-100 text-[13px]">
                  {(showAllRows ? rows : rows.slice(0, ROW_LIMIT)).map((row, i) => (
                    <div key={`${row.key}-${i}`} className="grid grid-cols-[40%_minmax(0,1fr)] gap-3 px-5 py-2.5 odd:bg-white even:bg-[#FCFCFD]">
                      <dt className="text-[#64748B]">{row.fixed ? row.key : <TranslatedText text={row.key} />}</dt>
                      <dd className="break-words font-semibold text-[#0F172A]">{row.fixed ? row.value : <TranslatedText text={row.value} />}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              {rows.length > ROW_LIMIT ? (
                <button
                  type="button"
                  onClick={() => setShowAllRows((v) => !v)}
                  className="flex w-full items-center justify-center gap-1.5 border-t border-gray-200 bg-[#FAFAFA] px-5 py-2.5 text-[13px] font-semibold text-[#0F172A] transition-colors hover:bg-gray-100"
                >
                  {showAllRows
                    ? ui('Show fewer details', 'Daha az göster')
                    : ui(`Show all ${rows.length} details`, `Tüm ${rows.length} bilgiyi göster`)}
                  <svg className={`h-3.5 w-3.5 transition-transform ${showAllRows ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                    <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                  </svg>
                </button>
              ) : null}
              {rows.length ? null : (
                <p className="px-5 py-4 text-sm text-[#64748B]">{ui('No details yet.', 'Henüz bilgi yok.')}</p>
              )}
            </aside>
          </div>
        )}

        {activeTab === 'shipping' ? <div className="max-w-2xl">{shippingBlock}</div> : null}

        {/* Reviews: own tab and under Details. Kept mounted so they load once. */}
        <div hidden={activeTab === 'shipping'} className={activeTab === 'details' ? 'mt-10 border-t border-gray-200 pt-2' : ''}>
          {reviews}
        </div>
      </div>
    </div>
  );
}

function SizeChart({ sizeChart }: { sizeChart: any }) {
  if (Array.isArray(sizeChart)) {
    const cols = Object.keys(sizeChart[0] || {});
    return (
      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="w-full text-sm">
          <thead className="bg-[#FAFAFA]">
            <tr>
              {cols.map((k) => (
                <th key={k} className="px-4 py-2.5 text-left font-semibold text-[#0F172A]">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sizeChart.map((row: any, i: number) => (
              <tr key={i} className="border-t border-gray-100">
                {Object.values(row).map((v: any, j: number) => (
                  <td key={j} className={`px-4 py-2.5 ${j === 0 ? 'font-medium text-[#0F172A]' : 'text-[#64748B]'}`}>
                    {String(v)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (typeof sizeChart === 'object') {
    return (
      <dl className="overflow-hidden rounded-xl border border-gray-200 text-sm">
        {Object.entries(sizeChart).map(([k, v], i) => (
          <div key={k} className={`flex justify-between px-4 py-2.5 ${i % 2 ? 'bg-white' : 'bg-[#FAFAFA]'}`}>
            <dt className="text-[#64748B]">{k}</dt>
            <dd className="font-medium text-[#0F172A]">{String(v)}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return <p className="text-sm text-[#64748B]">{String(sizeChart)}</p>;
}

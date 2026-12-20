'use client';

import Link from 'next/link';
import { useUi } from '@/components/i18n/UiText';
import WsIcon from '@/components/wholesale/WsIcon';

interface Props {
  brand?: {
    brandName?: string;
    displayName?: string;
    logoUrl?: string;
    rating?: number;
    followersCount?: number;
  };
  categoryName?: string | null;
  moqText: string;
  inStock: boolean;
}

/** Seller box in the right column of the product page (wholesale HTML mock). */
export default function WholesaleSellerCard({ brand, categoryName, moqText, inStock }: Props) {
  const ui = useUi();
  if (!brand?.displayName && !brand?.brandName) return null;
  const name = brand.displayName || brand.brandName || '';
  return (
    <aside className="wsp-seller">
      <div className="wsp-seller-head">
        <span className="wsp-seller-logo">
          {brand.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brand.logoUrl} alt="" />
          ) : (
            name.charAt(0).toUpperCase()
          )}
        </span>
        <div className="min-w-0">
          <p className="wsp-seller-name">
            <span className="truncate">{name}</span>
            <WsIcon name="verified" className="wsp-seller-check" />
          </p>
          {brand.rating ? (
            <p className="wsp-seller-rate">
              <span aria-hidden="true">★</span> {brand.rating.toFixed(1)}
            </p>
          ) : (
            <p className="wsp-seller-rate">{ui('Verified supplier', 'Doğrulanmış tedarikçi')}</p>
          )}
        </div>
      </div>
      <dl className="wsp-seller-facts">
        {categoryName ? (
          <div>
            <dt className="sr-only">{ui('Category', 'Kategori')}</dt>
            <dd>
              {ui('They sell in the', 'Satış yaptığı kategori:')} <b>{categoryName}</b> {ui('category.', '')}
            </dd>
          </div>
        ) : null}
        <div>
          <dt>MOQ:</dt>
          <dd>
            <b>{moqText}</b>
          </dd>
        </div>
        <div>
          <dt>{ui('Stock:', 'Stok:')}</dt>
          <dd>
            <b className={inStock ? '' : 'text-red-600'}>{inStock ? ui('In stock', 'Stokta') : ui('Out of stock', 'Stokta yok')}</b>
          </dd>
        </div>
      </dl>
      {brand.brandName ? (
        <Link href={`/wholesale/brands/${brand.brandName}`} className="wsp-seller-btn">
          {ui('View seller page', 'Satıcı sayfasını gör')} →
        </Link>
      ) : null}
    </aside>
  );
}

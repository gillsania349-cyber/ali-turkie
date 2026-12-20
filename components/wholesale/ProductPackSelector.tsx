'use client';

import { useUi } from '@/components/i18n/UiText';

interface Pack {
  id: string;
  label: string;
  quantity?: number;
  price: string;
  originalPrice?: string;
  unitPrice: string;
  originalUnitPrice?: string;
  salePercentage?: number;
  popular?: boolean;
  best?: boolean;
}

interface ProductPackSelectorProps {
  packs: Pack[];
  selectedPack: string;
  onPackChange: (packId: string) => void;
}

/** Packs as a price table (quantity | price); click a row to choose it. */
export default function ProductPackSelector({ packs, selectedPack, onPackChange }: ProductPackSelectorProps) {
  const ui = useUi();
  return (
    <div className="space-y-2">
      <p className="wsp-label">{ui('Choose a pack', 'Koli / paket seçin')}</p>
      <table className="wsp-tiers">
        <thead>
          <tr>
            <th>{ui('Pack', 'Koli')}</th>
            <th>{ui('Price', 'Fiyat')}</th>
          </tr>
        </thead>
        <tbody>
          {packs.map((pack) => {
            const selected = selectedPack === pack.id;
            return (
              <tr key={pack.id} className={selected ? 'is-on' : ''}>
                <td>
                  <button type="button" onClick={() => onPackChange(pack.id)} aria-pressed={selected}>
                    <span className="wsp-radio" aria-hidden="true" />
                    <span>
                      {pack.label}
                      {pack.quantity && !pack.label.includes(String(pack.quantity)) ? (
                        <span className="wsp-tier-unit"> ({pack.quantity} {ui('pcs', 'adet')})</span>
                      ) : null}
                    </span>
                    {pack.popular ? <span className="wsp-tier-tag">{ui('Popular', 'Popüler')}</span> : null}
                    {pack.best ? <span className="wsp-tier-tag">{ui('Best value', 'En iyi değer')}</span> : null}
                  </button>
                </td>
                <td>
                  <button type="button" onClick={() => onPackChange(pack.id)} tabIndex={-1}>
                    {pack.originalPrice ? <span className="wsp-tier-old">{pack.originalPrice}</span> : null}
                    <span className="wsp-tier-price">{pack.price}</span>
                    <span className="wsp-tier-unit">
                      ≈ {pack.unitPrice}
                      {pack.salePercentage && pack.salePercentage > 0 ? ` · −${pack.salePercentage}%` : ''}
                    </span>
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

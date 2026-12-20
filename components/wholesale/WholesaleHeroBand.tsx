'use client';

import Link from 'next/link';
import { useUi } from '@/components/i18n/UiText';
import WsIcon from '@/components/wholesale/WsIcon';

export default function WholesaleHeroBand() {
  const ui = useUi();

  return (
    <div className="ws-hero-band no-catmenu">
      <div className="ws-hero-main">
        <div className="ws-hero-tag">{ui('Verified wholesale marketplace', 'Doğrulanmış toptan pazaryeri')}</div>
        <h1>
          {ui('Wholesale prices from', 'Toptan fiyatlar')}{' '}
          <em>{ui('verified suppliers', 'doğrulanmış tedarikçilerden')}</em>
        </h1>
        <p>
          {ui(
            'See the price, meet the minimum, and add to cart — or request a quote for a custom quantity.',
            'Fiyatı görün, minimum adedi tamamlayın ve sepete ekleyin — ya da özel miktar için teklif isteyin.',
          )}
        </p>
        <div className="ws-hero-actions">
          <Link href="/wholesale/products" className="ws-hero-btn ws-hero-btn--fill">
            <WsIcon name="arrow" />
            {ui('Browse categories', 'Kategorilere göz at')}
          </Link>
          <Link href="/wholesale/rfq" className="ws-hero-btn ws-hero-btn--ghost">
            <WsIcon name="description" />
            {ui('Request a bulk quote', 'Toplu teklif iste')}
          </Link>
        </div>
        <div className="ws-hero-trust">
          <div>
            <WsIcon name="verified_user" />
            <b>{ui('Verified suppliers', 'Doğrulanmış tedarikçiler')}</b>
            <span>{ui('Trusted & verified sellers', 'Güvenilir ve doğrulanmış satıcılar')}</span>
          </div>
          <div>
            <WsIcon name="local_shipping" />
            <b>{ui('Competitive prices', 'Rekabetçi fiyatlar')}</b>
            <span>{ui('Best wholesale rates', 'En iyi toptan fiyatlar')}</span>
          </div>
          <div>
            <WsIcon name="headset_mic" />
            <b>{ui('Dedicated support', 'Özel destek')}</b>
            <span>{ui('Always here to help', 'Her zaman yardıma hazır')}</span>
          </div>
        </div>
      </div>

      <div className="ws-hero-side wsx-modes">
        <Link href="/wholesale/products?packMode=flex" className="wsx-mode wsx-mode--dark">
          <div className="wsx-mode-top">
            <span className="wsx-mode-ico">
              <WsIcon name="tune" />
            </span>
            <span className="wsx-mode-tag">{ui('Mix & match', 'Karıştır & seç')}</span>
          </div>
          <b className="wsx-mode-title">{ui('Flexible selection', 'Esnek seçim')}</b>
          <p className="wsx-mode-text">{ui('Mix sizes and colours yourself — just meet the minimum.', 'Beden ve renkleri kendiniz karıştırın — minimumu tamamlayın yeter.')}</p>
          <div className="wsx-mode-foot">
            <span className="wsx-mode-chips" aria-hidden="true">
              <i>S</i>
              <i>M</i>
              <i>L</i>
              <i>XL</i>
            </span>
            <span className="wsx-mode-go">
              <WsIcon name="arrow" />
            </span>
          </div>
        </Link>
        <Link href="/wholesale/products?packMode=fixed" className="wsx-mode wsx-mode--light">
          <div className="wsx-mode-top">
            <span className="wsx-mode-ico">
              <WsIcon name="inventory_2" />
            </span>
            <span className="wsx-mode-tag">{ui('Ready packs', 'Hazır koli')}</span>
          </div>
          <b className="wsx-mode-title">{ui('Fixed pack', 'Sabit koli')}</b>
          <p className="wsx-mode-text">{ui('Pre-assorted packs in one click, cheaper per piece as you go up.', 'Hazır asortili koliler tek tıkla, adet arttıkça birim fiyat düşer.')}</p>
          <div className="wsx-mode-foot">
            <span className="wsx-mode-chips" aria-hidden="true">
              <i>6</i>
              <i>12</i>
              <i>24 {ui('pcs', 'adet')}</i>
            </span>
            <span className="wsx-mode-go">
              <WsIcon name="arrow" />
            </span>
          </div>
        </Link>
      </div>
    </div>
  );
}

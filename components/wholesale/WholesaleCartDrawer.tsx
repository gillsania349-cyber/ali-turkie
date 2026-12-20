'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAppSelector } from '@/store/hooks';
import {
  selectAllCartItems,
  selectCartSummary,
  type CartItem,
  type GuestCartItem,
} from '@/store/slices/cartSlice';
import { useUi } from '@/components/i18n/UiText';

export const OPEN_CART_EVENT = 'gedikpascha-open-cart';

function isServerItem(item: CartItem | GuestCartItem): item is CartItem {
  return 'product' in item;
}

export default function WholesaleCartDrawer() {
  const ui = useUi();
  const [open, setOpen] = useState(false);
  const items = useAppSelector(selectAllCartItems);
  const summary = useAppSelector(selectCartSummary);

  useEffect(() => {
    const openDrawer = () => setOpen(true);
    window.addEventListener(OPEN_CART_EVENT, openDrawer);
    return () => window.removeEventListener(OPEN_CART_EVENT, openDrawer);
  }, []);

  const rows = items.map((item) => {
    if (isServerItem(item)) {
      return {
        key: item.id,
        name: item.product?.name || 'Product',
        image: item.product?.image || '',
        qty: item.quantity,
        price: item.currentUnitPrice || item.unitPrice || 0,
      };
    }
    return {
      key: `${item.productId}-${item.addedAt}`,
      name: item.productName || 'Product',
      image: item.productImage || '',
      qty: item.quantity,
      price: item.unitPrice || item.packPrice || 0,
    };
  });

  const subtotal = summary.subtotal || rows.reduce((sum, row) => sum + row.price * row.qty, 0);

  const unitCount = rows.reduce((sum, row) => sum + row.qty, 0);
  const money = (value: number) => `₺${value.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="ws-drawer-root" role="dialog" aria-modal="true" aria-label={ui('Your cart', 'Sepetiniz')}>
      <button
        type="button"
        aria-label={ui('Close cart', 'Sepeti kapat')}
        className="ws-drawer-overlay"
        onClick={() => setOpen(false)}
      />
      <aside className="ws-drawer">
        <header className="ws-drawer-head">
          <div>
            <h2>{ui('Your cart', 'Sepetiniz')}</h2>
            <span>
              {rows.length} {ui(rows.length === 1 ? 'product' : 'products', 'ürün')} · {unitCount} {ui('units', 'adet')}
            </span>
          </div>
          <button type="button" onClick={() => setOpen(false)} className="ws-drawer-close" aria-label={ui('Close', 'Kapat')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <div className="ws-drawer-added">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="m8 12.5 2.6 2.5L16 9.5" />
          </svg>
          {ui('Added to your cart', 'Sepetinize eklendi')}
        </div>

        <div className="ws-drawer-body">
          {rows.length === 0 ? (
            <p className="ws-drawer-empty">{ui('Your cart is empty.', 'Sepetiniz boş.')}</p>
          ) : (
            <ul>
              {rows.map((row) => (
                <li key={row.key} className="ws-drawer-item">
                  <div className="ws-drawer-thumb">
                    {row.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={row.image} alt="" />
                    ) : null}
                  </div>
                  <div className="ws-drawer-info">
                    <p className="ws-drawer-name">{row.name}</p>
                    <p className="ws-drawer-meta">
                      {row.qty} × {money(row.price)}
                    </p>
                  </div>
                  <b className="ws-drawer-line">{money(row.price * row.qty)}</b>
                </li>
              ))}
            </ul>
          )}
        </div>

        <footer className="ws-drawer-foot">
          <div className="ws-drawer-total">
            <span>{ui('Subtotal', 'Ara toplam')}</span>
            <b>{money(subtotal)}</b>
          </div>
          <p className="ws-drawer-note">{ui('VAT and shipping are calculated at checkout.', 'KDV ve kargo ödeme adımında hesaplanır.')}</p>
          <Link href="/wholesale/checkout" onClick={() => setOpen(false)} className="ws-drawer-cta">
            {ui('Checkout', 'Ödemeye geç')}
          </Link>
          <div className="ws-drawer-row">
            <Link href="/wholesale/cart" onClick={() => setOpen(false)} className="ws-drawer-ghost">
              {ui('View cart', 'Sepete git')}
            </Link>
            <button type="button" onClick={() => setOpen(false)} className="ws-drawer-ghost">
              {ui('Keep shopping', 'Alışverişe devam')}
            </button>
          </div>
        </footer>
      </aside>
    </div>
  );
}

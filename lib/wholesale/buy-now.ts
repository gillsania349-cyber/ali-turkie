import type { GuestCartItem } from '@/store/slices/cartSlice';

/**
 * "Buy now" checks out a single product without touching the cart. The item
 * lives in sessionStorage for the current tab only, and checkout reads it when
 * opened with `?buy=now`.
 */
const KEY = 'gp-buy-now-item';
export const BUY_NOW_QUERY = 'buy=now';

export type BuyNowItem = Omit<GuestCartItem, 'addedAt'>;

export function startBuyNow(item: BuyNowItem): string {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ ...item, addedAt: Date.now() }));
  } catch {
    // Storage blocked: checkout will fall back to the cart.
  }
  return `/wholesale/checkout?${BUY_NOW_QUERY}`;
}

export function readBuyNowItem(): GuestCartItem | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const item = JSON.parse(raw) as GuestCartItem;
    return item && item.productId && item.quantity > 0 ? item : null;
  } catch {
    return null;
  }
}

export function clearBuyNowItem() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

/** Same rule as the guest cart: pack price × quantity. */
export function buyNowSubtotal(item: GuestCartItem) {
  return (item.packPrice || item.unitPrice || 0) * item.quantity;
}

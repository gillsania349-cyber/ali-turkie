'use client';

import { useSyncExternalStore } from 'react';
import type { WholesaleB2BMeta } from '@/lib/wholesale/b2b-card';

export type WishlistProduct = {
  id: string;
  slug?: string;
  name: string;
  brand: string;
  price: string;
  originalPrice?: string;
  image: string;
  rating: number;
  reviewCount: number;
  wholesaleB2B?: WholesaleB2BMeta;
};

const KEY = 'gedikpascha-wishlist';
let items: WishlistProduct[] = [];
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    items = Array.isArray(parsed) ? parsed : [];
  } catch {
    items = [];
  }
}

function emit() {
  if (typeof window !== 'undefined') {
    localStorage.setItem(KEY, JSON.stringify(items));
  }
  listeners.forEach((listener) => listener());
}

export function toggleWishlist(product: WishlistProduct) {
  load();
  const id = String(product.id);
  const exists = items.some((item) => item.id === id);
  items = exists
    ? items.filter((item) => item.id !== id)
    : [{ ...product, id }, ...items];
  emit();
}

/**
 * Guest favourites live in the browser. After sign-in they move to the account:
 * this hands them over once and empties the browser list.
 */
export function takeGuestWishlist(): WishlistProduct[] {
  load();
  const taken = items;
  if (taken.length) {
    items = [];
    emit();
  }
  return taken;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  load();
  return items;
}

// Must be the same array every call, or React treats each render as a change.
const SERVER_SNAPSHOT: WishlistProduct[] = [];

function getServerSnapshot(): WishlistProduct[] {
  return SERVER_SNAPSHOT;
}

export function useWishlist() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

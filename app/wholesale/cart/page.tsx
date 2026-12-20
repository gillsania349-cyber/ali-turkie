'use client';

import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import Navbar from '@/components/Navbar';
import { useUi } from '@/components/i18n/UiText';
import Footer from '@/components/Footer';
import Link from 'next/link';
import CartItem from '@/components/wholesale/CartItem';
import PopularProducts from '@/components/wholesale/PopularProducts';
import { RootState, AppDispatch } from '@/store/store';
import {
  selectCartItems,
  selectGuestCartItems,
  selectCartSummary,
  selectCartLoading,
  selectCartIsInitialized,
  fetchCart,
} from '@/store/slices/cartSlice';
import { tokenStorage } from '@/lib/auth';

export default function CartPage() {
  const ui = useUi();
  const dispatch = useDispatch<AppDispatch>();
  const cartItems = useSelector(selectCartItems);
  const guestItems = useSelector(selectGuestCartItems);
  const summary = useSelector(selectCartSummary);
  const loading = useSelector(selectCartLoading);
  const isInitialized = useSelector(selectCartIsInitialized);

  // Determine if user is guest
  const isGuest = typeof window !== 'undefined' ? !tokenStorage.getAccessToken() : true;
  const items = isGuest ? guestItems : cartItems;

  // Calculate total VAT across all items
  const totalVat = items.reduce((sum, item) => {
    let vatRate: number | null | undefined;
    let itemTotal: number;

    if ('id' in item && 'product' in item) {
      // CartItem (logged-in user)
      const cartItem = item as any;
      vatRate = cartItem.product?.vatRate;
      itemTotal = cartItem.itemTotal || 0;
    } else {
      // GuestCartItem
      const guestItem = item as any;
      vatRate = guestItem.vatRate;
      const packPrice = guestItem.packPrice || 0;
      itemTotal = packPrice * guestItem.quantity;
    }

    if (vatRate) {
      return sum + (itemTotal * vatRate / 100);
    }
    return sum;
  }, 0);

  // Fetch cart on mount if not initialized
  useEffect(() => {
    if (!isInitialized) {
      dispatch(fetchCart());
    }
  }, [dispatch, isInitialized]);

  // Format currency
  const formatPrice = (price: number) => {
    return `₺${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Cart Item Skeleton Component
  const CartItemSkeleton = () => (
    <div className="bg-white rounded-xl border border-gray-200 p-4 md:p-6 animate-pulse">
      <div className="flex flex-col md:flex-row gap-4 md:gap-6">
        {/* Image skeleton */}
        <div className="w-full md:w-32 h-32 bg-gray-200 rounded-lg flex-shrink-0" />

        {/* Content skeleton */}
        <div className="flex-1 flex flex-col md:flex-row gap-4">
          <div className="flex-1 space-y-3">
            {/* Brand */}
            <div className="h-3 bg-gray-200 rounded w-20" />
            {/* Product name */}
            <div className="h-5 bg-gray-200 rounded w-3/4" />
            {/* Pack info */}
            <div className="flex gap-4">
              <div className="h-4 bg-gray-200 rounded w-24" />
              <div className="h-4 bg-gray-200 rounded w-28" />
            </div>
            {/* Price */}
            <div className="h-4 bg-gray-200 rounded w-32" />
          </div>

          {/* Quantity and total skeleton */}
          <div className="flex items-start justify-between md:justify-end gap-4 md:gap-6">
            <div className="flex flex-col items-center md:items-end gap-2">
              <div className="h-3 bg-gray-200 rounded w-20" />
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gray-200 rounded-lg" />
                <div className="w-16 h-8 bg-gray-200 rounded-lg" />
                <div className="w-8 h-8 bg-gray-200 rounded-lg" />
              </div>
              <div className="h-3 bg-gray-200 rounded w-16" />
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="h-3 bg-gray-200 rounded w-10" />
              <div className="h-6 bg-gray-200 rounded w-20" />
            </div>
            <div className="w-9 h-9 bg-gray-200 rounded" />
          </div>
        </div>
      </div>
    </div>
  );

  // Order Summary Skeleton Component
  const OrderSummarySkeleton = () => (
    <div className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
      {/* Title */}
      <div className="h-6 bg-gray-200 rounded w-32 mb-6" />

      {/* Summary rows */}
      <div className="space-y-4 mb-6">
        <div className="flex justify-between">
          <div className="h-4 bg-gray-200 rounded w-20" />
          <div className="h-4 bg-gray-200 rounded w-16" />
        </div>
        <div className="flex justify-between">
          <div className="h-4 bg-gray-200 rounded w-24" />
          <div className="h-4 bg-gray-200 rounded w-12" />
        </div>
        <div className="flex justify-between">
          <div className="h-4 bg-gray-200 rounded w-24" />
          <div className="h-4 bg-gray-200 rounded w-12" />
        </div>
        <div className="flex justify-between">
          <div className="h-4 bg-gray-200 rounded w-16" />
          <div className="h-4 bg-gray-200 rounded w-10" />
        </div>
        <div className="border-t border-gray-200 pt-4 flex justify-between">
          <div className="h-5 bg-gray-200 rounded w-14" />
          <div className="h-6 bg-gray-200 rounded w-20" />
        </div>
      </div>

      {/* Checkout button skeleton */}
      <div className="h-12 bg-gray-200 rounded-xl mb-4" />

      {/* Security info skeleton */}
      <div className="pt-4 border-t border-gray-200">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-gray-200 rounded" />
          <div className="h-3 bg-gray-200 rounded w-36" />
        </div>
      </div>
    </div>
  );

  // Loading state - only show skeleton on initial load, not on update/remove
  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex flex-col">
        <Navbar />
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          {/* Header skeleton */}
          <div className="mb-6 md:mb-8">
            <div className="h-9 bg-gray-200 rounded w-48 mb-3 animate-pulse" />
            <div className="h-5 bg-gray-200 rounded w-32 animate-pulse" />
          </div>

          <div className="flex flex-col lg:grid lg:grid-cols-3 gap-6 lg:gap-8">
            {/* Order Summary - First on mobile */}
            <div className="lg:col-start-3 lg:col-span-1 lg:row-start-1">
              <OrderSummarySkeleton />
            </div>

            {/* Cart Items */}
            <div className="lg:col-start-1 lg:col-span-2 lg:row-start-1 space-y-4">
              <CartItemSkeleton />
              <CartItemSkeleton />
              <CartItemSkeleton />
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col">
      <Navbar />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        {/* Page Header */}
        <div className="mb-6 md:mb-8">
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-[#0F172A] mb-2">
            {ui('Shopping cart', 'Alışveriş sepeti')}
          </h1>
          <p className="text-sm md:text-base text-[#64748B]">
            {items.length} {items.length === 1 ? ui('item', 'ürün') : ui('items', 'ürün')} {ui('in your cart', 'sepetinizde')}
            {summary.totalPieces > 0 && ` (${summary.totalPieces} pieces total)`}
          </p>
        </div>

        {items.length === 0 ? (
          /* Empty Cart State */
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <svg className="w-24 h-24 mx-auto text-[#64748B] mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <h2 className="text-xl font-semibold text-[#0F172A] mb-2">{ui('Your cart is empty', 'Sepetiniz boş')}</h2>
            <p className="text-[#64748B] mb-6">{ui('Add some products to get started', 'Başlamak için ürün ekleyin')}</p>
            <Link
              href="/wholesale/products"
              className="inline-block px-6 py-3 bg-[#18181B] text-white rounded-xl font-medium hover:bg-[#0F172A] transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="flex flex-col lg:grid lg:grid-cols-3 gap-6 lg:gap-8">
            {/* Order Summary - First on mobile, right on desktop */}
            <div className="lg:col-start-3 lg:col-span-1 lg:row-start-1">
              <div className="bg-white rounded-xl border border-gray-200 p-6 lg:sticky lg:top-36">
                <h2 className="text-lg font-semibold text-[#0F172A] mb-6">{ui('Order summary', 'Sipariş özeti')}</h2>

                {/* Summary Details */}
                <div className="space-y-4 mb-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-[#64748B]">{ui('Items', 'Ürünler')} ({summary.itemCount})</span>
                    <span className="font-medium text-[#0F172A]">{formatPrice(summary.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-[#64748B]">{ui('Total packs', 'Toplam koli')}</span>
                    <span className="font-medium text-[#0F172A]">{summary.totalItems}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-[#64748B]">{ui('Total pieces', 'Toplam adet')}</span>
                    <span className="font-medium text-[#0F172A]">{summary.totalPieces}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-[#64748B]">{ui('Shipping', 'Kargo')}</span>
                    <span className="font-medium text-[#16A34A]">{ui('Free', 'Ücretsiz')}</span>
                  </div>
                  {totalVat > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-[#64748B]">VAT</span>
                      <span className="font-medium text-[#0F172A]">{formatPrice(totalVat)}</span>
                    </div>
                  )}
                  <div className="border-t border-gray-200 pt-4 flex justify-between">
                    <span className="text-base font-semibold text-[#0F172A]">{totalVat > 0 ? 'Subtotal (excl. VAT)' : 'Total'}</span>
                    <span className="text-lg font-bold text-[#0F172A]">{formatPrice(summary.subtotal)}</span>
                  </div>
                  {totalVat > 0 && (
                    <div className="flex justify-between mt-2">
                      <span className="text-base font-bold text-[#0F172A]">{ui('Total', 'Toplam')}</span>
                      <span className="text-xl font-bold text-[#0F172A]">{formatPrice(summary.subtotal + totalVat)}</span>
                    </div>
                  )}
                </div>

                {/* Checkout Button */}
                <Link
                  href="/wholesale/checkout"
                  className="block w-full text-center px-6 py-3 bg-[#18181B] text-white rounded-xl font-medium hover:bg-[#0F172A] transition-colors mb-4"
                >
                  Proceed to Checkout
                </Link>

                {/* Guest User Notice */}
                {isGuest && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg mb-4">
                    <p className="text-sm text-amber-800">
                      <Link href="/auth/login?redirect=%2Fwholesale%2Fcart" className="font-medium underline">Sign in</Link> to save your cart and access it from any device.
                    </p>
                  </div>
                )}

                {/* Security Info */}
                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-2 text-xs text-[#64748B]">
                    <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    <span>Secure checkout guaranteed</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Cart Items - Second on mobile, left on desktop */}
            <div className="lg:col-start-1 lg:col-span-2 lg:row-start-1 space-y-4">
              {items.map((item, index) => (
                <CartItem
                  key={isGuest ? `guest-${index}` : ('id' in item ? item.id : `item-${index}`)}
                  item={item}
                  isGuest={isGuest}
                />
              ))}

              {/* Continue Shopping Link */}
              <div className="pt-4">
                <Link
                  href="/wholesale/products"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#0F172A] hover:text-[#64748B] transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                  Continue Shopping
                </Link>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Popular Products Section - Outside main container for full-width background */}
      <PopularProducts />

      <Footer />
    </div>
  );
}

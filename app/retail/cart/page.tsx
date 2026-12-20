'use client';

import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import RetailNavbar from '@/components/retail/RetailNavbar';
import RetailFooter from '@/components/retail/RetailFooter';
import Link from 'next/link';
import RetailCartItem from '@/components/retail/RetailCartItem';
import { RootState, AppDispatch } from '@/store/store';
import {
  selectRetailCartItems,
  selectGuestRetailCartItems,
  selectRetailCartSummary,
  selectRetailCartIsInitialized,
  fetchRetailCart,
  initializeRetailCart,
} from '@/store/slices/retailCartSlice';
import { tokenStorage } from '@/lib/auth';

export default function RetailCartPage() {
  const dispatch = useDispatch<AppDispatch>();
  const cartItems = useSelector(selectRetailCartItems);
  const guestItems = useSelector(selectGuestRetailCartItems);
  const summary = useSelector(selectRetailCartSummary);
  const isInitialized = useSelector(selectRetailCartIsInitialized);

  // Determine if user is guest
  const isGuest = typeof window !== 'undefined' ? !tokenStorage.getAccessToken() : true;
  const items = isGuest ? guestItems : cartItems;

  // Initialize and fetch cart on mount
  useEffect(() => {
    if (!isInitialized) {
      dispatch(initializeRetailCart());
    }
    if (!isGuest && isInitialized) {
      dispatch(fetchRetailCart());
    }
  }, [dispatch, isInitialized, isGuest]);

  // Format currency
  const formatPrice = (price: number | undefined) => {
    if (price === undefined || price === null || isNaN(price)) {
      return '₺0.00';
    }
    return `₺${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Cart Item Skeleton Component
  const CartItemSkeleton = () => (
    <div className="bg-white rounded-xl border border-gray-200 p-4 md:p-6 animate-pulse">
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Image skeleton */}
        <div className="w-full sm:w-24 h-24 bg-gray-200 rounded-lg flex-shrink-0" />

        {/* Content skeleton */}
        <div className="flex-1 flex flex-col sm:flex-row gap-4 justify-between">
          <div className="flex-1 space-y-2">
            <div className="h-3 bg-gray-200 rounded w-20" />
            <div className="h-5 bg-gray-200 rounded w-3/4" />
            <div className="h-4 bg-gray-200 rounded w-32" />
          </div>
          <div className="flex sm:flex-col items-center sm:items-end gap-4">
            <div className="flex flex-col items-center gap-1">
              <div className="h-3 bg-gray-200 rounded w-16" />
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gray-200 rounded-lg" />
                <div className="w-12 h-4 bg-gray-200 rounded" />
                <div className="w-8 h-8 bg-gray-200 rounded-lg" />
              </div>
            </div>
            <div className="flex flex-col items-end">
              <div className="h-3 bg-gray-200 rounded w-10 mb-1" />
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
      <div className="h-6 bg-gray-200 rounded w-32 mb-6" />
      <div className="space-y-4 mb-6">
        <div className="flex justify-between">
          <div className="h-4 bg-gray-200 rounded w-20" />
          <div className="h-4 bg-gray-200 rounded w-16" />
        </div>
        <div className="flex justify-between">
          <div className="h-4 bg-gray-200 rounded w-16" />
          <div className="h-4 bg-gray-200 rounded w-12" />
        </div>
        <div className="border-t border-gray-200 pt-4 flex justify-between">
          <div className="h-5 bg-gray-200 rounded w-14" />
          <div className="h-6 bg-gray-200 rounded w-20" />
        </div>
      </div>
      <div className="h-12 bg-gray-200 rounded-xl" />
    </div>
  );

  // Loading state — only show skeleton on initial load, not during updates
  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <RetailNavbar />
        <main className="flex-1 w-full retail-shell retail-shell-page py-8 md:py-12 pb-20 lg:pb-8">
          <div className="mb-6 md:mb-8">
            <div className="h-9 bg-gray-200 rounded w-48 mb-3 animate-pulse" />
            <div className="h-5 bg-gray-200 rounded w-32 animate-pulse" />
          </div>

          <div className="flex flex-col lg:grid lg:grid-cols-3 gap-6 lg:gap-8">
            <div className="lg:col-start-3 lg:col-span-1 lg:row-start-1">
              <OrderSummarySkeleton />
            </div>
            <div className="lg:col-start-1 lg:col-span-2 lg:row-start-1 space-y-4">
              <CartItemSkeleton />
              <CartItemSkeleton />
            </div>
          </div>
        </main>
        <RetailFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <RetailNavbar />

      <main className="flex-1 w-full retail-shell retail-shell-page py-8 md:py-12 pb-20 lg:pb-8">
        {/* Page Header */}
        <div className="mb-6 md:mb-8">
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-[#0F172A] mb-2">
            Shopping Cart
          </h1>
          <p className="text-sm md:text-base text-[#64748B]">
            {items.length} {items.length === 1 ? 'item' : 'items'} in your cart
          </p>
        </div>

        {items.length === 0 ? (
          /* Empty Cart State */
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <svg className="w-24 h-24 mx-auto text-[#64748B] mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <h2 className="text-xl font-semibold text-[#0F172A] mb-2">Your cart is empty</h2>
            <p className="text-[#64748B] mb-6">Add some products to get started</p>
            <Link
              href="/retail"
              className="inline-block px-6 py-3 bg-[#18181B] !text-white rounded-xl font-medium hover:bg-black transition-all"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="flex flex-col lg:grid lg:grid-cols-3 gap-6 lg:gap-8">
            {/* Order Summary - First on mobile, right on desktop */}
            <div className="lg:col-start-3 lg:col-span-1 lg:row-start-1">
              <div className="bg-white rounded-xl border border-gray-200 p-6 lg:sticky lg:top-36">
                <h2 className="text-lg font-semibold text-[#0F172A] mb-6">Order Summary</h2>

                {/* Summary Details */}
                <div className="space-y-4 mb-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-[#64748B]">Subtotal ({summary.itemCount} {summary.itemCount === 1 ? 'item' : 'items'})</span>
                    <span className="font-medium text-[#0F172A]">{formatPrice(summary.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-[#64748B]">Shipping</span>
                    <span className="font-medium text-[#16A34A]">Free</span>
                  </div>
                  <div className="border-t border-gray-200 pt-4 flex justify-between">
                    <span className="text-base font-semibold text-[#0F172A]">Total</span>
                    <span className="text-xl font-bold text-[#0F172A]">{formatPrice(summary.total)}</span>
                  </div>
                </div>

                {/* Checkout Button */}
                <Link
                  href="/retail/checkout"
                  className="block w-full text-center px-6 py-3 bg-[#18181B] !text-white rounded-xl font-medium hover:bg-black transition-all mb-4"
                >
                  Proceed to Checkout
                </Link>

                {/* Guest User Notice */}
                {isGuest && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg mb-4">
                    <p className="text-sm text-amber-800">
                      <Link href="/auth/login?redirect=%2Fretail%2Fcart" className="font-medium underline">Sign in</Link> to save your cart and access it from any device.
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
                <RetailCartItem
                  key={isGuest ? `guest-${(item as any).addedAt || index}` : (item as any).id}
                  item={item}
                  isGuest={isGuest}
                />
              ))}

              {/* Continue Shopping Link */}
              <div className="pt-4">
                <Link
                  href="/retail"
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

      <RetailFooter />
    </div>
  );
}

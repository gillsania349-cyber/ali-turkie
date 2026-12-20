'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { clearCart } from '@/store/slices/cartSlice';
import type { AppDispatch } from '@/store/store';

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get('orderNumber');
  const dispatch = useDispatch<AppDispatch>();

  // Payment confirmed → now it is safe to clear the cart.
  useEffect(() => {
    // A "Buy now" order never used the cart, so leave it alone.
    let buyNow = false;
    try {
      buyNow = Boolean(window.sessionStorage.getItem('gp-buy-now-order'));
      window.sessionStorage.removeItem('gp-buy-now-order');
      window.sessionStorage.removeItem('gp-buy-now-item');
    } catch {
      // ignore
    }
    if (!buyNow) dispatch(clearCart());
    if (typeof window !== 'undefined') {
      localStorage.removeItem('wholesale_guest_cart');
    }
  }, [dispatch]);

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col">
      <Navbar />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 flex items-center justify-center">
        <div className="bg-white rounded-2xl border border-gray-200 p-8 md:p-12 max-w-lg w-full text-center">
          {/* Success Icon */}
          <div className="w-20 h-20 mx-auto mb-6 bg-green-100 rounded-full flex items-center justify-center">
            <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>

          {/* Title */}
          <h1 className="text-2xl md:text-3xl font-bold text-[#0F172A] mb-3">
            Order Placed Successfully!
          </h1>

          {/* Order Number */}
          {orderNumber && (
            <div className="mb-6">
              <p className="text-[#64748B] mb-2">Your order number is:</p>
              <p className="text-xl font-bold text-[#0F172A] bg-[#FAFAFA] px-4 py-2 rounded-lg inline-block">
                {orderNumber}
              </p>
            </div>
          )}

          {/* Description */}
          <p className="text-[#64748B] mb-8">
            Thank you! The supplier has your order and will confirm it shortly. Keep your order number to
            track it.
          </p>

          {/* Payment Info */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-8">
            <p className="text-sm text-emerald-800">
              <strong>Payment:</strong> Card payment received
            </p>
            <p className="text-xs text-emerald-700 mt-1">
              Next: the supplier accepts and prepares your order, then ships it.
            </p>
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <Link
              href="/wholesale/orders"
              className="block w-full px-6 py-3 bg-[#18181B] text-white rounded-xl font-medium hover:bg-[#0F172A] transition-colors"
            >
              View my orders
            </Link>
            <Link
              href={orderNumber ? `/wholesale/track-order?order=${encodeURIComponent(orderNumber)}` : '/wholesale/track-order'}
              className="block w-full px-6 py-3 border border-gray-200 text-[#0F172A] rounded-xl font-medium hover:bg-gray-50 transition-colors"
            >
              Track this order
            </Link>
            <Link href="/wholesale/products" className="block w-full px-6 py-2 text-sm font-medium text-[#64748B] hover:text-[#0F172A]">
              Continue shopping
            </Link>
          </div>

          {/* Help */}
          <p className="text-sm text-[#64748B] mt-6">
            Need help? <Link href="/wholesale/help" className="text-[#0F172A] underline">Contact Support</Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#FAFAFA] flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#18181B]"></div>
        </main>
        <Footer />
      </div>
    }>
      <SuccessContent />
    </Suspense>
  );
}

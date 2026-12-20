'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useUi } from '@/components/i18n/UiText';
import RetailNavbar from '@/components/retail/RetailNavbar';
import RetailFooter from '@/components/retail/RetailFooter';

function CheckoutSuccessContent() {
  const ui = useUi();
  const searchParams = useSearchParams();
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    setOrderNumber(searchParams.get('orderNumber'));
    setOrderId(searchParams.get('orderId'));
  }, [searchParams]);

  return (
    <main className="flex-1 w-full retail-shell retail-shell-narrow py-8 md:py-12 pb-20 lg:pb-8">
      <div className="bg-white rounded-xl border border-gray-200 p-8 md:p-12 text-center shadow-lg">
        {/* Success Icon */}
        <div className="w-20 h-20 bg-gradient-to-br from-[#18181B] via-[#18181B] to-[#18181B] rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        {/* Success Message */}
        <h1 className="text-2xl md:text-3xl font-bold text-[#0F172A] mb-3">
          Order Placed Successfully!
        </h1>
        <p className="text-[#64748B] mb-6">
          Thank you for your order. We've received your order and will process it shortly.
        </p>

        {/* Order Number */}
        {(orderNumber || orderId) && (
          <div className="bg-gray-50 rounded-lg p-4 mb-8 inline-block">
            <p className="text-sm text-[#64748B] mb-1">
              {orderNumber ? 'Order Number' : 'Order'}
            </p>
            <p className="text-xl font-bold text-[#0F172A]">
              {orderNumber || (orderId ? orderId.slice(0, 8).toUpperCase() : '')}
            </p>
          </div>
        )}

        {/* Order Details */}
        <div className="bg-[#FBF7F8] border border-[#EADDE2] rounded-lg p-4 mb-8 text-left">
          <p className="text-sm text-[#5C2238] font-medium mb-2">📦 What&apos;s Next?</p>
          <ul className="text-sm text-[var(--gp-acc,#7A2E4A)] space-y-1">
            <li>• {ui('Your payment was received through PayTR.', 'Ödemeniz PayTR üzerinden başarıyla alındı.')}</li>
            <li>• {ui('Your order confirmation email will arrive shortly.', 'Sipariş onay e-postası kısa süre içerisinde gönderilecektir.')}</li>
            <li>• {ui('We will let you know when your order ships.', 'Siparişiniz kargoya verildiğinde sizi bilgilendireceğiz.')}</li>
            <li>• {ui('You can withdraw from the purchase within 14 days of delivery.', 'Teslimat tarihinden itibaren 14 gün içinde cayma hakkınızı kullanabilirsiniz.')}</li>
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/retail"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#18181B] !text-white rounded-xl font-medium hover:bg-black transition-all"
          >
            Continue Shopping
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
          <Link
            href={orderId ? `/retail/orders/${orderId}` : '/retail/orders'}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-gray-200 rounded-xl text-[#0F172A] font-medium hover:bg-gray-50 transition-colors"
          >
            {orderId ? 'View This Order' : 'View Orders'}
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <RetailNavbar />
      <Suspense fallback={
        <main className="flex-1 w-full retail-shell retail-shell-narrow py-8 md:py-12 pb-20 lg:pb-8">
          <div className="bg-white rounded-xl border border-gray-200 p-8 md:p-12 text-center">
            <div className="animate-pulse">
              <div className="w-20 h-20 bg-gray-200 rounded-full mx-auto mb-6"></div>
              <div className="h-8 bg-gray-200 rounded w-3/4 mx-auto mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2 mx-auto"></div>
            </div>
          </div>
        </main>
      }>
        <CheckoutSuccessContent />
      </Suspense>
      <RetailFooter />
    </div>
  );
}

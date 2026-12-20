'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useUi } from '@/components/i18n/UiText';
import RetailNavbar from '@/components/retail/RetailNavbar';
import RetailFooter from '@/components/retail/RetailFooter';

const REASON_MESSAGES: Record<string, [en: string, tr: string]> = {
  missing_token: ['Payment session not found. Please start the payment again.', 'Ödeme oturumu bulunamadı. Lütfen ödemeyi tekrar başlatın.'],
  unknown_token: ['Payment session not found. Please start the payment again.', 'Ödeme oturumu bulunamadı. Lütfen ödemeyi tekrar başlatın.'],
  retrieve_failed: ['The payment provider could not be reached. Please try again.', 'Ödeme sağlayıcıya ulaşılamadı. Lütfen tekrar deneyin.'],
  payment_failed: ['Your payment could not be completed.', 'Ödemeniz tamamlanamadı.'],
};
const DEFAULT_REASON: [string, string] = ['Something went wrong during your payment.', 'Ödemeniz sırasında bir hata oluştu.'];

function FailureInner() {
  const router = useRouter();
  const params = useSearchParams();
  const reason = params.get('reason') || 'payment_failed';
  const ui = useUi();
  const message = ui(...(REASON_MESSAGES[reason] ?? DEFAULT_REASON));

  return (
    <main className="flex-1 w-full retail-shell retail-shell-narrow py-8 md:py-12 pb-20 lg:pb-8">
      <div className="bg-white rounded-xl border border-gray-200 p-8 md:p-12 text-center shadow-lg">
        <div className="mx-auto w-20 h-20 rounded-full bg-red-100 flex items-center justify-center mb-6">
          <svg
            className="w-10 h-10 text-red-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={2.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        <h1 className="text-2xl md:text-3xl font-bold text-[#0F172A] mb-3">
          {ui('Payment not completed', 'Ödeme tamamlanamadı')}
        </h1>
        <p className="text-[#64748B] mb-4">{message}</p>
        <p className="text-xs text-[#94A3B8] mb-8">
          {ui(
            'Your card details are processed securely by PayTR and are not stored on Gedikpaşa servers. If the amount was not charged, it will not appear on your bank statement.',
            'Kart bilgileriniz PayTR tarafından güvenli şekilde işlenir; Gedikpaşa sunucularına kaydedilmez. Tutar hesabınızdan tahsil edilmediyse banka kayıtlarınıza yansımayacaktır.',
          )}
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={() => router.push('/retail/cart')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#18181B] !text-white rounded-xl font-medium hover:bg-black transition-all"
          >
            {ui('Back to cart', 'Sepete geri dön')}
          </button>
          <Link
            href="/retail/products"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-gray-200 rounded-xl text-[#0F172A] font-medium hover:bg-gray-50 transition-colors"
          >
            {ui('Continue shopping', 'Alışverişe devam et')}
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function RetailCheckoutFailurePage() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <RetailNavbar />
      <Suspense fallback={null}>
        <FailureInner />
      </Suspense>
      <RetailFooter />
    </div>
  );
}

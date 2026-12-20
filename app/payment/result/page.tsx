'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { paymentsApi } from '@/lib/api';
import { useUi } from '@/components/i18n/UiText';

/**
 * PayTR's merchant_ok_url / merchant_fail_url. It normally loads inside the
 * payment iframe: it tells the parent page to check the payment now, and the
 * parent moves on. Opened on its own (e.g. a redirect broke out of the iframe)
 * it waits for the API to confirm and shows the result.
 *
 * The URL's "ok"/"fail" is only a hint — the order is confirmed by PayTR's
 * server-to-server notification, never by this page.
 */
function PaymentResult() {
  const ui = useUi();
  const params = useSearchParams();
  const hint = params.get('r') === 'ok' ? 'ok' : 'fail';
  const oid = params.get('oid') || '';
  const [inFrame, setInFrame] = useState(true);
  const [status, setStatus] = useState<'pending' | 'paid' | 'failed'>('pending');

  useEffect(() => {
    const framed = window.parent !== window;
    setInFrame(framed);
    if (framed) {
      window.parent.postMessage({ type: 'paytr-result', result: hint, oid }, window.location.origin);
      return;
    }
    if (!oid) return;
    let tries = 0;
    const timer = window.setInterval(async () => {
      tries++;
      try {
        const s = await paymentsApi.status(oid);
        if (s.status === 'paid' || s.status === 'failed') {
          setStatus(s.status);
          window.clearInterval(timer);
        }
      } catch {
        // retry
      }
      if (tries > 40) window.clearInterval(timer);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [hint, oid]);

  if (inFrame) {
    return (
      <p style={{ fontFamily: 'system-ui, sans-serif', padding: 24, textAlign: 'center', color: '#475569' }}>
        {hint === 'ok' ? ui('Confirming your payment…', 'Ödemeniz doğrulanıyor…') : ui('Payment not completed.', 'Ödeme tamamlanamadı.')}
      </p>
    );
  }

  const title =
    status === 'paid'
      ? ui('Payment received', 'Ödemeniz alındı')
      : status === 'failed'
        ? ui('Payment failed', 'Ödeme başarısız')
        : ui('Confirming your payment…', 'Ödemeniz doğrulanıyor…');

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold text-[#0F172A]">{title}</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          {status === 'paid'
            ? ui('Your order is confirmed. You can follow it under My orders.', 'Siparişiniz onaylandı. Siparişlerim sayfasından takip edebilirsiniz.')
            : status === 'failed'
              ? ui('Your card was not charged. Please try again.', 'Kartınızdan ücret alınmadı. Lütfen tekrar deneyin.')
              : ui('This can take a few seconds.', 'Bu işlem birkaç saniye sürebilir.')}
        </p>
        <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white">
          {ui('Home', 'Ana sayfa')}
        </Link>
      </div>
    </main>
  );
}

export default function PaymentResultPage() {
  return (
    <Suspense fallback={null}>
      <PaymentResult />
    </Suspense>
  );
}

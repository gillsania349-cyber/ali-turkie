'use client';

import { useEffect, useRef, useState } from 'react';
import { paymentsApi } from '@/lib/api';
import { useUi } from '@/components/i18n/UiText';

export type PaymentResult = 'paid' | 'failed';

interface CheckoutFormFrameProps {
  /**
   * PayTR's hosted payment page URL (`/odeme/guvenli/<token>`), returned as
   * `paymentPageUrl` from POST /payments/checkout.
   */
  paymentPageUrl?: string;
  /**
   * Retained for compatibility with the previous gateway, which returned an
   * HTML snippet instead of a URL. PayTR does not use it.
   */
  checkoutFormContent?: string;
  /** `transactionId` from the checkout response; enables waiting for the result. */
  transactionId?: string;
  /** Called once PayTR's notification has reached the API (paid) or the payment failed. */
  onResult?: (result: PaymentResult) => void;
}

const POLL_MS = 3000;

/**
 * Embeds the PayTR hosted payment page and waits for the result.
 *
 * PayTR serves the card form from its own domain, so the card details never
 * touch this application. The payment counts only once PayTR's server-side
 * notification has reached the API, so this component polls
 * GET /payments/status/:id; the /payment/result page PayTR returns to inside
 * the iframe also pings us to check right away.
 */
export default function CheckoutFormFrame({ paymentPageUrl, transactionId, onResult }: CheckoutFormFrameProps) {
  const ui = useUi();
  const [failed, setFailed] = useState('');
  const done = useRef(false);
  const onResultRef = useRef(onResult);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    if (!transactionId) return;
    done.current = false;
    const check = async () => {
      if (done.current) return;
      try {
        const s = await paymentsApi.status(transactionId);
        if (s.status === 'paid' || s.status === 'failed') {
          done.current = true;
          if (s.status === 'failed') setFailed(s.failureReason || 'Payment could not be completed.');
          onResultRef.current?.(s.status);
        }
      } catch {
        // Keep polling; a temporary network error must not end the payment.
      }
    };
    const timer = window.setInterval(check, POLL_MS);
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.type === 'paytr-result') void check();
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('message', onMessage);
    };
  }, [transactionId]);

  if (!paymentPageUrl) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6 text-center text-sm text-[#64748B]">
        Payment form could not be loaded. Please go back and try again.
      </div>
    );
  }

  if (failed) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">
        <p className="font-semibold">{ui('Payment failed', 'Ödeme başarısız')}</p>
        <p className="mt-1">{failed}</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <iframe
        src={paymentPageUrl}
        title={ui('Secure payment', 'Güvenli ödeme')}
        className="h-[680px] w-full border-0"
        allow="payment"
      />
      <noscript>
        <a href={paymentPageUrl}>Continue to the secure payment page</a>
      </noscript>
    </div>
  );
}

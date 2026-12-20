'use client';

import Link from 'next/link';
import { useUi } from '@/components/i18n/UiText';

interface LegalConsentBlockProps {
  /** Distance Sales Contract checkbox is shown only for B2C (retail) flows. */
  showDistanceSales?: boolean;
  acceptDistanceSales: boolean;
  acceptCommissionAndPayment: boolean;
  acceptKvkk: boolean;
  onChange: (
    key: 'distanceSales' | 'commissionAndPayment' | 'kvkk',
    value: boolean,
  ) => void;
}

export default function LegalConsentBlock({
  showDistanceSales = true,
  acceptDistanceSales,
  acceptCommissionAndPayment,
  acceptKvkk,
  onChange,
}: LegalConsentBlockProps) {
  const ui = useUi();
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[#0F172A]">{ui('Consents', 'Onaylar')}</h2>
        <span className="text-[11px] font-semibold tracking-wide text-[#64748B]">
          3D Secure
        </span>
      </div>

      {showDistanceSales && (
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={acceptDistanceSales}
            onChange={(e) => onChange('distanceSales', e.target.checked)}
            className="mt-1 w-4 h-4 text-[var(--gp-acc,#7A2E4A)] rounded border-gray-300 focus:ring-[var(--gp-acc,#7A2E4A)]"
          />
          <span className="text-sm text-[#0F172A]">
            {ui('I have read and accept the ', '')}
            <Link
              href="/legal/distance-sales-contract"
              target="_blank"
              className="underline font-medium"
            >
              {ui('Distance Sales Contract', 'Mesafeli Satış Sözleşmesi')}
            </Link>
            {ui('. ', '\'ni okudum ve kabul ediyorum. ')}
            <span className="text-red-500">*</span>
          </span>
        </label>
      )}

      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={acceptCommissionAndPayment}
          onChange={(e) => onChange('commissionAndPayment', e.target.checked)}
          className="mt-1 w-4 h-4 text-[var(--gp-acc,#7A2E4A)] rounded border-gray-300 focus:ring-[var(--gp-acc,#7A2E4A)]"
        />
        <span className="text-sm text-[#0F172A]">
          {ui('I have read and accept the ', '')}
          <Link
            href="/legal/commission-and-payment"
            target="_blank"
            className="underline font-medium"
          >
            {ui('Commission & Payment Policy', 'Komisyon ve Ödeme Politikası')}
          </Link>
          {ui('. ', '\'nı okudum ve kabul ediyorum. ')}
          <span className="text-red-500">*</span>
        </span>
      </label>

      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={acceptKvkk}
          onChange={(e) => onChange('kvkk', e.target.checked)}
          className="mt-1 w-4 h-4 text-[var(--gp-acc,#7A2E4A)] rounded border-gray-300 focus:ring-[var(--gp-acc,#7A2E4A)]"
        />
        <span className="text-sm text-[#0F172A]">
          {ui('I have read the ', '')}
          <Link href="/legal/kvkk" target="_blank" className="underline font-medium">
            {ui('KVKK Privacy Notice', 'KVKK Aydınlatma Metni')}
          </Link>
          {ui(' and consent to the processing of my personal data. ', '\'ni okudum, kişisel verilerimin işlenmesini onaylıyorum. ')}
          <span className="text-red-500">*</span>
        </span>
      </label>

      <p className="text-xs text-[#64748B] pt-2 border-t border-gray-100">
        {ui(
          'Your payment is processed securely by PayTR, a licensed payment institution. Your card details are not stored on Gedikpaşa servers.',
          'Ödemeniz lisanslı ödeme kuruluşu PayTR tarafından güvenli şekilde işlenir. Kart bilgileriniz Gedikpaşa sunucularında saklanmaz.',
        )}
      </p>
    </div>
  );
}

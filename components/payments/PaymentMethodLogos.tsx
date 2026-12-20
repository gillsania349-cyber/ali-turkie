/**
 * Footer / sidebar payment assurance band.
 *
 * The former "PayTR ile öde" logo image was removed with that gateway. Until
 * PayTR supplies its own brand assets this renders a neutral, text-based band
 * so no third-party logo is displayed without permission.
 */
export default function PaymentMethodLogos({
  variant = 'colored',
  className = '',
}: {
  variant?: 'colored' | 'white';
  className?: string;
}) {
  const isWhite = variant === 'white';

  return (
    <div
      className={`flex flex-wrap items-center gap-2 ${className}`}
      aria-label="Güvenli ödeme - desteklenen kart markaları"
    >
      <span
        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold tracking-wide ${
          isWhite
            ? 'border-white/30 text-white/90'
            : 'border-gray-200 text-[#0F172A]'
        }`}
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <rect x="3" y="11" width="18" height="10" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        3D Secure
      </span>
      {['Visa', 'Mastercard', 'Troy'].map((brand) => (
        <span
          key={brand}
          className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold tracking-wide ${
            isWhite
              ? 'border-white/30 text-white/90'
              : 'border-gray-200 text-[#0F172A]'
          }`}
        >
          {brand}
        </span>
      ))}
    </div>
  );
}

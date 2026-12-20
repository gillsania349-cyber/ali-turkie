import Link from 'next/link';
import { UiText } from '@/components/i18n/UiText';

export default function WholesaleSellerBanner() {
  return (
    <div className="ws-seller-banner">
      <div>
        <h2>
          <UiText en="Open your factory or warehouse to millions of buyers" tr="Fabrikanızı veya Deponuzu Milyonlarca Alıcıya Açın" />
        </h2>
        <p>
          <UiText
            en="Join the Gedikpaşa supplier panel, manage RFQ requests, and reach business buyers directly."
            tr="Gedikpaşa tedarikçi paneline katılın, RFQ taleplerini yönetin ve doğrudan kurumsal alıcılara ulaşın."
          />
        </p>
      </div>
      <Link href="/wholesale/brands/register" className="ws-seller-cta">
        <UiText en="Apply as a supplier for free →" tr="Ücretsiz Tedarikçi Başvurusu →" />
      </Link>
    </div>
  );
}

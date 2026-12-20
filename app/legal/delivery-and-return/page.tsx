import { redirect } from 'next/navigation';

/**
 * The single "Teslimat ve İade Politikası" page was split in two to match the
 * platform's approved policy documents: Teslimat ve Kargo Koşulları and
 * İptal, İade ve Geri Ödeme Koşulları. This keeps the old URL working.
 */
export default function DeliveryAndReturnPage() {
  redirect('/legal/delivery');
}

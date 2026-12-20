/**
 * Single source of truth for the platform's legal documents.
 * Used by the /legal index, the sidebar in app/legal/layout.tsx and the
 * site footer, so a new document only has to be registered once.
 */
export type LegalLink = {
  href: string;
  label: string;
  description: string;
};

export const LEGAL_LINKS: LegalLink[] = [
  {
    href: '/legal/contact',
    label: 'İletişim ve Firma Bilgileri',
    description:
      'Platform işletmecisinin unvanı, vergi ve sicil bilgileri, adres ve iletişim kanalları.',
  },
  {
    href: '/legal/distance-sales-contract',
    label: 'Mesafeli Satış Sözleşmesi ve Satış Politikaları',
    description:
      'B2B, B2C, C2C ve takas işlemlerine ilişkin platform genel şartları ve satış politikaları.',
  },
  {
    href: '/legal/delivery',
    label: 'Teslimat ve Kargo Koşulları',
    description:
      'Ürünlerin hazırlanması, paketlenmesi, kargoya verilmesi ve teslimat süreçlerine ilişkin esaslar.',
  },
  {
    href: '/legal/cancellation-and-refund',
    label: 'İptal, İade ve Geri Ödeme Koşulları',
    description:
      'İptal, cayma hakkı, iade ve geri ödeme prosedürleri ile uyuşmazlık süreçleri.',
  },
  {
    href: '/legal/privacy',
    label: 'Gizlilik Politikası',
    description:
      'Hesap, sipariş ve kupon verilerinin nasıl toplandığı, saklandığı ve korunduğu.',
  },
  {
    href: '/legal/kvkk',
    label: 'KVKK Aydınlatma Metni',
    description:
      'Kişisel verilerin işlenme amaçları, hukuki sebepleri, aktarımı ve ilgili kişinin hakları.',
  },
  {
    href: '/legal/terms',
    label: 'Kullanım Koşulları ve Üyelik Sözleşmesi',
    description:
      'Platform üyeliği, hesap kullanımı ve kullanıcı yükümlülüklerine ilişkin koşullar.',
  },
  {
    href: '/legal/seller-agreement',
    label: 'Satıcı Üyelik Hizmet Sözleşmesi',
    description:
      'Satıcı olarak platformda yer alma, ilan verme ve satış yapma koşulları.',
  },
  {
    href: '/legal/commission-and-payment',
    label: 'Komisyon ve Ödeme Politikası',
    description:
      'Komisyon oranları, hakediş ve satıcı ödemelerine ilişkin esaslar.',
  },
];

import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'İletişim ve Firma Bilgileri | Gedikpascha',
  description:
    'Gedikpascha platformunu işleten BABİL DERİ SAN. VE DIŞ TİC. LTD. ŞTİ. firma, resmî kayıt ve iletişim bilgileri.',
};

const REGISTRY_ROWS = [
  { label: 'Firma Unvanı', value: 'BABİL DERİ SAN. VE DIŞ TİC. LTD. ŞTİ.' },
  { label: 'Vergi Dairesi', value: 'BEYAZIT' },
  { label: 'Vergi No', value: '1280430254' },
  { label: 'Ticaret Sicil No', value: '804893-0' },
  { label: 'MERSİS No', value: '0128-0430-2540-0010' },
];

export default function ContactPage() {
  return (
    <>
      <h1>İletişim ve Firma Bilgileri</h1>
      <p>
        Gedikpascha; BABİL DERİ SAN. VE DIŞ TİC. LTD. ŞTİ. tarafından işletilen,
        B2B, B2C ve C2C satış modellerini bir araya getiren marketplace
        platformudur.
      </p>

      <h2>1. Firma ve Resmî Kayıt Bilgileri</h2>
      <div className="not-prose overflow-x-auto my-6 rounded-lg border border-gray-200">
        <table className="w-full text-sm">
          <tbody>
            {REGISTRY_ROWS.map((row, index) => (
              <tr
                key={row.label}
                className={index % 2 === 1 ? 'bg-gray-50' : 'bg-white'}
              >
                <th
                  scope="row"
                  className="text-left align-top font-medium text-[#64748B] px-4 py-3 w-[40%] border-b border-gray-100"
                >
                  {row.label}
                </th>
                <td className="align-top text-[#0F172A] px-4 py-3 border-b border-gray-100">
                  {row.value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>2. Merkez ve Adres Bilgileri</h2>
      <p>
        Emin Sinan Mah. Emin Sinan Hamamı Sk. No:15C
        <br />
        Fatih / İstanbul
        <br />
        Posta Kodu: 34093
      </p>

      <h2>3. İletişim Bilgileri</h2>
      <ul>
        <li>
          Telefon: <a href="tel:+902124589775">0212 458 97 75</a>
        </li>
        <li>
          E-posta:{' '}
          <a href="mailto:info@ersinshoes.com">info@ersinshoes.com</a>
        </li>
        <li>KEP: babilderisanayi@hs01.kep.tr</li>
      </ul>

      <h2>4. İletişim ve Destek</h2>
      <p>
        Üyelik, ürünler, siparişler, ödeme işlemleri, teslimat, satıcılık, iptal
        ve iade süreçleri ile platform kullanımı hakkında destek taleplerinizi
        yukarıda belirtilen iletişim kanallarından Gedikpascha&apos;ya
        iletebilirsiniz.
      </p>

      <h2>5. Platform Yapısı</h2>
      <p>
        Platform üzerinde üretici, toptancı, perakendeci ve bireysel
        kullanıcıların yer aldığı B2B, B2C ve C2C satış modelleri bulunmaktadır.
        C2C alanında ikinci el ürün satışı ve kullanıcılar arasında takas imkânı
        da sunulmaktadır.
      </p>

      <h2>6. İlgili Belgeler</h2>
      <ul>
        <li>
          <Link href="/legal/distance-sales-contract">
            Mesafeli Satış Sözleşmesi ve Satış Politikaları
          </Link>
        </li>
        <li>
          <Link href="/legal/delivery">Teslimat ve Kargo Koşulları</Link>
        </li>
        <li>
          <Link href="/legal/cancellation-and-refund">
            İptal, İade ve Geri Ödeme Koşulları
          </Link>
        </li>
        <li>
          <Link href="/legal/kvkk">KVKK Aydınlatma Metni</Link>
        </li>
      </ul>

      <div className="mt-12 p-4 rounded-lg bg-gray-50 border border-gray-200 text-sm text-[#64748B]">
        <p>
          © 2026 Gedikpascha – BABİL DERİ SAN. VE DIŞ TİC. LTD. ŞTİ. tarafından
          işletilmektedir.
        </p>
      </div>
    </>
  );
}

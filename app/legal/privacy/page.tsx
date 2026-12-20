import type { Metadata } from 'next';
import Link from 'next/link';
import LegalDocHeader from '../_components/LegalDocHeader';
import LegalFooterNote from '../_components/LegalFooterNote';
import LegalToc from '../_components/LegalToc';

export const metadata: Metadata = {
  title: 'Gizlilik Politikası | Gedikpascha',
  description:
    'Gedikpascha hesap, sipariş ve indirim kuponu verilerinin nasıl toplandığı, kullanıldığı ve korunduğu.',
};

const TOC = [
  { id: 'veri-sorumlusu', label: 'Veri sorumlusu' },
  { id: 'bilgiler', label: 'Hangi bilgiler alınır' },
  { id: 'kuponlar', label: 'Kupon kodları' },
  { id: 'kullanim', label: 'Bilgiler ne için kullanılır' },
  { id: 'paylasim', label: 'Kimlerle paylaşılır' },
  { id: 'saklama', label: 'Saklama' },
  { id: 'haklar', label: 'Haklar' },
];

export default function PrivacyPolicyPage() {
  return (
    <>
      <LegalDocHeader
        eyebrow="Gizlilik"
        title="Gizlilik Politikası"
        summary="Hesap, sipariş ve kupon verilerinizin nasıl toplandığı, ne için kullanıldığı ve nasıl korunduğu."
        related={[
          { href: '/legal/kvkk', label: 'KVKK Aydınlatma Metni' },
          { href: '/legal/terms', label: 'Kullanım Koşulları' },
          { href: '/legal/contact', label: 'İletişim' },
        ]}
      />

      <LegalToc items={TOC} />

      <p className="legal-lead">
        Bu politika, Gedikpascha’yı ziyaret eden, üye olan, alışveriş yapan veya indirim kuponu
        kullanan kişilerin bilgilerinin nasıl işlendiğini açıklar.
      </p>
      <p>
        Kişisel verilere ilişkin yasal aydınlatma için{' '}
        <Link href="/legal/kvkk">KVKK Aydınlatma Metni</Link> esas alınır.
      </p>

      <h2 id="veri-sorumlusu">1. Veri sorumlusu</h2>
      <p>Platform, BABİL DERİ SAN. VE DIŞ TİC. LTD. ŞTİ. tarafından işletilir.</p>
      <ul>
        <li>
          E-posta: <a href="mailto:info@ersinshoes.com">info@ersinshoes.com</a>
        </li>
        <li>Adres: Emin Sinan Mah. Emin Sinan Hamamı Sk. No:15C, Fatih / İstanbul</li>
      </ul>

      <h2 id="bilgiler">2. Hangi bilgiler alınır</h2>
      <p>İşleme konusu olabilecek başlıca bilgiler:</p>
      <ul>
        <li>Üyelik sırasında ad, e-posta ve hesap durumu</li>
        <li>Profilde paylaşılan telefon, adres ve benzeri iletişim bilgileri</li>
        <li>Sipariş, sepet, favori ve marka başvurusu kayıtları</li>
        <li>İndirim kuponu kodu, kaydedildiği zaman ve tarayıcıda saklanan kupon listesi</li>
        <li>Oturumun sürdürülmesi ve güvenliği için gerekli teknik kayıtlar</li>
      </ul>

      <h2 id="kuponlar">3. Kupon kodları</h2>
      <p>Bir kuponu kaydettiğinizde:</p>
      <ul>
        <li>Kod, o tarayıcının yerel deposunda tutulur.</li>
        <li>Amaç, aynı cihazda kayıtlı kuponları yeniden gösterebilmektir.</li>
        <li>
          Kod, kampanya koşullarını sağlayan bir siparişte kullanılmak üzere saklanır.
        </li>
      </ul>
      <p>
        Koşullar <Link href="/legal/terms">Kullanım Koşulları</Link> içindeki indirim kuponları
        maddesinde açıklanır.
      </p>

      <h2 id="kullanim">4. Bilgiler ne için kullanılır</h2>
      <ul>
        <li>Hesabı açmak ve yönetmek</li>
        <li>Sipariş, teslimat ve destek süreçlerini yürütmek</li>
        <li>Kampanya kodunu doğrulamak ve kötüye kullanımı engellemek</li>
        <li>Platform güvenliğini sağlamak</li>
        <li>Yasal yükümlülükleri yerine getirmek</li>
      </ul>
      <p>Ticari elektronik ileti, ayrıca izin verdiğiniz durumlarda gönderilir.</p>

      <h2 id="paylasim">5. Kimlerle paylaşılır</h2>
      <p>Bilgiler, yalnızca işlemin gerektirdiği ölçüde şu taraflarla paylaşılabilir:</p>
      <ul>
        <li>Ödeme kuruluşları</li>
        <li>Kargo / lojistik firmaları</li>
        <li>Altyapı hizmet sağlayıcıları</li>
        <li>Kanunen yetkili merciler</li>
      </ul>
      <p>
        Kupon kodu, indirimin uygulanması için ilgili sipariş kaydıyla birlikte işlenebilir.
      </p>

      <h2 id="saklama">6. Saklama</h2>
      <ul>
        <li>
          Hesap ve sipariş kayıtları, işleme amacı ve mevzuattaki saklama süreleri boyunca tutulur.
        </li>
        <li>
          Tarayıcıda saklanan kupon listesi, site verilerini silene kadar o cihazda kalır.
        </li>
      </ul>

      <h2 id="haklar">7. Haklar</h2>
      <p>
        KVKK’nın 11. maddesindeki haklarınızı{' '}
        <a href="mailto:info@ersinshoes.com">info@ersinshoes.com</a> adresine başvurarak
        kullanabilirsiniz.
      </p>
      <ul>
        <li>Başvuruda kimliğinizi belirlemeye yarayan bilgiler bulunmalıdır.</li>
        <li>Talebinizi açıkça yazmanız gerekir.</li>
      </ul>

      <LegalFooterNote />
    </>
  );
}

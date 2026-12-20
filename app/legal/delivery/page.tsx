import type { Metadata } from 'next';
import Link from 'next/link';
import LegalDocHeader from '../_components/LegalDocHeader';
import LegalFooterNote from '../_components/LegalFooterNote';
import LegalToc from '../_components/LegalToc';

export const metadata: Metadata = {
  title: 'Teslimat ve Kargo Koşulları | Gedikpascha',
  description:
    'Gedikpascha platformu üzerinden gerçekleştirilen B2B, B2C ve C2C işlemlerinde hazırlama, paketleme, kargo ve teslimat esasları.',
};

const TOC = [
  { id: 'genel', label: 'Genel esaslar' },
  { id: 'b2c', label: 'B2C teslimatları' },
  { id: 'b2b', label: 'B2B teslimatları' },
  { id: 'c2c', label: 'C2C / ikinci el' },
  { id: 'takas', label: 'Takas' },
  { id: 'coklu', label: 'Birden fazla satıcı' },
  { id: 'ucret', label: 'Kargo ücreti' },
  { id: 'takip', label: 'Kargo takip' },
  { id: 'hasar', label: 'Hasarlı / eksik' },
  { id: 'teslim-edilemeyen', label: 'Teslim edilemeyen' },
  { id: 'platform', label: 'Platformun rolü' },
  { id: 'destek', label: 'Destek' },
  { id: 'iletisim', label: 'İletişim' },
];

export default function DeliveryPage() {
  return (
    <>
      <LegalDocHeader
        eyebrow="Teslimat"
        title="Teslimat ve Kargo Koşulları"
        summary="B2B, B2C ve C2C işlemlerinde ürünlerin hazırlanması, paketlenmesi, kargoya verilmesi ve teslimat süreçlerine ilişkin esaslar."
        related={[
          { href: '/legal/cancellation-and-refund', label: 'İptal ve iade' },
          { href: '/legal/terms', label: 'Kullanım koşulları' },
          { href: '/legal/contact', label: 'İletişim' },
        ]}
      />

      <LegalToc items={TOC} />

      <p className="legal-lead">
        Bu koşullar, Gedikpascha üzerinden yapılan alışverişlerde ürünlerin hazırlanması,
        paketlenmesi, kargoya verilmesi ve teslimat süreçlerini düzenler.
      </p>

      <h2 id="genel">1. Genel Teslimat Esasları</h2>
      <p>
        Platform üzerinden satın alınan ürünlerin hazırlanması, paketlenmesi, kargoya teslimi ve
        teslimat sürecinin yürütülmesi ilgili satıcının sorumluluğundadır.
      </p>
      <p>Teslimat süresi şu faktörlere göre değişebilir:</p>
      <ul>
        <li>Ürünün stok durumu</li>
        <li>Satıcının operasyonel süreci</li>
        <li>Teslimat adresi</li>
        <li>Kargo firması</li>
        <li>Siparişin niteliği (tek ürün, toplu sipariş vb.)</li>
      </ul>

      <h2 id="b2c">2. B2C Teslimatları</h2>
      <p>Tüketiciye (B2C) satışlarda satıcı:</p>
      <ul>
        <li>Sipariş edilen ürünü belirtilen teslimat koşullarına uygun hazırlamakla,</li>
        <li>Kargo sürecini başlatmakla yükümlüdür.</li>
      </ul>
      <p>Sipariş sırasında size gösterilen teslimat ve kargo bilgileri esas alınır.</p>

      <h2 id="b2b">3. B2B Teslimatları</h2>
      <p>Ticari (B2B) siparişlerde teslimat şartları şunlara göre değişebilir:</p>
      <ul>
        <li>Sipariş miktarı</li>
        <li>Ürünün niteliği</li>
        <li>Satıcının stok durumu</li>
        <li>Taraflar arasında belirlenen ticari şartlar</li>
      </ul>
      <p>
        Toplu siparişlerde teslimat şekli, kargo yöntemi ve varsa özel şartlar ilgili sipariş veya
        ticari anlaşma kapsamında belirlenir.
      </p>

      <h2 id="c2c">4. C2C / İkinci El Ürün Teslimatları</h2>
      <p>Bireysel satıcılarda (C2C):</p>
      <ul>
        <li>Paketlenme ve kargoya teslim satıcının sorumluluğundadır.</li>
        <li>Ürün, ilandaki özellik ve durumuna uygun hazırlanmalıdır.</li>
        <li>Gönderim güvenli şekilde yapılmalıdır.</li>
      </ul>

      <h2 id="takas">5. Takas İşlemlerinde Teslimat</h2>
      <ul>
        <li>Her taraf, göndereceği ürünü paketlemek ve kargoya vermekle yükümlüdür.</li>
        <li>Platformdaki işlem adımlarına ve güvenlik kurallarına uyulması gerekir.</li>
      </ul>

      <h2 id="coklu">6. Birden Fazla Satıcıdan Verilen Siparişler</h2>
      <p>
        Aynı siparişte birden fazla satıcıya ait ürün varsa, ürünler ayrı ayrı gönderilebilir.
      </p>
      <ul>
        <li>Teslimat zamanları farklı olabilir.</li>
        <li>Her satıcı için ayrı kargo takip bilgisi oluşabilir.</li>
      </ul>

      <h2 id="ucret">7. Kargo Ücreti</h2>
      <p>Kargo ücreti şu unsurlara göre değişebilir:</p>
      <ul>
        <li>Ürün ve satıcı</li>
        <li>Sipariş tutarı / kampanya</li>
        <li>Teslimat koşulları</li>
      </ul>
      <p>Uygulanacak kargo ücreti, sipariş tamamlanmadan önce size gösterilir.</p>

      <h2 id="takip">8. Kargo Takip Bilgileri</h2>
      <ul>
        <li>Satıcı, mevcut olduğunda takip bilgisini platform üzerinden paylaşır.</li>
        <li>Siparişinizi iletilen takip numarasıyla izleyebilirsiniz.</li>
      </ul>

      <h2 id="hasar">9. Hasarlı veya Eksik Teslimat</h2>
      <p>Paket ezilmiş, yırtılmış, açılmış veya görünür şekilde zararlıysa:</p>
      <ul>
        <li>Mümkünse teslim almadan önce kargo görevlisine durum tespiti / tutanak yaptırın.</li>
        <li>Eksik, hasarlı veya yanlış ürün için destek kanallarına başvurun.</li>
        <li>İnceleme, sipariş ve sunduğunuz bilgi / belgelere göre yapılır.</li>
      </ul>

      <h2 id="teslim-edilemeyen">10. Teslim Edilemeyen Siparişler</h2>
      <p>Teslimat şu nedenlerle gerçekleşmeyebilir:</p>
      <ul>
        <li>Alıcının adreste bulunmaması</li>
        <li>Hatalı adres bilgisi</li>
        <li>Kargonun kabul edilmemesi</li>
        <li>Benzer kargo süreçleri</li>
      </ul>
      <p>Bu durumlarda ilgili kargo firmasının ve satıcının süreçleri uygulanır.</p>

      <h2 id="platform">11. Platformun Rolü</h2>
      <p>Gedikpascha bir elektronik pazar yeri ve aracılık platformudur.</p>
      <ul>
        <li>Alıcı ile satıcının işlem yapmasına teknik imkân sunar.</li>
        <li>Teslimat bilgilerinin takip edilmesine yardımcı olabilir.</li>
        <li>Ürünün hazırlanması ve fiziksel sevkiyatı satıcının sorumluluğundadır.</li>
      </ul>

      <h2 id="destek">12. Teslimat Sürecinde Destek</h2>
      <p>
        Teslimatla ilgili sorun yaşarsanız Gedikpascha destek kanallarına başvurabilirsiniz.
        Platform, işlem güvenliği için gerekli bilgi ve belgeleri talep ederek süreci
        inceleyebilir.
      </p>

      <h2 id="iletisim">13. İletişim</h2>
      <ul>
        <li>
          Telefon: <a href="tel:+902124589775">0212 458 97 75</a>
        </li>
        <li>
          E-posta: <a href="mailto:info@ersinshoes.com">info@ersinshoes.com</a>
        </li>
      </ul>
      <p>
        İptal, iade ve geri ödeme için{' '}
        <Link href="/legal/cancellation-and-refund">İptal, İade ve Geri Ödeme Koşulları</Link>{' '}
        sayfasına bakın.
      </p>

      <LegalFooterNote />
    </>
  );
}

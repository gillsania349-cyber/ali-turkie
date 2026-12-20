import type { Metadata } from 'next';
import LegalDocHeader from '../_components/LegalDocHeader';
import LegalFooterNote from '../_components/LegalFooterNote';
import LegalToc from '../_components/LegalToc';

export const metadata: Metadata = {
  title: 'Kullanım Koşulları ve Üyelik Sözleşmesi | Gedikpascha',
  description:
    'Gedikpascha platform üyeliği, hesap kullanımı, satış modelleri ve kullanıcı yükümlülüklerine ilişkin koşullar.',
};

const TOC = [
  { id: 'taraflar', label: 'Taraflar' },
  { id: 'amac', label: 'Platformun amacı' },
  { id: 'uyelik', label: 'Üyelik şartları' },
  { id: 'satici', label: 'Satıcı hesapları' },
  { id: 'yasakli', label: 'Yasaklı ürünler' },
  { id: 'takas', label: 'Takas işlemleri' },
  { id: 'odeme', label: 'Sipariş ve ödeme' },
  { id: 'b2b', label: 'B2B işlemler' },
  { id: 'b2c', label: 'B2C işlemler' },
  { id: 'c2c', label: 'C2C işlemler' },
  { id: 'komisyon', label: 'Komisyon ve hizmet bedelleri' },
  { id: 'fikri', label: 'Fikri mülkiyet hakları' },
  { id: 'hesap', label: 'Hesap askıya alma ve kapatma' },
  { id: 'sorumluluk', label: 'Sorumluluğun sınırlandırılması' },
  { id: 'kupon', label: 'İndirim kuponları ve kampanyalar' },
  { id: 'degisiklik', label: 'Değişiklik hakkı' },
  { id: 'hukuk', label: 'Uygulanacak hukuk ve yetki' },
];

export default function TermsPage() {
  return (
    <>
      <LegalDocHeader
        eyebrow="Üyelik sözleşmesi"
        title="Kullanım Koşulları ve Üyelik Sözleşmesi"
        summary="Platforma üye olurken, alışveriş yaparken veya satış yaparken geçerli olan haklar, yükümlülükler ve kurallar."
        related={[
          { href: '/legal/privacy', label: 'Gizlilik Politikası' },
          { href: '/legal/seller-agreement', label: 'Satıcı Sözleşmesi' },
          { href: '/legal/kvkk', label: 'KVKK' },
        ]}
      />

      <LegalToc items={TOC} />

      <p className="legal-lead">
        Bu sözleşme; üye olurken, alışveriş yaparken veya satış yaparken geçerli olan haklar,
        yükümlülükler ve kuralları özetler.
      </p>

      <h2 id="taraflar">1. Taraflar</h2>
      <p>
        İşbu Kullanım Koşulları ve Üyelik Sözleşmesi (&quot;Sözleşme&quot;), BABİL DERİ SAN. VE DIŞ
        TİC. LTD. ŞTİ. (&quot;Gedikpaşa&quot;) ile platforma üye olan gerçek veya tüzel kişi
        (&quot;Kullanıcı&quot;) arasında akdedilmiştir.
      </p>

      <h2 id="amac">2. Platformun Amacı</h2>
      <p>
        Gedikpaşa; üreticileri, toptancıları, perakende satıcıları ve bireysel kullanıcıları bir
        araya getiren elektronik pazar yeridir. Platform üzerinden şunlar yapılabilir:
      </p>
      <ul>
        <li>B2B (ticari / toptan) satışlar</li>
        <li>B2C (tüketiciye) satışlar</li>
        <li>C2C (kullanıcılar arası) satışlar</li>
        <li>Takas işlemleri</li>
      </ul>

      <h2 id="uyelik">3. Üyelik Şartları</h2>
      <p>Platforma üye olan kullanıcı:</p>
      <ul>
        <li>Verdiği bilgilerin doğru olduğunu,</li>
        <li>Güncel bilgiler kullanacağını,</li>
        <li>Hesabını üçüncü kişilerle paylaşmayacağını,</li>
        <li>Yürürlükteki mevzuata uygun hareket edeceğini kabul eder.</li>
      </ul>
      <p>
        Yanlış veya eksik bilgi verilmesi nedeniyle doğabilecek zararlardan kullanıcı sorumludur.
      </p>

      <h2 id="satici">4. Satıcı Hesapları</h2>
      <p>Ürün satan kullanıcılar şu konulardan sorumludur:</p>
      <ul>
        <li>Ürün bilgilerinin doğruluğu</li>
        <li>Fiyat bilgisi</li>
        <li>Stok bilgisi</li>
        <li>Ürünün yasal uygunluğu</li>
      </ul>
      <p>Satıcılar, platform üzerinde yanıltıcı veya gerçeğe aykırı içerik paylaşamaz.</p>

      <h2 id="yasakli">5. Yasaklı Ürünler</h2>
      <ul>
        <li>Sahte veya taklit ürünler</li>
        <li>Çalıntı ürünler</li>
        <li>Fikri mülkiyet haklarını ihlal eden ürünler</li>
        <li>Mevzuat gereği satışı yasaklanan ürünler</li>
        <li>Yanıltıcı şekilde markalandırılmış ürünler</li>
      </ul>
      <p>Gedikpaşa gerekli gördüğü durumlarda ilanları kaldırma hakkını saklı tutar.</p>

      <h2 id="takas">6. Takas İşlemleri</h2>
      <p>Platform belirli kategorilerde takas hizmeti sunabilir. Takas işlemlerinde:</p>
      <ul>
        <li>Ürün açıklamaları doğru girilmelidir,</li>
        <li>Ürün durumu eksiksiz belirtilmelidir,</li>
        <li>Varsa kusurlar açıkça yazılmalıdır.</li>
      </ul>
      <p>
        Kullanılmış ürünler takasa konu olabilir. Taraflar arasında oluşan fiyat farkları
        platformun sunduğu ödeme yöntemleri aracılığıyla tahsil edilebilir.
      </p>

      <h2 id="odeme">7. Sipariş ve Ödeme</h2>
      <p>Ödemeler şu yöntemlerle yapılabilir:</p>
      <ul>
        <li>Banka / kredi kartı</li>
        <li>Yetkili ödeme kuruluşları</li>
        <li>Platformun desteklediği diğer yöntemler</li>
      </ul>
      <p>
        Gedikpaşa, işlem güvenliği için bazı işlemleri incelemeye alabilir; şüpheli işlemler geçici
        olarak durdurulabilir.
      </p>

      <h2 id="b2b">8. B2B İşlemler</h2>
      <p>
        Tacirler arasında gerçekleştirilen satışlarda tüketicilere tanınan haklar uygulanmaz. B2B
        satışlarda cayma hakkı bulunmamaktadır; iade şartları ilgili satıcı tarafından
        belirlenebilir. Taraflar Türk Ticaret Kanunu hükümlerine tabidir.
      </p>

      <h2 id="b2c">9. B2C İşlemler</h2>
      <p>
        İşletmeler tarafından tüketicilere yapılan satışlarda ilgili mevzuat kapsamında
        tüketicilerin yasal hakları saklıdır. Tüketiciler, yürürlükteki mevzuat kapsamında sahip
        oldukları cayma ve iade haklarını kullanabilirler.
      </p>

      <h2 id="c2c">10. C2C İşlemler</h2>
      <p>
        Kullanıcılar arasında gerçekleştirilen işlemlerde Gedikpaşa yalnızca aracılık hizmeti
        sunmaktadır. Kullanıcılar arasında gerçekleştirilen satışlardan doğan uyuşmazlıklarda
        platform taraf değildir; ancak güvenliğin sağlanması amacıyla gerekli incelemeleri
        yapabilir.
      </p>

      <h2 id="komisyon">11. Komisyon ve Hizmet Bedelleri</h2>
      <p>
        Gedikpaşa; belirli hizmetler için komisyon, işlem bedeli, üyelik ücreti, reklam veya
        listeleme bedeli uygulayabilir. Güncel ücretlendirme platform üzerinde ayrıca duyurulur.
      </p>

      <h2 id="fikri">12. Fikri Mülkiyet Hakları</h2>
      <p>
        Platforma ait logo, tasarım, yazılım, veri tabanı ve içerikler BABİL DERİ SAN. VE DIŞ TİC.
        LTD. ŞTİ.&apos;ye aittir. Kullanıcılar bu unsurları izinsiz kullanamaz.
      </p>

      <h2 id="hesap">13. Hesap Askıya Alma ve Kapatma</h2>
      <p>Aşağıdaki durumlarda kullanıcı hesabı askıya alınabilir veya kapatılabilir:</p>
      <ul>
        <li>Sahte ürün satışı,</li>
        <li>Dolandırıcılık şüphesi,</li>
        <li>Yanıltıcı ilanlar,</li>
        <li>Platform güvenliğini tehdit eden davranışlar,</li>
        <li>Mevzuata aykırı faaliyetler.</li>
      </ul>

      <h2 id="sorumluluk">14. Sorumluluğun Sınırlandırılması</h2>
      <p>
        Gedikpaşa bir elektronik pazar yeri sağlayıcısıdır. Platform; ürünlerin kalitesini,
        orijinalliğini, satıcı beyanlarını veya teslimat performansını garanti etmez. Kullanıcılar
        arasındaki hukuki ilişkilerden doğrudan sorumlu değildir.
      </p>

      <h2 id="kupon">15. İndirim Kuponları ve Kampanyalar</h2>
      <p>
        Gedikpaşa, toptan ve perakende alışverişlerde süreli indirim kuponları ve kampanyalar
        yayımlayabilir. Bir kuponun geçerli olabilmesi için kupon sayfasında yazılı kod, bitiş
        tarihi, minimum sipariş tutarı ve ürün veya marka koşullarının birlikte sağlanması gerekir.
      </p>
      <ul>
        <li>
          Kuponlar aksi yazılmadıkça birleştirilemez ve bir hesapta bir kez kullanılabilir.
        </li>
        <li>Koşulu sağlamayan siparişlerde kupon uygulanmaz.</li>
        <li>
          Kuponun kaydedilmesi, indirimin siparişe otomatik olarak yansıdığı anlamına gelmez; kod,
          koşulu sağlayan siparişte kullanılır.
        </li>
        <li>
          Gedikpaşa, stok, kötüye kullanım veya kampanya hatası halinde kuponu durdurabilir,
          değiştirebilir veya iptal edebilir.
        </li>
        <li>
          Sahte kod üretmek, kodu ticari olarak satmak veya kampanyayı kötüye kullanmak hesabın
          askıya alınmasına yol açabilir.
        </li>
      </ul>

      <h2 id="degisiklik">16. Değişiklik Hakkı</h2>
      <p>
        Gedikpaşa işbu sözleşmede değişiklik yapma hakkını saklı tutar. Güncellenen hükümler
        platform üzerinde yayımlandığı tarihte yürürlüğe girer.
      </p>

      <h2 id="hukuk">17. Uygulanacak Hukuk ve Yetki</h2>
      <p>
        İşbu sözleşmeden doğan uyuşmazlıklarda Türkiye Cumhuriyeti kanunları uygulanır.
        Uyuşmazlıkların çözümünde İstanbul (Çağlayan) Mahkemeleri ve İcra Daireleri yetkilidir.
      </p>

      <LegalFooterNote />
    </>
  );
}

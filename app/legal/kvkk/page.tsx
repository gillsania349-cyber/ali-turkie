import type { Metadata } from 'next';
import LegalFooterNote from '../_components/LegalFooterNote';

export const metadata: Metadata = {
  title: 'KVKK Aydınlatma Metni | Gedikpascha',
  description:
    'Gedikpascha platformunu kullanan ziyaretçi, alıcı, satıcı ve bireysel kullanıcıların kişisel verilerinin işlenmesine ilişkin aydınlatma metni.',
};

export default function KvkkPage() {
  return (
    <>
      <h1>KVKK Aydınlatma Metni</h1>
      <p>
        Bu metin, Gedikpascha platformunu kullanan ziyaretçi, alıcı, satıcı ve
        bireysel kullanıcıların kişisel verilerinin işlenmesine ilişkin genel
        aydınlatma metnidir.
      </p>

      <h2>1. Veri Sorumlusu</h2>
      <p>
        Kişisel verileriniz bakımından veri sorumlusu: BABİL DERİ SAN. VE DIŞ
        TİC. LTD. ŞTİ.
      </p>
      <p>
        Adres: Emin Sinan Mah. Emin Sinan Hamamı Sk. No:15C, Fatih / İstanbul,
        34093
        <br />
        E-posta: <a href="mailto:info@ersinshoes.com">info@ersinshoes.com</a>
        <br />
        KEP: babilderisanayi@hs01.kep.tr
      </p>

      <h2>2. İşlenebilecek Kişisel Veriler</h2>
      <p>
        Kimlik ve iletişim bilgileri; hesap ve profil bilgileri; sipariş, ödeme
        ve işlem bilgileri; teslimat ve kargo bilgileri; müşteri/satıcı destek
        yazışmaları; platform kullanım ve işlem güvenliği kayıtları; mevzuatın
        izin verdiği ölçüde log, IP ve teknik veriler işlenebilir.
      </p>

      <h2>3. İşleme Amaçları</h2>
      <ul>
        <li>Üyelik ve hesap yönetimi,</li>
        <li>Ürün listeleme ve satın alma/satış işlemlerinin yürütülmesi,</li>
        <li>Ödeme ve hakediş süreçlerinin yürütülmesi,</li>
        <li>Teslimat ve kargo organizasyonu,</li>
        <li>Müşteri hizmetleri ve uyuşmazlık yönetimi,</li>
        <li>Bilgi güvenliği ve dolandırıcılığın önlenmesi,</li>
        <li>Yasal yükümlülüklerin yerine getirilmesi,</li>
        <li>Talep ve şikayetlerin sonuçlandırılması,</li>
        <li>İndirim kuponu ve kampanya kodlarının doğrulanması, kötüye kullanımın önlenmesi.</li>
      </ul>

      <h2>4. Hukuki Sebepler</h2>
      <p>
        Kişisel veriler, somut işleme faaliyetine göre KVKK&apos;nın 5.
        maddesinde düzenlenen hukuki sebepler kapsamında; sözleşmenin kurulması
        veya ifası, hukuki yükümlülüğün yerine getirilmesi, hakkın
        tesisi/kullanılması/korunması, meşru menfaat ve kanunda açıkça
        öngörülme gibi uygun hukuki sebeplere dayanılarak işlenir. Açık rıza
        gereken faaliyetlerde ayrıca açık rıza alınır.
      </p>

      <h2>5. Verilerin Aktarılabileceği Taraflar</h2>
      <p>
        İşlemin gerektirdiği ölçüde ödeme kuruluşları ve bankalar,
        kargo/lojistik firmaları, bilgi teknolojileri ve altyapı hizmet
        sağlayıcıları, müşteri destek hizmet sağlayıcıları, muhasebe/finans
        hizmet sağlayıcıları, yetkili kamu kurumları ve kanunen yetkili
        mercilerle veri paylaşımı yapılabilir.
      </p>

      <h2>6. C2C ve Marketplace İşlemleri</h2>
      <p>
        Marketplace işlemlerinde, işlemin gerçekleştirilmesi için gerekli olan
        iletişim, teslimat ve işlem bilgilerinin ilgili alıcı, satıcı veya
        hizmet sağlayıcılarla paylaşılması söz konusu olabilir. Paylaşım, işlem
        amacıyla gerekli olan veriyle sınırlı tutulur.
      </p>

      <h2>7. Saklama Süresi</h2>
      <p>
        Kişisel veriler, ilgili işleme amacının gerektirdiği süre boyunca ve
        ilgili mevzuatta öngörülen saklama süreleri kadar saklanır; sürenin sona
        ermesi halinde mevzuata uygun şekilde silinir, yok edilir veya anonim
        hale getirilir.
      </p>

      <h2>8. İlgili Kişinin Hakları</h2>
      <p>
        KVKK&apos;nın 11. maddesi kapsamında kişisel verilerinizin işlenip
        işlenmediğini öğrenme, işlenmişse bilgi talep etme, amacını ve amaca
        uygun kullanılıp kullanılmadığını öğrenme, aktarıldığı üçüncü kişileri
        bilme, eksik/yanlış işlenmişse düzeltilmesini isteme, kanuni şartlarda
        silinmesini veya yok edilmesini isteme, aktarılan üçüncü kişilere
        bildirilmesini isteme, otomatik analiz sonuçlarına itiraz etme ve
        kanuna aykırı işleme nedeniyle zararınızın giderilmesini talep etme
        haklarına sahipsiniz.
      </p>

      <h2>9. Başvuru</h2>
      <p>
        KVKK kapsamındaki taleplerinizi mevzuata uygun yöntemlerle veri
        sorumlusuna iletebilirsiniz. Başvurularınızda kimliğinizi ve talebinizi
        belirlemeye yarayan bilgilerin bulunması gerekir.
      </p>

      <h2>10. Çerezler ve Pazarlama</h2>
      <p>
        Çerezler ve benzeri teknolojiler için ayrıca Çerez Politikası ve gerekli
        olduğu durumlarda tercih/izin mekanizmaları uygulanır. Ticari
        elektronik ileti gönderimi, gerekli olduğu durumlarda ayrıca ilgili izin
        ve mevzuat kurallarına tabidir.
      </p>

      <h2>11. İşletmeci Bilgileri</h2>
      <p>
        BABİL DERİ SAN. VE DIŞ TİC. LTD. ŞTİ.
        <br />
        Vergi Dairesi: BEYAZIT | Vergi No: 1280430254
        <br />
        Ticaret Sicil No: 804893-0 | MERSİS No: 0128-0430-2540-0010
        <br />
        Adres: Emin Sinan Mah. Emin Sinan Hamamı Sk. No:15C, Fatih / İstanbul,
        34093
        <br />
        E-posta: info@ersinshoes.com | KEP: babilderisanayi@hs01.kep.tr
      </p>

      <LegalFooterNote />
    </>
  );
}

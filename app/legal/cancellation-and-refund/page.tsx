import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'İptal, İade ve Geri Ödeme Koşulları | Gedikpascha',
  description:
    'Gedikpascha platformunda B2B, B2C, C2C ve takas işlemleri için iptal, cayma, iade ve geri ödeme prosedürü.',
};

export default function CancellationAndRefundPage() {
  return (
    <>
      <h1>İptal, İade ve Geri Ödeme Koşulları</h1>
      <p className="lead">
        B2B • B2C • C2C • Takas | İptal, cayma, iade ve geri ödeme prosedürü
      </p>

      <h2>1. Genel Esaslar</h2>
      <p>
        İptal, iade ve geri ödeme işlemleri satış modeline göre değerlendirilir.
        B2C işlemlerde emredici tüketici mevzuatı hükümleri saklıdır. B2B
        işlemlerde ticari sözleşme ve uygulanabilir mevzuat; C2C işlemlerde
        işlem koşulları, platform kuralları ve uygulanabilir mevzuat dikkate
        alınır.
      </p>

      <h2>2. B2C – Cayma Hakkı</h2>
      <p>
        Tüketici, kanunen cayma hakkının bulunduğu mal satışlarında, mevzuatta
        öngörülen süre ve usule uygun olarak cayma hakkını kullanabilir. Genel
        kural olarak cayma süresi malın tüketiciye veya tüketicinin belirlediği
        üçüncü kişiye teslimiyle başlar ve 14 gündür.
      </p>
      <p>
        Cayma bildirimi yazılı olarak veya kalıcı veri saklayıcısı ile satıcıya,
        sağlayıcıya veya aracı hizmet sağlayıcıya yöneltilebilir. Cayma hakkının
        istisnaları ve özel süreler ilgili mevzuata göre uygulanır.
      </p>

      <h2>3. B2C – İade ve Geri Ödeme</h2>
      <p>
        Cayma hakkının usulüne uygun kullanılması halinde iade ve geri ödeme,
        yürürlükteki mevzuata uygun şekilde gerçekleştirilir. Geri ödemenin
        hangi ödeme yöntemiyle yapılacağı, kullanılan ödeme altyapısı ve
        bankacılık sistemi dikkate alınarak belirlenir.
      </p>
      <p>
        İade edilen ürünün teslim alınması, kontrol edilmesi ve satıcıya
        ulaşması süreçleri platform üzerinden takip edilebilir. Tüketicinin
        kanundan doğan hakları, platform prosedürlerinden bağımsız olarak
        saklıdır.
      </p>

      <h2>4. B2C – Cayma Hakkı İstisnaları</h2>
      <p>
        Kanunda düzenlenen cayma hakkı istisnaları bulunan mal ve hizmetlerde
        cayma hakkı kullanılamayabilir. İstisnalar işlem ve ürünün niteliğine
        göre değerlendirilir; tüketiciye sipariş öncesinde uygulanabilir
        istisnalar hakkında gerekli bilgilendirme yapılır.
      </p>

      <h2>5. B2B – İptal ve İade</h2>
      <p>
        B2B işlemlerde tüketicilere özgü cayma hakkı hükümleri esas alınmaz.
        Siparişin iptali ve ürün iadesi; tarafların teklif, sipariş, fatura,
        sözleşme veya ayrıca kararlaştırdıkları ticari şartlara göre
        değerlendirilir.
      </p>
      <p>
        Özel üretim, kişiselleştirilmiş ürün, toplu sipariş veya özel
        fiyatlandırma içeren işlemlerde ayrıca belirlenen şartlar
        uygulanabilir.
      </p>

      <h2>6. C2C – İkinci El İşlemler</h2>
      <p>
        C2C işlemlerinde bireysel satıcı ile alıcı arasındaki ilişki B2C
        işleminden farklıdır. B2C tüketicinin cayma hakkı hükümleri C2C
        işlemlere otomatik olarak uygulanmaz.
      </p>
      <p>
        Bununla birlikte satıcının ürün hakkında yanıltıcı bilgi vermesi, ilan
        edilen ürün ile gönderilen ürünün esaslı biçimde farklı olması veya
        platform kurallarının ihlali gibi durumlarda kullanıcı platform
        üzerinden uyuşmazlık/destek talebi oluşturabilir. Platform, işlem
        kayıtları ve sunulan bilgi ve belgeler üzerinden inceleme yapabilir.
      </p>

      <h2>7. Takas İşlemleri</h2>
      <p>
        Takas işlemlerinde iptal veya işlemin sonlandırılması, takasın hangi
        aşamada olduğuna ve ürünlerin gönderilip gönderilmediğine göre
        değerlendirilir. Ürünlerin karşılıklı gönderimi gerçekleşmişse teslimat
        ve uyuşmazlık süreci ayrıca incelenebilir.
      </p>

      <h2>8. İade Talebinin Oluşturulması</h2>
      <p>
        Kullanıcı; sipariş/işlem numarası, ürün bilgisi, talep nedeni ve
        gerektiğinde fotoğraf, kargo belgesi veya diğer destekleyici belgelerle
        platform üzerinden talep oluşturabilir.
      </p>
      <p>
        B2C cayma bildiriminde kanunen gereken asgari bildirim yeterlidir;
        platformun ek form veya belge istemesi tüketicinin kanuni cayma hakkını
        kullanmasını engelleyecek şekilde yorumlanamaz.
      </p>

      <h2>9. Ürün Kontrolü ve Uyuşmazlık</h2>
      <p>
        İade veya uyuşmazlık konusu ürün, ilgili satıcı ve platform tarafından
        işlem koşullarına göre incelenebilir. İnceleme, tüketicinin emredici
        yasal haklarını ortadan kaldırmaz.
      </p>
      <p>
        Hasarlı, eksik veya yanlış ürün tesliminde kullanıcıdan teslimat/kargo
        bilgileri ve mümkünse görsel veya tutanak istenebilir.
      </p>

      <h2>10. Kargo ve İade Gönderim Bedelleri</h2>
      <p>
        Kargo ve iade gönderim bedelleri, işlem türüne, kusur durumuna, cayma
        hakkının kullanımına ve uygulanabilir mevzuata göre belirlenir. B2C
        işlemlerde tüketici aleyhine kanuna aykırı bir ücret yüklenemez.
      </p>

      <h2>11. Ödeme Kuruluşu, Hakediş ve Geri Ödeme</h2>
      <p>
        Marketplace ödemelerinde satıcı hakedişlerinin aktarımı, iptal ve iade
        süreçleri kullanılan ödeme kuruluşunun teknik ve sözleşmesel kurallarına
        tabidir. Geri ödeme, mümkün olduğu ölçüde ödemenin yapıldığı ödeme
        aracına gerçekleştirilir.
      </p>
      <p>
        Gedikpascha, ödeme kuruluşunun teknik olarak gerçekleştiremeyeceği bir
        işlem veya süreyi garanti etmez.
      </p>

      <h2>12. Platformun Rolü</h2>
      <p>
        Gedikpascha, platform üzerinden iptal, iade ve uyuşmazlık taleplerinin
        iletilmesine ve işlem bilgilerinin yönetilmesine yönelik teknik imkan
        sağlar. Satıcının ürün, teslimat ve satıştan doğan yükümlülükleri ilgili
        satıcıya aittir; platformun kanundan doğan aracı hizmet sağlayıcı
        yükümlülükleri saklıdır.
      </p>

      <h2>13. Başvuru ve İletişim</h2>
      <p>
        İptal, iade veya geri ödeme talepleri platformdaki ilgili destek kanalı
        üzerinden iletilebilir.
      </p>
      <ul>
        <li>
          E-posta:{' '}
          <a href="mailto:info@ersinshoes.com">info@ersinshoes.com</a>
        </li>
        <li>
          Telefon: <a href="tel:+902124589775">0212 458 97 75</a>
        </li>
      </ul>
      <p>
        Teslimat süreçleri için{' '}
        <Link href="/legal/delivery">Teslimat ve Kargo Koşulları</Link>{' '}
        sayfasını inceleyebilirsiniz.
      </p>

      <h2>14. İşletmeci Bilgileri</h2>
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

      <div className="mt-12 p-4 rounded-lg bg-gray-50 border border-gray-200 text-sm text-[#64748B]">
        <p className="mb-0">
          <strong className="text-[#0F172A]">Not:</strong> Bu politika genel
          platform metnidir. B2C işlemlerde işlem bazında Ön Bilgilendirme Formu
          ve Mesafeli Satış Sözleşmesi ile kanuni bilgilendirme ayrıca
          sağlanmalıdır.
        </p>
      </div>
    </>
  );
}

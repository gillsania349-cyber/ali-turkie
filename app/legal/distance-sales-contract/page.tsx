import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Mesafeli Satış Sözleşmesi ve Satış Politikaları | Gedikpascha',
  description:
    'Gedikpascha platformunun B2B, B2C, C2C ve takas işlemlerine ilişkin genel şartları ve satış politikaları.',
};

export default function DistanceSalesContractPage() {
  return (
    <>
      <h1>Mesafeli Satış Sözleşmesi ve Satış Politikaları</h1>
      <p className="lead">
        B2B • B2C • C2C • Takas | Platform genel şartları ve satış politikaları
      </p>

      <h2>1. İşletmeci ve Platformun Rolü</h2>
      <p>
        Gedikpascha, BABİL DERİ SAN. VE DIŞ TİC. LTD. ŞTİ. tarafından işletilen
        elektronik pazar yeri platformudur. Platform; üretici, toptancı,
        perakende satıcı ve bireysel kullanıcıların ürünlerini
        listeleyebilmesine ve kullanıcıların işlem yapabilmesine teknik altyapı
        sağlar.
      </p>
      <p>
        Gedikpascha&apos;nın platform işletmecisi olarak rolü, ilgili işlemdeki
        satıcı ve alıcının hukuki konumuna ve uygulanabilir mevzuata göre
        değerlendirilir. Ürünün niteliği, stok durumu, ürün açıklaması, satışa
        sunma yetkisi, hazırlanması ve fiziksel sevkiyatı, aksi açıkça
        belirtilmedikçe ilgili satıcının sorumluluğundadır.
      </p>

      <h2>2. Satış Modelleri</h2>
      <p>
        Platformda B2C (işletmeden tüketiciye), B2B (işletmeden işletmeye) ve
        C2C (bireysel kullanıcıdan bireysel kullanıcıya) satış modelleri
        bulunmaktadır. C2C alanında ikinci el ürün satışı ve platformun teknik
        olarak desteklediği ölçüde takas işlemleri gerçekleştirilebilir.
      </p>
      <p>
        Bir işlemin hangi modele tabi olduğu, tarafların işlem sırasındaki
        sıfatları ve işlemin ticari/tüketici niteliği dikkate alınarak
        belirlenir.
      </p>

      <h2>3. Ürün Bilgileri ve Satıcının Beyanları</h2>
      <p>
        Satıcı; ürünün gerçek ve güncel bilgilerini, fiyatını, stok durumunu,
        varsa kusurlarını ve teslimatla ilgili bilgileri doğru şekilde
        yayımlamakla yükümlüdür. Sahte, hukuka aykırı, satışa sunulması yasak
        veya yanıltıcı ürün ve içeriklerin listelenmesine izin verilmez.
      </p>
      <p>
        C2C satıcısı özellikle ikinci el ürünün kullanım durumu, bilinen
        kusurları ve ürünle ilgili önemli bilgileri doğru açıklamalıdır.
      </p>

      <h2>4. Sipariş, Ön Bilgilendirme ve Sözleşmenin Kurulması</h2>
      <p>
        B2C işlemlerinde tüketiciye siparişten önce uygulanabilir mevzuatın
        gerektirdiği ön bilgilendirme sunulur. Siparişe ilişkin ürün, bedel,
        teslimat ve diğer işlem bilgileri elektronik ortamda kayıt altına
        alınır.
      </p>
      <p>
        B2C işlemlerinde siparişe özel Mesafeli Satış Sözleşmesi ve gerekiyorsa
        Ön Bilgilendirme Formu işlem sırasında oluşturulmalı ve tüketiciye
        kalıcı veri saklayıcısı ile sağlanmalıdır. Bu belge, işbu genel satış
        politikalarından ayrı işlem bazlı sözleşme niteliğindedir.
      </p>
      <p>
        B2B işlemlerinde sipariş ve ticari şartlar; tarafların teklif, sipariş,
        fatura ve varsa ayrıca yaptıkları sözleşme ile belirlenir. C2C
        işlemlerinde işlem, platformun ilgili akışı ve tarafların onayladığı
        işlem koşulları üzerinden yürütülür.
      </p>

      <h2>5. B2C Satışlar</h2>
      <p>
        B2C satışlarda satıcı, tüketici mevzuatından doğan yükümlülüklerini
        yerine getirmekle sorumludur. Tüketiciye ürünün temel nitelikleri, satış
        bedeli, teslimat ve uygulanabilir diğer koşullar sipariş öncesinde
        sunulur.
      </p>
      <p>
        Cayma hakkı, cayma hakkının istisnaları, iade ve geri ödeme süreçleri
        yürürlükteki mevzuat ve platformun{' '}
        <Link href="/legal/cancellation-and-refund">
          İptal, İade ve Geri Ödeme Koşulları
        </Link>{' '}
        doğrultusunda uygulanır.
      </p>

      <h2>6. B2B Satışlar</h2>
      <p>
        B2B işlemlerde taraflar ticari amaçla hareket eder. Ürün, miktar, fiyat,
        minimum sipariş, teslimat, ödeme, faturalandırma ve iade koşulları
        siparişe veya taraflar arasındaki ticari anlaşmaya göre belirlenir.
      </p>
      <p>
        B2B işlemlerde faturalandırma ve ticari kayıt yükümlülükleri ilgili
        satıcı tarafından yerine getirilir.
      </p>

      <h2>7. C2C ve İkinci El Satışlar</h2>
      <p>
        C2C işlemlerinde bireysel kullanıcılar ikinci el ürünlerini diğer
        kullanıcılara sunabilir. Satıcı ürün üzerinde satış yetkisine sahip
        olduğunu ve ilan bilgilerinin gerçeğe uygun olduğunu kabul eder.
      </p>
      <p>
        C2C işlemlerinde B2C tüketici satışlarına ilişkin hükümlerin otomatik
        olarak uygulanacağı varsayılmaz. İptal, iade, teslimat ve ödeme
        süreçleri işlemin niteliğine, platform kurallarına ve uygulanabilir
        mevzuata göre değerlendirilir.
      </p>

      <h2>8. Takas</h2>
      <p>
        Takas işlemleri, platformun desteklediği işlem akışında kullanıcıların
        ürünlerini karşılıklı değiştirmesine imkan verir. Taraflar takasa konu
        ürünlerin niteliğini ve bilinen kusurlarını doğru bildirmekle
        yükümlüdür.
      </p>
      <p>
        Takasın tamamlanma, iptal ve teslimat adımları platformdaki işlem
        akışına ve uygulanabilir kurallara tabidir.
      </p>

      <h2>9. Ödeme, Hakediş ve İade</h2>
      <p>
        Ödemeler platformda kullanılan yetkili ödeme kuruluşunun altyapısı
        üzerinden alınır. Marketplace işlemlerinde, ödeme kuruluşunun sunduğu
        özellikler ve ilgili sözleşmeler çerçevesinde satıcı hakedişleri ile
        platforma ait bedeller ayrıştırılabilir.
      </p>
      <p>
        Ödeme, hakediş, bloke/aktarımı, iptal ve iade işlemleri kullanılan ödeme
        altyapısının teknik ve sözleşmesel kurallarına tabidir. Platform, ödeme
        kuruluşunun sunmadığı bir özelliği garanti etmez.
      </p>

      <h2>10. Teslimat</h2>
      <p>
        Ürünün hazırlanması, paketlenmesi ve kargoya teslim edilmesi ilgili
        satıcının sorumluluğundadır. Bir siparişte farklı satıcılara ait ürünler
        bulunuyorsa ürünler ayrı paket ve zamanlarda gönderilebilir.
      </p>
      <p>
        Detaylı teslimat hükümleri{' '}
        <Link href="/legal/delivery">Teslimat ve Kargo Koşulları</Link>&apos;nda
        düzenlenir.
      </p>

      <h2>11. İptal, Cayma, İade ve Geri Ödeme</h2>
      <p>
        B2C işlemlerinde cayma hakkı ve iade süreçleri yürürlükteki tüketici
        mevzuatına göre uygulanır. B2B işlemlerde tarafların ticari şartları ve
        uygulanabilir mevzuat; C2C işlemlerde ise işlem koşulları, platform
        kuralları ve uygulanabilir mevzuat dikkate alınır.
      </p>
      <p>
        Ayrıntılı prosedür{' '}
        <Link href="/legal/cancellation-and-refund">
          İptal, İade ve Geri Ödeme Koşulları
        </Link>
        &apos;nda yer alır.
      </p>

      <h2>12. Platform Kuralları ve İçerik</h2>
      <p>
        Gedikpascha; hukuka aykırı, sahte, yanıltıcı veya platform kurallarına
        aykırı ilan ve içerikleri kaldırabilir, hesabı veya işlemi geçici olarak
        durdurabilir ve gerekli durumlarda ilgili mercilere bilgi vermekle
        yükümlü olduğu ölçüde bildirimde bulunabilir.
      </p>

      <h2>13. Kişisel Veriler</h2>
      <p>
        Kişisel verilerin işlenmesi hakkında kullanıcılar ayrıca{' '}
        <Link href="/legal/kvkk">KVKK Aydınlatma Metni</Link>&apos;nde
        bilgilendirilir. Aydınlatma metni ile açık rıza metinleri, hukuken
        gerekli olduğu durumlarda birbirinden ayrı sunulur.
      </p>

      <h2>14. Uyuşmazlık ve Uygulanacak Hükümler</h2>
      <p>
        Uyuşmazlıklarda işlemin niteliğine göre tüketici mevzuatı, ticaret
        hukuku, sözleşme hükümleri ve diğer uygulanabilir mevzuat esas alınır.
        Tüketici işlemlerinde tüketicinin kanundan doğan başvuru ve yasal
        hakları saklıdır.
      </p>

      <h2>15. İşletmeci Bilgileri</h2>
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
          <strong className="text-[#0F172A]">Not:</strong> Bu belge web
          sitesindeki genel sözleşme/satış politikası metnidir. B2C işlemlerde
          işlem bazında oluşturulması gereken Ön Bilgilendirme Formu ve Mesafeli
          Satış Sözleşmesi ayrıca uygulanmalıdır.
        </p>
      </div>
    </>
  );
}

import type { Metadata } from 'next';
import LegalFooterNote from '../_components/LegalFooterNote';

export const metadata: Metadata = {
  title: 'Satıcı Üyelik Hizmet Sözleşmesi | Gedikpaşa',
};

export default function SellerAgreementPage() {
  return (
    <>
      <h1>Satıcı Üyelik ve Hizmet Sözleşmesi</h1>

      <h2>1. Taraflar</h2>
      <p>
        İşbu Satıcı Üyelik ve Hizmet Sözleşmesi ("Sözleşme"), BABİL DERİ SAN. VE
        DIŞ TİC. LTD. ŞTİ. ("Gedikpaşa" veya "Platform") ile Platform üzerinde
        satış yapan gerçek veya tüzel kişi ("Satıcı") arasında akdedilmiştir.
      </p>

      <h2>2. Sözleşmenin Konusu</h2>
      <ul>
        <li>Satıcının Gedikpaşa platformunda ürün listelemesi,</li>
        <li>Satış yapması,</li>
        <li>Takas işlemlerine katılması,</li>
        <li>Ödeme ve komisyon süreçleri,</li>
        <li>Tarafların hak ve yükümlülüklerinin belirlenmesidir.</li>
      </ul>

      <h2>3. Satıcı Başvurusu ve Onayı</h2>
      <p>Platforma satıcı olarak başvuruda bulunan kişi veya işletmeler:</p>
      <ul>
        <li>Kimlik ve şirket bilgilerini,</li>
        <li>Vergi bilgilerini,</li>
        <li>İletişim bilgilerini,</li>
        <li>Banka hesap (IBAN) bilgilerini</li>
      </ul>
      <p>
        eksiksiz ve doğru olarak beyan etmekle yükümlüdür. Banka hesap bilgileri,
        Gedikpaşa&apos;nın anlaşmalı olduğu yetkili ödeme kuruluşu nezdinde alt
        üye iş yeri (sub-merchant) kaydı oluşturmak amacıyla
        kullanılır. Gedikpaşa herhangi bir gerekçe göstermeksizin satıcı
        başvurularını reddetme hakkını saklı tutar.
      </p>

      <h2>4. Satıcının Genel Yükümlülükleri</h2>
      <p>Satıcı:</p>
      <ul>
        <li>Listelediği ürünlerin sahibi olduğunu,</li>
        <li>Ürünlerin yasal olarak satışa uygun olduğunu,</li>
        <li>Sahte veya taklit ürün satmayacağını,</li>
        <li>Marka haklarını ihlal etmeyeceğini,</li>
        <li>Tüm ürün açıklamalarını doğru şekilde gireceğini kabul ve taahhüt eder.</li>
      </ul>

      <h2>5. Ürün Listeleme Kuralları</h2>
      <ul>
        <li>Ürün görselleri gerçeği yansıtmalıdır.</li>
        <li>Ürün açıklamaları doğru olmalıdır.</li>
        <li>Ürün durumu açıkça belirtilmelidir.</li>
        <li>Varsa kusurlar eksiksiz açıklanmalıdır.</li>
        <li>Kullanılmış ürünler açık şekilde işaretlenmelidir.</li>
      </ul>

      <h2>6. Yasaklı Ürünler</h2>
      <ul>
        <li>Sahte ürünler,</li>
        <li>Taklit markalı ürünler,</li>
        <li>Çalıntı ürünler,</li>
        <li>Yasal mevzuata aykırı ürünler,</li>
        <li>Fikri mülkiyet haklarını ihlal eden ürünler.</li>
      </ul>
      <p>
        İhlal halinde Platform; ilanı kaldırabilir, satıcı hesabını askıya
        alabilir, ödemeleri bloke edebilir veya hesabı kapatabilir.
      </p>

      <h2>7. Sipariş ve Kargo Süreci</h2>
      <ul>
        <li>Siparişleri zamanında hazırlamak,</li>
        <li>Ürünleri güvenli şekilde paketlemek,</li>
        <li>Kargo takip bilgisini sisteme girmek,</li>
        <li>Teslimat süreçlerini takip etmek</li>
      </ul>
      <p>
        ile satıcı yükümlüdür. Kargo hizmeti satıcı tarafından sağlanır; Gedikpaşa
        kargo hizmetinin doğrudan tarafı değildir.
      </p>

      <h2>8. Teslimat Süreleri</h2>
      <p>
        Satıcı siparişleri mümkün olan en kısa sürede kargoya teslim etmeyi kabul
        eder. Gecikmelerin sürekli hale gelmesi halinde Platform; görünürlüğü
        azaltabilir, ilanları pasifleştirebilir veya satıcı hesabını askıya
        alabilir.
      </p>

      <h2>9. B2B, B2C ve C2C Satışlar</h2>
      <p>
        İşletmeler arasında gerçekleştirilen satışlar ticari satış niteliğindedir
        ve 14 günlük cayma hakkı uygulanmaz. Tüketicilere yapılan satışlarda
        yürürlükteki tüketici mevzuatı uygulanır. Bireysel kullanıcılar arasında
        yapılan satışlarda Platform yalnızca aracılık hizmeti sunmaktadır;
        satıcı, ürünün gerçek durumunu açıklamak ve kusurları belirtmek
        zorundadır.
      </p>

      <h2>10. Komisyon ve Hizmet Bedelleri</h2>
      <p>
        Platform tüm satışlarda <strong>%10 oranında satış komisyonu</strong>{' '}
        uygular. Buna ek olarak hizmet bedeli, listeleme ücreti veya reklam
        bedeli uygulanabilir. Güncel oranlar satıcı panelinde veya Platform
        duyurularında yayınlanır.
      </p>

      <h2>11. Ödeme Süreci</h2>
      <p>
        Satıcının hak ettiği tutarlar; iade, iptal, sahtecilik incelemesi veya
        chargeback riski gibi durumlar dikkate alınarak işlem tarihinden itibaren
        <strong> 30 gün (T+30)</strong> sonunda yetkili ödeme kuruluşu
        aracılığıyla satıcının
        IBAN&apos;ına aktarılır. Platform gerekli gördüğü durumlarda ödemeleri
        geçici olarak bekletebilir.
      </p>

      <h2>12. Satıcı Performansı</h2>
      <p>Platform aşağıdaki kriterleri takip edebilir:</p>
      <ul>
        <li>Sipariş karşılama oranı,</li>
        <li>İptal oranı,</li>
        <li>Kargo performansı,</li>
        <li>İade oranı,</li>
        <li>Müşteri memnuniyeti,</li>
        <li>Şikayet oranı.</li>
      </ul>
      <p>Performans kriterlerine uymayan satıcıların görünürlüğü azaltılabilir.</p>

      <h2>13. Platformun Yetkileri ve Fesih</h2>
      <p>
        Gedikpaşa; ilan kaldırma, ürün inceleme, belge talep etme, hesap askıya
        alma ve ödeme bekletme haklarını saklı tutar. Taraflardan her biri
        sözleşmeyi feshedebilir; Platform, mevzuata aykırılık, dolandırıcılık
        şüphesi, sahte ürün satışı veya kullanıcı güvenliğini tehdit eden
        faaliyetler halinde sözleşmeyi tek taraflı sona erdirebilir.
      </p>

      <h2>14. Uyuşmazlıkların Çözümü</h2>
      <p>
        İşbu sözleşmeden doğabilecek uyuşmazlıklarda Türkiye Cumhuriyeti Kanunları
        uygulanır; İstanbul (Çağlayan) Mahkemeleri ve İcra Daireleri yetkilidir.
      </p>

      <LegalFooterNote />
    </>
  );
}

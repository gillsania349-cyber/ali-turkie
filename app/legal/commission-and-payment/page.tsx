import type { Metadata } from 'next';
import LegalFooterNote from '../_components/LegalFooterNote';

export const metadata: Metadata = {
  title: 'Komisyon ve Ödeme Politikası | Gedikpaşa',
};

export default function CommissionAndPaymentPage() {
  return (
    <>
      <h1>Komisyon ve Ödeme Politikası</h1>

      <h2>1. Amaç</h2>
      <p>
        Bu politika, Gedikpaşa platformu üzerinden gerçekleştirilen satışlar,
        takas işlemleri ve diğer ticari faaliyetlerde uygulanacak komisyon,
        hizmet bedeli ve ödeme süreçlerini düzenlemektedir. Gedikpaşa, satıcılar
        ile alıcıları buluşturan elektronik pazar yeri hizmeti sunmaktadır.
      </p>

      <h2>2. Komisyon Sistemi</h2>
      <p>
        Platform üzerinden gerçekleştirilen tüm satışlarda Gedikpaşa tarafından
        <strong> %10 oranında satış komisyonu</strong> uygulanır. Bu oran B2B,
        B2C ve C2C satışlar ile takas işlemlerinde fark farkı (price differential)
        tahsilatları için geçerlidir. Güncel oranlar satıcı panelinde, satıcı
        sözleşmesinde veya platform duyurularında ayrıca bildirilir.
      </p>

      <h2>3. KDV Uygulaması</h2>
      <ul>
        <li>
          <strong>B2C satışlarda:</strong> Listelenen fiyatlar KDV dahil olarak
          gösterilir.
        </li>
        <li>
          <strong>B2B satışlarda:</strong> Satıcı, ürün başına KDV dahil veya
          KDV hariç fiyatlandırma seçeneklerinden birini tercih edebilir.
        </li>
        <li>
          <strong>C2C satışlarda:</strong> Bireysel kullanıcılar arası işlemlerde
          KDV uygulanmaz.
        </li>
      </ul>

      <h2>4. Hizmet Bedelleri</h2>
      <p>Platform aşağıdaki hizmetler için ayrıca ücret talep edebilir:</p>
      <ul>
        <li>Ürün listeleme hizmetleri,</li>
        <li>Reklam ve vitrin hizmetleri,</li>
        <li>Öne çıkarma hizmetleri,</li>
        <li>Mağaza abonelikleri,</li>
        <li>Entegrasyon hizmetleri,</li>
        <li>Ek operasyonel hizmetler.</li>
      </ul>
      <p>Bu ücretler ilgili hizmet satın alınmadan önce kullanıcıya bildirilir.</p>

      <h2>5. Ödeme Kuruluşları</h2>
      <p>Platform üzerindeki ödemeler aşağıdaki yöntemlerle tahsil edilir:</p>
      <ul>
        <li>Banka kartı,</li>
        <li>Kredi kartı,</li>
        <li>
          Yetkili ödeme kuruluşunun altyapısı üzerinden sunulan sanal POS
          sistemleri ve diğer ödeme seçenekleri,
        </li>
        <li>Platform tarafından sunulan diğer yöntemler.</li>
      </ul>
      <p>
        Kart bilgileri tamamen yetkili ödeme kuruluşu tarafından işlenir ve
        Gedikpaşa sunucularına kaydedilmez.
      </p>

      <h2>6. Satıcı Ödemeleri</h2>
      <p>
        Satıcıların hak ettiği satış tutarları aşağıdaki kriterler dikkate
        alınarak hesaplanır:
      </p>
      <ul>
        <li>Sipariş durumu,</li>
        <li>Teslimat onayı,</li>
        <li>İade süresi,</li>
        <li>Ödeme kuruluşlarının kuralları,</li>
        <li>Risk ve güvenlik incelemeleri.</li>
      </ul>
      <p>
        Satıcı ödemeleri, işlem tarihinden itibaren standart olarak{' '}
        <strong>30 gün (T+30)</strong> sonra serbest bırakılır. Bu süre,
        14 günlük cayma süresi ve potansiyel chargeback riskleri göz önünde
        bulundurularak belirlenmiştir. Ödeme periyotları platform tarafından
        gerektiğinde güncellenebilir.
      </p>

      <h2>7. Ödemelerin Bekletilmesi</h2>
      <p>Aşağıdaki durumlarda satıcı ödemeleri geçici olarak bekletilebilir:</p>
      <ul>
        <li>Sahtecilik şüphesi,</li>
        <li>Chargeback riski,</li>
        <li>İade incelemesi,</li>
        <li>Ürün orijinalliğine ilişkin şikayetler,</li>
        <li>Hukuki inceleme süreçleri,</li>
        <li>Kullanıcı güvenliğini etkileyen durumlar.</li>
      </ul>
      <p>İnceleme tamamlandığında ödeme serbest bırakılır veya ilgili karar uygulanır.</p>

      <h2>8. İade ve İptal Durumları</h2>
      <p>
        Siparişin iptal edilmesi, iade edilmesi veya teslim edilememesi
        durumlarında ilgili satış tutarı satıcı hesabından mahsup edilebilir.
        Platform, ödeme kuruluşları tarafından uygulanan kesintileri ve işlem
        maliyetlerini satıcıya yansıtabilir.
      </p>

      <h2>9. Chargeback (Ters İbraz) Süreci</h2>
      <p>
        Kart sahibi tarafından bankaya yapılan itirazlar sonucunda oluşabilecek
        chargeback süreçlerinde satıcı:
      </p>
      <ul>
        <li>Satışa ilişkin belgeleri,</li>
        <li>Kargo teslim kayıtlarını,</li>
        <li>Gerekli diğer evrakları</li>
      </ul>
      <p>
        platforma sağlamakla yükümlüdür. Satıcının kusurundan kaynaklanan
        chargeback işlemlerinde doğacak maliyetlerden satıcı sorumludur.
      </p>

      <h2>10. Takas İşlemlerinde Ödeme</h2>
      <p>
        Takas işlemlerinde taraflar arasında oluşan fiyat farkları platform
        üzerinden yetkili ödeme kuruluşunun altyapısı aracılığıyla tahsil
        edilebilir. Platform, takas işlemine
        ilişkin hizmet bedeli veya komisyon uygulayabilir.
      </p>

      <h2>11. Vergisel Yükümlülükler</h2>
      <p>
        Satıcılar kendi faaliyetlerinden doğan vergi, muhasebe ve faturalandırma
        yükümlülüklerinden kendileri sorumludur. Platformun komisyon ve hizmet
        bedellerine ilişkin yasal belgeler ilgili mevzuata uygun şekilde
        düzenlenir.
      </p>

      <h2>12. Platformun Değişiklik Hakkı</h2>
      <p>
        Gedikpaşa komisyon oranlarını, ödeme periyotlarını, hizmet bedellerini ve
        kampanya şartlarını önceden duyurmak kaydıyla değiştirme hakkını saklı
        tutar.
      </p>

      <LegalFooterNote />
    </>
  );
}

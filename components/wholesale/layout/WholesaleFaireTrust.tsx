import { UiText } from '@/components/i18n/UiText';

export default function WholesaleFaireTrust() {
  const items = [
    { icon: 'verified_user', en: 'Risk-free first order', tr: 'Risksiz İlk Sipariş', enDesc: 'Free return if you are not satisfied', trDesc: 'Memnun kalmazsanız ücretsiz iade' },
    { icon: 'schedule', en: 'Terms up to 90 days', tr: '90 Güne Kadar Vade', enDesc: 'Easier business payments', trDesc: 'Kurumsal ödeme kolaylığı' },
    { icon: 'inventory_2', en: 'Flexible or fixed pack', tr: 'Esnek veya Sabit Koli', enDesc: 'Choose the buying style that fits', trDesc: 'İşletmenize uygun alım şeklini seçin' },
  ];

  return (
    <div className="ws-faire-trust" style={{ marginTop: 30 }}>
      {items.map((item) => (
        <div key={item.icon} className="ws-ft-item">
          <span className="material-symbols-outlined">{item.icon}</span>
          <div>
            <b><UiText en={item.en} tr={item.tr} /></b>
            <span><UiText en={item.enDesc} tr={item.trDesc} /></span>
          </div>
        </div>
      ))}
    </div>
  );
}

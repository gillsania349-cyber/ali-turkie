import { UiText } from '@/components/i18n/UiText';

export default function WholesaleTrustBand() {
  const cells = [
    {
      icon: 'verified_user',
      en: 'Verified supplier',
      tr: 'Doğrulanmış Tedarikçi',
      enDesc: 'Every seller passes identity and tax checks',
      trDesc: 'Her satıcı kimlik ve vergi doğrulamasından geçer',
    },
    {
      icon: 'payments',
      en: 'Secure payment and terms',
      tr: 'Güvenli Ödeme & Vade',
      enDesc: 'Business payment plans up to 90 days',
      trDesc: '90 güne kadar kurumsal ödeme planları',
    },
    {
      icon: 'local_shipping',
      en: 'Logistics guarantee',
      tr: 'Lojistik Garantisi',
      enDesc: 'Warehouse delivery and delay cover',
      trDesc: 'Ambar teslim ve gecikme sigortası',
    },
    {
      icon: 'support_agent',
      en: 'Business support line',
      tr: 'Kurumsal Destek Hattı',
      enDesc: '24/7 B2B advisor support',
      trDesc: '7/24 Türkçe B2B danışman desteği',
    },
  ];

  return (
    <div className="ws-trust-band mb-9">
      {cells.map((cell) => (
        <div key={cell.icon} className="ws-tr-item">
          <span className="material-symbols-outlined">{cell.icon}</span>
          <div>
            <b><UiText en={cell.en} tr={cell.tr} /></b>
            <span><UiText en={cell.enDesc} tr={cell.trDesc} /></span>
          </div>
        </div>
      ))}
    </div>
  );
}

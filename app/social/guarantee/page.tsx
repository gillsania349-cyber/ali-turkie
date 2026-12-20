'use client';

import Link from 'next/link';
import { ArrowLeftRight, Ban, GraduationCap, KeyRound, MessageSquareWarning, PackageCheck, ShieldCheck, Undo2 } from 'lucide-react';
import { useT } from '@/lib/social2/hooks';

export default function GuaranteePage() {
  const { t } = useT();
  const blocks: [React.ReactNode, string, string, string, string][] = [
    [<ShieldCheck key="1" size={22} />, 'Your payment is held', 'Ödemen güvende bekler', 'When you buy, Gedikpascha holds the money. The seller is paid only after you confirm the item arrived as described, or 2 days after delivery.', 'Satın aldığında para Gedikpascha’da bekler. Satıcıya ancak ürünün anlatıldığı gibi geldiğini onayladığında ya da teslimden 2 gün sonra ödenir.'],
    [<Undo2 key="2" size={22} />, '14-day returns', '14 gün iade', 'If something’s wrong, report it from My orders within 14 days. Even after confirming, you can open a return request.', 'Bir sorun varsa 14 gün içinde Siparişlerim’den bildir. Onayladıktan sonra da iade talebi açabilirsin.'],
    [<KeyRound key="3" size={22} />, 'Hand delivery with a code', 'Kodla elden teslim', 'In the same city you can meet in a busy public place. You pay online; at the meet-up you check the item and tell the seller your 4-digit code. No cash. If you don’t take it, or the other side doesn’t come, you get a full refund. Without a code within 3 days the order is cancelled and refunded.', 'Aynı şehirdeysen kalabalık bir yerde buluşabilirsin. Online ödersin; buluşmada ürünü kontrol edip 4 haneli kodu satıcıya söylersin. Nakit yok. Almazsan ya da karşı taraf gelmezse tamamı iade edilir. 3 gün içinde kod girilmezse sipariş iptal ve iade olur.'],
    [<ArrowLeftRight key="4" size={22} />, 'Swaps', 'Takas', 'Both sides get a cargo code and ship. The swap completes only when both confirm they received the item.', 'İki taraf da kargo kodu alıp gönderir. Takas, iki taraf da teslim aldığını onaylayınca tamamlanır.'],
    [<Ban key="5" size={22} />, 'Never pay outside the site', 'Site dışında ödeme yapma', 'Buyer protection only covers payments made on Gedikpascha. We hide phone numbers and IBANs in shopping chats and warn you about off-site payment requests — please report them.', 'Alıcı koruması yalnızca Gedikpascha’da yapılan ödemeleri kapsar. Alışveriş sohbetlerinde telefon ve IBAN’ı gizler, site dışı ödeme isteklerinde uyarırız; lütfen şikâyet et.'],
    [<PackageCheck key="6" size={22} />, 'Sellers ship within 2 working days', 'Satıcı 2 iş günü içinde kargolar', 'If an order isn’t shipped in time, you can cancel it for a full refund.', 'Sipariş zamanında kargolanmazsa iptal edip tam iade alabilirsin.'],
    [<GraduationCap key="7" size={22} />, 'Lessons', 'Dersler', 'Gedikpascha helps you find a teacher but doesn’t take part in lesson payments. The ₺50 pack only buys messaging credits, which come back if a teacher doesn’t reply within 48 hours.', 'Gedikpascha hoca bulmana yardım eder, ders ödemesine karışmaz. ₺50’lik paket yalnızca mesaj hakkıdır; hoca 48 saatte yanıt vermezse hak geri gelir.'],
  ];
  return (
    <div className="g-page-narrow" style={{ maxWidth: 820 }}>
      <div className="g-guarantee-hero">
        <ShieldCheck size={36} />
        <h1>{t('Gedikpascha Guarantee', 'Gedikpascha Güvencesi')}</h1>
        <p>{t('Buy, sell and swap with peace of mind.', 'Gönül rahatlığıyla al, sat, takasla.')}</p>
      </div>
      <div className="g-guarantee">
        {blocks.map(([icon, en, tr, den, dtr]) => (
          <section key={en} className="g-card g-card-pad">
            <span className="g-task-ico">{icon}</span>
            <div>
              <h2>{t(en, tr)}</h2>
              <p>{t(den, dtr)}</p>
            </div>
          </section>
        ))}
      </div>
      <p className="g-note" style={{ marginTop: 18 }}>
        <MessageSquareWarning size={16} />
        <span>
          {t('Something wrong?', 'Bir sorun mu var?')}{' '}
          <Link className="g-link" href="/social/help">
            {t('Help centre', 'Yardım merkezi')}
          </Link>
        </span>
      </p>
    </div>
  );
}

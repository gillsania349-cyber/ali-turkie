'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ChevronDown, Headphones, Search } from 'lucide-react';
import { sapi } from '@/lib/social2/api';
import { useT } from '@/lib/social2/hooks';
import { useSocial } from '@/components/social2/SocialContext';

type QA = [string, string, string, string];

export default function HelpPage() {
  const { t } = useT();
  const router = useRouter();
  const { requireAuth } = useSocial();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const groups: [string, string, QA[]][] = [
    [
      'Buying',
      'Alışveriş',
      [
        ['When does the seller get paid?', 'Satıcı ne zaman ödeme alır?', 'After you confirm the item, or automatically 2 days after delivery.', 'Ürünü onayladığında ya da teslimden 2 gün sonra kendiliğinden.'],
        ['How does the bundle discount work?', 'Paket indirimi nasıl çalışır?', 'Buy 2 items from the same seller for 10% off, 3 or more for 15% off. It’s applied in the cart.', 'Aynı satıcıdan 2 ürüne %10, 3 ve üzerine %15 indirim. Sepette kendiliğinden uygulanır.'],
        ['Can I cancel?', 'İptal edebilir miyim?', 'Yes, before the seller ships. For hand delivery, you can cancel until the meet-up day.', 'Evet, satıcı kargolamadan önce. Elden teslimde buluşma gününe kadar iptal edebilirsin.'],
      ],
    ],
    [
      'Selling',
      'Satış',
      [
        ['How much is the commission?', 'Komisyon ne kadar?', '10% of the item price. The listing form shows what you receive.', 'Ürün fiyatının %10’u. İlan formunda eline geçecek tutar görünür.'],
        ['When do I have to ship?', 'Ne zaman kargolamalıyım?', 'Within 2 working days of the sale (weekends don’t count).', 'Satıştan sonra 2 iş günü içinde (hafta sonu sayılmaz).'],
        ['Can I sell without showing my name?', 'Adımı göstermeden satabilir miyim?', 'Yes. Turn off “Show my name on this listing”, or choose who can see your sales in Settings › Privacy. Buyers then see “Seller ★ rating” only.', 'Evet. “Bu ilanda adımı göster”i kapat ya da Ayarlar › Gizlilik’ten satışlarını kimin göreceğini seç. Alıcılar yalnızca “Satıcı ★ puan” görür.'],
        ['I don’t want messages about my listings', 'İlanlarım hakkında mesaj almak istemiyorum', 'Turn on “Don’t take messages about my listings” in Settings › Privacy. Buyers ask public questions instead.', 'Ayarlar › Gizlilik’te “İlanlarım hakkında mesaj alma”yı aç. Alıcılar bunun yerine herkese açık soru sorar.'],
      ],
    ],
    [
      'Hand delivery',
      'Elden teslim',
      [
        ['How does it work?', 'Nasıl işler?', 'Pay online, meet in a busy public place, check the item, then tell the seller your 4-digit code. The seller enters it and gets paid.', 'Online öde, kalabalık bir yerde buluş, ürünü kontrol et, sonra 4 haneli kodu satıcıya söyle. Satıcı kodu girer ve ödeme ona geçer.'],
        ['What if someone doesn’t come?', 'Biri gelmezse ne olur?', 'After the meet-up time the seller can tap “Buyer didn’t show up” and the buyer can tap “Seller didn’t show up”. Either way the buyer is refunded in full.', 'Buluşma saati geçince satıcı “Alıcı gelmedi”, alıcı “Satıcı gelmedi” diyebilir. Her iki durumda alıcıya tamamı iade edilir.'],
        ['Is there a time limit?', 'Süre sınırı var mı?', 'If no code is entered within 3 days of payment, the order is cancelled and refunded, and the listing goes back on sale.', 'Ödemeden sonra 3 gün içinde kod girilmezse sipariş iptal ve iade olur, ilan yeniden satışa çıkar.'],
      ],
    ],
    [
      'Learn',
      'Öğren',
      [
        ['Is it free?', 'Ücretsiz mi?', 'Messaging your first 10 different teachers is free. After that, ₺50 buys 10 more. Credits never expire.', 'İlk 10 farklı hocaya yazmak ücretsiz. Sonra ₺50 ile 10 hoca daha. Haklar süresiz.'],
        ['How do I pay for lessons?', 'Ders ücretini nasıl öderim?', 'You agree it with the teacher directly. Gedikpascha doesn’t take part in lesson payments.', 'Hocayla doğrudan konuşursun. Gedikpascha ders ödemesine karışmaz.'],
      ],
    ],
  ];
  const term = q.trim().toLocaleLowerCase('tr-TR');
  return (
    <div className="g-page-narrow" style={{ maxWidth: 820 }}>
      <div className="g-ph">
        <h1>{t('Help centre', 'Yardım merkezi')}</h1>
      </div>
      <div className="g-input-wrap" style={{ marginBottom: 20 }}>
        <Search size={18} />
        <input className="g-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search help', 'Yardımda ara')} />
      </div>
      {groups.map(([gen, gtr, list]) => {
        const shown = list.filter(([a, b, c, d]) => !term || [a, b, c, d].join(' ').toLocaleLowerCase('tr-TR').includes(term));
        if (!shown.length) return null;
        return (
          <section key={gen} style={{ marginBottom: 22 }}>
            <h2 className="g-section-title" style={{ marginBottom: 10 }}>{t(gen, gtr)}</h2>
            <div className="g-card">
              {shown.map(([qen, qtr, aen, atr]) => (
                <div key={qen} className="g-faq">
                  <button onClick={() => setOpen(open === qen ? null : qen)} aria-expanded={open === qen}>
                    {t(qen, qtr)}
                    <ChevronDown size={16} style={{ transform: open === qen ? 'rotate(180deg)' : 'none' }} />
                  </button>
                  {open === qen && <p>{t(aen, atr)}</p>}
                </div>
              ))}
            </div>
          </section>
        );
      })}
      <section className="g-card g-card-pad g-between">
        <span>
          <b style={{ display: 'block' }}>{t('Still need help?', 'Hâlâ yardım lazım mı?')}</b>
          <span className="g-muted g-small">{t('Our support team usually replies within a few hours.', 'Destek ekibimiz genelde birkaç saat içinde yanıtlar.')}</span>
        </span>
        <button
          className="g-btn g-btn-ink"
          onClick={async () => {
            if (!requireAuth()) return;
            const r = await sapi.openSupport();
            router.push(`/social/messages?t=${r.id}`);
          }}
        >
          <Headphones size={16} /> {t('Message support', 'Destek’e yaz')}
        </button>
      </section>
      <p className="g-help" style={{ marginTop: 14 }}>
        <Link className="g-link" href="/social/guarantee">
          {t('Gedikpascha Guarantee', 'Gedikpascha Güvencesi')}
        </Link>
      </p>
    </div>
  );
}

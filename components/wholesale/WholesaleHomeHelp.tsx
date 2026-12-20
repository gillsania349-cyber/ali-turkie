'use client';

import ThemedSelect from '@/components/ui/ThemedSelect';
import { useState } from 'react';
import { useUi } from '@/components/i18n/UiText';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const FAQS = [
  {
    qEn: 'What is the minimum order?',
    qTr: 'Minimum sipariş nedir?',
    aEn: 'Each product shows its own MOQ. Flexible items are ordered by the piece. Fixed packs are sold as a full carton.',
    aTr: 'Her ürün kendi minimum sipariş miktarını gösterir. Esnek ürünler adetle, sabit koliler tam koli olarak alınır.',
  },
  {
    qEn: 'What is the difference between Flexible and Fixed pack?',
    qTr: 'Esnek ve sabit koli arasındaki fark nedir?',
    aEn: 'Flexible lets you choose quantities above the MOQ. A fixed pack is one sealed carton with a set quantity and pack price.',
    aTr: 'Esnek seçenekte minimum adedin üzerinde miktar seçersiniz. Sabit koli, belirli adet ve koli fiyatı olan kapalı bir kolidir.',
  },
  {
    qEn: 'How do I ask a supplier for a quote?',
    qTr: 'Tedarikçiden nasıl teklif isterim?',
    aEn: 'Open RFQ from the header, describe the product and quantity, and the supplier replies with a wholesale offer.',
    aTr: 'Üst menüden RFQ’yu açın, ürün ve adedi yazın. Tedarikçi toptan teklif ile dönüş yapar.',
  },
  {
    qEn: 'How does delivery work?',
    qTr: 'Teslimat nasıl işler?',
    aEn: 'Orders are prepared by the supplier and shipped to your warehouse or store. Delivery terms are on the Delivery page.',
    aTr: 'Siparişi tedarikçi hazırlar ve deponuza veya mağazanıza gönderir. Koşullar Teslimat sayfasındadır.',
  },
  {
    qEn: 'What if an order arrives damaged or I need to cancel?',
    qTr: 'Sipariş hasarlı gelirse veya iptal etmek istersem?',
    aEn: 'Use Contact us below, or read Cancellation & Refund. Include the order number so support can trace the shipment.',
    aTr: 'Aşağıdaki İletişim formunu kullanın veya İptal ve İade sayfasına bakın. Sipariş numarasını yazın ki gönderi bulunabilsin.',
  },
  {
    qEn: 'I need guidance on packs, payment, or my account.',
    qTr: 'Koli, ödeme veya hesabım için yönlendirme istiyorum.',
    aEn: 'Choose Guidance in the form and describe what you are trying to do. A Gedikpaşa advisor replies to the email you enter.',
    aTr: 'Formda Rehberlik konusunu seçin ve ne yapmak istediğinizi yazın. Gedikpaşa danışmanı yazdığınız e-postaya yanıt verir.',
  },
];

export default function WholesaleHomeHelp() {
  const ui = useUi();
  const [open, setOpen] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('guidance');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setStatus('sending');
    setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/support/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, topic, message }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || 'Could not send');
      }
      setStatus('sent');
      setMessage('');
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : ui('Could not send your question.', 'Sorunuz gönderilemedi.'));
    }
  }

  return (
    <section id="ws-help" className="ws-help">
      <div className="wholesale-sec-hdr">
        <h2>{ui('Help & questions', 'Yardım ve sorular')}</h2>
      </div>
      <div className="ws-help-grid">
        <div>
          <h3 className="ws-help-kicker">{ui('Frequently asked questions', 'Sık sorulan sorular')}</h3>
          <div className="ws-faq">
            {FAQS.map((item, index) => {
              const isOpen = open === index;
              return (
                <div key={item.qEn} className={`ws-faq-item${isOpen ? ' is-open' : ''}`}>
                  <button type="button" onClick={() => setOpen(isOpen ? -1 : index)} aria-expanded={isOpen}>
                    <span>{ui(item.qEn, item.qTr)}</span>
                    <span aria-hidden>{isOpen ? '–' : '+'}</span>
                  </button>
                  {isOpen ? <p>{ui(item.aEn, item.aTr)}</p> : null}
                </div>
              );
            })}
          </div>
        </div>
        <div className="ws-ask">
          <div className="ws-ask-head">
            <h3>{ui('Contact us', 'Bize ulaşın')}</h3>
            <p>
              {ui(
                'Write if an order needs help, or if you want guidance on a pack or your account.',
                'Siparişiniz için yardım ya da koli ve hesap konusunda yönlendirme isteyin.',
              )}
            </p>
          </div>
          <div className="ws-ask-channels">
            <a href="tel:+902124589775">
              <span>{ui('Phone', 'Telefon')}</span>
              <b>0212 458 97 75</b>
            </a>
            <a href="mailto:info@ersinshoes.com">
              <span>{ui('Email', 'E-posta')}</span>
              <b>info@ersinshoes.com</b>
            </a>
            <div>
              <span>{ui('Office', 'Ofis')}</span>
              <b>Emin Sinan Mah. Emin Sinan Hamamı Sk. No:15C, Fatih / İstanbul</b>
            </div>
          </div>
          {status === 'sent' ? (
            <p className="ws-ask-ok">
              {ui('Your question was sent. We will reply to your email.', 'Sorunuz iletildi. E-postanıza yanıt vereceğiz.')}
            </p>
          ) : (
            <form onSubmit={submit} className="ws-ask-form">
              <div className="ws-ask-pair">
                <label>
                  {ui('Name', 'Ad')}
                  <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} placeholder={ui('Your name', 'Adınız')} />
                </label>
                <label>
                  {ui('Email', 'E-posta')}
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={180} placeholder="name@company.com" />
                </label>
              </div>
              <label>
                {ui('Topic', 'Konu')}
                <ThemedSelect
                  ariaLabel={ui('Topic', 'Konu')}
                  value={topic}
                  onChange={setTopic}
                  options={[
                    { value: 'guidance', label: ui('I need guidance', 'Yönlendirme istiyorum') },
                    { value: 'issue', label: ui('An issue with an order or product', 'Sipariş veya üründe sorun') },
                    { value: 'order', label: ui('Order or delivery', 'Sipariş veya teslimat') },
                    { value: 'account', label: ui('Account', 'Hesap') },
                    { value: 'other', label: ui('Something else', 'Başka bir konu') },
                  ]}
                />
              </label>
              <label>
                {ui('Your question', 'Sorunuz')}
                <textarea value={message} onChange={(e) => setMessage(e.target.value)} required minLength={10} maxLength={2000} rows={4} placeholder={ui('Describe what you need', 'Ne gerektiğini yazın')} />
              </label>
              {status === 'error' ? <p className="ws-ask-err">{error}</p> : null}
              <button type="submit" disabled={status === 'sending'}>
                {status === 'sending' ? ui('Sending…', 'Gönderiliyor…') : ui('Send question', 'Soruyu gönder')}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

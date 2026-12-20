'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WsIcon from '@/components/wholesale/WsIcon';
import ThemedSelect from '@/components/ui/ThemedSelect';
import { useUi } from '@/components/i18n/UiText';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const PHONE_DISPLAY = '0212 458 97 75';
const PHONE_LINK = 'tel:+902124589775';
const EMAIL = 'info@ersinshoes.com';
const ADDRESS = 'Emin Sinan Mah. Emin Sinan Hamamı Sk. No:15C, Fatih / İstanbul 34093';
const MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS)}`;

export default function HelpPage() {
  const ui = useUi();
  const [query, setQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [form, setForm] = useState({ name: '', email: '', topic: 'guidance', orderNumber: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');

  const faqs = [
    {
      q: ui('What is the minimum order (MOQ)?', 'Minimum sipariş (MOQ) nedir?'),
      a: ui(
        'Each product shows its own MOQ. Flexible items are ordered by the piece above that minimum; fixed packs are sold as whole cartons.',
        'Her ürün kendi MOQ’sunu gösterir. Esnek ürünler bu minimumun üzerinde adet bazında, sabit koliler tam koli olarak satılır.',
      ),
    },
    {
      q: ui('What is the difference between Flexible and Fixed pack?', 'Esnek ve sabit koli arasındaki fark nedir?'),
      a: ui(
        'Flexible lets you mix sizes and quantities freely once you reach the MOQ. A fixed pack is a sealed carton with a set size breakdown and tiered pack prices.',
        'Esnek seçimde MOQ’ya ulaştıktan sonra beden ve adetleri serbestçe karıştırırsınız. Sabit koli, beden dağılımı belli ve kademeli fiyatlı kapalı bir kolidir.',
      ),
    },
    {
      q: ui('How do I track my order?', 'Siparişimi nasıl takip ederim?'),
      a: ui(
        'Use Track order with the order number from your confirmation email and the email you used at checkout. Signed-in buyers can also open My orders.',
        'Onay e-postanızdaki sipariş numarası ve ödemedeki e-postanızla Sipariş takibi sayfasını kullanın. Giriş yapmış alıcılar Siparişlerim sayfasını da açabilir.',
      ),
    },
    {
      q: ui('How do I ask for a custom quantity or price?', 'Özel miktar veya fiyat nasıl isterim?'),
      a: ui(
        'Open Request a quote (RFQ), describe the product, quantity and terms, and matching suppliers reply with an offer.',
        'Teklif iste (RFQ) sayfasını açın, ürünü, miktarı ve koşulları yazın; uygun tedarikçiler teklif verir.',
      ),
    },
    {
      q: ui('My order arrived damaged or I need to cancel — what now?', 'Siparişim hasarlı geldi veya iptal etmem gerekiyor — ne yapmalıyım?'),
      a: ui(
        'Send us a message below with your order number, or read our Cancellation & Refund policy for the timelines.',
        'Aşağıdan sipariş numaranızla bize yazın ya da süreler için İptal ve İade politikamızı okuyun.',
      ),
    },
    {
      q: ui('How do I start selling?', 'Nasıl satış yapmaya başlarım?'),
      a: ui(
        'Apply from Sell on Gedikpaşa. It is free, takes about 5 minutes, and our team verifies your business before your store goes live.',
        'Gedikpaşa’da sat sayfasından başvurun. Ücretsizdir, yaklaşık 5 dakika sürer ve mağazanız yayına girmeden önce ekibimiz işletmenizi doğrular.',
      ),
    },
  ];

  const visibleFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return faqs.map((f, i) => ({ ...f, i }));
    return faqs.map((f, i) => ({ ...f, i })).filter((f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, ui]);

  const set = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (status === 'error') setStatus('idle');
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (form.name.trim().length < 2) return fail(ui('Enter your name.', 'Adınızı girin.'));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return fail(ui('Enter a valid email address.', 'Geçerli bir e-posta girin.'));
    if (form.message.trim().length < 10) {
      return fail(ui('Write at least 10 characters so we can help.', 'Yardımcı olabilmemiz için en az 10 karakter yazın.'));
    }
    setStatus('sending');
    try {
      const message = form.orderNumber.trim()
        ? `[Order ${form.orderNumber.trim().toUpperCase()}]\n${form.message.trim()}`
        : form.message.trim();
      const res = await fetch(`${API_BASE_URL}/support/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name.trim(), email: form.email.trim(), topic: form.topic, message }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'send-failed');
      }
      setStatus('sent');
      setForm((prev) => ({ ...prev, orderNumber: '', message: '' }));
    } catch (err) {
      fail(err instanceof Error && err.message !== 'send-failed' ? err.message : ui('Could not send your message. Please email us directly.', 'Mesajınız gönderilemedi. Lütfen doğrudan e-posta gönderin.'));
    }
  };

  function fail(message: string) {
    setError(message);
    setStatus('error');
  }

  const quickLinks = [
    { href: '/wholesale/track-order', icon: 'local_shipping', en: 'Track an order', tr: 'Sipariş takibi' },
    { href: '/wholesale/rfq', icon: 'description', en: 'Request a quote', tr: 'Teklif iste' },
    { href: '/legal/delivery', icon: 'inventory_2', en: 'Delivery & shipping', tr: 'Teslimat ve kargo' },
    { href: '/legal/cancellation-and-refund', icon: 'payments', en: 'Cancellation & refund', tr: 'İptal ve iade' },
  ];

  return (
    <>
      <Navbar />

      <section className="ws-info-hero ws-info-hero--compact">
        <div className="wholesale-shell ws-info-hero-inner">
          <nav className="ws-info-crumbs" aria-label="Breadcrumb">
            <Link href="/wholesale">{ui('Home', 'Anasayfa')}</Link>
            <span>/</span>
            <span>{ui('Help & Support', 'Yardım ve destek')}</span>
          </nav>
          <span className="ws-info-tag">
            <WsIcon name="headset_mic" />
            {ui('We’re here to help', 'Yardım için buradayız')}
          </span>
          <h1>{ui('Help & Support', 'Yardım ve destek')}</h1>
          <p>
            {ui(
              'Find quick answers, reach our team by phone or email, or send us a message — we reply to the email you enter.',
              'Hızlı yanıtlar bulun, ekibimize telefon veya e-postayla ulaşın ya da bize mesaj gönderin — girdiğiniz e-postaya yanıt veriyoruz.',
            )}
          </p>
        </div>
      </section>

      <main className="wholesale-shell ws-info-main">
        <div className="ws-info-grid ws-info-grid--3 ws-help-contacts">
          <a href={PHONE_LINK} className="ws-info-card ws-info-card--link">
            <span className="ws-info-ico">
              <WsIcon name="headset_mic" />
            </span>
            <h3>{ui('Call us', 'Bizi arayın')}</h3>
            <p className="ws-help-big">{PHONE_DISPLAY}</p>
            <p>{ui('Weekdays, business hours', 'Hafta içi, mesai saatlerinde')}</p>
          </a>
          <a href={`mailto:${EMAIL}`} className="ws-info-card ws-info-card--link">
            <span className="ws-info-ico">
              <WsIcon name="description" />
            </span>
            <h3>{ui('Email us', 'E-posta gönderin')}</h3>
            <p className="ws-help-big">{EMAIL}</p>
            <p>{ui('Include your order number if you have one', 'Varsa sipariş numaranızı ekleyin')}</p>
          </a>
          <a href={MAP_LINK} target="_blank" rel="noopener noreferrer" className="ws-info-card ws-info-card--link">
            <span className="ws-info-ico">
              <WsIcon name="storefront" />
            </span>
            <h3>{ui('Visit us', 'Bizi ziyaret edin')}</h3>
            <p className="ws-help-addr">{ADDRESS}</p>
            <span className="ws-info-go">
              {ui('Open in Maps', 'Haritada aç')} <WsIcon name="arrow" />
            </span>
          </a>
        </div>

        <div className="ws-help-quick">
          {quickLinks.map((l) => (
            <Link key={l.href} href={l.href}>
              <WsIcon name={l.icon} />
              {ui(l.en, l.tr)}
            </Link>
          ))}
        </div>

        <div className="ws-help-layout">
          <section className="ws-help-faq">
            <div className="ws-help-faq-head">
              <h2>{ui('Frequently asked questions', 'Sık sorulan sorular')}</h2>
              <label className="ws-help-search">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="6.5" />
                  <path d="m20 20-4-4" />
                </svg>
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={ui('Search questions', 'Soru ara')} />
              </label>
            </div>
            <ul>
              {visibleFaqs.map((f) => {
                const open = openFaq === f.i || Boolean(query.trim());
                return (
                  <li key={f.i} className={open ? 'open' : ''}>
                    <button type="button" onClick={() => setOpenFaq(openFaq === f.i ? null : f.i)} aria-expanded={open}>
                      <span>{f.q}</span>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </button>
                    {open ? <p>{f.a}</p> : null}
                  </li>
                );
              })}
              {visibleFaqs.length === 0 ? (
                <li className="ws-help-empty">{ui('No matching question — send us a message instead.', 'Eşleşen soru yok — bize mesaj gönderin.')}</li>
              ) : null}
            </ul>
          </section>

          <section className="ws-help-form-card" id="contact">
            <h2>{ui('Contact us', 'Bize ulaşın')}</h2>
            <p>{ui('We reply to the email you enter, usually within one business day.', 'Genellikle bir iş günü içinde girdiğiniz e-postaya yanıt veririz.')}</p>

            {status === 'sent' ? (
              <div className="ws-help-sent" role="status">
                <WsIcon name="verified" />
                <div>
                  <b>{ui('Message sent', 'Mesajınız iletildi')}</b>
                  <span>{ui('We will get back to you by email.', 'Size e-postayla dönüş yapacağız.')}</span>
                </div>
                <button type="button" onClick={() => setStatus('idle')}>
                  {ui('Send another', 'Yeni mesaj')}
                </button>
              </div>
            ) : (
              <form className="ws-help-form" onSubmit={submit} noValidate>
                <div className="ws-help-row">
                  <label>
                    <span>{ui('Your name', 'Adınız')}</span>
                    <input value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" maxLength={120} />
                  </label>
                  <label>
                    <span>{ui('Email', 'E-posta')}</span>
                    <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" maxLength={180} />
                  </label>
                </div>
                <div className="ws-help-row">
                  <label>
                    <span>{ui('Topic', 'Konu')}</span>
                    <ThemedSelect
                      ariaLabel={ui('Topic', 'Konu')}
                      value={form.topic}
                      onChange={(v) => set('topic', v)}
                      options={[
                        { value: 'guidance', label: ui('I need guidance', 'Yönlendirme istiyorum') },
                        { value: 'order', label: ui('Order or delivery', 'Sipariş veya teslimat') },
                        { value: 'issue', label: ui('A problem with a product', 'Üründe bir sorun') },
                        { value: 'account', label: ui('My account', 'Hesabım') },
                        { value: 'other', label: ui('Something else', 'Başka bir konu') },
                      ]}
                    />
                  </label>
                  <label>
                    <span>
                      {ui('Order number', 'Sipariş numarası')} <small>{ui('optional', 'isteğe bağlı')}</small>
                    </span>
                    <input value={form.orderNumber} onChange={(e) => set('orderNumber', e.target.value.toUpperCase())} placeholder="PC…" maxLength={40} />
                  </label>
                </div>
                <label>
                  <span>{ui('How can we help?', 'Nasıl yardımcı olabiliriz?')}</span>
                  <textarea
                    rows={5}
                    value={form.message}
                    onChange={(e) => set('message', e.target.value)}
                    maxLength={1900}
                    placeholder={ui('Describe your question or the problem…', 'Sorunuzu veya sorunu anlatın…')}
                  />
                </label>
                {status === 'error' && error ? (
                  <p className="ws-help-error" role="alert">
                    {error}
                  </p>
                ) : null}
                <button type="submit" className="ws-info-btn" disabled={status === 'sending'}>
                  {status === 'sending' ? <span className="ws-rfq-spinner" aria-hidden="true" /> : <WsIcon name="arrow" />}
                  {status === 'sending' ? ui('Sending...', 'Gönderiliyor...') : ui('Send message', 'Mesajı gönder')}
                </button>
              </form>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}

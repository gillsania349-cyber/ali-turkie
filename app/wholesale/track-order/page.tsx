'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WsIcon from '@/components/wholesale/WsIcon';
import { useUi } from '@/components/i18n/UiText';
import { useLocale } from '@/contexts/LocaleContext';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

type TrackedOrder = {
  orderNumber: string;
  status: string;
  createdAt: string;
  totalAmount: number;
  city: string | null;
  country: string | null;
  items: Array<{ name: string; image: string | null; quantity: number; packLabel: string | null }>;
};

const FLOW = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'] as const;

function stageIndex(status: string) {
  const s = status.toLowerCase();
  if (s === 'paid') return 1;
  if (s === 'preparing') return 2;
  if (s === 'in_transit' || s === 'in-transit') return 3;
  if (s === 'completed') return 4;
  const i = FLOW.indexOf(s as (typeof FLOW)[number]);
  return i === -1 ? 0 : i;
}

function TrackOrderContent() {
  const ui = useUi();
  const { locale } = useLocale();
  const params = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(params.get('order') || '');
  const [email, setEmail] = useState(params.get('email') || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  const lookup = async (number: string, mail: string) => {
    setError('');
    setOrder(null);
    if (!number.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.trim())) {
      setError(ui('Enter your order number and the email you used at checkout.', 'Sipariş numaranızı ve ödemede kullandığınız e-postayı girin.'));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE_URL}/wholesale/orders/track/${encodeURIComponent(number.trim())}?email=${encodeURIComponent(mail.trim())}`,
      );
      if (res.status === 404) {
        setError(
          ui(
            'We could not find an order with that number and email. Check both and try again.',
            'Bu numara ve e-postayla eşleşen bir sipariş bulunamadı. İkisini de kontrol edip tekrar deneyin.',
          ),
        );
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      setOrder((await res.json()) as TrackedOrder);
    } catch {
      setError(ui('Something went wrong. Please try again in a moment.', 'Bir sorun oluştu. Lütfen biraz sonra tekrar deneyin.'));
    } finally {
      setLoading(false);
    }
  };

  // Links from order emails can prefill both fields.
  useEffect(() => {
    const n = params.get('order');
    const e = params.get('email');
    if (n && e) lookup(n, e);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stages = [
    { key: 'pending', en: 'Order placed', tr: 'Sipariş alındı', icon: 'description' },
    { key: 'confirmed', en: 'Confirmed', tr: 'Onaylandı', icon: 'verified' },
    { key: 'processing', en: 'Being prepared', tr: 'Hazırlanıyor', icon: 'inventory_2' },
    { key: 'shipped', en: 'Shipped', tr: 'Kargoda', icon: 'local_shipping' },
    { key: 'delivered', en: 'Delivered', tr: 'Teslim edildi', icon: 'verified_user' },
  ];

  const cancelled = order ? ['cancelled', 'canceled', 'failed', 'refunded'].includes(order.status.toLowerCase()) : false;
  const current = order ? stageIndex(order.status) : 0;
  const money = (v: number) => `₺${v.toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const date = (v: string) =>
    new Date(v).toLocaleDateString(locale === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <>
      <Navbar />

      <section className="ws-info-hero ws-info-hero--compact">
        <div className="wholesale-shell ws-info-hero-inner">
          <nav className="ws-info-crumbs" aria-label="Breadcrumb">
            <Link href="/wholesale">{ui('Home', 'Anasayfa')}</Link>
            <span>/</span>
            <span>{ui('Track order', 'Sipariş takibi')}</span>
          </nav>
          <span className="ws-info-tag">
            <WsIcon name="local_shipping" />
            {ui('Order tracking', 'Sipariş takibi')}
          </span>
          <h1>{ui('Where is my order?', 'Siparişim nerede?')}</h1>
          <p>
            {ui(
              'Enter the order number from your confirmation email and the email address you used at checkout.',
              'Onay e-postanızdaki sipariş numarasını ve ödemede kullandığınız e-posta adresini girin.',
            )}
          </p>
        </div>
      </section>

      <main className="wholesale-shell ws-info-main ws-track">
        <form
          className="ws-track-form"
          onSubmit={(e) => {
            e.preventDefault();
            lookup(orderNumber, email);
          }}
          noValidate
        >
          <label>
            <span>{ui('Order number', 'Sipariş numarası')}</span>
            <input
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              placeholder="PCLX4K2A1B9F"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <label>
            <span>{ui('Email used at checkout', 'Ödemedeki e-posta')}</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" autoComplete="email" />
          </label>
          <button type="submit" className="ws-info-btn" disabled={loading}>
            {loading ? <span className="ws-rfq-spinner" aria-hidden="true" /> : <WsIcon name="local_shipping" />}
            {loading ? ui('Checking...', 'Kontrol ediliyor...') : ui('Track order', 'Siparişi takip et')}
          </button>
        </form>

        {error ? (
          <div className="ws-track-error" role="alert">
            {error}
          </div>
        ) : null}

        {order ? (
          <div className="ws-track-result">
            <header className="ws-track-head">
              <div>
                <span>{ui('Order', 'Sipariş')}</span>
                <h2>#{order.orderNumber}</h2>
                <p>
                  {ui('Placed on', 'Tarih:')} {date(order.createdAt)}
                  {order.city ? ` · ${ui('Delivery to', 'Teslimat:')} ${order.city}` : ''}
                </p>
              </div>
              <span className={`ws-track-badge${cancelled ? ' is-off' : current >= 4 ? ' is-done' : ''}`}>
                {cancelled
                  ? ui('Cancelled', 'İptal edildi')
                  : ui(stages[current].en, stages[current].tr)}
              </span>
            </header>

            {cancelled ? (
              <p className="ws-track-cancelled">
                {ui(
                  'This order was cancelled. If you were charged, the refund is returned to your card.',
                  'Bu sipariş iptal edildi. Ödeme alındıysa iade kartınıza yapılır.',
                )}
              </p>
            ) : (
              <ol className="ws-track-steps">
                {stages.map((s, i) => (
                  <li key={s.key} className={i < current ? 'done' : i === current ? 'on' : ''}>
                    <span className="ws-track-dot">
                      <WsIcon name={i < current ? 'verified' : s.icon} />
                    </span>
                    <b>{ui(s.en, s.tr)}</b>
                  </li>
                ))}
              </ol>
            )}

            {order.items.length ? (
              <ul className="ws-track-items">
                {order.items.map((item, i) => (
                  <li key={`${item.name}-${i}`}>
                    <div className="ws-track-thumb">
                      {item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.image} alt="" />
                      ) : null}
                    </div>
                    <div>
                      <b>{item.name}</b>
                      <span>
                        {item.quantity} × {item.packLabel || ui('unit', 'adet')}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}

            <footer className="ws-track-foot">
              <span>{ui('Order total', 'Sipariş toplamı')}</span>
              <b>{money(order.totalAmount)}</b>
            </footer>
          </div>
        ) : null}

        <aside className="ws-track-help">
          <WsIcon name="headset_mic" />
          <div>
            <b>{ui('Can’t find your order number?', 'Sipariş numaranızı bulamıyor musunuz?')}</b>
            <span>
              {ui('Signed-in buyers can see every order under', 'Giriş yapmış alıcılar tüm siparişlerini şurada görebilir:')}{' '}
              <Link href="/wholesale/orders">{ui('My orders', 'Siparişlerim')}</Link>.{' '}
              {ui('Or', 'Ya da')} <Link href="/wholesale/help">{ui('contact support', 'destekle iletişime geçin')}</Link>.
            </span>
          </div>
        </aside>
      </main>

      <Footer />
    </>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={null}>
      <TrackOrderContent />
    </Suspense>
  );
}

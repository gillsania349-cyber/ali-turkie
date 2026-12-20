'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Check, Headset, Lock, Mail, MessageSquare, Play, RotateCcw, ShieldCheck, Smartphone } from 'lucide-react';
import { useUi } from '@/components/i18n/UiText';
import { SiteLogo } from './SiteHeader';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

function TrustStrip() {
  const ui = useUi();
  const items = [
    { icon: <ShieldCheck size={22} strokeWidth={1.8} />, b: ui('Verified suppliers', 'Doğrulanmış toptancılar'), s: ui('ID, tax certificate and address checked', 'Kimlik, vergi levhası ve adres kontrolü') },
    { icon: <Lock size={22} strokeWidth={1.8} />, b: ui('Secure payment', 'Güvenli ödeme'), s: ui('The seller is paid once the item reaches you', 'Para, ürün eline ulaşınca satıcıya geçer') },
    { icon: <RotateCcw size={22} strokeWidth={1.8} />, b: ui('Easy returns', 'Kolay iade'), s: ui('See the return rules on each order', 'İade koşulları her siparişte açıkça yazılı') },
    { icon: <MessageSquare size={22} strokeWidth={1.8} />, b: ui('Ask the seller', 'Satıcıya sor'), s: ui('Questions and answers on every product', 'Her üründe soru-cevap') },
  ];
  return (
    <section className="gps-trust">
      <div className="gps-wrap gps-trust-in">
        {items.map((t) => (
          <div key={t.b} className="gps-tr">
            <span className="gps-ti">{t.icon}</span>
            <span>
              <b>{t.b}</b>
              <small>{t.s}</small>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** A decorative QR-style mark for the app band (the apps are not published yet). */
function QrMark() {
  const n = 21;
  const cells: Array<[number, number]> = [];
  let seed = 7;
  const finder = (x: number, y: number) => {
    const inBox = (bx: number, by: number) => x >= bx && x < bx + 7 && y >= by && y < by + 7;
    return inBox(0, 0) || inBox(n - 7, 0) || inBox(0, n - 7);
  };
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      if (!finder(x, y) && seed % 100 < 46) cells.push([x, y]);
    }
  const box = (bx: number, by: number) => (
    <g key={`${bx}-${by}`}>
      <rect x={bx + 0.5} y={by + 0.5} width={6} height={6} fill="none" stroke="#1a1a18" strokeWidth={1} />
      <rect x={bx + 2} y={by + 2} width={3} height={3} fill="#1a1a18" />
    </g>
  );
  return (
    <span className="gps-qr" aria-hidden="true">
      <svg viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges">
        {cells.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#1a1a18" />
        ))}
        {box(0, 0)}
        {box(n - 7, 0)}
        {box(0, n - 7)}
      </svg>
    </span>
  );
}

function Newsletter() {
  const ui = useUi();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'ok' | 'err'>('idle');
  const [msg, setMsg] = useState('');
  const [worlds, setWorlds] = useState({ t: true, p: true, s: false });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setState('busy');
    try {
      const res = await fetch(`${API}/support/subscribe`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'failed');
      setState('ok');
    } catch (err) {
      setMsg(err instanceof Error && err.message !== 'failed' ? err.message : ui('Could not subscribe. Try again.', 'Abone olunamadı. Tekrar dene.'));
      setState('err');
    }
  };
  return (
    <section className="gps-band">
      <div className="gps-wrap gps-band-in">
        <div>
          <h3 className="gps-tight">{ui('Gedikpascha in your pocket', 'Gedikpascha cebinde')}</h3>
          <p>{ui('Live stream alerts, wholesale price alerts and offer messages in the app.', 'Canlı yayın bildirimleri, toptan fiyat alarmları ve teklif mesajları uygulamada.')}</p>
          <div className="gps-apps">
            <span className="gps-app" title={ui('Coming soon', 'Yakında')}>
              <Smartphone size={22} strokeWidth={1.8} />
              <span>
                <small>{ui('Get the app', 'Uygulamayı indir')}</small>
                App Store
              </span>
            </span>
            <span className="gps-app" title={ui('Coming soon', 'Yakında')}>
              <Play size={22} strokeWidth={1.8} />
              <span>
                <small>{ui('Get it now', 'Hemen indir')}</small>
                Google Play
              </span>
            </span>
            <QrMark />
          </div>
        </div>
        <div>
          <h3 className="gps-tight">{ui('Hear about deals first', 'Fırsatları ilk sen duy')}</h3>
          <p>{ui('One email a week: new series, discounts and featured live streams.', 'Haftada bir e-posta: yeni seriler, indirimler ve öne çıkan canlı yayınlar.')}</p>
          {state === 'ok' ? (
            <p className="gps-nl-ok">
              <Check size={18} />
              {ui('You are subscribed. Thank you!', 'Abone oldun. Teşekkürler!')}
            </p>
          ) : (
            <form className="gps-nl" onSubmit={submit}>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={ui('Your email address', 'E-posta adresin')}
                aria-label={ui('Your email address', 'E-posta adresin')}
              />
              <button className="gps-btn gps-btn-dark" type="submit" disabled={state === 'busy'}>
                {ui('Subscribe', 'Abone ol')}
              </button>
            </form>
          )}
          <div className="gps-nl-wd" role="group" aria-label={ui('Which worlds', 'Hangi dünyalar')}>
            {(['t', 'p', 's'] as const).map((w) => (
              <label key={w}>
                <input type="checkbox" checked={worlds[w]} onChange={(e) => setWorlds((v) => ({ ...v, [w]: e.target.checked }))} />
                {w === 't' ? ui('Wholesale', 'Toptan') : w === 'p' ? ui('Retail', 'Perakende') : ui('Social', 'Sosyal')}
              </label>
            ))}
          </div>
          {state === 'err' ? <p className="gps-nl-err">{msg}</p> : null}
          <p className="gps-nl-legal">
            {ui('By subscribing you accept the ', 'Abone olarak ')}
            <Link href="/legal/kvkk">{ui('privacy notice (KVKK)', 'KVKK Aydınlatma Metni')}</Link>
            {ui('. You can leave at any time.', '’ni okuduğunu kabul edersin. İstediğin zaman ayrılabilirsin.')}
          </p>
        </div>
      </div>
    </section>
  );
}

export default function SiteFooter() {
  const ui = useUi();
  const cols: Array<{ h: string; links: Array<[string, string]> }> = [
    {
      h: ui('Shopping', 'Alışveriş'),
      links: [
        ['/wholesale', ui('Wholesale', 'Toptan')],
        ['/retail', ui('Retail', 'Perakende')],
        ['/social', ui('Social and second-hand', 'Sosyal ve ikinci el')],
        ['/social/live', ui('Live streams', 'Canlı yayınlar')],
        ['/retail/products?sort=sale', ui('Deals', 'Günün fırsatları')],
        ['/wholesale/rfq', ui('Request a quote', 'Teklif iste')],
      ],
    },
    {
      h: ui('Sellers', 'Satıcılar'),
      links: [
        ['/wholesale/brands/register', ui('Become a supplier', 'Toptancı ol')],
        ['/retail/brands/register', ui('Open a store', 'Mağaza aç')],
        ['/social?sell=1', ui('Post a listing', 'İlan ver')],
        ['/wholesale/dashboard', ui('Seller panel', 'Satıcı paneli')],
        ['/wholesale/advertise', ui('Advertise', 'Reklam ver')],
        ['/legal/commission-and-payment', ui('Commission and fees', 'Komisyon ve ücretler')],
      ],
    },
    {
      h: ui('Help', 'Yardım'),
      links: [
        ['/wholesale/help', ui('FAQ and support', 'Sıkça sorulan sorular')],
        ['/wholesale/track-order', ui('Track order', 'Sipariş takibi')],
        ['/legal/delivery-and-return', ui('Delivery and returns', 'Kargo ve iade')],
        ['/legal/cancellation-and-refund', ui('Cancellation and refund', 'İptal ve geri ödeme')],
        ['/social/guarantee', ui('Secure payment', 'Güvenli ödeme')],
      ],
    },
    {
      h: 'Gedikpascha',
      links: [
        ['/wholesale/about', ui('About us', 'Hakkımızda')],
        ['/legal/contact', ui('Contact', 'İletişim')],
        ['/legal/seller-agreement', ui('Seller agreement', 'Satıcı sözleşmesi')],
        ['/legal/terms', ui('Terms of use', 'Kullanım koşulları')],
      ],
    },
  ];
  return (
    <>
      <TrustStrip />
      <Newsletter />
      <footer className="gps-ft">
        <div className="gps-wrap gps-ft-in">
          <div className="gps-ft-about">
            <SiteLogo />
            <p>
              {ui(
                'The suppliers, brand stores and people of Gedikpaşa in one marketplace. Buy wholesale, buy one piece, sell second-hand.',
                'Gedikpaşa’nın toptancıları, marka mağazaları ve insanları tek çarşıda. Toptan al, tek parça al, ikinci el sat.',
              )}
            </p>
            <div className="gps-ft-help">
              <Link href="/wholesale/help">
                <span className="gps-fi">
                  <Headset size={18} strokeWidth={1.8} />
                </span>
                <span>
                  {ui('Help & support', 'Yardım ve destek')}
                  <small>{ui('Ask us anything', 'Bize her şeyi sorabilirsin')}</small>
                </span>
              </Link>
              <Link href="/legal/contact">
                <span className="gps-fi">
                  <Mail size={18} strokeWidth={1.8} />
                </span>
                <span>
                  {ui('Contact', 'İletişim')}
                  <small>{ui('Email and address', 'E-posta ve adres')}</small>
                </span>
              </Link>
            </div>
          </div>
          {cols.map((c) => (
            <div key={c.h}>
              <h5>{c.h}</h5>
              <ul>
                {c.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="gps-wrap gps-ft-mid">
          <div className="gps-pay">
            <span className="l">{ui('Payment options', 'Ödeme seçenekleri')}</span>
            <i className="v">VISA</i>
            <i className="mc">mastercard</i>
            <i className="tr">troy</i>
            <i className="g">{ui('Instalments', 'Taksit seçenekleri')}</i>
          </div>
          <div className="gps-secure">
            <Lock size={15} />
            {ui('Payments are processed securely by PayTR', 'Ödemeler PayTR güvencesiyle alınır')}
          </div>
        </div>
        <div className="gps-wrap gps-ft-bot">
          <span>© {new Date().getFullYear()} Gedikpascha · Fatih, İstanbul</span>
          <nav>
            <Link href="/legal/kvkk">{ui('KVKK notice', 'KVKK Aydınlatma Metni')}</Link>
            <Link href="/legal/privacy">{ui('Privacy', 'Gizlilik')}</Link>
            <Link href="/legal/terms">{ui('Terms of use', 'Kullanım Koşulları')}</Link>
            <Link href="/legal/distance-sales-contract">{ui('Distance sales contract', 'Mesafeli Satış Sözleşmesi')}</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}

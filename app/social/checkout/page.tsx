'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, CreditCard, KeyRound, Lock, MapPin, ShieldCheck, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { errorMessage, sapi } from '@/lib/social2/api';
import { money, placeLabel } from '@/lib/social2/format';
import { useData, useT } from '@/lib/social2/hooks';
import type { Listing, Order } from '@/lib/social2/types';
import { useSocial } from '@/components/social2/SocialContext';
import { LoginWall, Skeleton } from '@/components/social2/ui';
import CheckoutFormFrame from '@/components/payments/CheckoutFormFrame';
import { usePaymentsLive } from '@/components/payments/usePaymentsLive';

type Line = Listing & { unit_price: number };
type Addr = { full_name: string; phone: string; city: string; district: string; line: string; country: string };

const CITIES = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya', 'Adana', 'Konya', 'Gaziantep', 'Kocaeli', 'Mersin', 'Kayseri', 'Eskişehir', 'Samsun', 'Trabzon', 'Diyarbakır', 'Denizli', 'Muğla', 'Tekirdağ', 'Sakarya', 'Aydın'];

function CheckoutInner() {
  const { t, locale } = useT();
  const params = useSearchParams();
  const buy = params.get('buy');
  const { me, meLoading, refresh } = useSocial();
  const { data: cart } = useData(me && !buy ? 'cart' : null, () => sapi.cart());
  const { data: single } = useData(me && buy ? `listing:${buy}:${me.id}` : null, () => sapi.listing(buy!));
  const [delivery, setDelivery] = useState<Record<string, 'cargo' | 'hand'>>({});
  const [addr, setAddr] = useState<Addr>({ full_name: '', phone: '', city: 'İstanbul', district: '', line: '', country: 'TR' });
  const [card, setCard] = useState({ number: '', expiry: '', cvc: '', name: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Order[] | null>(null);
  // PayTR live: card is entered in PayTR's iframe instead of the fields below.
  const livePay = usePaymentsLive();
  const [payFrame, setPayFrame] = useState<{ url: string; transactionId: string; orders: Order[] } | null>(null);

  useEffect(() => {
    if (!me) return;
    api
      .get<{ details: { fullName: string; phone: string; city: string; state: string; addressLine1: string; country: string } | null }>('/account/checkout-details')
      .then((r) => {
        const d = r.details;
        setAddr((a) => ({
          full_name: d?.fullName || a.full_name || me.display_name,
          phone: d?.phone || a.phone,
          city: d?.city || me.city || a.city,
          district: d?.state || me.district || a.district,
          line: d?.addressLine1 || a.line,
          country: 'TR',
        }));
      })
      .catch(() => setAddr((a) => ({ ...a, full_name: me.display_name, city: me.city || a.city, district: me.district || '' })));
  }, [me]);

  const lines: Line[] = useMemo(() => {
    if (buy) return single && single.status === 'active' && !single.is_mine ? [{ ...single, unit_price: single.price }] : [];
    return (cart?.groups ?? []).flatMap((g) => g.items.filter((i) => i.available).map((i) => ({ ...i, unit_price: i.unit_price })));
  }, [buy, single, cart]);

  // Bundle discount mirrors the server: 2 items 10%, 3+ items 15% from the same seller.
  const groups = useMemo(() => {
    const m = new Map<string, Line[]>();
    for (const l of lines) {
      const key = l.seller?.id ?? `hidden-${l.seller_rating?.sales ?? ''}-${l.id}`;
      m.set(key, [...(m.get(key) ?? []), l]);
    }
    return [...m.values()];
  }, [lines]);
  const totals = useMemo(() => {
    let subtotal = 0;
    let discount = 0;
    let shipping = 0;
    for (const g of groups) {
      const pct = g.length >= 3 ? 15 : g.length === 2 ? 10 : 0;
      const s = g.reduce((x, l) => x + l.unit_price, 0);
      const cargo = g.filter((l) => delivery[l.id] !== 'hand');
      const cargoSub = cargo.reduce((x, l) => x + l.unit_price, 0) * (1 - pct / 100);
      subtotal += s;
      discount += Math.round(s * pct) / 100;
      if (cargo.length && cargoSub < 1500) shipping += 49.9;
    }
    return { subtotal, discount, shipping, total: subtotal - discount + shipping };
  }, [groups, delivery]);

  if (!meLoading && !me) return <LoginWall title={t('Checkout', 'Ödeme')} body={t('Log in to buy.', 'Satın almak için giriş yap.')} />;
  if (payFrame && !done)
    return (
      <div className="g-page" style={{ maxWidth: 760 }}>
        <div className="g-ph">
          <h1>{t('Payment', 'Ödeme')}</h1>
        </div>
        <p className="g-help g-row" style={{ gap: 6, marginBottom: 12 }}>
          <Lock size={14} /> {t('Payments are processed securely by PayTR.', 'Ödemeler PayTR ile güvenle alınır.')}
        </p>
        <CheckoutFormFrame
          paymentPageUrl={payFrame.url}
          transactionId={payFrame.transactionId}
          onResult={(result) => {
            if (result === 'paid') {
              setDone(payFrame.orders);
              void refresh();
              window.scrollTo({ top: 0 });
            }
          }}
        />
        <button className="g-btn g-btn-soft" style={{ marginTop: 12 }} onClick={() => setPayFrame(null)}>
          {t('Back', 'Geri')}
        </button>
      </div>
    );
  if (done)
    return (
      <div className="g-card g-card-pad g-published">
        <CheckCircle2 size={46} className="g-petrol" />
        <h1>{t('Order placed', 'Siparişin alındı')}</h1>
        <p className="g-muted">{t('Your payment is held by Gedikpascha until you confirm.', 'Ödemen sen onaylayana kadar Gedikpascha’da bekler.')}</p>
        <div className="g-stack" style={{ width: '100%', marginTop: 14, gap: 10 }}>
          {done.map((o) => (
            <div key={o.id} className="g-order-row" style={{ borderRadius: 14, background: 'var(--surface-2)', border: 0 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {o.image && <img src={o.image} alt="" />}
              <span className="g-grow" style={{ textAlign: 'left' }}>
                <b>{o.title}</b>
                <span className="g-small g-muted" style={{ display: 'block' }}>
                  {o.delivery === 'hand' ? t('Hand delivery — arrange the meet-up in My orders', 'Elden teslim — buluşmayı Siparişlerim’den ayarla') : t('Cargo — the seller ships within 2 working days', 'Kargo — satıcı 2 iş günü içinde kargolar')}
                </span>
                {o.handover_code && (
                  <span className="g-small g-petrol g-strong" style={{ display: 'block', marginTop: 2 }}>
                    <KeyRound size={13} style={{ verticalAlign: -2 }} /> {t('Your handover code is in My orders. Only you can see it.', 'Teslim kodun Siparişlerim’de. Sadece sen görürsün.')}
                  </span>
                )}
              </span>
              <b>{money(o.total, locale)}</b>
            </div>
          ))}
        </div>
        <div className="g-row-wrap" style={{ justifyContent: 'center', marginTop: 16 }}>
          <Link className="g-btn g-btn-ink" href="/social/account?s=orders">
            {t('My orders', 'Siparişlerim')}
          </Link>
          <Link className="g-btn g-btn-soft" href="/social/shop">
            {t('Keep shopping', 'Alışverişe devam et')}
          </Link>
        </div>
      </div>
    );
  if ((buy && !single) || (!buy && !cart))
    return (
      <div className="g-page">
        <Skeleton h={360} r={18} />
      </div>
    );
  if (!lines.length)
    return (
      <div className="g-card g-card-pad g-published">
        <h1>{t('Nothing to pay for', 'Ödenecek ürün yok')}</h1>
        <p className="g-muted">{t('This item may have just been sold.', 'Bu ürün az önce satılmış olabilir.')}</p>
        <Link className="g-btn g-btn-ink" href="/social/shop">
          {t('Back to the Shop', 'Mağaza’ya dön')}
        </Link>
      </div>
    );

  const needsAddress = lines.some((l) => delivery[l.id] !== 'hand');
  const validate = () => {
    const e: Record<string, string> = {};
    if (needsAddress) {
      if (!addr.full_name.trim()) e.full_name = t('Enter the recipient’s name.', 'Alıcı adını yaz.');
      if (!/^0?5\d{9}$/.test(addr.phone.replace(/\D/g, '').replace(/^90/, ''))) e.phone = t('Enter a Turkish mobile number.', 'Türkiye cep numarası gir.');
      if (!addr.district.trim()) e.district = t('Enter the district.', 'İlçeyi yaz.');
      if (addr.line.trim().length < 8) e.line = t('Enter the full address.', 'Açık adresi yaz.');
    }
    if (!livePay) {
      const n = card.number.replace(/\D/g, '');
      if (n.length < 15) e.number = t('Check the card number.', 'Kart numarasını kontrol et.');
      if (!/^\d{2}\/\d{2}$/.test(card.expiry)) e.expiry = t('MM/YY', 'AA/YY');
      if (!/^\d{3,4}$/.test(card.cvc)) e.cvc = t('3 digits', '3 hane');
    }
    setErrors(e);
    return !Object.keys(e).length;
  };
  const pay = async () => {
    if (!validate()) return;
    setBusy(true);
    try {
      if (needsAddress) {
        void api
          .put('/account/checkout-details', { fullName: addr.full_name, phone: addr.phone, city: addr.city, state: addr.district, addressLine1: addr.line, country: 'TR' })
          .catch(() => {});
      }
      const r = await sapi.checkout({
        product_ids: lines.map((l) => l.id),
        delivery: Object.fromEntries(lines.map((l) => [l.id, delivery[l.id] ?? 'cargo'])),
        address: needsAddress ? addr : null,
        card: { number: card.number, expiry: card.expiry, cvc: card.cvc },
      });
      if (r.payment?.paymentPageUrl) {
        setPayFrame({ url: r.payment.paymentPageUrl, transactionId: r.payment.transactionId, orders: r.orders });
      } else {
        setDone(r.orders);
        void refresh();
      }
      window.scrollTo({ top: 0 });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="g-page">
      <div className="g-ph">
        <h1>{t('Checkout', 'Ödeme')}</h1>
      </div>
      <div className="g-cart">
        <div className="g-stack" style={{ gap: 16 }}>
          <section className="g-card g-card-pad">
            <h2 className="g-section-title" style={{ marginBottom: 12 }}>
              1. {t('Delivery', 'Teslimat')}
            </h2>
            {lines.map((l) => {
              const handOk = l.hand_delivery && l.place?.same_city;
              const v = delivery[l.id] ?? 'cargo';
              return (
                <div key={l.id} className="g-co-item">
                  <div className="g-row">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={l.images[0]} alt="" />
                    <span className="g-grow" style={{ minWidth: 0 }}>
                      <b className="g-ellipsis" style={{ display: 'block' }}>{l.title}</b>
                      <span className="g-small g-muted">{l.seller_hidden ? t('Seller', 'Satıcı') : `@${l.seller?.username}`}</span>
                    </span>
                    <b>{money(l.unit_price, locale)}</b>
                  </div>
                  <div className="g-co-options">
                    <button className="g-radio-card" role="radio" aria-checked={v === 'cargo'} onClick={() => setDelivery({ ...delivery, [l.id]: 'cargo' })}>
                      <span className="g-radio-dot" />
                      <span>
                        <b>
                          <Truck size={15} style={{ verticalAlign: -2 }} /> {t('Cargo', 'Kargo')}
                        </b>
                        <span className="g-small g-muted" style={{ display: 'block' }}>{t('2–3 days', '2–3 gün')}</span>
                      </span>
                    </button>
                    <button
                      className="g-radio-card"
                      role="radio"
                      aria-checked={v === 'hand'}
                      disabled={!handOk}
                      style={!handOk ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
                      onClick={() => handOk && setDelivery({ ...delivery, [l.id]: 'hand' })}
                    >
                      <span className="g-radio-dot" />
                      <span>
                        <b>
                          <MapPin size={15} style={{ verticalAlign: -2 }} /> {t('Hand delivery · free', 'Elden teslim · ücretsiz')}
                        </b>
                        <span className="g-small g-muted" style={{ display: 'block' }}>
                          {handOk ? placeLabel(l.place, locale) : l.hand_delivery ? t('Only within the same city', 'Yalnızca aynı şehirde') : t('Not offered by the seller', 'Satıcı sunmuyor')}
                        </span>
                      </span>
                    </button>
                  </div>
                  {v === 'hand' && (
                    <p className="g-note petrol" style={{ marginTop: 10 }}>
                      <KeyRound size={15} />
                      <span>
                        {t(
                          'You pay now; the money is held. Meet in a busy public place, check the item, and if you’re happy tell the seller your 4-digit code. No cash at the meet-up.',
                          'Şimdi ödersin; para bizde bekler. Kalabalık bir yerde buluşun, ürünü kontrol et, beğenirsen 4 haneli kodunu satıcıya söyle. Buluşmada nakit yok.',
                        )}
                      </span>
                    </p>
                  )}
                </div>
              );
            })}
          </section>

          {needsAddress && (
            <section className="g-card g-card-pad">
              <h2 className="g-section-title" style={{ marginBottom: 12 }}>
                2. {t('Delivery address', 'Teslimat adresi')}
              </h2>
              <div className="g-grid-2">
                <div className="g-field">
                  <label className="g-label">{t('Full name', 'Ad soyad')}</label>
                  <input className="g-input" value={addr.full_name} onChange={(e) => setAddr({ ...addr, full_name: e.target.value })} aria-invalid={Boolean(errors.full_name)} />
                  {errors.full_name && <span className="g-error">{errors.full_name}</span>}
                </div>
                <div className="g-field">
                  <label className="g-label">{t('Mobile', 'Cep telefonu')}</label>
                  <input className="g-input" inputMode="tel" placeholder="05xx xxx xx xx" value={addr.phone} onChange={(e) => setAddr({ ...addr, phone: e.target.value })} aria-invalid={Boolean(errors.phone)} />
                  {errors.phone && <span className="g-error">{errors.phone}</span>}
                </div>
                <div className="g-field">
                  <label className="g-label">{t('City', 'İl')}</label>
                  <select className="g-select" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })}>
                    {[...new Set([addr.city, ...CITIES])].filter(Boolean).map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="g-field">
                  <label className="g-label">{t('District', 'İlçe')}</label>
                  <input className="g-input" value={addr.district} onChange={(e) => setAddr({ ...addr, district: e.target.value })} aria-invalid={Boolean(errors.district)} />
                  {errors.district && <span className="g-error">{errors.district}</span>}
                </div>
              </div>
              <div className="g-field" style={{ marginTop: 14 }}>
                <label className="g-label">{t('Address', 'Açık adres')}</label>
                <textarea className="g-textarea" rows={2} value={addr.line} onChange={(e) => setAddr({ ...addr, line: e.target.value })} aria-invalid={Boolean(errors.line)} placeholder={t('Neighbourhood, street, building, flat', 'Mahalle, sokak, bina, daire')} />
                {errors.line && <span className="g-error">{errors.line}</span>}
              </div>
              <p className="g-help" style={{ marginTop: 8 }}>{t('We only ship within Türkiye for now.', 'Şu an yalnızca Türkiye içine gönderim yapıyoruz.')}</p>
            </section>
          )}

          <section className="g-card g-card-pad">
            <h2 className="g-section-title" style={{ marginBottom: 12 }}>
              {needsAddress ? 3 : 2}. {t('Payment', 'Ödeme')}
            </h2>
            {livePay ? (
              <p className="g-muted">
                {t('You’ll enter your card on PayTR’s secure page in the next step.', 'Kart bilgilerini bir sonraki adımda PayTR’ın güvenli sayfasında gireceksin.')}
              </p>
            ) : (
            <>
            <div className="g-field">
              <label className="g-label">{t('Card number', 'Kart numarası')}</label>
              <div className="g-input-wrap">
                <CreditCard size={17} />
                <input
                  className="g-input"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  placeholder="0000 0000 0000 0000"
                  value={card.number}
                  onChange={(e) => setCard({ ...card, number: e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ') })}
                  aria-invalid={Boolean(errors.number)}
                />
              </div>
              {errors.number && <span className="g-error">{errors.number}</span>}
            </div>
            <div className="g-grid-2" style={{ marginTop: 12 }}>
              <div className="g-field">
                <label className="g-label">{t('Expiry', 'Son kullanma')}</label>
                <input
                  className="g-input"
                  inputMode="numeric"
                  autoComplete="cc-exp"
                  placeholder={t('MM/YY', 'AA/YY')}
                  value={card.expiry}
                  onChange={(e) => {
                    const d = e.target.value.replace(/\D/g, '').slice(0, 4);
                    setCard({ ...card, expiry: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d });
                  }}
                  aria-invalid={Boolean(errors.expiry)}
                />
                {errors.expiry && <span className="g-error">{errors.expiry}</span>}
              </div>
              <div className="g-field">
                <label className="g-label">CVC</label>
                <input className="g-input" inputMode="numeric" autoComplete="cc-csc" placeholder="000" value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })} aria-invalid={Boolean(errors.cvc)} />
                {errors.cvc && <span className="g-error">{errors.cvc}</span>}
              </div>
            </div>
            </>
            )}
            <p className="g-help g-row" style={{ marginTop: 10, gap: 6 }}>
              <Lock size={14} /> {t('Payments are processed securely by PayTR. Test card: 4111 1111 1111 1111.', 'Ödemeler PayTR ile güvenle alınır. Test kartı: 4111 1111 1111 1111.')}
            </p>
          </section>
        </div>
        <aside className="g-card g-card-pad g-cart-sum">
          <h2 className="g-section-title">{t('Order summary', 'Sipariş özeti')}</h2>
          <dl>
            <dt>{t(`Items (${lines.length})`, `Ürünler (${lines.length})`)}</dt>
            <dd>{money(totals.subtotal, locale)}</dd>
            {totals.discount > 0 && (
              <>
                <dt>{t('Bundle discount', 'Paket indirimi')}</dt>
                <dd className="g-petrol">-{money(totals.discount, locale)}</dd>
              </>
            )}
            <dt>{t('Shipping', 'Kargo')}</dt>
            <dd>{totals.shipping ? money(totals.shipping, locale) : t('Free', 'Ücretsiz')}</dd>
          </dl>
          <div className="g-between g-cart-total">
            <b>{t('Total', 'Toplam')}</b>
            <b>{money(totals.total, locale, { cents: totals.total % 1 !== 0 })}</b>
          </div>
          <button className="g-btn g-btn-ink g-btn-lg g-btn-block" disabled={busy} onClick={() => void pay()}>
            {busy ? t('Paying…', 'Ödeniyor…') : t(`Pay ${money(totals.total, locale)}`, `${money(totals.total, locale)} öde`)}
          </button>
          <p className="g-help g-row" style={{ marginTop: 10, gap: 6 }}>
            <ShieldCheck size={15} /> {t('Buyer protection: 14-day returns', 'Alıcı koruması: 14 gün iade')}
          </p>
          <p className="g-xs g-muted" style={{ marginTop: 8 }}>
            {t('By paying you accept the ', 'Ödeyerek ')}
            <Link className="g-link" href="/legal/terms">
              {t('terms', 'kullanım koşullarını')}
            </Link>
            {t('.', ' kabul edersin.')}
          </p>
        </aside>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={null}>
      <CheckoutInner />
    </Suspense>
  );
}

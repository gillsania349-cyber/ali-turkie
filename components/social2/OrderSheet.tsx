'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CalendarClock, Check, KeyRound, MapPin, MessageCircle, Package, Truck, User } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { dateLabel, money, rating, whenLabel } from '@/lib/social2/format';
import { useT } from '@/lib/social2/hooks';
import type { Order } from '@/lib/social2/types';
import { useSocial } from './SocialContext';
import { Avatar, Modal, Spinner, useConfirm } from './ui';

import ThemedDateInput from '@/components/ui/ThemedDateInput';
export function orderStatusLabel(o: Order, t: (en: string, tr: string) => string) {
  if (o.status === 'cancelled') return t('Cancelled · refunded', 'İptal · iade edildi');
  if (o.status === 'completed') return t('Completed', 'Tamamlandı');
  if (o.delivery === 'hand') {
    if (!o.meetup) return t('Meet-up to arrange', 'Buluşma ayarlanacak');
    if (o.meetup.status === 'proposed') return t('Meet-up proposed', 'Buluşma önerildi');
    if (o.meetup_passed) return t('Meet-up time passed', 'Buluşma saati geçti');
    if (o.meetup_today) return t('Meet-up today', 'Buluşma bugün');
    return t('Meet-up agreed', 'Buluşma kesinleşti');
  }
  if (o.status === 'paid') return t('Preparing', 'Hazırlanıyor');
  if (o.status === 'shipped') return t('On the way', 'Kargoda');
  if (o.status === 'delivered') return t('Delivered', 'Teslim edildi');
  return o.status;
}

export function statusTone(o: Order) {
  if (o.status === 'cancelled') return 'bad';
  if (o.status === 'completed') return 'ok';
  if (o.delivery === 'hand' && o.meetup_today) return 'blue';
  return 'wait';
}

const REASON: Record<string, [string, string]> = {
  buyer_cancelled: ['The buyer cancelled.', 'Alıcı iptal etti.'],
  buyer_declined_item: ['The buyer didn’t take the item at the meet-up.', 'Alıcı buluşmada ürünü almadı.'],
  buyer_no_show: ['The buyer didn’t show up.', 'Alıcı gelmedi.'],
  seller_no_show: ['The seller didn’t show up.', 'Satıcı gelmedi.'],
  code_timeout: ['No code was entered within 3 days.', '3 gün içinde kod girilmedi.'],
};

function MeetupForm({ order, onDone }: { order: Order; onDone: (o: Order) => void }) {
  const { t } = useT();
  const [place, setPlace] = useState(order.meet_spots[0] ?? '');
  const [custom, setCustom] = useState('');
  const [times, setTimes] = useState<string[]>(['', '', '']);
  const [busy, setBusy] = useState(false);
  const deadline = order.code_deadline ? new Date(order.code_deadline) : null;
  const toLocal = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const submit = async () => {
    setBusy(true);
    try {
      const o = await sapi.orderAction(order.id, {
        action: 'propose_meetup',
        place: custom.trim() || place,
        times: times.filter(Boolean).map((x) => new Date(x).toISOString()),
      });
      toast.success(t('Proposal sent', 'Öneri gönderildi'));
      onDone(o);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="g-card-soft" style={{ padding: 14, display: 'grid', gap: 12 }}>
      <b>{t('Suggest a meet-up', 'Buluşma öner')}</b>
      <div className="g-field">
        <span className="g-label">{t('Place — a busy public spot', 'Yer — kalabalık bir nokta')}</span>
        <div className="g-chips">
          {order.meet_spots.map((s) => (
            <button key={s} type="button" className={`g-chip ${place === s && !custom ? 'on' : ''}`} onClick={() => (setPlace(s), setCustom(''))}>
              <MapPin size={13} /> {s}
            </button>
          ))}
        </div>
        <input className="g-input" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={t('…or another public place', '…ya da başka bir açık alan')} />
        <span className="g-help">{t('It doesn’t have to be your home address.', 'Ev adresin olmak zorunda değil.')}</span>
      </div>
      <div className="g-field">
        <span className="g-label">{t('Up to 3 time options', 'En fazla 3 saat seçeneği')}</span>
        {times.map((v, i) => (
          <ThemedDateInput
            key={i}
            withTime
            value={v}
            min={toLocal(new Date())}
            max={deadline ? toLocal(deadline) : undefined}
            onChange={(val) => setTimes(times.map((x, k) => (k === i ? val : x)))}
            className="!h-11"
          />
        ))}
        {deadline && <span className="g-help">{t(`The meet-up must be before ${dateLabel(deadline, 'en', true)}.`, `Buluşma ${dateLabel(deadline, 'tr', true)} tarihinden önce olmalı.`)}</span>}
      </div>
      <button className="g-btn g-btn-ink" disabled={busy || !(custom.trim() || place) || !times.some(Boolean)} onClick={() => void submit()}>
        {t('Send proposal', 'Öneriyi gönder')}
      </button>
    </div>
  );
}

export function OrderSheet({ orderId, onClose, onChanged }: { orderId: string | null; onClose: () => void; onChanged?: () => void }) {
  const { t, locale } = useT();
  const router = useRouter();
  const { refresh } = useSocial();
  const { confirm, confirmNode } = useConfirm();
  const [o, setO] = useState<Order | null>(null);
  const [code, setCode] = useState('');
  const [tracking, setTracking] = useState('');
  const [proposing, setProposing] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    setO(null);
    setProposing(false);
    sapi.order(orderId).then(setO).catch((e) => toast.error(errorMessage(e)));
  }, [orderId]);

  const act = async (body: Record<string, unknown>, success: string) => {
    if (!o) return;
    setBusy(true);
    try {
      const next = await sapi.orderAction(o.id, body);
      setO(next);
      toast.success(success);
      onChanged?.();
      void refresh();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const chat = async () => {
    if (!o) return;
    const r = await sapi.orderThread(o.id);
    router.push(`/social/messages?t=${r.id}`);
  };

  if (!orderId) return null;
  const buyer = o?.role === 'buyer';
  const m = o?.meetup;
  const proposedToMe = m?.status === 'proposed' && ((buyer && m.proposed_by === 'seller') || (!buyer && m.proposed_by === 'buyer'));
  const cargoSteps = [
    [t('Paid', 'Ödendi'), true],
    [t('Shipped', 'Kargoda'), o ? ['shipped', 'delivered', 'completed'].includes(o.status) : false],
    [t('Delivered', 'Teslim edildi'), o ? ['delivered', 'completed'].includes(o.status) : false],
    [t('Completed', 'Tamamlandı'), o?.status === 'completed'],
  ] as const;

  return (
    <Modal open={Boolean(orderId)} onClose={onClose} title={o ? `${buyer ? t('Order', 'Sipariş') : t('Sale', 'Satış')} · ${o.order_no}` : t('Order', 'Sipariş')}>
      {!o ? (
        <div style={{ display: 'grid', placeItems: 'center', padding: 30 }}>
          <Spinner />
        </div>
      ) : (
        <div className="g-stack" style={{ gap: 16 }}>
          {/* Hand delivery: code and meet-up first */}
          {o.delivery === 'hand' && o.status === 'paid' && buyer && o.handover_code && (
            <div className="g-code-box">
              <KeyRound size={20} />
              <div className="g-grow">
                <span className="g-kicker">{t('Your handover code', 'Teslim kodun')}</span>
                <b className="g-code">{o.handover_code}</b>
                <span className="g-help">{t('Check the item first. If you’re happy, tell the seller this code — then the payment goes to them. Never share it before.', 'Önce ürünü kontrol et. Beğenirsen kodu satıcıya söyle; ödeme o zaman satıcıya geçer. Önceden paylaşma.')}</span>
              </div>
            </div>
          )}

          <div className="g-row" style={{ alignItems: 'flex-start' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {o.image && <img src={o.image} alt="" style={{ width: 72, height: 88, objectFit: 'cover', borderRadius: 12 }} />}
            <div className="g-grow">
              <Link href={`/social/product/${o.product_id}`} className="g-strong" onClick={onClose}>
                {o.title}
              </Link>
              <div className="g-small g-muted" style={{ marginTop: 2 }}>
                {buyer ? (
                  o.seller_hidden ? (
                    <>
                      <User size={12} style={{ verticalAlign: -1 }} /> {t('Seller', 'Satıcı')}
                      {o.seller_rating ? ` · ★ ${rating(o.seller_rating, locale)}` : ''}
                    </>
                  ) : (
                    <span className="g-row" style={{ gap: 6, display: 'inline-flex' }}>
                      <Avatar person={o.seller} size={18} /> @{o.seller?.username}
                    </span>
                  )
                ) : (
                  <>
                    {t('Buyer', 'Alıcı')}: {o.buyer_name}
                  </>
                )}
              </div>
              <span className={`g-status ${statusTone(o)}`} style={{ marginTop: 6 }}>{orderStatusLabel(o, t)}</span>
            </div>
            <div style={{ textAlign: 'right' }}>
              <b>{money(buyer ? o.total : o.net, locale)}</b>
              {!buyer && <div className="g-xs g-muted">{t('after 10% commission', '%10 komisyon sonrası')}</div>}
            </div>
          </div>

          {o.status === 'cancelled' && (
            <div className="g-note warn">
              {t(REASON[o.cancel_reason ?? '']?.[0] ?? 'This order was cancelled.', REASON[o.cancel_reason ?? '']?.[1] ?? 'Sipariş iptal edildi.')}{' '}
              {buyer ? t('Your payment was refunded in full.', 'Ödemenin tamamı iade edildi.') : t('The listing is back on sale.', 'İlan yeniden satışta.')}
            </div>
          )}

          {o.delivery === 'cargo' && o.status !== 'cancelled' && (
            <>
              <ol className="g-steps">
                {cargoSteps.map(([label, done]) => (
                  <li key={label as string} className={done ? 'done' : ''}>
                    {label}
                  </li>
                ))}
              </ol>
              {o.tracking_no && (
                <p className="g-small g-row" style={{ gap: 6 }}>
                  <Truck size={15} /> {t('Tracking', 'Takip no')}: <b>{o.tracking_no}</b>
                </p>
              )}
              {!buyer && o.status === 'paid' && (
                <div className="g-card-soft" style={{ padding: 14, display: 'grid', gap: 10 }}>
                  <b>{t('Ship it', 'Kargoya ver')}</b>
                  <span className="g-help">{o.ship_deadline && t(`Last day: ${dateLabel(o.ship_deadline, 'en')}`, `Son gün: ${dateLabel(o.ship_deadline, 'tr')}`)}</span>
                  <input className="g-input" value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder={t('Tracking number (optional)', 'Takip numarası (isteğe bağlı)')} />
                  <button className="g-btn g-btn-ink" disabled={busy} onClick={() => void act({ action: 'ship', tracking_no: tracking || undefined }, t('Marked as shipped', 'Kargoya verildi'))}>
                    <Truck size={16} /> {t('I shipped it', 'Kargoya verdim')}
                  </button>
                </div>
              )}
              {buyer && ['shipped', 'delivered'].includes(o.status) && (
                <div className="g-stack" style={{ gap: 8 }}>
                  <button
                    className="g-btn g-btn-ink"
                    disabled={busy}
                    onClick={async () => {
                      if (await confirm({ title: t('Received and all good?', 'Teslim aldın, sorun yok mu?'), body: t('The payment goes to the seller. If there’s a problem, report it first.', 'Ödeme satıcıya geçer. Sorun varsa önce bildir.'), ok: t('Yes, all good', 'Evet, sorun yok') }))
                        await act({ action: 'confirm_received' }, t('Thanks! The seller has been paid.', 'Teşekkürler! Ödeme satıcıya geçti.'));
                    }}
                  >
                    <Check size={16} /> {t('Received, all good', 'Teslim aldım, sorun yok')}
                  </button>
                  {o.status === 'delivered' && o.auto_confirm_at && <span className="g-help">{t(`Confirms automatically ${dateLabel(o.auto_confirm_at, 'en')}.`, `${dateLabel(o.auto_confirm_at, 'tr')} tarihinde kendiliğinden onaylanır.`)}</span>}
                  {o.status === 'shipped' && (
                    <button className="g-text-btn muted g-small" onClick={() => void act({ action: 'delivered' }, t('Delivery recorded', 'Teslim kaydedildi'))}>
                      {t('Cargo delivered (demo)', 'Kargo teslim etti (demo)')}
                    </button>
                  )}
                </div>
              )}
              {buyer && o.status === 'paid' && (
                <button
                  className="g-btn g-btn-danger"
                  onClick={async () => {
                    if (await confirm({ title: t('Cancel this order?', 'Siparişi iptal edelim mi?'), body: t('You get a full refund.', 'Ödemenin tamamı iade edilir.'), ok: t('Cancel order', 'Siparişi iptal et'), danger: true }))
                      await act({ action: 'cancel' }, t('Order cancelled — refunded', 'Sipariş iptal edildi; iade yapıldı'));
                  }}
                >
                  {t('Cancel order', 'Siparişi iptal et')}
                </button>
              )}
            </>
          )}

          {o.delivery === 'hand' && o.status === 'paid' && (
            <>
              {m && (
                <div className="g-meet">
                  <MapPin size={18} />
                  <div className="g-grow">
                    <b>{m.place}</b>
                    {m.status === 'agreed' ? (
                      <span className="g-small" style={{ display: 'block' }}>
                        <CalendarClock size={13} style={{ verticalAlign: -2 }} /> {whenLabel(m.time, locale)}
                      </span>
                    ) : (
                      <span className="g-small g-muted" style={{ display: 'block' }}>
                        {proposedToMe ? t('Pick one of the times:', 'Saatlerden birini seç:') : t('Waiting for the other side to pick a time.', 'Karşı tarafın saat seçmesi bekleniyor.')}
                      </span>
                    )}
                  </div>
                </div>
              )}
              {proposedToMe && (
                <div className="g-chips">
                  {m!.times.map((x) => (
                    <button key={x} className="g-chip outline" disabled={busy} onClick={() => void act({ action: 'accept_meetup', time: x }, t('Meet-up agreed', 'Buluşma kesinleşti'))}>
                      {whenLabel(x, locale)}
                    </button>
                  ))}
                </div>
              )}
              {(!m || proposedToMe) && !proposing && (
                <button className="g-btn g-btn-soft" onClick={() => setProposing(true)}>
                  <CalendarClock size={16} /> {m ? t('Suggest another time', 'Başka saat öner') : t('Suggest a meet-up', 'Buluşma öner')}
                </button>
              )}
              {proposing && <MeetupForm order={o} onDone={(n) => (setO(n), setProposing(false), onChanged?.())} />}

              {!buyer && m?.status === 'agreed' && (
                <div className="g-card-soft" style={{ padding: 14, display: 'grid', gap: 10 }}>
                  <b>{t('Enter the buyer’s code', 'Alıcının kodunu gir')}</b>
                  <span className="g-help">{t('The buyer tells you the 4-digit code once they’re happy with the item.', 'Alıcı ürünü beğenince 4 haneli kodu söyler.')}</span>
                  <div className="g-row">
                    <input className="g-input g-code-input" inputMode="numeric" maxLength={4} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="••••" />
                    <button className="g-btn g-btn-ink" disabled={code.length !== 4 || busy} onClick={() => void act({ action: 'enter_code', code }, t('Done! The payment is yours.', 'Tamam! Ödeme sana geçti.'))}>
                      {t('Confirm', 'Onayla')}
                    </button>
                  </div>
                </div>
              )}

              {o.code_deadline && <p className="g-help">{t(`If no code is entered by ${dateLabel(o.code_deadline, 'en', true)}, the order is cancelled and the buyer is refunded.`, `${dateLabel(o.code_deadline, 'tr', true)} tarihine kadar kod girilmezse sipariş iptal olur, alıcıya iade yapılır.`)}</p>}

              <div className="g-row-wrap">
                {buyer && !o.meetup_today && !o.meetup_passed && (
                  <button
                    className="g-btn g-btn-sm g-btn-danger"
                    onClick={async () => {
                      if (await confirm({ title: t('Cancel this order?', 'Siparişi iptal edelim mi?'), body: t('You get a full refund.', 'Ödemenin tamamı iade edilir.'), ok: t('Cancel order', 'Siparişi iptal et'), danger: true }))
                        await act({ action: 'cancel' }, t('Order cancelled — refunded', 'Sipariş iptal edildi; iade yapıldı'));
                    }}
                  >
                    {t('Cancel order', 'Siparişi iptal et')}
                  </button>
                )}
                {buyer && (o.meetup_today || o.meetup_passed) && (
                  <button
                    className="g-btn g-btn-sm g-btn-danger"
                    onClick={async () => {
                      if (await confirm({ title: t('Not taking the item?', 'Ürünü almıyor musun?'), body: t('You get a full refund and the listing goes back on sale.', 'Ödemenin tamamı iade edilir, ilan yeniden satışa çıkar.'), ok: t('I won’t take it', 'Almıyorum'), danger: true }))
                        await act({ action: 'wont_take' }, t('Refunded', 'İade edildi'));
                    }}
                  >
                    {t('I won’t take it', 'Almıyorum')}
                  </button>
                )}
                {buyer && o.meetup_passed && (
                  <button
                    className="g-btn g-btn-sm g-btn-danger"
                    onClick={async () => {
                      if (await confirm({ title: t('The seller didn’t show up?', 'Satıcı gelmedi mi?'), body: t('The order is cancelled and you’re refunded in full right away.', 'Sipariş iptal edilir, ödemenin tamamı hemen iade edilir.'), ok: t('Seller didn’t show up', 'Satıcı gelmedi'), danger: true }))
                        await act({ action: 'seller_no_show' }, t('Refunded', 'İade edildi'));
                    }}
                  >
                    {t('Seller didn’t show up', 'Satıcı gelmedi')}
                  </button>
                )}
                {!buyer && o.meetup_passed && (
                  <button
                    className="g-btn g-btn-sm g-btn-danger"
                    onClick={async () => {
                      if (await confirm({ title: t('The buyer didn’t show up?', 'Alıcı gelmedi mi?'), body: t('The buyer is refunded and your listing goes back on sale.', 'Alıcıya iade yapılır, ilanın yeniden satışa çıkar.'), ok: t('Buyer didn’t show up', 'Alıcı gelmedi'), danger: true }))
                        await act({ action: 'buyer_no_show' }, t('Order cancelled', 'Sipariş iptal edildi'));
                    }}
                  >
                    {t('Buyer didn’t show up', 'Alıcı gelmedi')}
                  </button>
                )}
              </div>
            </>
          )}

          <dl className="g-specs" style={{ marginTop: 4 }}>
            <dt>{t('Delivery', 'Teslimat')}</dt>
            <dd>{o.delivery === 'hand' ? t('Hand delivery (free)', 'Elden teslim (ücretsiz)') : t('Cargo', 'Kargo')}</dd>
            <dt>{t('Item', 'Ürün')}</dt>
            <dd>{money(o.price, locale)}</dd>
            {o.discount > 0 && (
              <>
                <dt>{t('Bundle discount', 'Paket indirimi')}</dt>
                <dd>-{money(o.discount, locale)}</dd>
              </>
            )}
            {o.shipping_fee > 0 && (
              <>
                <dt>{t('Shipping', 'Kargo')}</dt>
                <dd>{money(o.shipping_fee, locale)}</dd>
              </>
            )}
            <dt>{t('Total', 'Toplam')}</dt>
            <dd>{money(o.total, locale)}</dd>
            {o.address && (
              <>
                <dt>{t('Address', 'Adres')}</dt>
                <dd>
                  {o.address.full_name}
                  <br />
                  {o.address.line}, {o.address.district} {o.address.city}
                </dd>
              </>
            )}
            <dt>{t('Paid', 'Ödeme')}</dt>
            <dd>{dateLabel(o.paid_at, locale, true)}</dd>
          </dl>
          <div className="g-row-wrap">
            <button className="g-btn g-btn-soft" onClick={() => void chat()}>
              <MessageCircle size={16} /> {t('Go to chat', 'Sohbete git')}
            </button>
            <Link className="g-btn g-btn-soft" href={`/social/product/${o.product_id}`} onClick={onClose}>
              <Package size={16} /> {t('Listing', 'İlan')}
            </Link>
          </div>
        </div>
      )}
      {confirmNode}
    </Modal>
  );
}

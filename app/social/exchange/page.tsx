'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AlertTriangle, ArrowLeftRight, Check, CircleHelp, MessageCircle, Package, Plus, SlidersHorizontal, Truck, User, X } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { ago, money, placeLabel, rating, tCategory, tCondition, tType } from '@/lib/social2/format';
import { useData, useT } from '@/lib/social2/hooks';
import type { Listing, SwapOffer } from '@/lib/social2/types';
import { useSocial } from '@/components/social2/SocialContext';
import { SwapListModal } from '@/components/social2/SwapListModal';
import { SwapOfferModal, useWantsText } from '@/components/social2/SwapOfferModal';
import { ShipNotice } from '@/components/social2/ShipNotice';
import { SwapDisputeModal } from '@/components/social2/SwapDispute';
import { CardsSkeleton, Empty, LoginWall, Modal, Spinner, Switch, useConfirm } from '@/components/social2/ui';

type Tab = 'listings' | 'offers' | 'mine';
type SwapCard = Listing & { accepts_mine: { id: string; title: string; image: string | null }[] };

function SwapTile({ l, onOpen }: { l: SwapCard; onOpen: () => void }) {
  const { t, locale } = useT();
  const wantsText = useWantsText();
  const place = placeLabel(l.place, locale);
  return (
    <article className="g-swap-tile" role="button" tabIndex={0} onClick={onOpen} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen())}>
      <div className="g-swap-media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={l.images[0]} alt="" loading="lazy" />
        {l.accepts_mine.length > 0 && (
          <span className="g-fit-badge">
            {l.accepts_mine[0].image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={l.accepts_mine[0].image} alt="" />
            )}
            <ArrowLeftRight size={13} /> {t('Accepts yours', 'Seninkini kabul eder')}
          </span>
        )}
        {l.seller_hidden ? (
          <span className="g-swap-owner">
            <User size={14} />
          </span>
        ) : null}
      </div>
      <div className="g-pcard-body">
        <div className="g-pcard-title">{l.title}</div>
        <div className="g-pcard-meta">{[tType(l.type_name, locale), l.size, tCondition(l.condition, locale)].filter(Boolean).join(' · ')}</div>
        <div className="g-price">{money(l.swap_value, locale)}</div>
        {place && <div className="g-pcard-place">{place}</div>}
        {l.accepts_mine.length > 0 ? (
          <div className="g-swap-mine g-xs">
            {t('Your item', 'Senin parçan')}: <b>{l.accepts_mine.map((x) => x.title).join(', ')}</b>
          </div>
        ) : (
          <div className="g-pcard-meta" style={{ fontSize: 12.5 }}>
            ⇄ {t('Wants', 'İstiyor')}: {wantsText(l.swap_wants)}
          </div>
        )}
      </div>
    </article>
  );
}

function HowItWorks({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT();
  const steps = [
    [t('Put an item up for swap', 'Parçanı takasa koy'), t('Set its price and what you accept in return.', 'Fiyatını ve karşılığında ne kabul ettiğini belirle.')],
    [t('Offer or get offers', 'Teklif ver ya da teklif al'), t('Pick up to 5 of your items for someone’s listing; they choose one. A cash difference is optional.', 'Bir ilana en fazla 5 parçanı öner; sahibi birini seçer. Nakit fark isteğe bağlı.')],
    [t('Ship and confirm', 'Kargola ve onayla'), t('Both sides get a cargo code and ship. When both confirm receipt, the swap is done.', 'İki taraf da kargo kodu alıp gönderir. İkisi de teslim aldığını onaylayınca takas tamamlanır.')],
  ];
  return (
    <Modal open={open} onClose={onClose} title={t('How does swapping work?', 'Takas nasıl işler?')}>
      <ol className="g-how">
        {steps.map(([a, b], i) => (
          <li key={i}>
            <span>{i + 1}</span>
            <div>
              <b>{a}</b>
              <p className="g-muted g-small">{b}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="g-note" style={{ marginTop: 14 }}>{t('You can send up to 5 swap offers a day. Offers that don’t match an owner’s rules never reach them.', 'Günde en fazla 5 takas teklifi gönderebilirsin. Sahibinin şartına uymayan teklifler ona ulaşmaz.')}</p>
    </Modal>
  );
}

function Listings({ onOffer }: { onOffer: (id: string) => void }) {
  const { t, locale } = useT();
  const { me, requireAuth } = useSocial();
  const { data: tax } = useData('taxonomy', () => sapi.taxonomy());
  const [give, setGive] = useState<string>('');
  const [cat, setCat] = useState('');
  const [nearby, setNearby] = useState(false);
  const [sort, setSort] = useState('fit');
  const [filters, setFilters] = useState(false);
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const key = `swap:${me?.id ?? ''}:${give}:${cat}:${nearby}:${sort}:${min}:${max}`;
  const { data } = useData(key, () => sapi.swap({ give: give || undefined, category: cat || undefined, nearby: nearby ? '1' : undefined, sort, min: min || undefined, max: max || undefined }));
  return (
    <>
      {me && (
        <section className="g-give">
          <h2 className="g-section-title">{t('What do you want to give?', 'Ne vermek istiyorsun?')}</h2>
          <p className="g-muted g-small">{t(`${data?.my_parts.length ?? 0} of your items are open to swap · tap one to see listings that accept it`, `Takasa açık ${data?.my_parts.length ?? 0} parçan var · dokun, onu kabul eden ilanlar üstte çıksın`)}</p>
          <div className="g-give-strip">
            <button className={`g-give-item ${!give ? 'on' : ''}`} onClick={() => setGive('')}>
              <span className="g-give-img all">
                <ArrowLeftRight size={20} />
              </span>
              <span>
                {t('All', 'Hepsi')} ({data?.my_parts.length ?? 0})
              </span>
            </button>
            {(data?.my_parts ?? []).map((p) => (
              <button key={p.id} className={`g-give-item ${give === p.id ? 'on' : ''}`} onClick={() => setGive(give === p.id ? '' : p.id)}>
                <span className="g-give-img">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.images[0]} alt="" />
                </span>
                <span className="g-ellipsis">{p.title}</span>
              </button>
            ))}
            <Link href="/social/account?s=items" className="g-give-item">
              <span className="g-give-img add">
                <Plus size={20} />
              </span>
              <span>{t('Add', 'Ekle')}</span>
            </Link>
          </div>
        </section>
      )}
      <div className="g-shop-toolbar" style={{ marginTop: 18 }}>
        <div className="g-chips scroll g-grow">
          <button className={`g-chip ${!cat ? 'on' : ''}`} onClick={() => setCat('')}>
            {t('All', 'Tümü')}
          </button>
          {(tax?.categories ?? []).map((c) => (
            <button key={c} className={`g-chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(cat === c ? '' : c)}>
              {tCategory(c, locale)}
            </button>
          ))}
        </div>
        <div className="g-row" style={{ flexShrink: 0 }}>
          <button className={`g-chip ${nearby ? 'on' : ''}`} onClick={() => (me?.district ? setNearby(!nearby) : requireAuth() && toast.info(t('Set your neighbourhood in Settings.', 'Ayarlar’dan semtini seç.')))}>
            {t('Near me', 'Yakınımda')}
          </button>
          <button className="g-btn g-btn-soft" onClick={() => setFilters(true)}>
            <SlidersHorizontal size={16} /> {t('Filters', 'Filtreler')}
          </button>
          <select className="g-select g-shop-sort" value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t('Sort', 'Sırala')}>
            <option value="fit">{t('Best fit', 'Sana uygun')}</option>
            <option value="newest">{t('Newest', 'En yeni')}</option>
            <option value="value_asc">{t('Value: low to high', 'Değer: artan')}</option>
            <option value="value_desc">{t('Value: high to low', 'Değer: azalan')}</option>
          </select>
        </div>
      </div>
      {!data ? (
        <CardsSkeleton n={8} />
      ) : data.total === 0 ? (
        <Empty icon={<ArrowLeftRight size={26} />} title={t('No swap listings here', 'Burada takas ilanı yok')} />
      ) : (
        <>
          {data.matches.length > 0 && (
            <section style={{ marginBottom: 30 }}>
              <h2 className="g-section-title">{t(`${data.matches.length} listing${data.matches.length === 1 ? '' : 's'} you can swap with your items`, `Parçalarınla takas edebilecek ${data.matches.length} ilan`)}</h2>
              <p className="g-muted g-small" style={{ marginBottom: 14 }}>{t('They accept the kind of item you give', 'Karşılığında senin verdiğin türden parçayı kabul ediyorlar')}</p>
              <div className="g-swap-grid">
                {data.matches.map((l) => (
                  <SwapTile key={l.id} l={l} onOpen={() => (requireAuth() ? onOffer(l.id) : null)} />
                ))}
              </div>
            </section>
          )}
          {data.others.length > 0 && (
            <section>
              <h2 className="g-section-title" style={{ marginBottom: 14 }}>{data.matches.length ? t('Other swap listings', 'Diğer takas ilanları') : t('Swap listings', 'Takas ilanları')}</h2>
              <div className="g-swap-grid">
                {data.others.map((l) => (
                  <SwapTile key={l.id} l={l} onOpen={() => (requireAuth() ? onOffer(l.id) : null)} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
      <Modal
        open={filters}
        onClose={() => setFilters(false)}
        title={t('Filters', 'Filtreler')}
        footer={
          <button className="g-btn g-btn-ink" onClick={() => setFilters(false)}>
            {t('Show results', 'Sonuçları göster')}
          </button>
        }
      >
        <div className="g-grid-2">
          <div className="g-field">
            <span className="g-label">{t('Min value', 'En az değer')}</span>
            <input className="g-input" inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))} />
          </div>
          <div className="g-field">
            <span className="g-label">{t('Max value', 'En çok değer')}</span>
            <input className="g-input" inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))} />
          </div>
        </div>
      </Modal>
    </>
  );
}

function OfferCard({ o, onChange }: { o: SwapOffer; onChange: () => void }) {
  const { t, locale: loc } = useT();
  const router = useRouter();
  const { refresh } = useSocial();
  const { confirm, confirmNode } = useConfirm();
  const [pick, setPick] = useState(o.accepted_id || o.offered[0]?.id || '');
  const [counter, setCounter] = useState(false);
  const [cash, setCash] = useState(String(o.cash_diff || ''));
  const [busy, setBusy] = useState(false);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const incoming = o.direction === 'in';
  const mine = incoming ? [o.listing] : o.offered;
  const theirs = incoming ? o.offered : [o.listing];
  const act = async (body: Record<string, unknown>, msg: string) => {
    setBusy(true);
    try {
      await sapi.swapAct(o.id, body);
      toast.success(msg);
      onChange();
      void refresh();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const side = o.my_side;
  const other = side === 'owner' ? 'offerer' : 'owner';
  const ship = o.ship || {};
  const status: Record<string, [string, string, string]> = {
    pending: ['Waiting', 'Bekliyor', 'wait'],
    countered: ['Counter-offer', 'Karşı teklif', 'blue'],
    accepted: ['Accepted · ship it', 'Kabul edildi · kargola', 'ok'],
    shipping: ['Shipping', 'Kargoda', 'ok'],
    completed: ['Swapped', 'Takaslandı', 'ok'],
    declined: ['Declined', 'Reddedildi', 'bad'],
    auto_declined: ['Closed (another offer was accepted)', 'Kapandı (başka teklif kabul edildi)', 'bad'],
    withdrawn: ['Withdrawn', 'Geri çekildi', 'bad'],
    cancelled: ['Cancelled', 'İptal edildi', 'bad'],
    expired: ['Expired (no answer)', 'Süresi doldu (yanıt yok)', 'bad'],
  };
  const st = status[o.status] ?? [o.status, o.status, ''];
  const otherName = o.other.hidden ? `${t('User', 'Kullanıcı')}${o.other.rating ? ` · ★ ${rating(o.other.rating, loc)}` : ''}` : `@${o.other.username}`;
  return (
    <article className="g-card g-offer">
      <header className="g-between">
        <span className="g-small">
          <b>{incoming ? t(`From ${otherName}`, `${otherName} gönderdi`) : t(`To ${otherName}`, `${otherName} için`)}</b>
          <span className="g-muted"> · {ago(o.created_at, loc)}</span>
        </span>
        <span className={`g-status ${st[2]}`}>{t(st[0], st[1])}</span>
      </header>
      <div className="g-offer-sides">
        <div>
          <span className="g-kicker">{t('Yours', 'Senin')}</span>
          {mine.map((p) => (
            <Link key={p.id} href={`/social/product/${p.id}`} className="g-offer-item">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.images[0]} alt="" />
              <span className="g-grow" style={{ minWidth: 0 }}>
                <b className="g-ellipsis" style={{ display: 'block' }}>{p.title}</b>
                <span className="g-small">{money(p.swap_value || p.price, loc)}</span>
              </span>
            </Link>
          ))}
        </div>
        <ArrowLeftRight size={20} className="g-muted" />
        <div>
          <span className="g-kicker">{t('Theirs', 'Karşı taraf')}</span>
          {theirs.map((p) => (
            <label key={p.id} className={`g-offer-item ${incoming && o.status === 'pending' && theirs.length > 1 ? 'pickable' : ''} ${pick === p.id ? 'picked' : ''}`}>
              {incoming && o.status === 'pending' && theirs.length > 1 && <input type="radio" name={`pick-${o.id}`} checked={pick === p.id} onChange={() => setPick(p.id)} />}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.images[0]} alt="" />
              <span className="g-grow" style={{ minWidth: 0 }}>
                <b className="g-ellipsis" style={{ display: 'block' }}>{p.title}</b>
                <span className="g-small">
                  {money(p.swap_value || p.price, loc)} · {tCondition(p.condition, loc)}
                </span>
              </span>
            </label>
          ))}
        </div>
      </div>
      {(o.cash_diff > 0 || o.note) && (
        <p className="g-small g-muted">
          {o.cash_diff > 0 && (
            <b className="g-petrol">
              {o.status === 'countered' ? t('Asked difference', 'İstenen fark') : t('Cash difference', 'Nakit fark')}: {money(o.cash_diff, loc)}{' '}
            </b>
          )}
          {o.note && `“${o.note}”`}
        </p>
      )}

      {['accepted', 'shipping'].includes(o.status) && (
        <div className="g-card-soft" style={{ padding: 12, display: 'grid', gap: 8 }}>
          <div className="g-row-wrap g-small">
            <span className={`g-status ${ship[side]?.shipped_at ? 'ok' : ''}`}>{ship[side]?.shipped_at ? t('You shipped', 'Kargoladın') : t('You haven’t shipped', 'Henüz kargolamadın')}</span>
            <span className={`g-status ${ship[other]?.shipped_at ? 'ok' : ''}`}>{ship[other]?.shipped_at ? t('They shipped', 'Karşı taraf kargoladı') : t('They haven’t shipped', 'Karşı taraf kargolamadı')}</span>
            {ship[side]?.code && (
              <span>
                {t('Your cargo code', 'Kargo kodun')}: <b>{ship[side]!.code}</b>
              </span>
            )}
          </div>
          <div className="g-row-wrap">
            {!ship[side]?.code && (
              <button className="g-btn g-btn-sm g-btn-ink" disabled={busy} onClick={() => void act({ action: 'get_code' }, t('Cargo code ready', 'Kargo kodu hazır'))}>
                <Truck size={15} /> {t('Get cargo code', 'Kargo kodunu al')}
              </button>
            )}
            {ship[side]?.code && !ship[side]?.shipped_at && (
              <button className="g-btn g-btn-sm g-btn-ink" disabled={busy} onClick={() => void act({ action: 'shipped' }, t('Marked as shipped', 'Kargoya verildi'))}>
                <Truck size={15} /> {t('I shipped it', 'Kargoya verdim')}
              </button>
            )}
            {ship[other]?.shipped_at && !ship[side]?.received_at && (
              <button
                className="g-btn g-btn-sm g-btn-petrol"
                disabled={busy}
                onClick={async () => {
                  if (await confirm({ title: t('Received the item?', 'Parçayı teslim aldın mı?'), body: t('Confirm only after checking it.', 'Kontrol ettikten sonra onayla.'), ok: t('Yes, received', 'Evet, teslim aldım') }))
                    await act({ action: 'received' }, t('Thanks! Recorded.', 'Teşekkürler! Kaydedildi.'));
                }}
              >
                <Check size={15} /> {t('I received it', 'Parçayı teslim aldım')}
              </button>
            )}
            {o.status === 'accepted' && (
              <button
                className="g-btn g-btn-sm g-btn-danger"
                onClick={async () => {
                  if (await confirm({ title: t('Cancel this swap?', 'Takası iptal edelim mi?'), ok: t('Cancel swap', 'Takası iptal et'), danger: true }))
                    await act({ action: 'cancel' }, t('Swap cancelled', 'Takas iptal edildi'));
                }}
              >
                {t('Cancel', 'İptal et')}
              </button>
            )}
            {!o.dispute && (
              <button className="g-btn g-btn-sm g-btn-soft" onClick={() => setDisputeOpen(true)}>
                <AlertTriangle size={15} /> {t('Report a problem', 'Sorun bildir')}
              </button>
            )}
          </div>
        </div>
      )}

      {o.dispute && (
        <button className="g-note warn" style={{ width: '100%', textAlign: 'left' }} onClick={() => setDisputeOpen(true)}>
          <AlertTriangle size={15} />
          <span className="g-grow">
            {o.dispute.status === 'resolved' ? t('The problem with this swap was resolved.', 'Bu takastaki sorun çözüldü.') : t('A problem was reported for this swap. Our team is looking into it.', 'Bu takas için sorun bildirildi. Ekibimiz inceliyor.')}
          </span>
          <b>{t('View ›', 'Gör ›')}</b>
        </button>
      )}
      {o.status === 'completed' && !o.dispute && (
        <button className="g-text-btn g-small" style={{ alignSelf: 'flex-start' }} onClick={() => setDisputeOpen(true)}>
          {t('Something wrong with this swap?', 'Bu takasta bir sorun mu var?')}
        </button>
      )}
      {o.expires_at && (
        <p className="g-xs g-muted">{t(`Expires if not answered by ${new Date(o.expires_at).toLocaleDateString('en-GB')}`, `${new Date(o.expires_at).toLocaleDateString('tr-TR')} tarihine kadar yanıtlanmazsa süresi dolar`)}</p>
      )}
      <SwapDisputeModal
        open={disputeOpen}
        offerId={o.id}
        disputeId={o.dispute?.id ?? null}
        onClose={() => setDisputeOpen(false)}
        onChanged={onChange}
      />

      <footer className="g-row-wrap">
        {incoming && o.status === 'pending' && (
          <>
            <button
              className="g-btn g-btn-ink g-btn-sm"
              disabled={busy}
              onClick={async () => {
                const it = o.offered.find((x) => x.id === pick);
                const diff = (o.listing.swap_value || o.listing.price) - (it ? it.swap_value || it.price : 0);
                if (
                  await confirm({
                    title: t('Accept this swap?', 'Bu takası kabul ediyor musun?'),
                    body: t(
                      `You give “${o.listing.title}” and get “${it?.title}”.${o.cash_diff ? ` They add ${money(o.cash_diff, loc)}.` : ''} Other pending offers on these items will be declined automatically.`,
                      `“${o.listing.title}” veriyorsun, “${it?.title}” alıyorsun.${o.cash_diff ? ` Karşı taraf ${money(o.cash_diff, loc)} ekliyor.` : ''} Bu parçalardaki diğer bekleyen teklifler otomatik reddedilir.`,
                    ) + (diff > 300 && !o.cash_diff ? t(' Your item is worth more — consider a counter-offer.', ' Senin parçan daha değerli; karşı teklif verebilirsin.') : ''),
                    ok: t('Accept', 'Kabul et'),
                  })
                )
                  await act({ action: 'accept', item_id: pick }, t('Swap accepted', 'Takas kabul edildi'));
              }}
            >
              {t('Swap with this', 'Bununla takas et')}
            </button>
            <button className="g-btn g-btn-soft g-btn-sm" onClick={() => setCounter(!counter)}>
              {t('Counter-offer', 'Karşı teklif ver')}
            </button>
            <button className="g-btn g-btn-ghost g-btn-sm" disabled={busy} onClick={() => void act({ action: 'decline' }, t('Declined', 'Reddedildi'))}>
              {t('Decline', 'Reddet')}
            </button>
          </>
        )}
        {!incoming && o.status === 'pending' && (
          <button className="g-btn g-btn-ghost g-btn-sm" disabled={busy} onClick={() => void act({ action: 'withdraw' }, t('Offer withdrawn', 'Teklif geri çekildi'))}>
            {t('Withdraw', 'Geri çek')}
          </button>
        )}
        {!incoming && o.status === 'countered' && (
          <>
            <button className="g-btn g-btn-ink g-btn-sm" disabled={busy} onClick={() => void act({ action: 'accept' }, t('Swap accepted', 'Takas kabul edildi'))}>
              {t('Accept counter-offer', 'Karşı teklifi kabul et')}
            </button>
            <button className="g-btn g-btn-ghost g-btn-sm" disabled={busy} onClick={() => void act({ action: 'decline' }, t('Declined', 'Reddedildi'))}>
              {t('Decline', 'Reddet')}
            </button>
          </>
        )}
        {o.thread_id && (
          <button className="g-btn g-btn-ghost g-btn-sm" onClick={() => router.push(`/social/messages?t=${o.thread_id}`)}>
            <MessageCircle size={15} /> {t('Message', 'Mesaj')}
          </button>
        )}
      </footer>
      {counter && (
        <div className="g-row" style={{ marginTop: 4 }}>
          <div className="g-input-wrap g-grow">
            <span className="g-input-affix">₺</span>
            <input className="g-input affixed" inputMode="numeric" value={cash} onChange={(e) => setCash(e.target.value.replace(/\D/g, ''))} placeholder={t('Difference you ask for', 'İstediğin fark')} />
          </div>
          <button className="g-btn g-btn-ink" disabled={busy} onClick={() => void act({ action: 'counter', item_id: pick, cash_diff: Number(cash) || 0 }, t('Counter-offer sent', 'Karşı teklif gönderildi'))}>
            {t('Send', 'Gönder')}
          </button>
        </div>
      )}
      {confirmNode}
    </article>
  );
}

function Offers() {
  const { t } = useT();
  const params = useSearchParams();
  const listing = params.get('listing') || undefined;
  const { data, reload } = useData(`swap-offers:${listing ?? ''}`, () => sapi.swapOffers(listing));
  const [box, setBox] = useState<'in' | 'out' | 'past'>('in');
  if (!data)
    return (
      <div style={{ padding: 40, display: 'grid', placeItems: 'center' }}>
        <Spinner />
      </div>
    );
  const list = box === 'in' ? data.incoming : box === 'out' ? data.outgoing : data.history;
  return (
    <div className="g-stack" style={{ gap: 14 }}>
      {listing && (
        <div className="g-chip outline pill" style={{ alignSelf: 'flex-start' }}>
          {t('Showing offers for one item', 'Tek parçanın teklifleri')}
          <Link href="/social/exchange?tab=offers" aria-label={t('Show all', 'Tümünü göster')}>
            <X size={14} />
          </Link>
        </div>
      )}
      <div className="g-seg" style={{ alignSelf: 'flex-start' }}>
        <button role="tab" aria-selected={box === 'in'} onClick={() => setBox('in')}>
          {t('Received', 'Gelen')} {data.incoming.length ? <span className="g-count-pill">{data.incoming.length}</span> : null}
        </button>
        <button role="tab" aria-selected={box === 'out'} onClick={() => setBox('out')}>
          {t('Sent', 'Giden')} {data.outgoing.length ? <span className="g-count-pill grey">{data.outgoing.length}</span> : null}
        </button>
        <button role="tab" aria-selected={box === 'past'} onClick={() => setBox('past')}>
          {t('Past', 'Geçmiş')}
        </button>
      </div>
      {list.length === 0 ? (
        <Empty icon={<ArrowLeftRight size={26} />} title={box === 'in' ? t('No offers waiting', 'Bekleyen teklif yok') : box === 'out' ? t('You haven’t sent any offers', 'Henüz teklif göndermedin') : t('No past offers', 'Geçmiş teklif yok')} />
      ) : (
        list.map((o) => <OfferCard key={o.id} o={o} onChange={() => void reload()} />)
      )}
    </div>
  );
}

function MyParts() {
  const { t, locale: loc } = useT();
  const wantsText = useWantsText();
  const { data: items, reload } = useData('items', () => sapi.items());
  const { data: swap, reload: reloadPrefs } = useData('swap:prefs', () => sapi.swap({}));
  const [edit, setEdit] = useState<Listing | null>(null);
  const parts = (items ?? []).filter((i) => ['swap', 'sale_swap'].includes(i.state));
  const prefs = swap?.prefs;
  return (
    <div className="g-stack" style={{ gap: 14 }}>
      {prefs && (
        <section className="g-card g-card-pad">
          <div className="g-switch-row" style={{ borderTop: 0, paddingTop: 0 }}>
            <span>
              <b>{t('Receive swap offers', 'Takas teklifi al')}</b>
              <small>{prefs.open ? t('Your swap listings show in Swap.', 'Takas ilanların Takas’ta görünüyor.') : t('Your listings don’t show in Swap. Pending offers stay open.', 'İlanların Takas’ta görünmüyor. Bekleyen teklifler açık kalır.')}</small>
            </span>
            <Switch
              checked={prefs.open}
              onChange={async (v) => {
                await sapi.swapPrefs({ open: v });
                void reloadPrefs();
              }}
              label={t('Receive swap offers', 'Takas teklifi al')}
            />
          </div>
          <div className="g-switch-row" style={{ paddingBottom: 0 }}>
            <span>
              <b>{t('Who can send offers', 'Kimler teklif gönderebilir')}</b>
            </span>
            <div className="g-seg">
              {(['all', 'followers'] as const).map((w) => (
                <button role="tab"
                  key={w}
                  aria-selected={prefs.who === w}
                  style={{ height: 32, padding: '0 12px', fontSize: 13 }}
                  onClick={async () => {
                    await sapi.swapPrefs({ who: w });
                    void reloadPrefs();
                  }}
                >
                  {w === 'all' ? t('Everyone', 'Herkes') : t('Followers', 'Takipçilerim')}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}
      {!items ? (
        <CardsSkeleton n={4} />
      ) : parts.length === 0 ? (
        <Empty icon={<Package size={26} />} title={t('Nothing in swap yet', 'Henüz takasta parçan yok')} body={t('Put an item from My items up for swap.', 'Eşyam’dan bir parçayı takasa koy.')} action={<Link className="g-btn g-btn-ink" href="/social/account?s=items">{t('Open My items', 'Eşyam’ı aç')}</Link>} />
      ) : (
        <section className="g-card">
          {parts.map((p) => (
            <div key={p.id} className="g-order-row" style={{ cursor: 'default' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.images[0]} alt="" />
              <span className="g-grow" style={{ minWidth: 0 }}>
                <b className="g-ellipsis" style={{ display: 'block' }}>{p.title}</b>
                <span className="g-small g-muted">
                  {money(p.swap_value, loc)} · {t('accepts', 'kabul ettiği')}: {wantsText(p.swap_wants)}
                </span>
              </span>
              <div className="g-row-wrap" style={{ justifyContent: 'flex-end' }}>
                <Link className="g-btn g-btn-soft g-btn-sm" href={`/social/exchange?tab=offers&listing=${p.id}`}>
                  {t('Offers', 'Teklifler')}
                </Link>
                <button className="g-btn g-btn-soft g-btn-sm" onClick={() => setEdit(p)}>
                  {t('Edit rules', 'Şartı düzenle')}
                </button>
                <button
                  className="g-btn g-btn-ghost g-btn-sm"
                  onClick={async () => {
                    await sapi.swapUnlist(p.id);
                    toast.success(t('Removed from Swap', 'Takastan çıkarıldı'));
                    void reload();
                  }}
                >
                  {t('Remove', 'Takastan çıkar')}
                </button>
              </div>
            </div>
          ))}
        </section>
      )}
      <SwapListModal key={edit?.id ?? 'none'} item={edit} onClose={() => setEdit(null)} onDone={() => void reload()} />
    </div>
  );
}

function PutUpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, locale: loc } = useT();
  const { data: items, reload } = useData(open ? 'items' : null, () => sapi.items());
  const [pick, setPick] = useState<Listing | null>(null);
  const candidates = (items ?? []).filter((i) => ['sale', 'kept'].includes(i.state));
  return (
    <>
      <Modal open={open && !pick} onClose={onClose} title={t('Put an item up for swap', 'Takasa parça koy')}>
        {!items ? (
          <Spinner />
        ) : (
          <div className="g-tag-pick">
            {candidates.map((i) => (
              <button key={i.id} onClick={() => setPick(i)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={i.images[0]} alt="" />
                <span className="g-ellipsis">{i.title}</span>
                <small>{i.price ? money(i.price, loc) : t('No price yet', 'Fiyat yok')}</small>
              </button>
            ))}
            <Link href="/social/create?type=item" className="g-swap-part add" style={{ minHeight: 140 }}>
              <Plus size={22} />
              <span className="g-small">{t('New item', 'Yeni parça ekle')}</span>
            </Link>
          </div>
        )}
        <p className="g-help" style={{ marginTop: 12 }}>{t('Items in Swap show in the Swap listings and in your profile’s Items tab.', 'Takastaki parçalar Takas ilanlarında ve profilindeki Eşyaları sekmesinde görünür.')}</p>
      </Modal>
      <SwapListModal
        key={pick?.id ?? 'none'}
        item={pick}
        onClose={() => setPick(null)}
        onDone={() => {
          setPick(null);
          onClose();
          void reload();
        }}
      />
    </>
  );
}

function ExchangeInner() {
  const { t } = useT();
  const params = useSearchParams();
  const router = useRouter();
  const { me, meLoading, counts, requireAuth } = useSocial();
  const tab = (params.get('tab') as Tab) || 'listings';
  const [how, setHow] = useState(false);
  const [offerFor, setOfferFor] = useState<string | null>(() => params.get('offer_on'));
  const [putUp, setPutUp] = useState(false);
  const setTab = (k: Tab) => router.push(k === 'listings' ? '/social/exchange' : `/social/exchange?tab=${k}`, { scroll: false });
  const needsLogin = !meLoading && !me && tab !== 'listings';
  return (
    <div className="g-page">
      <ShipNotice />
      <div className="g-ph">
        <div>
          <h1>{t('Swap', 'Takas')}</h1>
          <p>
            {t('Swap something you don’t use for something you want.', 'Kullanmadığın bir parçayı, istediğin bir parçayla değiş.')}{' '}
            <button className="g-link" onClick={() => setHow(true)}>
              {t('How does it work?', 'Nasıl işler?')} <CircleHelp size={14} style={{ verticalAlign: -2 }} />
            </button>
          </p>
        </div>
        <button className="g-btn g-btn-ink" onClick={() => requireAuth() && setPutUp(true)}>
          <Plus size={17} /> {t('Put an item up for swap', 'Takasa parça koy')}
        </button>
      </div>
      <div className="g-tabs" style={{ marginBottom: 20 }}>
        <button role="tab" aria-selected={tab === 'listings'} onClick={() => setTab('listings')}>
          {t('Listings', 'İlanlar')}
        </button>
        <button role="tab" aria-selected={tab === 'offers'} onClick={() => setTab('offers')}>
          {t('Offers', 'Teklifler')} {counts.swap_offers ? <span className="g-count-pill">{counts.swap_offers}</span> : null}
        </button>
        <button role="tab" aria-selected={tab === 'mine'} onClick={() => setTab('mine')}>
          {t('My items in swap', 'Parçalarım')}
        </button>
      </div>
      {needsLogin ? (
        <LoginWall title={t('Your swaps', 'Takasların')} body={t('Log in to see your offers and items.', 'Tekliflerini ve parçalarını görmek için giriş yap.')} />
      ) : tab === 'offers' ? (
        <Offers />
      ) : tab === 'mine' ? (
        <MyParts />
      ) : (
        <Listings onOffer={setOfferFor} />
      )}
      <HowItWorks open={how} onClose={() => setHow(false)} />
      {offerFor && <SwapOfferModal listingId={offerFor} open onClose={() => setOfferFor(null)} />}
      <PutUpModal open={putUp} onClose={() => setPutUp(false)} />
    </div>
  );
}

export default function ExchangePage() {
  return (
    <Suspense fallback={null}>
      <ExchangeInner />
    </Suspense>
  );
}

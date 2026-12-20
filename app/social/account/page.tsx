'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  Box,
  CalendarClock,
  Camera,
  ChevronRight,
  CircleHelp,
  Eye,
  EyeOff,
  GraduationCap,
  Heart,
  KeyRound,
  LayoutGrid,
  Lock,
  MapPin,
  MessageCircle,
  MessageCircleQuestion,
  MoreHorizontal,
  Package,
  Pencil,
  Plus,
  Search,
  Settings,
  Tag,
  Trash2,
  Truck,
  UserRound,
  Wallet,
  Monitor,
  Moon,
  Sun,
} from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { dateLabel, money, whenLabel } from '@/lib/social2/format';
import { useData, useNow, useT } from '@/lib/social2/hooks';
import type { ItemCard, Order, Task } from '@/lib/social2/types';
import { useSocial } from '@/components/social2/SocialContext';
import { OrderSheet, orderStatusLabel, statusTone } from '@/components/social2/OrderSheet';
import { SwapListModal } from '@/components/social2/SwapListModal';
import { Avatar, CardsSkeleton, Empty, LoginWall, Menu, Modal, ProductCard, Skeleton, Spinner, Switch, useConfirm } from '@/components/social2/ui';
import { useLocale } from '@/contexts/LocaleContext';

type Section = 'summary' | 'orders' | 'favourites' | 'searches' | 'sales' | 'earnings' | 'items';

/* ---------------- Pending tasks ---------------- */

function taskView(task: Task, t: (en: string, tr: string) => string, locale: 'en' | 'tr') {
  const due = task.due ? ` · ${t('by', 'son')} ${dateLabel(task.due, locale)}` : '';
  switch (task.kind) {
    case 'ship':
      return { icon: <Truck size={18} />, title: t('Ship it', 'Kargoya ver'), sub: `${task.title}${due}`, cta: t('Ship', 'Kargoya ver') };
    case 'set_meetup':
      return { icon: <MapPin size={18} />, title: t('Arrange the meet-up', 'Buluşma ayarla'), sub: `${task.title}${due}`, cta: t('Suggest', 'Öner') };
    case 'pick_time':
      return {
        icon: <CalendarClock size={18} />,
        title: t('Pick the meet-up time', 'Buluşma saatini seç'),
        sub: `${task.title} · ${(task.times ?? []).map((x) => whenLabel(x, locale)).join(t(' or ', ' ya da '))}`,
        cta: t('Pick time', 'Saat seç'),
      };
    case 'meetup_today':
      return { icon: <MapPin size={18} />, title: t(`Meet-up today ${whenLabel(task.time, locale).split(' ').pop()}`, `Bugün buluşma ${whenLabel(task.time, locale).split(' ').pop()}`), sub: `${task.title} · ${task.place}`, cta: task.role === 'buyer' ? t('My code', 'Kodum') : t('Enter code', 'Kodu gir') };
    case 'meetup_happened':
      return { icon: <KeyRound size={18} />, title: t('Did the meet-up happen?', 'Buluşma oldu mu?'), sub: `${task.title}${due}`, cta: t('Open', 'Aç') };
    case 'confirm_received':
      return { icon: <Package size={18} />, title: t('Did you receive it?', 'Teslim aldın mı?'), sub: `${task.title}${due}`, cta: t('Confirm', 'Onayla') };
    case 'questions':
      return { icon: <MessageCircleQuestion size={18} />, title: t(`${task.count} question${task.count === 1 ? '' : 's'} waiting`, `${task.count} soru cevap bekliyor`), sub: (task.titles ?? []).join(', '), cta: t('Answer', 'Cevapla'), external: true };
    case 'buyers_waiting':
      return { icon: <MessageCircle size={18} />, title: t(`${task.count} buyer${task.count === 1 ? '' : 's'} waiting for a reply`, `${task.count} alıcı cevap bekliyor`), sub: (task.titles ?? []).join(', '), cta: t('Reply', 'Cevapla'), external: true };
    case 'swap_offers':
      return { icon: <ArrowLeftRight size={18} />, title: t(`${task.count} swap offer${task.count === 1 ? '' : 's'} for ${task.title}`, `${task.title} için ${task.count} teklif`), sub: t('Waiting for your answer', 'Cevabını bekliyor'), cta: t('See', 'Gör'), external: true };
    case 'swap_counter':
      return { icon: <ArrowLeftRight size={18} />, title: t('Counter-offer', 'Karşı teklif'), sub: `${task.title} · ${money(task.cash ?? 0, locale)} ${t('difference', 'fark')}`, cta: t('See', 'Gör'), external: true };
    case 'lesson_new':
      return { icon: <GraduationCap size={18} />, title: t('New lesson request', 'Yeni ders talebi'), sub: task.title ?? '', cta: t('Reply', 'Yanıtla'), external: true };
    case 'lesson_pick_time':
      return { icon: <GraduationCap size={18} />, title: t('Teacher offered times', 'Hoca saat önerdi'), sub: task.title ?? '', cta: t('Pick time', 'Saat seç'), external: true };
    case 'lesson_happened':
      return { icon: <GraduationCap size={18} />, title: t('Did the lesson happen?', 'Ders yapıldı mı?'), sub: task.title ?? '', cta: t('Answer', 'Cevapla'), external: true };
    default:
      return { icon: <Box size={18} />, title: task.kind, sub: task.title ?? '', cta: t('Open', 'Aç') };
  }
}

function useTaskAction(openOrder: (id: string) => void) {
  const router = useRouter();
  return (task: Task) => {
    if (task.order_id) return openOrder(task.order_id);
    if (task.kind === 'questions' && task.product_id) return router.push(`/social/product/${task.product_id}#questions`);
    if (task.kind === 'buyers_waiting') return router.push(`/social/messages?box=deal${task.thread_id ? `&t=${task.thread_id}` : ''}`);
    if (task.kind === 'swap_offers') return router.push(`/social/exchange?tab=offers&listing=${task.listing_id}`);
    if (task.kind === 'swap_counter') return router.push(`/social/exchange?tab=offers&offer=${task.offer_id}`);
    if (task.request_id) return router.push(`/social/learn/requests?r=${task.request_id}`);
  };
}

function Tasks({ openOrder }: { openOrder: (id: string) => void }) {
  const { t, locale } = useT();
  const { data } = useData('tasks', () => sapi.tasks());
  const [all, setAll] = useState(false);
  const go = useTaskAction(openOrder);
  if (!data) return <Skeleton h={120} r={18} />;
  if (!data.tasks.length && !data.upcoming.length) return null;
  const shown = all ? data.tasks : data.tasks.slice(0, data.tasks.length > 5 ? 4 : 5);
  return (
    <section className="g-card g-tasks">
      {data.tasks.length > 0 && (
        <>
          <h2 className="g-tasks-title">
            {t('Pending tasks', 'Bekleyen işler')} <span className="g-count-pill" style={{ background: 'var(--petrol)' }}>{data.tasks.length}</span>
          </h2>
          {shown.map((task, i) => {
            const v = taskView(task, t, locale);
            return (
              <button key={i} className="g-task" onClick={() => go(task)}>
                <span className="g-task-ico">{v.icon}</span>
                <span className="g-grow" style={{ minWidth: 0 }}>
                  <b>{v.title}</b>
                  <span className="g-ellipsis">{v.sub}</span>
                </span>
                <span className="g-btn g-btn-soft g-btn-sm g-hide-mobile">
                  {v.cta} {v.external && <ArrowUpRight size={13} />}
                </span>
              </button>
            );
          })}
          {data.tasks.length > 5 && !all && (
            <button className="g-tasks-more" onClick={() => setAll(true)}>
              {t(`See all (${data.tasks.length})`, `Tümünü gör (${data.tasks.length})`)}
            </button>
          )}
        </>
      )}
      {data.upcoming.length > 0 && (
        <>
          <h3 className="g-kicker" style={{ padding: '14px 16px 4px' }}>{t('Coming up', 'Yaklaşan')}</h3>
          {data.upcoming.map((u, i) => (
            <button key={i} className="g-task calm" onClick={() => go(u)}>
              <span className="g-task-ico">{u.kind === 'lesson' ? <GraduationCap size={18} /> : <MapPin size={18} />}</span>
              <span className="g-grow" style={{ minWidth: 0 }}>
                <b>
                  {u.kind === 'meetup'
                    ? t(`Meet-up ${whenLabel(u.time, locale)}`, `Buluşma ${whenLabel(u.time, locale)}`)
                    : u.kind === 'lesson'
                      ? t(`Lesson ${whenLabel(u.time, locale)}`, `Ders ${whenLabel(u.time, locale)}`)
                      : u.kind === 'waiting_seller'
                        ? t('Waiting for the seller to suggest a meet-up', 'Satıcının buluşma önermesi bekleniyor')
                        : t('Waiting for an answer to your proposal', 'Önerine cevap bekleniyor')}
                </b>
                <span className="g-ellipsis">
                  {u.title}
                  {u.place ? ` · ${u.place}` : ''}
                </span>
              </span>
              <ChevronRight size={16} className="g-muted" />
            </button>
          ))}
        </>
      )}
    </section>
  );
}

/* ---------------- Orders / sales ---------------- */

function OrderRow({ o, onOpen }: { o: Order; onOpen: () => void }) {
  const { t, locale } = useT();
  return (
    <button className="g-order-row" onClick={onOpen}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {o.image ? <img src={o.image} alt="" /> : <span className="g-skel" style={{ width: 56, height: 56 }} />}
      <span className="g-grow" style={{ minWidth: 0 }}>
        <b className="g-ellipsis" style={{ display: 'block' }}>{o.title}</b>
        <span className="g-small g-muted">
          {o.role === 'seller' ? `${t('Buyer', 'Alıcı')}: ${o.buyer_name} · ` : ''}
          {o.delivery === 'hand' ? t('Hand delivery', 'Elden teslim') : t('Cargo', 'Kargo')} · {dateLabel(o.created_at, locale)}
        </span>
        <span className={`g-status ${statusTone(o)}`} style={{ marginTop: 4 }}>{orderStatusLabel(o, t)}</span>
      </span>
      <b className="g-order-amount">{money(o.role === 'seller' ? o.net : o.total, locale)}</b>
      <ChevronRight size={16} className="g-muted" />
    </button>
  );
}

function Orders({ kind, openOrder }: { kind: 'orders' | 'sales'; openOrder: (id: string) => void }) {
  const { t } = useT();
  const { data } = useData(kind, () => (kind === 'orders' ? sapi.orders() : sapi.sales()));
  if (!data) return <Skeleton h={200} r={18} />;
  if (!data.length)
    return (
      <Empty
        icon={kind === 'orders' ? <Package size={26} /> : <Tag size={26} />}
        title={kind === 'orders' ? t('No orders yet', 'Henüz siparişin yok') : t('No sales yet', 'Henüz satışın yok')}
        action={
          <Link className="g-btn g-btn-ink" href={kind === 'orders' ? '/social/shop' : '/social/create?type=listing'}>
            {kind === 'orders' ? t('Go shopping', 'Alışverişe başla') : t('Sell an item', 'Ürün sat')}
          </Link>
        }
      />
    );
  const active = data.filter((o) => !['completed', 'cancelled'].includes(o.status));
  const done = data.filter((o) => ['completed', 'cancelled'].includes(o.status));
  return (
    <div className="g-stack" style={{ gap: 18 }}>
      {kind === 'sales' && <p className="g-help">{t('Ship within 2 working days of the sale (weekends don’t count).', 'Satıştan sonra 2 iş günü içinde kargoya ver (hafta sonu sayılmaz).')}</p>}
      {active.length > 0 && (
        <section className="g-card">
          <h3 className="g-kicker" style={{ padding: '14px 16px 4px' }}>{t('Active', 'Aktif')}</h3>
          {active.map((o) => (
            <OrderRow key={o.id} o={o} onOpen={() => openOrder(o.id)} />
          ))}
        </section>
      )}
      {done.length > 0 && (
        <section className="g-card">
          <h3 className="g-kicker" style={{ padding: '14px 16px 4px' }}>{t('Past', 'Geçmiş')}</h3>
          {done.map((o) => (
            <OrderRow key={o.id} o={o} onOpen={() => openOrder(o.id)} />
          ))}
        </section>
      )}
    </div>
  );
}

function Earnings() {
  const { t, locale } = useT();
  const { me } = useSocial();
  const { data, mutate } = useData('earnings', () => sapi.earnings());
  const { confirm, confirmNode } = useConfirm();
  if (!data) return <Skeleton h={200} r={18} />;
  const seller = me?.seller_info;
  return (
    <div className="g-stack" style={{ gap: 18 }}>
      {!seller?.complete && (
        <p className="g-note warn">
          <Wallet size={15} />
          <span className="g-grow">{t('Add your name, ID number and IBAN to receive your sales money.', 'Satış paranı alabilmek için adını, kimlik numaranı ve IBAN’ını ekle.')}</span>
          <Link className="g-link" href="/social/settings?s=seller">
            {t('Seller details ›', 'Satıcı bilgileri ›')}
          </Link>
        </p>
      )}
      <div className="g-earn-cards">
        <div className="g-card g-card-pad">
          <span className="g-kicker">{t('Pending', 'Beklemede')}</span>
          <b>{money(data.pending, locale)}</b>
          <span className="g-help">{t('Released when the buyer confirms or the handover code is entered', 'Alıcı onaylayınca ya da teslim kodu girilince serbest kalır')}</span>
        </div>
        <div className="g-card g-card-pad">
          <span className="g-kicker">{t('Withdrawable', 'Çekilebilir')}</span>
          <b className="g-petrol">{money(data.withdrawable, locale)}</b>
          <button
            className="g-btn g-btn-ink g-btn-sm"
            disabled={data.withdrawable <= 0 || !seller?.complete}
            onClick={async () => {
              const to = seller?.iban_masked ?? '';
              if (!(await confirm({ title: t('Transfer to your bank account?', 'Hesabına aktaralım mı?'), body: t(`${money(data.withdrawable, locale)} will be sent to ${to}.`, `${money(data.withdrawable, locale)} ${to} hesabına gönderilecek.`), ok: t('Transfer', 'Aktar') }))) return;
              try {
                mutate(await sapi.withdraw());
                toast.success(t('Transfer started', 'Aktarım başlatıldı'));
              } catch (e) {
                toast.error(errorMessage(e));
              }
            }}
          >
            {t('Transfer to my account', 'Hesabıma aktar')}
          </button>
        </div>
        <div className="g-card g-card-pad">
          <span className="g-kicker">{t('Transferred', 'Aktarılan')}</span>
          <b>{money(data.transferred, locale)}</b>
          <span className="g-help">{t(`Prices shown after ${Math.round(data.commission_rate * 100)}% commission`, `%${Math.round(data.commission_rate * 100)} komisyon sonrası tutarlar`)}</span>
        </div>
      </div>
      <section className="g-card">
        <h3 className="g-kicker" style={{ padding: '14px 16px 4px' }}>{t('History', 'Geçmiş')}</h3>
        {data.history.length === 0 && <p className="g-muted g-small" style={{ padding: 16 }}>{t('Nothing yet.', 'Henüz bir şey yok.')}</p>}
        {data.history.map((h, i) => (
          <div key={i} className="g-order-row" style={{ cursor: 'default' }}>
            <span className="g-task-ico">{h.kind === 'payout' ? <Wallet size={18} /> : <Tag size={18} />}</span>
            <span className="g-grow">
              <b>{h.title}</b>
              <span className="g-small g-muted" style={{ display: 'block' }}>
                {dateLabel(h.at, locale)}
                {h.hand ? ` · ${t('hand delivery', 'elden teslim')}` : ''}
              </span>
            </span>
            <span style={{ textAlign: 'right' }}>
              <b className={h.state === 'withdrawable' ? 'g-petrol' : h.state === 'pending' ? 'g-muted' : ''}>
                {h.amount > 0 && h.state !== 'pending' ? '+' : ''}
                {money(h.amount, locale)}
              </b>
              {h.state === 'pending' && <span className="g-xs g-muted" style={{ display: 'block' }}>{t('Pending', 'Beklemede')}</span>}
            </span>
          </div>
        ))}
      </section>
      {confirmNode}
    </div>
  );
}

/* ---------------- Items ---------------- */

const ITEM_STATES: [string, string, string][] = [
  ['all', 'All', 'Hepsi'],
  ['sale', 'On sale', 'Satışta'],
  ['swap', 'In swap', 'Takasta'],
  ['swapping', 'Swap in progress', 'Takas sürecinde'],
  ['kept', 'Kept', 'Bende'],
  ['sold', 'Sold', 'Satıldı'],
  ['missing_info', 'Missing info', 'Bilgi eksik'],
];

function stateLabel(s: string, t: (en: string, tr: string) => string) {
  const map: Record<string, [string, string]> = {
    sale: ['On sale', 'Satışta'],
    sale_swap: ['On sale · swap', 'Satışta · takasta'],
    swap: ['In swap', 'Takasta'],
    swapping: ['Swap in progress', 'Takas sürecinde'],
    swapped: ['Swapped', 'Takaslandı'],
    kept: ['Kept', 'Bende'],
    sold: ['Sold', 'Satıldı'],
    missing_info: ['Missing info · only you see it', 'Bilgi eksik · sadece sen görürsün'],
  };
  const m = map[s];
  return m ? t(m[0], m[1]) : s;
}

function QuickSell({ item, onClose, onDone }: { item: ItemCard | null; onClose: () => void; onDone: () => void }) {
  const { t, locale } = useT();
  const { me } = useSocial();
  const [price, setPrice] = useState(item?.price ? String(item.price) : '');
  const [showName, setShowName] = useState(me ? me.sales_visibility !== 'none' : true);
  const [swap, setSwap] = useState(false);
  const { data: hint } = useData(item?.category ? `hint:${item.category}:${item.type_name ?? ''}` : null, () => sapi.priceHint(item!.category!, item!.type_name || undefined));
  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title={t('Put on sale', 'Satışa çıkar')}
      footer={
        <button
          className="g-btn g-btn-ink"
          disabled={!(Number(price) >= 20)}
          onClick={async () => {
            try {
              await sapi.updateListing(item!.id, { status: 'active', price: Number(price), show_name: showName, item_state: swap ? 'sale_swap' : 'sale' });
              toast.success(item!.waiting_count ? t(`On sale — we told ${item!.waiting_count} people`, `Satışta; ${item!.waiting_count} kişiye haber verdik`) : t('Your item is on sale', 'Parçan satışta'));
              onDone();
              onClose();
            } catch (e) {
              toast.error(errorMessage(e));
            }
          }}
        >
          {t('Put on sale', 'Satışa çıkar')}
          {Number(price) ? ` · ${money(Number(price), locale)}` : ''}
        </button>
      }
    >
      <div className="g-stack">
        <div className="g-input-wrap">
          <span className="g-input-affix">₺</span>
          <input className="g-input affixed" style={{ height: 52, fontSize: 20, fontWeight: 700 }} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))} />
        </div>
        {hint && (
          <div className="g-chips">
            {[hint.low, hint.mid, hint.high].map((v) => (
              <button key={v} className="g-chip outline" onClick={() => setPrice(String(Math.round(v)))}>
                {money(v, locale)}
              </button>
            ))}
          </div>
        )}
        {item?.waiting_count ? <p className="g-note petrol">{t(`${item.waiting_count} people asked to be notified — we’ll tell them right away.`, `${item.waiting_count} kişi “Satışa çıkınca haber ver” dedi; hemen haber veririz.`)}</p> : null}
        <div className="g-switch-row" style={{ borderTop: 0 }}>
          <span>
            <b>{t('Also open to swap', 'Takasa da aç')}</b>
          </span>
          <Switch checked={swap} onChange={setSwap} label="" />
        </div>
        <div className="g-switch-row">
          <span>
            <b>{t('Show my name on this listing', 'Bu ilanda adımı göster')}</b>
            <small>{showName ? t('Buyers see your profile.', 'Alıcılar profilini görür.') : t('Buyers see “Seller ★ rating” only.', 'Alıcılar yalnızca “Satıcı ★ puan” görür.')}</small>
          </span>
          <Switch checked={showName} onChange={setShowName} label="" />
        </div>
      </div>
    </Modal>
  );
}

function Items() {
  const { t, locale } = useT();
  const { me } = useSocial();
  const router = useRouter();
  const params = useSearchParams();
  const { data, reload } = useData('items', () => sapi.items());
  const [state, setState] = useState('all');
  const [q, setQ] = useState('');
  const [sell, setSell] = useState<ItemCard | null>(null);
  const [swap, setSwap] = useState<ItemCard | null>(null);
  const { confirm, confirmNode } = useConfirm();
  useEffect(() => {
    const e = params.get('edit');
    if (e) router.replace(`/social/create?type=listing&edit=${e}`);
  }, [params, router]);
  const list = useMemo(
    () =>
      (data ?? []).filter((i) => {
        if (q && !i.title?.toLocaleLowerCase('tr-TR').includes(q.toLocaleLowerCase('tr-TR'))) return false;
        if (state === 'all') return true;
        if (state === 'sale') return i.state === 'sale' || i.state === 'sale_swap';
        if (state === 'swap') return i.state === 'swap' || i.state === 'sale_swap';
        return i.state === state;
      }),
    [data, state, q],
  );
  const count = (k: string) => (data ?? []).filter((i) => (k === 'sale' ? ['sale', 'sale_swap'].includes(i.state) : k === 'swap' ? ['swap', 'sale_swap'].includes(i.state) : i.state === k)).length;
  const update = async (i: ItemCard, body: Record<string, unknown>, msg: string) => {
    try {
      await sapi.updateListing(i.id, body);
      toast.success(msg);
      void reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  const publicCount = count('sale') + (data ?? []).filter((i) => i.state === 'swap').length;
  return (
    <div className="g-stack" style={{ gap: 16 }}>
      {me && (
        <p className="g-note g-items-note">
          <Lock size={15} />
          <span className="g-grow">
            <b>{t('Only you can see all of My items.', 'Eşyam’ın tamamı sadece sen görürsün.')}</b>{' '}
            {t(
              `The ${publicCount} items you put on sale or swap are public and show in your profile's "Items" tab.`,
              `Satışa ya da takasa açtığın ${publicCount} parça herkese açık; profilindeki “Eşyaları” sekmesinde görünür.`,
            )}
          </span>
          <Link className="g-link" href={`/social/profile/${me.username}?tab=items`}>
            {t('View as visitor ›', 'Ziyaretçi gibi gör ›')}
          </Link>
        </p>
      )}
      <div className="g-between" style={{ flexWrap: 'wrap' }}>
        <div className="g-chips scroll g-grow">
          {ITEM_STATES.filter(([k]) => k === 'all' || count(k) > 0).map(([k, en, tr]) => (
            <button key={k} className={`g-chip ${state === k ? 'on' : ''}`} onClick={() => setState(k)}>
              {t(en, tr)} {k !== 'all' && <small>{count(k)}</small>}
            </button>
          ))}
        </div>
        <div className="g-input-wrap g-items-search" style={{ width: 220 }}>
          <Search size={16} />
          <input className="g-input g-input-sm" placeholder={t('Search my items', 'Eşyamda ara')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      {!data ? (
        <CardsSkeleton n={8} />
      ) : (
        <div className="g-grid-cards g-items-grid">
          <Link href="/social/create?type=item" className="g-item-add">
            <Camera size={26} />
            <b>{t('Add with a photo', 'Fotoğrafla ekle')}</b>
            <span className="g-small g-muted">{t('No details needed', 'Bilgi girmeden')}</span>
          </Link>
          {list.map((i) => (
            <div key={i.id} className="g-item">
              <ProductCard
                owner
                listing={i}
                href={i.state === 'missing_info' ? `/social/create?type=listing&edit=${i.id}` : `/social/product/${i.id}`}
                showSeller={false}
                badge={
                  <span className={`g-item-state on-photo ${i.state}`}>
                    <i />
                    {stateLabel(i.state, t)}
                    {(i.state === 'sale' || i.state === 'sale_swap') && ` · ${money(i.price, locale)}`}
                    {!i.show_name && ['sale', 'sale_swap', 'swap'].includes(i.state) && <EyeOff size={12} aria-label={t('your name isn’t shown', 'adın görünmüyor')} />}
                  </span>
                }
                extra={
                  <div className="g-item-foot">
                    {i.from_order && <span className="g-xs g-muted">🧾 {t('Bought on Gedikpascha', 'Gedikpascha’dan aldın')}</span>}
                    {i.waiting_count > 0 && i.state === 'kept' && (
                      <button className="g-item-wait" onClick={() => setSell(i)}>
                        <Bell size={13} /> {t(`${i.waiting_count} people waiting · Put on sale`, `${i.waiting_count} kişi bekliyor · Satışa aç`)}
                      </button>
                    )}
                    {i.state !== 'sold' && i.state !== 'swapped' && i.state !== 'swapping' && (
                      <Menu
                        align="right"
                        trigger={(p) => (
                          <button className="g-item-menu" aria-label={t('Item options', 'Parça seçenekleri')} {...p}>
                            <MoreHorizontal size={18} />
                          </button>
                        )}
                      >
                        {i.state === 'missing_info' ? (
                          <Link href={`/social/create?type=listing&edit=${i.id}`}>
                            <Pencil size={16} /> {t('Complete and sell', 'Tamamla ve sat')}
                          </Link>
                        ) : (
                          <>
                            <Link href={`/social/create?type=listing&edit=${i.id}`}>
                              <Pencil size={16} /> {t('Edit', 'Düzenle')}
                            </Link>
                            {i.state === 'kept' && (
                              <button onClick={() => setSell(i)}>
                                <Tag size={16} /> {t('Put on sale', 'Satışa çıkar')}
                              </button>
                            )}
                            {!['swap', 'sale_swap'].includes(i.state) && (
                              <button onClick={() => setSwap(i)}>
                                <ArrowLeftRight size={16} /> {t('Put up for swap', 'Takasa koy')}
                              </button>
                            )}
                            {['swap', 'sale_swap'].includes(i.state) && (
                              <button
                                onClick={async () => {
                                  await sapi.swapUnlist(i.id);
                                  toast.success(t('Removed from Swap', 'Takastan çıkarıldı'));
                                  void reload();
                                }}
                              >
                                <ArrowLeftRight size={16} /> {t('Remove from swap', 'Takastan çıkar')}
                              </button>
                            )}
                            {['sale', 'sale_swap', 'swap'].includes(i.state) && (
                              <>
                                <button onClick={() => void update(i, { show_name: !i.show_name }, i.show_name ? t('Your name is now hidden on this listing', 'Bu ilanda adın artık gizli') : t('Your name is shown on this listing', 'Bu ilanda adın görünüyor'))}>
                                  {i.show_name ? <EyeOff size={16} /> : <Eye size={16} />} {i.show_name ? t('Hide my name', 'Adımı gizle') : t('Show my name', 'Adımı göster')}
                                </button>
                                <button onClick={() => void update(i, { status: 'kept' }, t('Taken off sale — kept in My items', 'Satıştan kaldırıldı; Eşyam’da duruyor'))}>
                                  <Box size={16} /> {t('Take off sale', 'Satıştan kaldır')}
                                </button>
                              </>
                            )}
                          </>
                        )}
                        <hr />
                        <button
                          className="danger"
                          onClick={async () => {
                            if (!(await confirm({ title: t('Delete this item?', 'Bu parçayı silelim mi?'), ok: t('Delete', 'Sil'), danger: true }))) return;
                            await sapi.removeListing(i.id);
                            toast.success(t('Deleted', 'Silindi'));
                            void reload();
                          }}
                        >
                          <Trash2 size={16} /> {t('Delete', 'Sil')}
                        </button>
                      </Menu>
                    )}
                  </div>
                }
              />
            </div>
          ))}
        </div>
      )}
      {data && list.length === 0 && <p className="g-muted" style={{ textAlign: 'center' }}>{t('Nothing here.', 'Burada bir şey yok.')}</p>}
      <Link href="/social/create?type=item" className="g-fab g-only-mobile" aria-label={t('Add', 'Ekle')}>
        <Plus size={24} />
      </Link>
      <QuickSell key={`sell-${sell?.id ?? 'none'}`} item={sell} onClose={() => setSell(null)} onDone={() => void reload()} />
      <SwapListModal key={`swap-${swap?.id ?? 'none'}`} item={swap} onClose={() => setSwap(null)} onDone={() => void reload()} />
      {confirmNode}
    </div>
  );
}

/* ---------------- Favourites / saved searches ---------------- */

function Favourites() {
  const { t } = useT();
  const { data, mutate } = useData('favourites', () => sapi.favourites());
  if (!data) return <CardsSkeleton n={6} />;
  if (!data.length)
    return <Empty icon={<Heart size={26} />} title={t('No favourites yet', 'Henüz favorin yok')} body={t('Tap the heart on items you like. We’ll tell you when the price drops.', 'Beğendiğin ürünlerde kalbe dokun. Fiyat düşünce haber veririz.')} action={<Link className="g-btn g-btn-ink" href="/social/shop">{t('Go to the Shop', 'Mağaza’ya git')}</Link>} />;
  return (
    <div className="g-grid-cards">
      {data.map((l) => (
        <ProductCard key={l.id} listing={l} onFav={(v) => !v && mutate(data.filter((x) => x.id !== l.id))} />
      ))}
    </div>
  );
}

function Searches() {
  const { t } = useT();
  const { data, mutate } = useData('saved-searches', () => sapi.savedSearches());
  if (!data) return <Skeleton h={120} r={18} />;
  if (!data.length)
    return <Empty icon={<Bell size={26} />} title={t('No saved searches', 'Kayıtlı araman yok')} body={t('In the Shop, tap “Save search” and we’ll tell you about new items.', 'Mağaza’da “Aramayı kaydet”e dokun; yeni ürün gelince haber verelim.')} />;
  return (
    <section className="g-card">
      {data.map((s) => (
        <div key={s.id} className="g-order-row" style={{ cursor: 'default' }}>
          <span className="g-task-ico">
            <Search size={18} />
          </span>
          <Link className="g-grow" href={`/social/shop?${new URLSearchParams(s.query as Record<string, string>).toString()}`}>
            <b>{s.label}</b>
          </Link>
          <button
            className="g-icon-btn"
            aria-label={t('Delete', 'Sil')}
            onClick={async () => {
              await sapi.deleteSearch(s.id);
              mutate(data.filter((x) => x.id !== s.id));
            }}
          >
            <Trash2 size={17} />
          </button>
        </div>
      ))}
    </section>
  );
}

/* ---------------- Summary ---------------- */

function Summary({ go, openOrder }: { go: (s: Section) => void; openOrder: (id: string) => void }) {
  const { t, locale } = useT();
  const { theme, setTheme } = useSocial();
  const { setLocale } = useLocale();
  const { data: orders } = useData('orders', () => sapi.orders());
  const { data: sales } = useData('sales', () => sapi.sales());
  const { data: earnings } = useData('earnings', () => sapi.earnings());
  const { data: items } = useData('items', () => sapi.items());
  const activeOrders = (orders ?? []).filter((o) => !['completed', 'cancelled'].includes(o.status));
  const now = useNow();
  const recentSales = (sales ?? []).filter((o) => now - new Date(o.created_at).getTime() < 30 * 86400_000);
  const cards: [Section, React.ReactNode, string, string, string][] = [
    ['orders', <Package key="o" size={16} />, t('My orders', 'Siparişlerim'), orders ? t(`${activeOrders.length} active order${activeOrders.length === 1 ? '' : 's'}`, `${activeOrders.length} aktif sipariş`) : '…', activeOrders[0] ? `${t('Latest', 'Son sipariş')}: ${orderStatusLabel(activeOrders[0], t)}` : ''],
    ['sales', <Tag key="s" size={16} />, t('My sales', 'Satışlarım'), sales ? t(`${recentSales.length} sales`, `${recentSales.length} satış`) : '…', t('last 30 days', 'son 30 gün')],
    ['earnings', <Wallet key="e" size={16} />, t('Earnings', 'Satış kazançları'), earnings ? money(earnings.withdrawable, locale) : '…', earnings?.pending ? `${money(earnings.pending, locale)} ${t('pending', 'beklemede')}` : t('withdrawable', 'çekilebilir')],
    ['items', <LayoutGrid key="i" size={16} />, t('My items', 'Eşyam'), items ? t(`${items.length} items`, `${items.length} parça`) : '…', items ? t(`${items.filter((i) => i.state.startsWith('sale')).length} on sale`, `${items.filter((i) => i.state.startsWith('sale')).length} satışta`) : ''],
  ];
  return (
    <div className="g-stack" style={{ gap: 16 }}>
      <Tasks openOrder={openOrder} />
      <div className="g-summary-cards">
        {cards.map(([k, icon, title, big, sub]) => (
          <button key={k} className="g-card g-summary-card" onClick={() => go(k)}>
            <span className="g-between">
              <span className="g-row g-small g-muted" style={{ gap: 6 }}>
                {icon} {title}
              </span>
              <ChevronRight size={16} className="g-muted" />
            </span>
            <b>{big}</b>
            <span className="g-small g-muted">{sub}</span>
          </button>
        ))}
      </div>
      <section className="g-card g-card-pad g-between">
        <b>{t('Appearance', 'Görünüm')}</b>
        <div className="g-seg">
          {(
            [
              ['light', <Sun key="l" size={15} />, t('Light', 'Açık')],
              ['dark', <Moon key="d" size={15} />, t('Dark', 'Koyu')],
              ['system', <Monitor key="s" size={15} />, t('Auto', 'Sistem')],
            ] as const
          ).map(([k, icon, label]) => (
            <button role="tab" key={k} aria-selected={theme === k} onClick={() => setTheme(k)} style={{ height: 34, padding: '0 10px' }}>
              {icon} {label}
            </button>
          ))}
        </div>
      </section>
      <section className="g-card g-card-pad g-between">
        <b>{t('Language', 'Dil')}</b>
        <div className="g-seg">
          <button role="tab" aria-selected={locale === 'tr'} onClick={() => setLocale('tr')} style={{ height: 34, padding: '0 14px' }}>
            Türkçe
          </button>
          <button role="tab" aria-selected={locale === 'en'} onClick={() => setLocale('en')} style={{ height: 34, padding: '0 14px' }}>
            English
          </button>
        </div>
      </section>
    </div>
  );
}

/* ---------------- Page ---------------- */

function AccountInner() {
  const { t } = useT();
  const params = useSearchParams();
  const router = useRouter();
  const { me, meLoading, counts } = useSocial();
  const section = (params.get('s') as Section) || 'summary';
  // An order opens from the URL (?o=…) or from a click on this page.
  const [clicked, setOrder] = useState<string | null>(null);
  const order = clicked ?? params.get('o');
  const [version, setVersion] = useState(0);
  const go = (s: Section) => router.push(s === 'summary' ? '/social/account' : `/social/account?s=${s}`, { scroll: false });
  const { data: tasks } = useData(me ? 'tasks' : null, () => sapi.tasks());
  const salesTasks = (tasks?.tasks ?? []).filter((x) => x.order_id && ['ship', 'set_meetup', 'pick_time', 'meetup_today', 'meetup_happened'].includes(x.kind) && x.role !== 'buyer').length;
  const orderTasks = (tasks?.tasks ?? []).filter((x) => x.kind === 'confirm_received' || (x.order_id && x.role === 'buyer')).length;

  if (!meLoading && !me) return <LoginWall title={t('My account', 'Hesabım')} body={t('Log in to see your orders, sales and items.', 'Siparişlerini, satışlarını ve eşyalarını görmek için giriş yap.')} />;
  if (!me)
    return (
      <div style={{ display: 'grid', placeItems: 'center', height: 300 }}>
        <Spinner />
      </div>
    );

  const nav: [string, [Section | string, React.ReactNode, string, string, number?, boolean?][]][] = [
    [
      t('Shopping', 'Alışveriş'),
      [
        ['orders', <Package key="a" size={18} />, 'My orders', 'Siparişlerim', orderTasks],
        ['favourites', <Heart key="b" size={18} />, 'Favourites', 'Favorilerim'],
        ['searches', <Bell key="c" size={18} />, 'Saved searches', 'Kayıtlı aramalar'],
        ['/social/learn/requests', <GraduationCap key="d" size={18} />, 'Lesson requests', 'Ders taleplerim', undefined, true],
      ],
    ],
    [
      t('Selling and swapping', 'Satış ve takas'),
      [
        ['sales', <Tag key="e" size={18} />, 'My sales', 'Satışlarım', salesTasks],
        ['earnings', <Wallet key="f" size={18} />, 'Earnings', 'Satış kazançları'],
        ['items', <LayoutGrid key="g" size={18} />, 'My items', 'Eşyam'],
        ['/social/exchange?tab=offers', <ArrowLeftRight key="h" size={18} />, 'Swap offers', 'Takas teklifleri', counts.swap_offers, true],
      ],
    ],
    [
      t('Account', 'Hesap'),
      [
        ['/social/settings', <Settings key="i" size={18} />, 'Settings', 'Ayarlar', undefined, true],
        ['/social/help', <CircleHelp key="j" size={18} />, 'Help', 'Yardım', undefined, true],
      ],
    ],
  ];
  const titles: Record<Section, string> = {
    summary: t('Summary', 'Özet'),
    orders: t('My orders', 'Siparişlerim'),
    favourites: t('Favourites', 'Favorilerim'),
    searches: t('Saved searches', 'Kayıtlı aramalar'),
    sales: t('My sales', 'Satışlarım'),
    earnings: t('Earnings', 'Satış kazançları'),
    items: t('My items', 'Eşyam'),
  };

  return (
    <div className={`g-account ${section === 'summary' ? 'is-summary' : ''}`}>
      <header className="g-account-head">
        <Avatar person={me} size={62} />
        <div>
          <h1>{t('My account', 'Hesabım')}</h1>
          <span className="g-muted g-small">
            @{me.username} ·{' '}
            <Link className="g-link" href={`/social/profile/${me.username}`}>
              {t('View profile', 'Profilini gör')}
            </Link>
          </span>
        </div>
      </header>
      <aside className="g-account-nav">
        <button className={`g-account-link ${section === 'summary' ? 'on' : ''}`} onClick={() => go('summary')}>
          <UserRound size={18} /> {t('Summary', 'Özet')}
        </button>
        {nav.map(([group, links]) => (
          <div key={group}>
            <h3 className="g-kicker">{group}</h3>
            {links.map(([k, icon, en, tr, badge, external]) =>
              external ? (
                <Link key={en} href={k} className="g-account-link">
                  {icon} {t(en, tr)}
                  {badge ? <span className="g-count-pill" style={{ marginLeft: 'auto', background: 'var(--petrol)' }}>{badge}</span> : <ArrowUpRight size={14} className="g-muted" style={{ marginLeft: 'auto' }} />}
                </Link>
              ) : (
                <button key={en} className={`g-account-link ${section === k ? 'on' : ''}`} onClick={() => go(k as Section)}>
                  {icon} {t(en, tr)}
                  {badge ? <span className="g-count-pill" style={{ marginLeft: 'auto', background: 'var(--petrol)' }}>{badge}</span> : null}
                </button>
              ),
            )}
          </div>
        ))}
      </aside>
      <main className="g-account-main" key={version}>
        {section !== 'summary' && (
          <div className="g-account-mobile-tabs g-chips scroll">
            {(['summary', 'orders', 'sales', 'items', 'earnings', 'favourites', 'searches'] as Section[]).map((s) => (
              <button key={s} className={`g-chip pill ${section === s ? 'on' : ''}`} onClick={() => go(s)}>
                {titles[s]}
              </button>
            ))}
          </div>
        )}
        {section !== 'summary' && <h2 className="g-account-title">{titles[section]}</h2>}
        {section === 'summary' && <Summary go={go} openOrder={setOrder} />}
        {(section === 'orders' || section === 'sales') && <Orders kind={section} openOrder={setOrder} />}
        {section === 'earnings' && <Earnings />}
        {section === 'items' && <Items />}
        {section === 'favourites' && <Favourites />}
        {section === 'searches' && <Searches />}
      </main>
      <OrderSheet
        orderId={order}
        onClose={() => {
          setOrder(null);
          if (params.get('o')) router.replace(`/social/account${section === 'summary' ? '' : `?s=${section}`}`, { scroll: false });
        }}
        onChanged={() => setVersion((v) => v + 1)}
      />
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={null}>
      <AccountInner />
    </Suspense>
  );
}

'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Archive,
  ChevronRight,
  Headphones,
  Lock,
  Mail,
  MoreHorizontal,
  Search,
  Send,
  ShieldAlert,
  ShoppingBag,
  User,
  GraduationCap,
} from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { ago, money, rating, timeLabel } from '@/lib/social2/format';
import { useData, useT } from '@/lib/social2/hooks';
import type { Message, ThreadSummary } from '@/lib/social2/types';
import { useSocial } from '@/components/social2/SocialContext';
import { Avatar, Empty, LoginWall, Menu, Modal, Spinner, Verified } from '@/components/social2/ui';

type Box = 'chats' | 'deals';
const CONTACT_RE = /(\+?90[\s-]?)?0?\s?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}|\bTR\s?\d{2}(?:\s?\d{4}){5}\s?\d{2}\b/i;

function Name({ th }: { th: ThreadSummary }) {
  const { t, locale } = useT();
  const c = th.counterpart;
  if (c.kind === 'support') return <>{c.name}</>;
  if (c.kind === 'buyer') return <>{c.name}</>;
  if (c.kind === 'seller_hidden') return <>{t('Seller', 'Satıcı')}{c.rating ? ` · ★ ${rating(c.rating, locale)}` : ''}</>;
  return (
    <span className="g-row" style={{ gap: 4 }}>
      {c.person?.display_name}
      {c.person?.is_verified && <Verified size={13} />}
    </span>
  );
}

function ThreadAvatar({ th, size = 46 }: { th: ThreadSummary; size?: number }) {
  const c = th.counterpart;
  if (th.box === 'deal' && th.product?.image)
    return (
      <span className="g-msg-av-product" style={{ width: size, height: size }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={th.product.image} alt="" />
      </span>
    );
  if (c.kind === 'support')
    return (
      <span className="g-av" style={{ width: size, height: size, background: 'var(--petrol-soft)', color: 'var(--petrol)' }}>
        <Headphones size={size * 0.45} />
      </span>
    );
  if (c.kind === 'buyer') return <span className="g-av" style={{ width: size, height: size, fontSize: size * 0.38 }}>{c.initial}</span>;
  if (c.kind === 'seller_hidden')
    return (
      <span className="g-av" style={{ width: size, height: size }}>
        <User size={size * 0.45} />
      </span>
    );
  return <Avatar person={c.person} size={size} />;
}

function statusText(th: ThreadSummary, t: (en: string, tr: string) => string) {
  if (!th.status) return null;
  const [k, v] = th.status.split(':');
  const map: Record<string, [string, string]> = {
    'order:paid': ['Order · preparing', 'Sipariş · hazırlanıyor'],
    'order:meetup': ['Order · meet-up pending', 'Sipariş · buluşma bekleniyor'],
    'order:shipped': ['Order · on the way', 'Sipariş · kargoda'],
    'order:delivered': ['Order · delivered', 'Sipariş · teslim edildi'],
    'order:completed': ['Order · completed', 'Sipariş · tamamlandı'],
    'order:cancelled': ['Order · cancelled', 'Sipariş · iptal'],
    'swap:pending': ['Swap · offer waiting', 'Takas · teklif bekliyor'],
    'swap:countered': ['Swap · counter-offer', 'Takas · karşı teklif'],
    'swap:accepted': ['Swap · accepted', 'Takas · kabul edildi'],
    'swap:shipping': ['Swap · shipping', 'Takas · kargoda'],
    'swap:completed': ['Swap · done', 'Takas · tamamlandı'],
    'offer:pending': ['Offer · waiting', 'Teklif bekliyor'],
    'offer:accepted': ['Offer · accepted', 'Teklif kabul edildi'],
    'offer:declined': ['Offer · declined', 'Teklif reddedildi'],
  };
  const m = map[`${k}:${v}`];
  return m ? t(m[0], m[1]) : null;
}

function ThreadRow({ th, active, onClick }: { th: ThreadSummary; active: boolean; onClick: () => void }) {
  const { t, locale } = useT();
  const sub =
    th.box === 'deal'
      ? th.role === 'seller'
        ? `${t('Buyer', 'Alıcı')} ${th.counterpart.kind === 'buyer' ? th.counterpart.name : ''}`
        : th.counterpart.kind === 'seller'
          ? `@${th.counterpart.person?.username}`
          : t('Seller', 'Satıcı')
      : null;
  const status = statusText(th, t);
  return (
    <button className={`g-thread-row ${active ? 'on' : ''} ${th.unread ? 'unread' : ''}`} onClick={onClick}>
      <ThreadAvatar th={th} />
      <span className="g-grow" style={{ minWidth: 0 }}>
        <span className="g-between" style={{ gap: 8 }}>
          <b className="g-ellipsis">{th.box === 'deal' && th.product ? th.product.title : <Name th={th} />}</b>
          <span className="g-xs g-muted" style={{ flexShrink: 0 }}>{th.last ? ago(th.last.at, locale) : ''}</span>
        </span>
        {(sub || status) && (
          <span className="g-xs g-muted g-ellipsis" style={{ display: 'block' }}>
            {[sub, status].filter(Boolean).join(' · ')}
          </span>
        )}
        <span className="g-thread-last g-ellipsis">
          {th.last ? (
            <>
              {th.last.mine ? `${t('You', 'Sen')}: ` : ''}
              {th.last.kind === 'offer' ? t('Price offer', 'Fiyat teklifi') : th.last.kind === 'product' ? t('Shared an item', 'Ürün paylaştı') : th.last.body}
            </>
          ) : (
            t('No messages yet', 'Henüz mesaj yok')
          )}
        </span>
      </span>
      {th.unread > 0 && <span className="g-unread-dot" aria-label={t('Unread', 'Okunmadı')} />}
    </button>
  );
}

function Bubble({ m, onAnswerOffer, isSeller, onReport }: { m: Message; onAnswerOffer: (id: string, a: 'accept' | 'decline') => void; isSeller: boolean; onReport: () => void }) {
  const { t, locale } = useT();
  const [show, setShow] = useState(false);
  if (m.system || m.kind === 'system' || m.kind === 'meetup' || m.kind === 'swap')
    return <div className="g-msg-system">{m.body}</div>;
  if (m.kind === 'offer') {
    const p = m.payload || {};
    return (
      <div className={`g-msg ${m.mine ? 'mine' : ''}`}>
        <div className="g-offer-card">
          <span className="g-kicker">{t('Price offer', 'Fiyat teklifi')}</span>
          <b style={{ fontSize: 20 }}>{money(p.amount, locale)}</b>
          <span className={`g-status ${p.status === 'accepted' ? 'ok' : p.status === 'declined' ? 'bad' : 'wait'}`}>
            {p.status === 'accepted' ? t('Accepted', 'Kabul edildi') : p.status === 'declined' ? t('Declined', 'Reddedildi') : t('Waiting', 'Bekliyor')}
          </span>
          {isSeller && p.status === 'pending' && !m.mine && (
            <div className="g-row" style={{ marginTop: 8 }}>
              <button className="g-btn g-btn-sm g-btn-soft" onClick={() => onAnswerOffer(p.offer_id ?? '', 'decline')}>
                {t('Decline', 'Reddet')}
              </button>
              <button className="g-btn g-btn-sm g-btn-ink" onClick={() => onAnswerOffer(p.offer_id ?? '', 'accept')}>
                {t('Accept', 'Kabul et')}
              </button>
            </div>
          )}
        </div>
        <span className="g-msg-time">{timeLabel(m.created_at, locale)}</span>
      </div>
    );
  }
  if (m.kind === 'product' && m.payload?.card) {
    const c = m.payload.card;
    return (
      <div className={`g-msg ${m.mine ? 'mine' : ''}`}>
        <Link href={`/social/product/${c.id}`} className="g-msg-product">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={c.images[0]} alt="" />
          <span>
            <b className="g-ellipsis" style={{ display: 'block' }}>{c.title}</b>
            {money(c.price, locale)}
          </span>
        </Link>
        {!m.mine && !c.is_mine && (
          <div className="g-row" style={{ marginTop: 6 }}>
            <Link className="g-btn g-btn-sm g-btn-soft" href={`/social/product/${c.id}#questions`}>
              {t('Ask the seller', 'Satıcıya sor')}
            </Link>
            <Link className="g-btn g-btn-sm g-btn-ink" href={`/social/checkout?buy=${c.id}`}>
              {t('Buy', 'Satın al')}
            </Link>
          </div>
        )}
      </div>
    );
  }
  const masked = m.masked && !show;
  return (
    <div className={`g-msg ${m.mine ? 'mine' : ''}`}>
      <div className="g-bubble">
        {masked ? m.masked : m.body}
        {m.masked && !show && (
          <button className="g-reveal" onClick={() => setShow(true)}>
            {t('Show', 'Göster')}
          </button>
        )}
        {m.masked && show && <span className="g-reveal-note">{t('No buyer protection for off-site payments', 'Site dışı ödemede alıcı koruması yok')}</span>}
      </div>
      {m.offsite_warning && (
        <div className="g-offsite">
          <AlertTriangle size={15} />
          <span className="g-grow">{t('Off-site payment request', 'Site dışı ödeme isteği')}</span>
          <button
            className="g-text-btn g-small"
            onClick={onReport}
          >
            {t('Report', 'Şikâyet et')}
          </button>
        </div>
      )}
      <span className="g-msg-time">{timeLabel(m.created_at, locale)}</span>
    </div>
  );
}

function Conversation({ id, onBack, onChanged }: { id: string; onBack: () => void; onChanged: () => void }) {
  const { t, locale } = useT();
  const { refresh } = useSocial();
  const { data, reload } = useData(`thread:${id}`, () => sapi.thread(id));
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmContact, setConfirmContact] = useState(false);
  const [productPick, setProductPick] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.body.classList.add('g-chat-open');
    return () => document.body.classList.remove('g-chat-open');
  }, []);
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [data?.messages.length]);
  useEffect(() => {
    const h = setInterval(() => {
      if (document.visibilityState === 'visible') void reload();
    }, 8000);
    return () => clearInterval(h);
  }, [reload]);
  useEffect(() => {
    void refresh();
    onChanged();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!data)
    return (
      <div className="g-conv" style={{ display: 'grid', placeItems: 'center' }}>
        <Spinner />
      </div>
    );
  const th = data.thread;
  const isSeller = th.role === 'seller';
  const send = async (body: string, force = false) => {
    if (!body.trim()) return;
    if (!force && th.box === 'deal' && isSeller && th.seller_hidden && CONTACT_RE.test(body)) {
      setConfirmContact(true);
      return;
    }
    setBusy(true);
    try {
      await sapi.send(id, { body });
      setText('');
      await reload();
      onChanged();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const firstMessage = data.messages.filter((m) => !m.system).length === 0;
  const lastOrderStatus = th.status?.startsWith('order:') ? th.status.split(':')[1] : null;
  const quick = firstMessage
    ? th.box === 'deal' && !isSeller
      ? [t('Is it still available?', 'Hâlâ satılık mı?'), t('Can you share measurements?', 'Ölçülerini paylaşır mısın?')]
      : []
    : lastOrderStatus === 'shipped' || lastOrderStatus === 'paid'
      ? [t('When will it ship?', 'Kargo ne zaman çıkar?'), t('Is there a tracking code?', 'Takip kodu var mı?')]
      : lastOrderStatus === 'meetup'
        ? [t('On my way', 'Yoldayım'), t('I’m here', 'Geldim'), t('10 min late', '10 dk gecikeceğim')]
        : [];

  return (
    <div className="g-conv">
      <header className="g-conv-head">
        <button className="g-icon-btn g-conv-back" onClick={onBack} aria-label={t('Back', 'Geri')}>
          <ArrowLeft size={20} />
        </button>
        <ThreadAvatar th={th} size={40} />
        <div className="g-grow" style={{ minWidth: 0 }}>
          <b className="g-ellipsis" style={{ display: 'block' }}>
            {th.counterpart.kind === 'person' && th.counterpart.person ? (
              <Link href={`/social/profile/${th.counterpart.person.username}`}>
                <Name th={th} />
              </Link>
            ) : th.counterpart.kind === 'seller' && th.counterpart.person ? (
              <Link href={`/social/profile/${th.counterpart.person.username}`}>
                <Name th={th} />
              </Link>
            ) : (
              <Name th={th} />
            )}
          </b>
          <span className="g-xs g-muted">
            {th.box === 'deal'
              ? isSeller
                ? t('Buyer', 'Alıcı')
                : th.counterpart.kind === 'seller' || th.counterpart.kind === 'seller_hidden'
                  ? `${t('Seller', 'Satıcı')}${th.counterpart.rating ? ` · ★ ${rating(th.counterpart.rating, locale)}` : ''}${th.counterpart.sales ? ` · ${th.counterpart.sales} ${t('sales', 'satış')}` : ''}`
                  : ''
              : th.box === 'support'
                ? t('We usually reply within a few hours', 'Genelde birkaç saat içinde yanıtlıyoruz')
                : ''}
          </span>
        </div>
        <Menu
          trigger={(p) => (
            <button className="g-icon-btn" aria-label={t('More', 'Daha fazla')} {...p}>
              <MoreHorizontal size={20} />
            </button>
          )}
        >
          <button
            onClick={async () => {
              await sapi.reportThread(id, 'other');
              toast.success(t('Reported. Our team will look into it.', 'Şikâyet edildi. Ekibimiz inceleyecek.'));
            }}
          >
            <ShieldAlert size={17} /> {t('Report', 'Şikâyet et')}
          </button>
          <button
            className="danger"
            onClick={async () => {
              await sapi.answerRequest(id, false);
              toast.success(t('Conversation removed', 'Sohbet kaldırıldı'));
              onBack();
              onChanged();
            }}
          >
            {t('Block and remove', 'Engelle ve kaldır')}
          </button>
        </Menu>
      </header>
      {th.product_card && (
        <div className="g-conv-product">
          <Link href={`/social/product/${th.product_card.id}`} className="g-row g-grow" style={{ minWidth: 0 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={th.product_card.images[0]} alt="" />
            <span style={{ minWidth: 0 }}>
              <b className="g-ellipsis" style={{ display: 'block' }}>{th.product_card.title}</b>
              <span className="g-small">
                {money(th.product_card.price, locale)}
                {th.name_hidden_note && (
                  <span className="g-muted" style={{ whiteSpace: 'nowrap' }}>
                    {' · '}
                    <Lock size={11} style={{ display: 'inline', verticalAlign: -1 }} /> {t('your name isn’t shown', 'adın görünmüyor')}
                  </span>
                )}
              </span>
            </span>
          </Link>
          {!isSeller && th.product_card.status === 'active' && !th.order_id && (
            <div className="g-row">
              {th.product_card.allow_offers && (
                <Link className="g-btn g-btn-sm g-btn-soft" href={`/social/product/${th.product_card.id}?offer=1`}>
                  {t('Offer', 'Teklif ver')}
                </Link>
              )}
              <Link className="g-btn g-btn-sm g-btn-ink" href={`/social/checkout?buy=${th.product_card.id}`}>
                {t('Buy', 'Satın al')}
              </Link>
            </div>
          )}
          {th.order_id && (
            <Link className="g-btn g-btn-sm g-btn-soft" href={`/social/account?s=${isSeller ? 'sales' : 'orders'}&o=${th.order_id}`}>
              {t('Order', 'Sipariş')} <ChevronRight size={14} />
            </Link>
          )}
        </div>
      )}
      <div className="g-conv-scroll" ref={scroller}>
        {data.messages.length === 0 && (
          <p className="g-muted g-small" style={{ textAlign: 'center', padding: 20 }}>
            {t('Write your first message.', 'İlk mesajını yaz.')}
          </p>
        )}
        {data.messages.map((m) => (
          <Bubble
            key={m.id}
            m={m}
            isSeller={isSeller}
            onReport={async () => {
              await sapi.reportThread(id, 'offsite_payment');
              toast.success(t('Reported. Thank you.', 'Şikâyet edildi. Teşekkürler.'));
            }}
            onAnswerOffer={async (offerId, a) => {
              try {
                await sapi.answerOffer(offerId, a);
                await reload();
              } catch (e) {
                toast.error(errorMessage(e));
              }
            }}
          />
        ))}
        {data.other_read_at && data.messages.length > 0 && data.messages[data.messages.length - 1].mine && new Date(data.other_read_at) >= new Date(data.messages[data.messages.length - 1].created_at) && (
          <span className="g-msg-seen">{t('Seen', 'Görüldü')}</span>
        )}
      </div>
      {th.can_write ? (
        <div className="g-conv-foot">
          {quick.length > 0 && (
            <div className="g-chips scroll" style={{ marginBottom: 8 }}>
              {quick.map((q) => (
                <button key={q} className="g-chip pill" onClick={() => void send(q)}>
                  {q}
                </button>
              ))}
            </div>
          )}
          <form
            className="g-conv-input"
            onSubmit={(e) => {
              e.preventDefault();
              void send(text);
            }}
          >
            {th.box === 'chat' && (
              <button type="button" className="g-icon-btn" onClick={() => setProductPick(true)} aria-label={t('Share an item', 'Ürün ekle')}>
                <ShoppingBag size={19} />
              </button>
            )}
            <input className="g-input" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('Write a message…', 'Mesaj yaz…')} maxLength={4000} />
            <button className="g-btn g-btn-ink g-btn-icon" disabled={!text.trim() || busy} aria-label={t('Send', 'Gönder')}>
              <Send size={17} />
            </button>
          </form>
        </div>
      ) : (
        <div className="g-conv-foot">
          <div className="g-note blue">
            <Mail size={16} />
            <span className="g-grow">{t('This seller doesn’t take messages.', 'Bu satıcı mesaj almıyor.')}</span>
            {th.product && (
              <Link className="g-text-btn g-small" href={`/social/product/${th.product.id}#questions`}>
                {t('Ask a question', 'Soru sor')}
              </Link>
            )}
          </div>
        </div>
      )}
      <Modal
        open={confirmContact}
        onClose={() => setConfirmContact(false)}
        title={t('This identifies you', 'Bu bilgi seni tanıtır')}
        footer={
          <>
            <button className="g-btn g-btn-soft" onClick={() => setConfirmContact(false)}>
              {t('Edit', 'Düzenle')}
            </button>
            <button
              className="g-btn g-btn-ink"
              onClick={() => {
                setConfirmContact(false);
                void send(text, true);
              }}
            >
              {t('Send anyway', 'Yine de gönder')}
            </button>
          </>
        }
      >
        {t('Your name is hidden on this listing. A phone number or IBAN shows who you are.', 'Bu ilanda adın gizli. Telefon numarası ya da IBAN kim olduğunu gösterir.')}
      </Modal>
      <ProductPicker
        open={productPick}
        onClose={() => setProductPick(false)}
        onPick={async (pid) => {
          setProductPick(false);
          await sapi.send(id, { kind: 'product', product_id: pid });
          await reload();
        }}
      />
    </div>
  );
}

function ProductPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (id: string) => void }) {
  const { t, locale } = useT();
  const { data } = useData(open ? 'items' : null, () => sapi.items());
  const list = (data ?? []).filter((i) => i.status === 'active' && i.show_name);
  return (
    <Modal open={open} onClose={onClose} title={t('Share an item', 'Ürün paylaş')}>
      {!data ? (
        <Spinner />
      ) : list.length === 0 ? (
        <p className="g-muted">{t('You have no listings to share. Listings with your name hidden aren’t shown.', 'Paylaşacak ilanın yok. Adının gizli olduğu ilanlar listelenmez.')}</p>
      ) : (
        <div className="g-tag-pick">
          {list.map((i) => (
            <button key={i.id} onClick={() => onPick(i.id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.images[0]} alt="" />
              <span className="g-ellipsis">{i.title}</span>
              <small>{money(i.price, locale)}</small>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}

function MessagesInner() {
  const { t } = useT();
  const params = useSearchParams();
  const router = useRouter();
  const { me, meLoading } = useSocial();
  const [picked, setBox] = useState<Box | null>(params.get('box') === 'deal' ? 'deals' : null);
  const [view, setView] = useState<'list' | 'requests' | 'archive'>('list');
  const [q, setQ] = useState('');
  const active = params.get('t');
  const { data, reload } = useData(me ? 'inbox' : null, () => sapi.inbox());

  const activeThread = active && data ? [...data.chats, ...data.deals, ...data.archived, ...data.requests].find((x) => x.id === active) : null;
  const box: Box = picked ?? (activeThread?.box === 'deal' ? 'deals' : 'chats');

  const list = useMemo(() => {
    if (!data) return [];
    const src = view === 'requests' ? data.requests : view === 'archive' ? data.archived : box === 'chats' ? data.chats : data.deals;
    const term = q.trim().toLocaleLowerCase('tr-TR');
    if (!term) return src;
    return src.filter((th) =>
      [th.product?.title, th.counterpart.kind === 'person' || th.counterpart.kind === 'seller' ? `${th.counterpart.person?.display_name} ${th.counterpart.person?.username}` : '', th.last?.body]
        .join(' ')
        .toLocaleLowerCase('tr-TR')
        .includes(term),
    );
  }, [data, box, view, q]);

  if (!meLoading && !me) return <LoginWall title={t('Your messages', 'Mesajların')} body={t('Log in to chat with sellers and friends.', 'Satıcılar ve arkadaşlarınla yazışmak için giriş yap.')} />;

  const open = (id: string) => router.push(`/social/messages?t=${id}`, { scroll: false });
  return (
    <div className={`g-inbox ${active ? 'has-active' : ''}`}>
      <aside className="g-inbox-list">
        <div style={{ padding: 12 }}>
          <div className="g-input-wrap">
            <Search size={17} />
            <input className="g-input" placeholder={t('Search conversations', 'Sohbetlerde ara')} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        {view === 'list' ? (
          <>
            <div className="g-inbox-boxes" role="tablist">
              <button role="tab" aria-selected={box === 'chats'} onClick={() => setBox('chats')}>
                {t('Chats', 'Sohbetler')}
                {data?.unread.chats ? <span className="g-count-pill grey">{data.unread.chats}</span> : null}
              </button>
              <button role="tab" aria-selected={box === 'deals'} onClick={() => setBox('deals')}>
                {t('Shopping', 'Alışveriş')}
                {data?.unread.deals ? <span className="g-count-pill grey">{data.unread.deals}</span> : null}
              </button>
            </div>
            {box === 'chats' && (data?.requests.length ?? 0) > 0 && (
              <button className="g-inbox-link" onClick={() => setView('requests')}>
                <b>{t('Message requests', 'Mesaj istekleri')}</b>
                <span className="g-count-pill grey">{data?.requests.length}</span>
                <ChevronRight size={16} />
              </button>
            )}
          </>
        ) : (
          <button className="g-inbox-link" onClick={() => setView('list')}>
            <ArrowLeft size={16} /> <b>{view === 'requests' ? t('Message requests', 'Mesaj istekleri') : t('Archive', 'Arşiv')}</b>
          </button>
        )}
        <div className="g-thread-list">
          {!data ? (
            <div style={{ padding: 20, display: 'grid', placeItems: 'center' }}>
              <Spinner />
            </div>
          ) : list.length === 0 ? (
            <p className="g-muted g-small" style={{ padding: 20 }}>
              {box === 'deals' ? t('Chats about listings, orders and swaps show up here.', 'İlan, sipariş ve takas sohbetlerin burada görünür.') : t('No conversations yet.', 'Henüz sohbet yok.')}
            </p>
          ) : (
            list.map((th) => <ThreadRow key={th.id} th={th} active={th.id === active} onClick={() => open(th.id)} />)
          )}
          {view === 'list' && box === 'deals' && (data?.archived.length ?? 0) > 0 && (
            <button className="g-inbox-link" onClick={() => setView('archive')}>
              <Archive size={16} /> {t('Archive', 'Arşiv')} <span className="g-muted g-small">{data?.archived.length}</span>
              <ChevronRight size={16} />
            </button>
          )}
          {view === 'list' && box === 'chats' && (
            <div className="g-inbox-foot">
              <button
                className="g-inbox-link"
                onClick={async () => {
                  const r = await sapi.openSupport();
                  await reload();
                  open(r.id);
                }}
              >
                <Headphones size={16} /> {t('Message Gedikpascha Support', 'Gedikpascha Destek’e yaz')}
              </button>
              <Link className="g-inbox-link" href="/social/learn/requests">
                <GraduationCap size={16} /> {t('Lesson requests', 'Ders taleplerim')} <ChevronRight size={16} />
              </Link>
            </div>
          )}
        </div>
      </aside>
      <section className="g-inbox-main">
        {active ? (
          <Conversation key={active} id={active} onBack={() => router.push('/social/messages', { scroll: false })} onChanged={() => void reload()} />
        ) : (
          <Empty
            icon={<Mail size={26} />}
            title={t('Your messages', 'Mesajların')}
            body={t('Chats: personal messages with friends. Shopping: listing, swap and order chats.', 'Sohbetler: arkadaşlarınla kişisel yazışmaların. Alışveriş: ilan, takas ve sipariş sohbetlerin.')}
          />
        )}
      </section>
      {view === 'requests' && active && data?.requests.some((r) => r.id === active) && (
        <div className="g-request-bar">
          <span>{t('Accept this message request?', 'Bu mesaj isteğini kabul ediyor musun?')}</span>
          <button
            className="g-btn g-btn-sm g-btn-soft"
            onClick={async () => {
              await sapi.answerRequest(active, false);
              router.push('/social/messages');
              void reload();
            }}
          >
            {t('Delete', 'Sil')}
          </button>
          <button
            className="g-btn g-btn-sm g-btn-ink"
            onClick={async () => {
              await sapi.answerRequest(active, true);
              setView('list');
              void reload();
            }}
          >
            {t('Accept', 'Kabul et')}
          </button>
        </div>
      )}
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={null}>
      <MessagesInner />
    </Suspense>
  );
}

'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bell, BellPlus, BellRing, CalendarDays, Check, Eye, PlayCircle, Radio, RefreshCw, Send, X } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { compact, money, whenLabel } from '@/lib/social2/format';
import { useData, useLocalFlag, useT } from '@/lib/social2/hooks';
import type { LiveSession, LiveSummary } from '@/lib/social2/types';
import { DiscoverTabs } from '@/components/social2/DiscoverTabs';
import { useSocial } from '@/components/social2/SocialContext';
import { Avatar, Empty, Modal, Spinner, Verified } from '@/components/social2/ui';

import ThemedDateInput from '@/components/ui/ThemedDateInput';
function ScheduleModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const { t } = useT();
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [when, setWhen] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (now: boolean) => {
    setBusy(true);
    try {
      const r = await sapi.scheduleLive({ title, topic, scheduled_at: now ? null : when ? new Date(when).toISOString() : null });
      if (now) await sapi.liveStatus(r.id, 'live');
      toast.success(now ? t('You’re live', 'Yayındasın') : t('Live scheduled — followers can set a reminder.', 'Yayın planlandı; takipçilerin hatırlatıcı kurabilir.'));
      onDone();
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('Go live', 'Canlı yayın aç')}
      footer={
        <>
          <button className="g-btn g-btn-soft" disabled={!title || !when || busy} onClick={() => void submit(false)}>
            {t('Schedule', 'Planla')}
          </button>
          <button className="g-btn g-btn-ink" disabled={!title || busy} onClick={() => void submit(true)}>
            <Radio size={16} /> {t('Start now', 'Şimdi başlat')}
          </button>
        </>
      }
    >
      <div className="g-stack">
        <div className="g-field">
          <label className="g-label">{t('Title', 'Başlık')}</label>
          <input className="g-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('e.g. Vintage Sunday drop', 'Örn. Pazar vintage drop’u')} maxLength={80} />
        </div>
        <div className="g-field">
          <label className="g-label">{t('Topic (optional)', 'Konu (isteğe bağlı)')}</label>
          <input className="g-input" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Sneaker, Vintage…" />
        </div>
        <div className="g-field">
          <label className="g-label">{t('When (to schedule)', 'Ne zaman (planlamak için)')}</label>
          <ThemedDateInput withTime value={when} min={new Date().toISOString().slice(0, 10)} onChange={setWhen} ariaLabel={t('When', 'Ne zaman')} className="!h-11" />
        </div>
        <p className="g-help">{t('Your listings with your name shown appear in the live so viewers can buy.', 'Adınla satıştaki ürünlerin yayında görünür, izleyenler satın alabilir.')}</p>
      </div>
    </Modal>
  );
}

function Watch({ id }: { id: string }) {
  const { t, locale } = useT();
  const router = useRouter();
  const { me, requireAuth } = useSocial();
  const { data, mutate, reload } = useData<LiveSession>(`live:${id}:${me?.id ?? ''}`, () => sapi.live(id));
  const [text, setText] = useState('');
  const chatRef = useRef<HTMLDivElement>(null);
  const cam = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (data?.status !== 'live') return;
    const h = setInterval(() => {
      sapi.liveMessages(id).then((m) => mutate((d) => ({ ...(d as LiveSession), messages: m }))).catch(() => {});
    }, 4000);
    return () => clearInterval(h);
  }, [id, data?.status, mutate]);
  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight });
  }, [data?.messages.length]);
  useEffect(() => {
    // The host sees their own camera while live.
    if (!data?.is_mine || data.status !== 'live' || !navigator.mediaDevices) return;
    let stream: MediaStream | null = null;
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: false })
      .then((s) => {
        stream = s;
        if (cam.current) cam.current.srcObject = s;
      })
      .catch(() => {});
    return () => stream?.getTracks().forEach((tr) => tr.stop());
  }, [data?.is_mine, data?.status]);

  if (!data)
    return (
      <div style={{ display: 'grid', placeItems: 'center', height: '50vh' }}>
        <Spinner size={28} />
      </div>
    );
  const send = async () => {
    if (!text.trim() || !requireAuth()) return;
    try {
      const m = await sapi.postLiveMessage(id, text);
      mutate({ ...data, messages: m });
      setText('');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  return (
    <div className="g-live-watch">
      <div className="g-live-stage">
        {data.is_mine && data.status === 'live' ? (
          <video ref={cam} autoPlay muted playsInline className="g-live-media" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={data.cover_url || data.products[0]?.images[0] || ''} alt="" className="g-live-media" />
        )}
        <div className="g-live-top">
          <button className="g-icon-btn" style={{ background: 'rgba(0,0,0,.45)', color: '#fff' }} onClick={() => router.push('/social/live')} aria-label={t('Back', 'Geri')}>
            <ArrowLeft size={20} />
          </button>
          {data.status === 'live' ? (
            <span className="g-live-badge" style={{ fontSize: 12, padding: '3px 9px' }}>{t('LIVE', 'CANLI')}</span>
          ) : (
            <span className="g-status">{data.status === 'scheduled' ? whenLabel(data.scheduled_at, locale) : t('Ended', 'Bitti')}</span>
          )}
          <span className="g-live-viewers">
            <Eye size={14} /> {compact(data.viewers, locale)}
          </span>
        </div>
        <div className="g-live-host">
          <Link href={`/social/profile/${data.host?.username}`} className="g-row">
            <Avatar person={data.host} size={38} />
            <span>
              <b className="g-row" style={{ gap: 4 }}>
                {data.host?.username} {data.host?.is_verified && <Verified size={14} />}
              </b>
              <span style={{ fontSize: 13, opacity: 0.85 }}>{data.title}</span>
            </span>
          </Link>
          {data.is_mine ? (
            data.status === 'live' ? (
              <button
                className="g-btn g-btn-sm g-btn-danger"
                onClick={async () => {
                  await sapi.liveStatus(id, 'ended');
                  toast.success(t('Live ended', 'Yayın bitti'));
                  void reload();
                }}
              >
                {t('End live', 'Yayını bitir')}
              </button>
            ) : data.status === 'scheduled' ? (
              <button
                className="g-btn g-btn-sm g-btn-petrol"
                onClick={async () => {
                  await sapi.liveStatus(id, 'live');
                  void reload();
                }}
              >
                <Radio size={15} /> {t('Start', 'Başlat')}
              </button>
            ) : null
          ) : data.status === 'scheduled' ? (
            <button
              className={`g-btn g-btn-sm ${data.reminded ? 'g-btn-soft' : 'g-btn-blue'}`}
              onClick={async () => {
                if (!requireAuth()) return;
                const r = await sapi.remindLive(id);
                mutate({ ...data, reminded: r.reminded });
              }}
            >
              {data.reminded ? <BellRing size={15} /> : <Bell size={15} />} {data.reminded ? t('Reminder set', 'Hatırlatıcı kuruldu') : t('Remind me', 'Hatırlat')}
            </button>
          ) : null}
        </div>
        {data.products[0] && (
          <Link href={`/social/product/${data.products[0].id}`} className="g-reel-product g-live-pinned">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={data.products[0].images[0]} alt="" />
            <span className="g-grow" style={{ minWidth: 0 }}>
              <span className="g-xs" style={{ opacity: 0.7 }}>{t('Pinned', 'Sabitlenen')}</span>
              <span className="g-ellipsis" style={{ display: 'block', fontWeight: 650 }}>{data.products[0].title}</span>
              <b>{money(data.products[0].price, locale)}</b>
            </span>
            <span className="g-btn g-btn-sm g-reel-buy">{t('Buy', 'Satın al')}</span>
          </Link>
        )}
      </div>
      <aside className="g-live-side">
        <h3 className="g-section-title" style={{ padding: '14px 16px 8px' }}>{t('Live chat', 'Canlı sohbet')}</h3>
        <div className="g-live-chat" ref={chatRef}>
          {data.messages.length === 0 ? (
            <p className="g-muted g-small" style={{ padding: 16 }}>
              {data.status === 'live' ? t('Say hello 👋', 'Merhaba de 👋') : t('Chat opens when the live starts.', 'Sohbet yayın başlayınca açılır.')}
            </p>
          ) : (
            data.messages.map((m) => (
              <p key={m.id}>
                <b>{m.author?.username}</b> {m.body}
              </p>
            ))
          )}
        </div>
        {data.status === 'live' && (
          <form
            className="g-live-input"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <input className="g-input g-input-sm" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('Write something…', 'Bir şey yaz…')} maxLength={300} />
            <button className="g-btn g-btn-ink g-btn-sm g-btn-icon" aria-label={t('Send', 'Gönder')}>
              <Send size={16} />
            </button>
          </form>
        )}
        {data.products.length > 1 && (
          <div className="g-live-products">
            <h3 className="g-kicker" style={{ marginBottom: 8 }}>{t('In this live', 'Bu yayında')}</h3>
            {data.products.slice(1).map((p) => (
              <Link key={p.id} href={`/social/product/${p.id}`} className="g-tagged-item" style={{ maxWidth: 'none', marginBottom: 8 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.images[0]} alt="" />
                <span className="g-grow g-ellipsis">{p.title}</span>
                <b className="g-small">{money(p.price, locale)}</b>
              </Link>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}

function LiveCard({ l, onRemind }: { l: LiveSummary; onRemind: (l: LiveSummary) => void }) {
  const { t, locale } = useT();
  const href = `/social/live?watch=${l.id}`;
  const thumbs = l.product_thumbs ?? [];
  return (
    <article className="g-lcard">
      <Link href={href} className="g-lcard-media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {l.cover_url && <img src={l.cover_url} alt="" />}
        {l.status === 'live' ? (
          <>
            <span className="g-live-badge g-lcard-tl">{t('LIVE', 'CANLI')}</span>
            <span className="g-lcard-pill g-lcard-tr">
              <Eye size={13} /> {compact(l.viewers, locale)}
            </span>
          </>
        ) : l.status === 'scheduled' ? (
          <span className="g-lcard-pill g-lcard-tl">
            <CalendarDays size={13} /> {whenLabel(l.scheduled_at, locale) || t('Soon', 'Yakında')}
          </span>
        ) : (
          <span className="g-lcard-pill g-lcard-tr">
            <PlayCircle size={13} /> {t('Replay', 'Tekrar')}
          </span>
        )}
        {(l.product_count ?? 0) > 0 && (
          <span className="g-lcard-prods">
            {thumbs.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={src} alt="" />
            ))}
            <small>{t(`${l.product_count} items`, `${l.product_count} ürün`)}</small>
          </span>
        )}
      </Link>
      <div className="g-lcard-body">
        <Avatar person={l.host} size={34} />
        <span className="g-grow" style={{ minWidth: 0 }}>
          <b className="g-ellipsis" style={{ display: 'block' }}>{l.title}</b>
          <span className="g-muted g-small g-ellipsis" style={{ display: 'block' }}>
            @{l.host?.username}
            {l.topic ? ` · ${l.topic}` : ''}
          </span>
        </span>
        {l.status === 'live' ? (
          <Link href={href} className="g-btn g-btn-sm g-btn-ink">
            {t('Watch', 'İzle')}
          </Link>
        ) : l.status === 'scheduled' && !l.is_mine ? (
          <button className={`g-btn g-btn-sm ${l.reminded ? 'g-btn-soft' : 'g-btn-ink'}`} onClick={() => onRemind(l)}>
            {l.reminded ? <Check size={14} /> : <BellPlus size={14} />} {l.reminded ? t('Reminder on', 'Hatırlatılacak') : t('Remind me', 'Hatırlat')}
          </button>
        ) : (
          <Link href={href} className="g-btn g-btn-sm g-btn-soft">
            {l.status === 'ended' ? t('Play', 'Oynat') : t('Open', 'Aç')}
          </Link>
        )}
      </div>
    </article>
  );
}

/** Three-step "how it works" strip; the viewer can close it for good. */
function IntroStrip({ id, title, steps }: { id: string; title: string; steps: [string, string][] }) {
  const { t } = useT();
  const [hidden, setHidden] = useLocalFlag(`g-intro-${id}`);
  if (hidden) return null;
  return (
    <div className="g-intro-strip">
      <div className="g-intro-h">
        <b>{title}</b>
        <button
          className="g-icon-btn"
          aria-label={t('Close', 'Kapat')}
          onClick={() => setHidden(true)}
        >
          <X size={18} />
        </button>
      </div>
      <ol>
        {steps.map(([b, s], i) => (
          <li key={b}>
            <span>{i + 1}</span>
            <div>
              <b>{b}</b>
              <small>{s}</small>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function LiveInner() {
  const { t } = useT();
  const params = useSearchParams();
  const { me, requireAuth } = useSocial();
  const watch = params.get('watch');
  const { data, mutate, reload } = useData(`lives:${me?.id ?? ''}`, () => sapi.lives());
  const [schedule, setSchedule] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  if (watch) return <Watch id={watch} />;
  const live = (data ?? []).filter((l) => l.status === 'live');
  const soon = (data ?? []).filter((l) => l.status === 'scheduled');
  const replays = (data ?? []).filter((l) => l.status === 'ended');
  const remind = async (l: LiveSummary) => {
    if (!requireAuth()) return;
    try {
      const r = await sapi.remindLive(l.id);
      mutate((d) => (d ?? []).map((x) => (x.id === l.id ? { ...x, reminded: r.reminded } : x)));
      toast.success(r.reminded ? t('We’ll notify you before it starts', 'Yayın başlamadan haber vereceğiz') : t('Reminder removed', 'Hatırlatıcı kaldırıldı'));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  const card = (l: LiveSummary) => <LiveCard key={l.id} l={l} onRemind={(x) => void remind(x)} />;
  return (
    <div className="g-page">
      <DiscoverTabs />
      <div className="g-ph" style={{ margin: '18px 0 16px' }}>
        <div>
          <h1>{t('Live shopping', 'Canlı alışveriş')}</h1>
          <p>{t('Join lives, chat, and buy pinned items while the stream is on.', 'Canlı yayınlara katıl, sohbet et, sabitlenen ürünleri yayın sırasında satın al.')}</p>
        </div>
        <button className="g-btn g-btn-sm g-btn-soft" onClick={() => requireAuth() && setSchedule(true)}>
          <span className="g-rec-dot" /> {t('Go live', 'Yayın aç')}
        </button>
      </div>
      <IntroStrip
        id="live"
        title={t('How does live shopping work?', 'Canlı alışveriş nasıl işler?')}
        steps={[
          [t('Join a live', 'Yayına katıl'), t('Watch the seller live, ask questions', 'Satıcıyı canlı izle, soru sor')],
          [t('Buy the pinned item', 'Sabitlenen ürünü al'), t('Add to cart without leaving the live', 'Yayından çıkmadan sepete ekle')],
          [t('Set a reminder', 'Hatırlatıcı kur'), t('We’ll tell you when an upcoming live starts', 'Yaklaşan yayın başlayınca haber verelim')],
        ]}
      />
      {!data ? (
        <div style={{ display: 'grid', placeItems: 'center', height: 200 }}>
          <Spinner />
        </div>
      ) : (
        <>
          <section className="g-live-sec">
            <div className="g-between">
              <h2 className="g-section-title g-row" style={{ gap: 8 }}>
                <span className="g-live-badge">{t('LIVE', 'CANLI')}</span> {t('On air now', 'Şu an yayında')}
              </h2>
              <button
                className="g-btn g-btn-sm g-btn-soft"
                disabled={refreshing}
                onClick={async () => {
                  setRefreshing(true);
                  await reload();
                  setRefreshing(false);
                }}
              >
                <RefreshCw size={14} /> {t('Refresh', 'Yenile')}
              </button>
            </div>
            {live.length ? (
              <div className="g-live-grid">{live.map(card)}</div>
            ) : (
              <Empty
                icon={<Radio size={26} />}
                title={t('Nobody is live right now', 'Şu an kimse yayında değil')}
                body={t('Set a reminder for an upcoming live or start your own.', 'Yaklaşan yayınlar için hatırlatıcı kur ya da kendi yayınını başlat.')}
              />
            )}
          </section>
          <section className="g-live-sec">
            <h2 className="g-section-title">{t('Coming up', 'Yaklaşan yayınlar')}</h2>
            {soon.length ? (
              <div className="g-live-grid">{soon.map(card)}</div>
            ) : (
              <Empty icon={<CalendarDays size={26} />} title={t('No lives scheduled', 'Planlanmış yayın yok')} />
            )}
          </section>
          {replays.length > 0 && (
            <section className="g-live-sec">
              <h2 className="g-section-title">{t('Watch again', 'Tekrar izle')}</h2>
              <div className="g-live-grid">{replays.map(card)}</div>
            </section>
          )}
        </>
      )}
      <ScheduleModal open={schedule} onClose={() => setSchedule(false)} onDone={() => void reload()} />
    </div>
  );
}

export default function LivePage() {
  return (
    <Suspense fallback={null}>
      <LiveInner />
    </Suspense>
  );
}

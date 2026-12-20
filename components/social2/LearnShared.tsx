'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BadgeCheck, Clock, CreditCard, Gift, Info, MapPin, Monitor, Users } from 'lucide-react';
import { toast } from 'sonner';
import { errorCode, errorMessage, sapi } from '@/lib/social2/api';
import { money, placeLabel, rating, replyLabel } from '@/lib/social2/format';
import { useData, useT } from '@/lib/social2/hooks';
import type { Tutor, Wallet } from '@/lib/social2/types';
import { PhoneVerify } from './PhoneVerify';
import { useSocial } from './SocialContext';
import { Modal, Spinner, Stars } from './ui';
import CheckoutFormFrame from '@/components/payments/CheckoutFormFrame';
import { usePaymentsLive } from '@/components/payments/usePaymentsLive';

export const CAT_ICON: Record<string, string> = { akademik: '📐', dil: '🗣️', spor: '🧘', muzik: '🎸', sanat: '🎨', moda: '🧵', gelisim: '🌱', yazilim: '💻' };

export function TutorAvatar({ tutor, size = 76 }: { tutor: Tutor; size?: number }) {
  if (tutor.person?.avatar_url)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={tutor.person.avatar_url} alt="" className="g-av" style={{ width: size, height: size }} />;
  return (
    <span className="g-av g-tutor-av" style={{ width: size, height: size, fontSize: size * 0.34, background: `hsl(${tutor.hue} 70% 92%)`, color: `hsl(${tutor.hue} 45% 32%)` }}>
      {tutor.initials}
    </span>
  );
}

export function TutorCard({ tutor, onOpen, catLabel }: { tutor: Tutor; onOpen: () => void; catLabel: string }) {
  const { t, locale } = useT();
  const place = tutor.in_person ? placeLabel(tutor.place, locale) : null;
  return (
    <button className="g-tutor" onClick={onOpen}>
      <div className="g-tutor-top">
        {tutor.first_free && <span className="g-tutor-free">{t('First lesson free', 'İlk ders ücretsiz')}</span>}
        <TutorAvatar tutor={tutor} />
        <span className="g-tutor-cat">
          {CAT_ICON[tutor.category]} {catLabel}
        </span>
      </div>
      <div className="g-tutor-body">
        <b className="g-row" style={{ gap: 5 }}>
          {tutor.person?.display_name}
          {tutor.person?.is_verified && <BadgeCheck size={15} className="g-verified" />}
        </b>
        <span className="g-tutor-title">{tutor.title}</span>
        <span className="g-between" style={{ marginTop: 8 }}>
          {tutor.rating_count ? <Stars value={tutor.rating_avg} count={tutor.rating_count} /> : <span className="g-small g-muted">{t('New teacher', 'Yeni hoca')}</span>}
          {tutor.hourly_rate ? (
            <span className="g-small">
              <b style={{ fontSize: 15 }}>{money(tutor.hourly_rate, locale)}</b>/{t('hr', 'saat')}
            </span>
          ) : null}
        </span>
        <span className="g-tutor-meta">
          {[tutor.online && t('Online', 'Online'), tutor.in_person && (place || tutor.person?.district), replyLabel(tutor.reply_minutes, locale)].filter(Boolean).join(' · ')}
        </span>
        {tutor.age_groups.length > 0 && (
          <span className="g-tutor-meta">
            <Users size={13} style={{ verticalAlign: -2 }} /> {tutor.age_groups.join(' · ')}
          </span>
        )}
      </div>
    </button>
  );
}

/** "50 TL buys 10 more teachers." Credits only pay for starting a chat with a new teacher. */
export function CreditsModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (w: Wallet) => void }) {
  const { t, locale } = useT();
  const [card, setCard] = useState({ number: '', expiry: '', cvc: '' });
  const [busy, setBusy] = useState(false);
  // PayTR live: pay in PayTR's iframe; credits arrive once PayTR confirms.
  const livePay = usePaymentsLive();
  const [payFrame, setPayFrame] = useState<{ url: string; transactionId: string } | null>(null);

  if (payFrame) {
    return (
      <Modal open={open} onClose={() => { setPayFrame(null); onClose(); }} title={t('Payment', 'Ödeme')}>
        <CheckoutFormFrame
          paymentPageUrl={payFrame.url}
          transactionId={payFrame.transactionId}
          onResult={async (result) => {
            if (result !== 'paid') return;
            const me = await sapi.learnMe();
            toast.success(t('10 credits added', '10 hak eklendi'));
            setPayFrame(null);
            onDone(me.wallet);
            onClose();
          }}
        />
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('Contact more teachers', 'Daha fazla hocaya yaz')}
      footer={
        <button
          className="g-btn g-btn-ink"
          disabled={busy || (!livePay && card.number.replace(/\D/g, '').length < 15)}
          onClick={async () => {
            setBusy(true);
            try {
              const w = await sapi.buyCredits(card);
              if (w.payment?.paymentPageUrl) {
                setPayFrame({ url: w.payment.paymentPageUrl, transactionId: w.payment.transactionId });
                return;
              }
              toast.success(t('10 credits added', '10 hak eklendi'));
              onDone(w);
              onClose();
            } catch (e) {
              toast.error(errorMessage(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          {t(`Pay ${money(50, locale)}`, `${money(50, locale)} öde`)}
        </button>
      }
    >
      <div className="g-stack">
        <div className="g-credit-pack">
          <b>10</b>
          <span>
            {t('new teachers for', 'yeni hoca')} <b>{money(50, locale)}</b>
            <span className="g-help" style={{ display: 'block' }}>{t('₺5 per teacher · never expires', 'Hoca başı ₺5 · süresi dolmaz')}</span>
          </span>
        </div>
        <ul className="g-bullets">
          <li>{t('A credit is used only when you message a new teacher for the first time.', 'Hak yalnızca yeni bir hocaya ilk kez yazınca kullanılır.')}</li>
          <li>{t('Later messages with the same teacher are free and unlimited.', 'Aynı hocayla sonraki mesajlar ücretsiz ve sınırsız.')}</li>
          <li>{t('If the teacher doesn’t reply within 48 hours or declines, the credit comes back.', 'Hoca 48 saat içinde yanıt vermez ya da reddederse hak geri gelir.')}</li>
          <li>{t('The 50 TL only buys messaging credits. You agree the lesson fee with the teacher.', '50 TL yalnızca mesaj hakkı içindir. Ders ücretini hocayla konuşursun.')}</li>
        </ul>
        {livePay ? (
          <p className="g-help">{t('You’ll pay on PayTR’s secure page.', 'Ödemeyi PayTR’ın güvenli sayfasında yapacaksın.')}</p>
        ) : (
          <>
            <div className="g-field">
              <label className="g-label">{t('Card number', 'Kart numarası')}</label>
              <div className="g-input-wrap">
                <CreditCard size={17} />
                <input className="g-input" inputMode="numeric" placeholder="4111 1111 1111 1111" value={card.number} onChange={(e) => setCard({ ...card, number: e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ') })} />
              </div>
            </div>
            <div className="g-grid-2">
              <input className="g-input" placeholder={t('MM/YY', 'AA/YY')} value={card.expiry} onChange={(e) => setCard({ ...card, expiry: e.target.value.slice(0, 5) })} />
              <input className="g-input" placeholder="CVC" inputMode="numeric" value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

const LEVELS: [string, string][] = [
  ['Beginner', 'Yeni'],
  ['Intermediate', 'Orta'],
  ['Advanced', 'İleri'],
];
const WHEN: [string, string][] = [
  ['Weekday daytime', 'Hafta içi gündüz'],
  ['Weekday evenings', 'Hafta içi akşam'],
  ['Weekends', 'Hafta sonu'],
  ['Flexible', 'Esnek'],
];

export function RequestForm({ tutor, open, onClose, preset }: { tutor: Tutor; open: boolean; onClose: () => void; preset?: { topic?: string; child?: boolean } }) {
  const { t, locale } = useT();
  const router = useRouter();
  const { me, refresh } = useSocial();
  const { data, mutate } = useData(open && me ? 'learn-me' : null, () => sapi.learnMe());
  const [forWhom, setForWhom] = useState<'self' | 'child'>(preset?.child ? 'child' : 'self');
  const [topic, setTopic] = useState(preset?.topic && tutor.topics.includes(preset.topic) ? preset.topic : tutor.topics.length === 1 ? tutor.topics[0] : '');
  const [level, setLevel] = useState('');
  const [mode, setMode] = useState(tutor.online && !tutor.in_person ? 'Online' : !tutor.online && tutor.in_person ? 'Yüz yüze' : '');
  const [when, setWhen] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [credits, setCredits] = useState(false);
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (!open) setTouched(false);
  }, [open]);
  const w = data?.wallet;
  const ready = topic && level && mode && when;
  const submit = async () => {
    setTouched(true);
    if (!ready) return;
    setBusy(true);
    try {
      const r = await sapi.createLesson({ tutor_id: tutor.id, for_whom: forWhom, topic, level, mode, when_text: when, note });
      toast.success(r.existing ? t('You already have a request for this topic.', 'Bu konu için zaten talebin var.') : t('Request sent', 'Talebin gönderildi'));
      void refresh();
      router.push(`/social/learn/requests?r=${r.id}`);
    } catch (e) {
      const code = errorCode(e);
      if (code === 'no_credits') setCredits(true);
      else if (code === 'phone_required') toast.info(t('Verify your phone first.', 'Önce telefonunu doğrula.'));
      else toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const needsCredit = w && !data?.tutor && !w.phone_verified;
  return (
    <>
      <Modal
        open={open && !credits}
        onClose={onClose}
        title={t('Lesson request', 'Ders talebi')}
        footer={
          <button className="g-btn g-btn-ink" disabled={busy || Boolean(needsCredit)} onClick={() => void submit()}>
            {t('Send request', 'Talebi gönder')}
          </button>
        }
      >
        <div className="g-stack" style={{ gap: 14 }}>
          {w && (
            <div className="g-note petrol">
              <Gift size={16} />
              <span>
                {w.free_left > 0
                  ? t(`Messaging this teacher is free · ${w.free_left} of 10 free teachers left`, `Bu hocaya yazmak ücretsiz · 10 ücretsiz hocadan ${w.free_left}’i kaldı`)
                  : w.paid_credits > 0
                    ? t(`Uses 1 credit · ${w.paid_credits} left`, `1 hak kullanılır · ${w.paid_credits} hakkın var`)
                    : t('You’ve used your free teachers.', 'Ücretsiz hoca hakların bitti.')}
                {w.free_left === 0 && w.paid_credits === 0 && (
                  <button className="g-link" style={{ marginLeft: 6 }} onClick={() => setCredits(true)}>
                    {t('Get 10 for ₺50', '₺50’ye 10 hak al')}
                  </button>
                )}
              </span>
            </div>
          )}
          {w && !w.phone_verified && <PhoneVerify onDone={() => void sapi.learnMe().then(mutate)} />}
          <div className="g-field">
            <span className="g-label">{t('Who is it for?', 'Kimin için?')}</span>
            <div className="g-chips">
              <button className={`g-chip ${forWhom === 'self' ? 'on' : ''}`} onClick={() => setForWhom('self')}>
                {t('Myself', 'Kendim')}
              </button>
              <button className={`g-chip ${forWhom === 'child' ? 'on' : ''}`} onClick={() => setForWhom('child')}>
                {t('My child', 'Çocuğum')}
              </button>
            </div>
          </div>
          <div className="g-field">
            <span className="g-label">{t('Topic', 'Konu')} *</span>
            <div className="g-chips">
              {tutor.topics.map((x) => (
                <button key={x} className={`g-chip ${topic === x ? 'on' : ''}`} onClick={() => setTopic(x)}>
                  {x}
                </button>
              ))}
            </div>
            {touched && !topic && <span className="g-error">{t('Choose a topic', 'Konu seç')}</span>}
          </div>
          <div className="g-field">
            <span className="g-label">{t('Level', 'Seviye')} *</span>
            <div className="g-chips">
              {LEVELS.map(([en, tr]) => (
                <button key={tr} className={`g-chip ${level === tr ? 'on' : ''}`} onClick={() => setLevel(tr)}>
                  {t(en, tr)}
                </button>
              ))}
            </div>
            {touched && !level && <span className="g-error">{t('Choose a level', 'Seviye seç')}</span>}
          </div>
          <div className="g-field">
            <span className="g-label">{t('Lesson type', 'Ders şekli')} *</span>
            {tutor.online && tutor.in_person ? (
              <div className="g-chips">
                {['Online', 'Yüz yüze'].map((m) => (
                  <button key={m} className={`g-chip ${mode === m ? 'on' : ''}`} onClick={() => setMode(m)}>
                    {m === 'Online' ? 'Online' : t('Face to face', 'Yüz yüze')}
                  </button>
                ))}
              </div>
            ) : (
              <span>{mode === 'Online' ? 'Online' : t('Face to face', 'Yüz yüze')}</span>
            )}
          </div>
          <div className="g-field">
            <span className="g-label">{t('When suits you?', 'Ne zaman uygun?')} *</span>
            <div className="g-chips">
              {WHEN.map(([en, tr]) => (
                <button key={tr} className={`g-chip ${when === tr ? 'on' : ''}`} onClick={() => setWhen(tr)}>
                  {t(en, tr)}
                </button>
              ))}
            </div>
            {touched && !when && <span className="g-error">{t('Choose a time', 'Zaman seç')}</span>}
          </div>
          <div className="g-field">
            <label className="g-label">{t('Note to the teacher (optional)', 'Hocaya not (isteğe bağlı)')}</label>
            <textarea className="g-textarea" rows={3} maxLength={600} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('Your goal, experience, anything useful', 'Hedefin, deneyimin, işe yarar her şey')} />
          </div>
          <p className="g-note">
            <Info size={16} />
            {t('You agree the lesson fee with the teacher yourselves; Gedikpascha doesn’t handle lesson payments.', 'Ders ücretini hocayla kendiniz konuşup belirlersiniz; Gedikpascha ödemeye aracılık etmez.')}
            {tutor.hourly_rate ? ` ${t('Hourly rate', 'Saatlik ücret')}: ${money(tutor.hourly_rate, locale)} (${t('for information', 'bilgi amaçlı')}).` : ''}
          </p>
        </div>
      </Modal>
      <CreditsModal open={credits} onClose={() => setCredits(false)} onDone={(nw) => data && mutate({ ...data, wallet: nw })} />
    </>
  );
}

export function TutorModal({ id, onClose, onRequest }: { id: string | null; onClose: () => void; onRequest: (t: Tutor) => void }) {
  const { t, locale } = useT();
  const { requireAuth, me } = useSocial();
  const { data } = useData(id ? `tutor:${id}:${me?.id ?? ''}` : null, () => sapi.tutor(id!));
  const [allReviews, setAllReviews] = useState(false);
  return (
    <Modal open={Boolean(id)} onClose={onClose} size="wide" title={data?.person?.display_name ?? ' '}>
      {!data ? (
        <div style={{ display: 'grid', placeItems: 'center', padding: 40 }}>
          <Spinner />
        </div>
      ) : (
        <div className="g-tutor-detail">
          <div className="g-row" style={{ gap: 18, alignItems: 'flex-start' }}>
            <TutorAvatar tutor={data} size={96} />
            <div className="g-grow">
              <h3 style={{ fontSize: 20, fontWeight: 800 }} className="g-row">
                {data.person?.display_name} {data.person?.is_verified && <BadgeCheck size={18} className="g-verified" />}
              </h3>
              <p className="g-muted">{data.title}</p>
              <div className="g-row-wrap g-small" style={{ marginTop: 8, gap: 14 }}>
                {data.rating_count ? <Stars value={data.rating_avg} count={data.rating_count} /> : null}
                {data.hourly_rate ? (
                  <span>
                    <b>{money(data.hourly_rate, locale)}</b>/{t('hr', 'saat')} <span className="g-muted">({t('you agree it with the teacher', 'hocayla konuşursun')})</span>
                  </span>
                ) : null}
                {data.reliability != null && (
                  <span>
                    {t('Reliability', 'Güvenilirlik')}: <b>%{data.reliability}</b>
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="g-chips" style={{ marginTop: 14 }}>
            {data.online && (
              <span className="g-chip">
                <Monitor size={14} /> Online
              </span>
            )}
            {data.in_person && (
              <span className="g-chip">
                <MapPin size={14} /> {t('Face to face', 'Yüz yüze')}
                {data.place ? ` · ${placeLabel(data.place, locale)}` : ''}
              </span>
            )}
            {data.reply_minutes && (
              <span className="g-chip">
                <Clock size={14} /> {replyLabel(data.reply_minutes, locale)}
              </span>
            )}
            {data.first_free && (
              <span className="g-chip">
                <Gift size={14} /> {t('First lesson free', 'İlk ders ücretsiz')}
              </span>
            )}
          </div>
          {data.bio && <p style={{ marginTop: 16, lineHeight: 1.6 }}>{data.bio}</p>}
          <div className="g-field" style={{ marginTop: 14 }}>
            <span className="g-label">{t('Topics', 'Konular')}</span>
            <div className="g-chips">
              {data.topics.map((x) => (
                <span key={x} className="g-chip outline">
                  {x}
                </span>
              ))}
            </div>
          </div>
          {data.reviews.length > 0 && (
            <section style={{ marginTop: 18 }}>
              <h4 className="g-section-title" style={{ marginBottom: 10 }}>{t('Reviews', 'Yorumlar')}</h4>
              {(allReviews ? data.reviews : data.reviews.slice(0, 3)).map((r) => (
                <div key={r.id} className="g-review">
                  <span className="g-between">
                    <b>{r.name}</b>
                    <span className="g-star">★ {rating(r.rating, locale)}</span>
                  </span>
                  <p className="g-small">{r.body}</p>
                </div>
              ))}
              {data.reviews.length > 3 && !allReviews && (
                <button className="g-text-btn" onClick={() => setAllReviews(true)}>
                  {t('All reviews', 'Tüm yorumlar')}
                </button>
              )}
            </section>
          )}
          <div className="g-tutor-cta">
            {data.is_me ? (
              <Link className="g-btn g-btn-soft" href="/social/learn/teach">
                {t('Edit my teacher profile', 'Ders profilimi düzenle')}
              </Link>
            ) : data.open_request_id ? (
              <Link className="g-btn g-btn-ink" href={`/social/learn/requests?r=${data.open_request_id}`}>
                {t('Go to your request', 'Mevcut talebine git')}
              </Link>
            ) : (
              <button className="g-btn g-btn-ink g-btn-lg" onClick={() => requireAuth() && onRequest(data)}>
                {t('Send a lesson request', 'Ders talebi gönder')}
              </button>
            )}
            <span className="g-help">{data.already_contacted ? t('You’ve contacted this teacher before — messaging is free.', 'Bu hocaya daha önce yazdın; mesajlaşmak ücretsiz.') : t('Messaging a new teacher uses one of your credits.', 'Yeni bir hocaya yazmak bir hakkını kullanır.')}</span>
          </div>
        </div>
      )}
    </Modal>
  );
}

/** Find a teacher · My lesson requests switch. */
export function LearnTabs() {
  const { t } = useT();
  const { counts } = useSocial();
  const p = usePathname();
  return (
    <nav className="g-seg" style={{ marginBottom: 14 }}>
      <Link href="/social/learn" aria-current={p === '/social/learn' ? 'page' : undefined}>
        {t('Find a teacher', 'Hoca bul')}
      </Link>
      <Link href="/social/learn/requests" aria-current={p.startsWith('/social/learn/requests') ? 'page' : undefined}>
        {t('My lesson requests', 'Ders taleplerim')} {counts.lessons ? <span className="g-count-pill">{counts.lessons}</span> : null}
      </Link>
    </nav>
  );
}

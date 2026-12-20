'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { ArrowLeft, CalendarClock, Gift, GraduationCap, Info, Link2, Send, Star, Video } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { dateLabel, money, timeLabel, whenLabel } from '@/lib/social2/format';
import { useData, useMediaQuery, useT } from '@/lib/social2/hooks';
import type { LessonRequest } from '@/lib/social2/types';
import { useSocial } from '@/components/social2/SocialContext';
import { LearnTabs, TutorAvatar } from '@/components/social2/LearnShared';
import { Empty, LoginWall, Spinner, useConfirm } from '@/components/social2/ui';

import ThemedDateInput from '@/components/ui/ThemedDateInput';
function statusInfo(r: LessonRequest, t: (en: string, tr: string) => string): [string, string] {
  const s = r.status;
  const tutor = r.role === 'tutor';
  if (s === 'sent') return tutor ? [t('New request', 'Yeni talep'), 'blue'] : [t('Sent', 'Gönderildi'), 'wait'];
  if (s === 'replied') return r.proposed_times.length ? [tutor ? t('Times offered', 'Saat önerdin') : t('Times offered', 'Saat önerdi'), 'blue'] : [t('Replied', 'Yanıtladı'), 'blue'];
  if (s === 'scheduled') return r.lesson_passed ? [t('Did it happen?', 'Yapıldı mı?'), 'wait'] : [t('Scheduled', 'Planlandı'), 'ok'];
  if (s === 'held') return [t('Held', 'Yapıldı'), 'ok'];
  if (s === 'declined') return [tutor ? t('You declined', 'Reddettin') : t('Declined', 'Hoca reddetti'), 'bad'];
  if (s === 'expired') return [t('No reply in 48 h', '48 saatte yanıt yok'), 'bad'];
  if (s === 'cancelled') return [t('Cancelled', 'İptal'), 'bad'];
  if (s === 'pending_objection') return [t('No-show reported', 'Gelmedi bildirildi'), 'wait'];
  if (s === 'pending_tutor') return [t('No-show reported', 'Gelmedi bildirildi'), 'wait'];
  if (s === 'no_show_student') return [t('Student didn’t show', 'Öğrenci gelmedi'), 'bad'];
  if (s === 'no_show_tutor') return [t('Teacher didn’t show', 'Hoca gelmedi'), 'bad'];
  if (s === 'disputed') return [t('Under review', 'İnceleniyor'), 'wait'];
  return [s, ''];
}

function Steps({ r }: { r: LessonRequest }) {
  const { t } = useT();
  const order = ['sent', 'replied', 'scheduled', 'held', 'reviewed'];
  const idx = r.my_review ? 4 : r.status === 'held' ? 3 : r.status === 'scheduled' || r.status.startsWith('pending') || r.status === 'disputed' ? 2 : r.status === 'replied' ? 1 : 0;
  const labels = [t('Request sent', 'Talep gönderildi'), t('Teacher replied', 'Hoca yanıtladı'), t('Lesson planned', 'Ders planlandı'), t('Lesson held', 'Ders yapıldı'), t('Reviewed', 'Değerlendirildi')];
  if (['declined', 'expired', 'cancelled', 'no_show_student', 'no_show_tutor'].includes(r.status)) return null;
  return (
    <ol className="g-steps" style={{ margin: '4px 0 6px' }}>
      {order.map((k, i) => (
        <li key={k} className={i <= idx ? 'done' : ''}>
          {labels[i]}
        </li>
      ))}
    </ol>
  );
}

function Detail({ id, onChanged, onBack }: { id: string; onChanged: () => void; onBack: () => void }) {
  const { t, locale } = useT();
  const { refresh } = useSocial();
  const { confirm, confirmNode } = useConfirm();
  const { data, mutate } = useData(`lesson:${id}`, () => sapi.lesson(id));
  const [text, setText] = useState('');
  const [times, setTimes] = useState(['', '', '']);
  const [link, setLink] = useState('');
  const [stars, setStars] = useState(0);
  const [review, setReview] = useState('');
  const [busy, setBusy] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  const seen = useRef<number | null>(null);
  useEffect(() => {
    // Open at the top (status and actions); follow the chat only when a new message arrives.
    const n = data?.messages?.length ?? 0;
    if (seen.current !== null && n > seen.current) scroll.current?.scrollTo({ top: scroll.current.scrollHeight, behavior: 'smooth' });
    if (data) seen.current = n;
  }, [data?.messages?.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    void refresh();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!data)
    return (
      <div style={{ display: 'grid', placeItems: 'center', height: 300 }}>
        <Spinner />
      </div>
    );
  const r = data;
  const tutor = r.role === 'tutor';
  const act = async (body: Record<string, unknown>, msg: string) => {
    setBusy(true);
    try {
      mutate(await sapi.lessonAction(r.id, body));
      toast.success(msg);
      onChanged();
      void refresh();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const [label, tone] = statusInfo(r, t);
  const toLocal = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  return (
    <div className="g-lesson">
      <header className="g-conv-head">
        <button className="g-icon-btn g-conv-back" onClick={onBack} aria-label={t('Back', 'Geri')}>
          <ArrowLeft size={20} />
        </button>
        {tutor ? <span className="g-av" style={{ width: 42, height: 42 }}>{r.student_name.charAt(0)}</span> : <TutorAvatar tutor={r.tutor} size={42} />}
        <div className="g-grow">
          <b>{tutor ? r.student_name : r.tutor.person?.display_name}</b>
          <span className="g-xs g-muted" style={{ display: 'block' }}>{tutor ? t('Student', 'Öğrenci') : r.tutor.title}</span>
        </div>
        <span className={`g-status ${tone}`}>{label}</span>
      </header>
      <div className="g-lesson-scroll" ref={scroll}>
        <Steps r={r} />
        <section className="g-card g-card-pad">
          <span className="g-kicker" style={{ color: 'var(--link)' }}>{tutor ? t('Request', 'Talep') : t('Your request', 'Ders talebin')}</span>
          <dl className="g-specs" style={{ marginTop: 8 }}>
            <dt>{t('For', 'Kimin için')}</dt>
            <dd>{r.for_whom === 'child' ? t('Child', 'Çocuğu') : tutor ? t('Themselves', 'Kendisi') : t('Myself', 'Kendim')}</dd>
            <dt>{t('Topic', 'Konu')}</dt>
            <dd>{r.topic}</dd>
            <dt>{t('Level', 'Seviye')}</dt>
            <dd>{r.level}</dd>
            <dt>{t('Type', 'Şekil')}</dt>
            <dd>{r.mode}</dd>
            <dt>{t('Time', 'Zaman')}</dt>
            <dd>{r.when_text}</dd>
            {r.tutor.hourly_rate ? (
              <>
                <dt>{t('Hourly rate', 'Saatlik ücret')}</dt>
                <dd>
                  {r.tutor.first_free ? `${t('First lesson free', 'İlk ders ücretsiz')} · ` : ''}
                  {money(r.tutor.hourly_rate, locale)}/{t('hr', 'saat')}
                </dd>
              </>
            ) : null}
          </dl>
          <p className="g-note" style={{ marginTop: 12 }}>
            <Info size={15} /> {t('You agree the lesson fee yourselves; Gedikpascha doesn’t take part in the payment.', 'Ders ücretini kendiniz konuşup belirlersiniz; Gedikpascha ödemeye aracılık etmez.')}
          </p>
          {r.credit && (
            <p className="g-help" style={{ marginTop: 8 }}>
              <Gift size={13} style={{ verticalAlign: -2 }} /> {r.credit === 'free' ? t('Used one of your free teachers', 'Ücretsiz hoca hakkından biri kullanıldı') : t('Used one paid credit', 'Bir ücretli hak kullanıldı')}
              {r.credit_refunded ? ` · ${t('refunded', 'geri verildi')}` : ''}
            </p>
          )}
        </section>

        {/* Student: pick a time */}
        {!tutor && r.status === 'replied' && r.proposed_times.length > 0 && (
          <section className="g-card g-card-pad">
            <b>{t(`${r.tutor.person?.display_name} offered times — pick one:`, `${r.tutor.person?.display_name} saat önerdi, birini seç:`)}</b>
            <div className="g-chips" style={{ marginTop: 10 }}>
              {r.proposed_times.map((x) => (
                <button key={x} className="g-chip outline" disabled={busy} onClick={() => void act({ action: 'pick_time', time: x }, t('Lesson planned', 'Ders planlandı'))}>
                  <CalendarClock size={14} /> {whenLabel(x, locale)}
                </button>
              ))}
            </div>
            <button className="g-text-btn muted g-small" style={{ marginTop: 10 }} onClick={() => void act({ action: 'ask_other_time' }, t('Asked for another time', 'Başka saat istendi'))}>
              {t('Ask for another time', 'Başka saat iste')}
            </button>
          </section>
        )}

        {/* Tutor: reply with times or decline */}
        {tutor && ['sent', 'replied'].includes(r.status) && (
          <section className="g-card g-card-pad g-stack">
            <b>{t('Offer up to 3 times', 'En fazla 3 saat öner')}</b>
            {times.map((v, i) => (
              <ThemedDateInput key={i} withTime min={toLocal(new Date())} value={v} onChange={(val) => setTimes(times.map((x, k) => (k === i ? val : x)))} className="!h-11" />
            ))}
            <div className="g-row-wrap">
              <button className="g-btn g-btn-ink" disabled={busy || !times.some(Boolean)} onClick={() => void act({ action: 'propose_times', times: times.filter(Boolean).map((x) => new Date(x).toISOString()) }, t('Times sent', 'Saatler gönderildi'))}>
                {t('Send times', 'Saatleri gönder')}
              </button>
              <button
                className="g-btn g-btn-danger"
                disabled={busy}
                onClick={async () => {
                  if (await confirm({ title: t('Decline this request?', 'Talebi reddedelim mi?'), body: t('The student gets their credit back.', 'Öğrencinin hakkı geri verilir.'), ok: t('Decline', 'Reddet'), danger: true }))
                    await act({ action: 'decline' }, t('Declined', 'Reddedildi'));
                }}
              >
                {t('Decline', 'Reddet')}
              </button>
            </div>
            {r.reply_deadline && <span className="g-help">{t(`Reply by ${dateLabel(r.reply_deadline, 'en', true)} or the request expires.`, `${dateLabel(r.reply_deadline, 'tr', true)} tarihine kadar yanıt ver, yoksa talep düşer.`)}</span>}
          </section>
        )}

        {/* Scheduled */}
        {r.status === 'scheduled' && !r.lesson_passed && (
          <section className="g-card g-card-pad g-stack">
            <b className="g-row">
              <CalendarClock size={17} /> {t('Lesson', 'Ders')} {whenLabel(r.scheduled_at, locale)}
            </b>
            {r.mode === 'Online' &&
              (r.meeting_link ? (
                <a className={`g-btn ${r.join_open ? 'g-btn-ink' : 'g-btn-soft'}`} href={r.join_open ? r.meeting_link : undefined} target="_blank" rel="noreferrer" aria-disabled={!r.join_open}>
                  <Video size={16} /> {r.join_open ? t('Join the lesson', 'Derse katıl') : t('Join opens 15 min before', 'Katılım 15 dk önce açılır')}
                </a>
              ) : tutor ? (
                <div className="g-row">
                  <div className="g-input-wrap g-grow">
                    <Link2 size={16} />
                    <input className="g-input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://meet…" />
                  </div>
                  <button className="g-btn g-btn-ink" disabled={!link} onClick={() => void act({ action: 'set_link', link }, t('Link added', 'Bağlantı eklendi'))}>
                    {t('Add link', 'Bağlantı ekle')}
                  </button>
                </div>
              ) : (
                <span className="g-help">{t('The teacher will add the meeting link before the lesson.', 'Hoca dersten önce bağlantıyı ekleyecek.')}</span>
              ))}
            <button
              className="g-text-btn muted g-small"
              onClick={async () => {
                if (await confirm({ title: t('Cancel the lesson?', 'Dersi iptal edelim mi?'), ok: t('Cancel lesson', 'Dersi iptal et'), danger: true })) await act({ action: 'cancel' }, t('Cancelled', 'İptal edildi'));
              }}
            >
              {t('Cancel lesson', 'Dersi iptal et')}
            </button>
          </section>
        )}

        {/* After the lesson: both sides confirm */}
        {((r.status === 'scheduled' && r.lesson_passed && !r.my_answer) || (r.status === 'pending_objection' && !tutor) || (r.status === 'pending_tutor' && tutor)) && (
          <section className="g-card g-card-pad g-stack">
            <b>{r.status === 'pending_objection' ? t('The teacher says you didn’t show up. Is that right?', 'Hoca gelmediğini bildirdi. Doğru mu?') : r.status === 'pending_tutor' ? t('The student says you didn’t show up.', 'Öğrenci gelmediğini bildirdi.') : t('Did the lesson happen?', 'Ders yapıldı mı?')}</b>
            {r.objection_until && <span className="g-help">{t(`Answer by ${dateLabel(r.objection_until, 'en', true)}.`, `${dateLabel(r.objection_until, 'tr', true)} tarihine kadar cevap ver.`)}</span>}
            <div className="g-row-wrap">
              {tutor ? (
                r.status === 'pending_tutor' ? (
                  <>
                    <button className="g-btn g-btn-ink" disabled={busy} onClick={() => void act({ action: 'answer', answer: 'held' }, t('Sent — support will review', 'Gönderildi; destek inceleyecek'))}>
                      {t('No, the lesson was held', 'Hayır, ders yapıldı')}
                    </button>
                    <button className="g-btn g-btn-soft" disabled={busy} onClick={() => void act({ action: 'answer', answer: 'admit_no_show' }, t('Recorded', 'Kaydedildi'))}>
                      {t('Yes, I couldn’t make it', 'Evet, gelemedim')}
                    </button>
                  </>
                ) : (
                  <>
                    <button className="g-btn g-btn-ink" disabled={busy} onClick={() => void act({ action: 'answer', answer: 'held' }, t('Thanks!', 'Teşekkürler!'))}>
                      {t('Lesson held', 'Ders yapıldı')}
                    </button>
                    <button className="g-btn g-btn-soft" disabled={busy} onClick={() => void act({ action: 'answer', answer: 'student_no_show' }, t('Reported — the student has 72 hours to object', 'Bildirildi; öğrencinin itiraz için 72 saati var'))}>
                      {t('Student didn’t show', 'Öğrenci gelmedi')}
                    </button>
                  </>
                )
              ) : (
                <>
                  <button className="g-btn g-btn-ink" disabled={busy} onClick={() => void act({ action: 'answer', answer: 'yes' }, t('Thanks! You can leave a review now.', 'Teşekkürler! Şimdi değerlendirebilirsin.'))}>
                    {r.status === 'pending_objection' ? t('No, I attended', 'Hayır, katıldım') : t('Yes, it did', 'Evet, yapıldı')}
                  </button>
                  {r.status !== 'pending_objection' && (
                    <button className="g-btn g-btn-soft" disabled={busy} onClick={() => void act({ action: 'answer', answer: 'tutor_no_show' }, t('Reported — we’ll ask the teacher', 'Bildirildi; hocaya soracağız'))}>
                      {t('Teacher didn’t show', 'Hoca gelmedi')}
                    </button>
                  )}
                </>
              )}
            </div>
            {!tutor && r.status === 'scheduled' && <span className="g-help">{t('If you don’t answer within 72 hours, the lesson counts as held.', '72 saat içinde cevap vermezsen ders yapıldı sayılır.')}</span>}
          </section>
        )}
        {r.status === 'scheduled' && r.lesson_passed && r.my_answer && <p className="g-note">{t('Thanks — waiting for the other side.', 'Teşekkürler; karşı tarafın cevabı bekleniyor.')}</p>}
        {r.status === 'disputed' && <p className="g-note warn">{t('Your answers don’t match. Our support team will review it.', 'Cevaplar uyuşmuyor. Destek ekibimiz inceleyecek.')}</p>}

        {/* Review */}
        {r.can_review && (
          <section className="g-card g-card-pad g-stack">
            <b>{t('How was the lesson?', 'Ders nasıldı?')}</b>
            <div className="g-row" role="radiogroup" aria-label={t('Rating', 'Puan')}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} role="radio" aria-checked={stars === n} onClick={() => setStars(n)} aria-label={`${n}`} style={{ color: n <= stars ? 'var(--brass)' : 'var(--border-strong)' }}>
                  <Star size={28} fill="currentColor" />
                </button>
              ))}
            </div>
            <textarea className="g-textarea" rows={3} value={review} onChange={(e) => setReview(e.target.value)} placeholder={t('What went well? (optional)', 'Neler iyiydi? (isteğe bağlı)')} />
            <button
              className="g-btn g-btn-ink"
              disabled={!stars || busy}
              onClick={async () => {
                try {
                  mutate(await sapi.lessonReview(r.id, { rating: stars, body: review }));
                  toast.success(t('Thanks for your review', 'Değerlendirmen için teşekkürler'));
                  onChanged();
                } catch (e) {
                  toast.error(errorMessage(e));
                }
              }}
            >
              {t('Send review', 'Değerlendirmeyi gönder')}
            </button>
          </section>
        )}

        <div className="g-lesson-chat">
          {(r.messages ?? []).map((m) =>
            m.system ? (
              <div key={m.id} className="g-msg-system">
                {m.body}
              </div>
            ) : (
              <div key={m.id} className={`g-msg ${m.mine ? 'mine' : ''}`}>
                <div className="g-bubble">{m.body}</div>
                <span className="g-msg-time">{timeLabel(m.created_at, locale)}</span>
              </div>
            ),
          )}
        </div>
      </div>
      {!['declined', 'expired', 'cancelled'].includes(r.status) && (
        <form
          className="g-conv-foot g-conv-input"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!text.trim()) return;
            try {
              mutate(await sapi.lessonMessage(r.id, text));
              setText('');
              onChanged();
            } catch (err) {
              toast.error(errorMessage(err));
            }
          }}
        >
          <input className="g-input" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('Write a message…', 'Mesaj yaz…')} />
          <button className="g-btn g-btn-ink g-btn-icon" disabled={!text.trim()} aria-label={t('Send', 'Gönder')}>
            <Send size={17} />
          </button>
        </form>
      )}
      {confirmNode}
    </div>
  );
}

function RequestsInner() {
  const { t, locale } = useT();
  const params = useSearchParams();
  const router = useRouter();
  const { me, meLoading } = useSocial();
  const active = params.get('r');
  const { data, reload } = useData(me ? 'lesson-requests' : null, () => sapi.lessonRequests());
  // The open request decides the side unless the user switched it.
  const [picked, setAs] = useState<'student' | 'tutor' | null>(params.get('as') === 'tutor' ? 'tutor' : null);
  const as: 'student' | 'tutor' = picked ?? (active && data?.as_tutor.some((x) => x.id === active) ? 'tutor' : 'student');
  const wide = useMediaQuery('(min-width: 900px)');
  if (!meLoading && !me) return <LoginWall title={t('My lesson requests', 'Ders taleplerim')} body={t('Log in to see your lesson requests.', 'Ders taleplerini görmek için giriş yap.')} />;
  const list = as === 'student' ? data?.as_student : data?.as_tutor;
  // On a wide screen the first request opens on its own; on phones the list comes first.
  const shown = active || (wide ? list?.[0]?.id ?? null : null);
  return (
    <div className="g-page">
      <LearnTabs />
      <div className="g-ph" style={{ marginBottom: 12 }}>
        <div>
          <h1>{t('My lesson requests', 'Ders taleplerim')}</h1>
          <p>{t('Chats with teachers don’t mix with Messages; each request’s status and time are here.', 'Hocalarla yazışmaların Mesajlar’a karışmaz; her talebin durumu ve saati burada.')}</p>
        </div>
      </div>
      <div className="g-chips" style={{ marginBottom: 14 }}>
        <button className={`g-chip ${as === 'student' ? 'on' : ''}`} onClick={() => setAs('student')}>
          {t('As a student', 'Öğrenci olarak')}
        </button>
        <button className={`g-chip ${as === 'tutor' ? 'on' : ''}`} onClick={() => setAs('tutor')}>
          {t('As a teacher', 'Hoca olarak')} {data?.as_tutor.filter((x) => x.status === 'sent').length ? <span className="g-count-pill">{data.as_tutor.filter((x) => x.status === 'sent').length}</span> : null}
        </button>
      </div>
      <div className={`g-inbox g-lessons ${active ? 'has-active' : ''}`}>
        <aside className="g-inbox-list">
          <div className="g-thread-list">
            {!data ? (
              <div style={{ padding: 20, display: 'grid', placeItems: 'center' }}>
                <Spinner />
              </div>
            ) : !list?.length ? (
              <div style={{ padding: 20 }}>
                <p className="g-muted g-small">{as === 'student' ? t('No requests yet.', 'Henüz talebin yok.') : t('No requests from students yet.', 'Henüz öğrenci talebi yok.')}</p>
                {as === 'student' ? (
                  <Link className="g-btn g-btn-ink g-btn-sm" style={{ marginTop: 10 }} href="/social/learn">
                    {t('Find a teacher', 'Hoca bul')}
                  </Link>
                ) : (
                  <Link className="g-btn g-btn-soft g-btn-sm" style={{ marginTop: 10 }} href="/social/learn/teach">
                    {t('Teacher profile', 'Ders profili')}
                  </Link>
                )}
              </div>
            ) : (
              list.map((r) => {
                const [label, tone] = statusInfo(r, t);
                return (
                  <button key={r.id} className={`g-thread-row ${shown === r.id ? 'on' : ''} ${r.unread ? 'unread' : ''}`} onClick={() => router.push(`/social/learn/requests?r=${r.id}`, { scroll: false })}>
                    {as === 'tutor' ? <span className="g-av" style={{ width: 44, height: 44 }}>{r.student_name.charAt(0)}</span> : <TutorAvatar tutor={r.tutor} size={44} />}
                    <span className="g-grow" style={{ minWidth: 0 }}>
                      <span className="g-row" style={{ gap: 8 }}>
                        <b className="g-ellipsis">{as === 'tutor' ? r.student_name : r.tutor.person?.display_name}</b>
                        <span className={`g-status ${tone}`}>{label}</span>
                      </span>
                      <span className="g-thread-last g-ellipsis">
                        {r.topic} · {r.mode}
                        {r.scheduled_at ? ` · ${whenLabel(r.scheduled_at, locale)}` : ''}
                      </span>
                    </span>
                    {r.unread > 0 && <span className="g-unread-dot" />}
                  </button>
                );
              })
            )}
          </div>
        </aside>
        <section className="g-inbox-main">
          {shown ? (
            <Detail key={shown} id={shown} onChanged={() => void reload()} onBack={() => router.push('/social/learn/requests')} />
          ) : (
            <Empty icon={<GraduationCap size={26} />} title={t('Choose a request', 'Bir talep seç')} body={t('Status, times and your chat with the teacher are here.', 'Durum, saat ve hocayla yazışman burada.')} />
          )}
        </section>
      </div>
    </div>
  );
}

export default function LessonRequestsPage() {
  return (
    <Suspense fallback={null}>
      <RequestsInner />
    </Suspense>
  );
}

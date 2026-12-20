'use client';

import { useState } from 'react';
import { EyeOff, Flag, MessageCircleQuestion, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { ago } from '@/lib/social2/format';
import { useT } from '@/lib/social2/hooks';
import type { Question } from '@/lib/social2/types';
import { useSocial } from './SocialContext';

const CONTACT_RE = /(\+?90[\s-]?)?0?\s?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}|\bTR\s?\d{2}(?:\s?\d{4}){5}\s?\d{2}\b|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|\b(iban|havale|eft|whatsapp)\b/i;
const MAX = 300;

/** Public Q&A under the product description. */
export function Questions({
  productId,
  initial,
  isSeller,
  allowOffers,
  sellerTakesMessages,
  sold = false,
}: {
  productId: string;
  initial: Question[];
  isSeller: boolean;
  allowOffers: boolean;
  sellerTakesMessages: boolean;
  sellerHidden: boolean;
  sold?: boolean;
}) {
  const { t, locale } = useT();
  const { requireAuth, refresh } = useSocial();
  const [list, setList] = useState(initial);
  const [all, setAll] = useState(false);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [reported, setReported] = useState<Record<string, boolean>>({});
  const shown = all ? list : list.slice(0, 3);

  const ask = async () => {
    if (!requireAuth()) return;
    if (CONTACT_RE.test(text)) {
      setErr(t('Phone numbers, IBANs, emails and off-site payments can’t be written here.', 'Numara, IBAN, e-posta ve site dışı ödeme yazılamaz.'));
      return;
    }
    setBusy(true);
    try {
      setList(await sapi.ask(productId, text));
      setText('');
      setErr('');
      toast.success(t('Question sent. We’ll notify you when the seller answers.', 'Sorun gönderildi. Satıcı cevaplayınca bildirim gelir.'));
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const answer = async (q: Question) => {
    const body = answers[q.id]?.trim();
    if (!body) return;
    if (CONTACT_RE.test(body)) return toast.error(t('Contact details and off-site payments can’t be written here.', 'İletişim bilgisi ve site dışı ödeme yazılamaz.'));
    try {
      setList(await sapi.answer(q.id, body));
      setAnswers((a) => ({ ...a, [q.id]: '' }));
      setEditing(null);
      void refresh();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const toggleHidden = async (q: Question) => {
    try {
      setList(await sapi.hideQuestion(q.id, !q.hidden));
      toast.success(q.hidden ? t('Question shown again', 'Soru yeniden görünür') : t('Question hidden from buyers', 'Soru alıcılardan gizlendi'));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const report = async (q: Question) => {
    if (!requireAuth()) return;
    try {
      await sapi.reportQuestion(q.id);
      setReported((r) => ({ ...r, [q.id]: true }));
      toast.success(t('Thanks — our team will take a look.', 'Teşekkürler; ekibimiz inceleyecek.'));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const answerForm = (q: Question) => (
    <form
      className="g-qa-answer"
      onSubmit={(e) => {
        e.preventDefault();
        void answer(q);
      }}
    >
      <input
        className="g-input g-input-sm"
        maxLength={MAX}
        placeholder={t('Write your answer…', 'Cevabını yaz…')}
        value={answers[q.id] ?? ''}
        onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
        autoFocus={editing === q.id}
      />
      <button className="g-btn g-btn-ink g-btn-sm">{editing === q.id ? t('Save', 'Kaydet') : t('Answer', 'Cevapla')}</button>
      {editing === q.id && (
        <button type="button" className="g-btn g-btn-soft g-btn-sm" onClick={() => setEditing(null)}>
          {t('Cancel', 'Vazgeç')}
        </button>
      )}
    </form>
  );

  return (
    <section className="g-qa" id="questions">
      <h2 className="g-section-title">
        {t('Questions', 'Sorular')} {list.length ? <span className="g-muted" style={{ fontWeight: 500 }}>({list.length})</span> : null}
      </h2>
      {!sellerTakesMessages && !isSeller && (
        <p className="g-note blue" style={{ marginTop: 10 }}>
          {t('This seller doesn’t take messages; they answer questions here.', 'Bu satıcı mesaj almıyor; sorularını burada yanıtlıyor.')}
        </p>
      )}
      {list.length === 0 && <p className="g-muted g-small" style={{ marginTop: 8 }}>{t('No questions yet.', 'Henüz soru yok.')}</p>}
      <div className="g-qa-list">
        {shown.map((q) => (
          <div key={q.id} className={`g-qa-item ${q.pending ? 'pending' : ''} ${q.hidden ? 'is-hidden' : ''}`}>
            <p className="g-qa-q">
              <MessageCircleQuestion size={16} />
              <span className="g-grow">
                {q.body}
                <span className="g-qa-meta">
                  {q.asker.me ? t('You', 'Sen') : q.asker.name} · {ago(q.created_at, locale)}
                  {q.pending && q.asker.me ? ` · ${t('Waiting for an answer', 'Cevap bekleniyor')}` : ''}
                  {q.hidden ? ` · ${t('Hidden from buyers', 'Alıcılardan gizli')}` : ''}
                </span>
              </span>
              {isSeller ? (
                <button className="g-qa-tool" onClick={() => void toggleHidden(q)} title={q.hidden ? t('Show', 'Göster') : t('Hide', 'Gizle')}>
                  <EyeOff size={14} /> {q.hidden ? t('Show', 'Göster') : t('Hide', 'Gizle')}
                </button>
              ) : q.can_report ? (
                <button className="g-qa-tool" disabled={reported[q.id]} onClick={() => void report(q)} title={t('Report', 'Bildir')}>
                  <Flag size={14} /> {reported[q.id] ? t('Reported', 'Bildirildi') : t('Report', 'Bildir')}
                </button>
              ) : null}
            </p>
            {q.answer && editing !== q.id ? (
              <p className="g-qa-a">
                {q.answer}
                <span className="g-qa-meta">
                  {q.answerer.me ? t('You', 'Sen') : q.answerer.name || t('Seller', 'Satıcı')} · {ago(q.answered_at, locale)}
                  {q.answer_edited ? ` · ${t('edited', 'düzenlendi')}` : ''}
                  {isSeller && (
                    <button
                      className="g-qa-tool inline"
                      onClick={() => {
                        setEditing(q.id);
                        setAnswers((a) => ({ ...a, [q.id]: q.answer ?? '' }));
                      }}
                    >
                      <Pencil size={12} /> {t('Edit', 'Düzenle')}
                    </button>
                  )}
                </span>
              </p>
            ) : isSeller ? (
              answerForm(q)
            ) : null}
          </div>
        ))}
      </div>
      {list.length > 3 && !all && (
        <button className="g-text-btn" onClick={() => setAll(true)}>
          {t(`All questions (${list.length})`, `Tüm sorular (${list.length})`)}
        </button>
      )}
      {!isSeller && !sold && (
        <form
          className="g-qa-ask"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim().length >= 3) void ask();
          }}
        >
          <textarea
            className="g-textarea"
            rows={2}
            maxLength={MAX}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setErr('');
            }}
            placeholder={t('Ask the seller about this item', 'Bu ürünle ilgili satıcıya sor')}
            aria-label={t('Your question', 'Sorun')}
          />
          {err && <p className="g-error">{err}</p>}
          <div className="g-between">
            <span className="g-help">
              {t('Questions and answers are public.', 'Soru ve cevap herkese görünür.')}{' '}
              {allowOffers ? t('To negotiate, use “Make an offer”.', 'Pazarlık için “Teklif ver”i kullan.') : ''} {text.length}/{MAX}
            </span>
            <button className="g-btn g-btn-ink g-btn-sm" disabled={busy || text.trim().length < 3}>
              {t('Ask', 'Sor')}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

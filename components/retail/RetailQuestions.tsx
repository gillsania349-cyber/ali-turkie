'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { tokenStorage } from '@/lib/auth';
import { useUi } from '@/components/i18n/UiText';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

type Question = {
  id: string;
  question: string;
  answer: string | null;
  answeredBy: string | null;
  answeredAt: string | null;
  asker: string;
  createdAt: string;
};

function ago(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days < 1) return 'today';
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  if (days < 30) return `${Math.floor(days / 7)} week${days < 14 ? '' : 's'} ago`;
  if (days < 365) return `${Math.floor(days / 30)} month${days < 60 ? '' : 's'} ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Questions tab on a retail product: shoppers ask, the store answers (retail HTML mock). */
export default function RetailQuestions({ productId, onCount }: { productId: string; onCount?: (n: number) => void }) {
  const ui = useUi();
  const pathname = usePathname();
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    setSignedIn(Boolean(tokenStorage.getAccessToken()));
    let cancelled = false;
    fetch(`${API}/retail/questions/product/${productId}`)
      .then((r) => (r.ok ? r.json() : { questions: [] }))
      .then((d) => {
        if (cancelled) return;
        const list: Question[] = Array.isArray(d?.questions) ? d.questions : [];
        setQuestions(list);
        onCount?.(list.length);
      })
      .catch(() => !cancelled && setQuestions([]));
    return () => {
      cancelled = true;
    };
    // onCount is a state setter from the parent; it does not change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const ask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 5) {
      setError(ui('Write your question in a few words.', 'Sorunuzu birkaç kelimeyle yazın.'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${API}/retail/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenStorage.getAccessToken() || ''}` },
        body: JSON.stringify({ productId, question: text }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setSignedIn(false);
        throw new Error(ui('Please sign in again to ask.', 'Soru sormak için tekrar giriş yapın.'));
      }
      if (!res.ok) throw new Error(body.message || ui('Your question could not be sent.', 'Sorunuz gönderilemedi.'));
      const next = [body as Question, ...(questions || [])];
      setQuestions(next);
      onCount?.(next.length);
      setText('');
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : ui('Your question could not be sent.', 'Sorunuz gönderilemedi.'));
    } finally {
      setBusy(false);
    }
  };

  const loginHref = `/auth/login?redirect=${encodeURIComponent(pathname || '/retail')}`;

  return (
    <section aria-label={ui('Questions', 'Sorular')}>
      {signedIn ? (
        <form className="qa-form" onSubmit={ask}>
          <label htmlFor={`ask-${productId}`} className="qa-label">
            {ui('Have a question about fit, material or delivery?', 'Kalıp, malzeme veya teslimat hakkında sorunuz mu var?')}
          </label>
          <textarea
            id={`ask-${productId}`}
            className="qa-input"
            rows={3}
            maxLength={500}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setSent(false);
            }}
            placeholder={ui('Ask the seller…', 'Satıcıya sorun…')}
          />
          {error ? <p className="qa-error" role="alert">{error}</p> : null}
          {sent ? <p className="qa-note" role="status">{ui('Sent. The store will answer here.', 'Gönderildi. Mağaza burada yanıtlayacak.')}</p> : null}
          <button type="submit" className="pdp-btn-dark" disabled={busy}>
            {busy ? ui('Sending…', 'Gönderiliyor…') : ui('Ask the seller', 'Satıcıya sor')}
          </button>
          <span className="qa-note">{ui('Your first name and initial are shown with your question.', 'Sorunuzla birlikte adınız ve soyadınızın baş harfi görünür.')}</span>
        </form>
      ) : (
        <div className="qa-form">
          <p className="qa-label">{ui('Have a question about fit, material or delivery?', 'Kalıp, malzeme veya teslimat hakkında sorunuz mu var?')}</p>
          <Link href={loginHref} className="pdp-btn-dark">
            {ui('Sign in to ask the seller', 'Satıcıya sormak için giriş yapın')}
          </Link>
        </div>
      )}

      {questions === null ? (
        <p className="qa-note">{ui('Loading questions…', 'Sorular yükleniyor…')}</p>
      ) : questions.length === 0 ? (
        <p className="qa-note">{ui('No questions yet. Ask the first one.', 'Henüz soru yok. İlk soruyu siz sorun.')}</p>
      ) : (
        questions.map((q) => (
          <div className="qa-item" key={q.id}>
            <p className="qa-q">
              <b>Q</b> {q.question}
            </p>
            {q.answer ? (
              <div className="qa-a">
                <p className="qa-a-by">
                  <b>{q.answeredBy || ui('The store', 'Mağaza')}</b> · {ago(q.answeredAt || q.createdAt)}
                </p>
                <p>{q.answer}</p>
              </div>
            ) : (
              <p className="qa-a pending">{ui('Waiting for the store to answer.', 'Mağazanın yanıtı bekleniyor.')}</p>
            )}
          </div>
        ))
      )}
    </section>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import SellerShell from '@/components/dashboard/SellerShell';
import { EmptyState, PageHeader } from '@/components/dashboard/DashUi';
import { tokenStorage } from '@/lib/auth';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

type Question = {
  id: string;
  question: string;
  answer: string | null;
  answered_at: string | null;
  created_at: string;
  product_name: string;
  product_slug: string;
};

/** Shoppers' questions on this store's retail products. Answers appear on the product's Questions tab. */
export default function RetailQuestionsPage() {
  const [rows, setRows] = useState<Question[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    try {
      const res = await fetch(`${API}/retail/questions/brand/my-questions`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Could not load questions.');
      const data = await res.json();
      setRows(Array.isArray(data?.questions) ? data.questions : []);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load questions.');
      setRows([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const waiting = (rows || []).filter((q) => !q.answer).length;

  return (
    <SellerShell section="retail">
      <PageHeader
        title="Product questions"
        description={waiting ? `${waiting} waiting for your answer. Answers show on the product page.` : 'Answers show on the product page, under Questions.'}
      />
      {error ? <p className="mb-4 text-sm text-rose-600">{error}</p> : null}
      {rows === null ? (
        <p className="text-sm text-[#64748B]">Loading…</p>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white">
          <EmptyState title="No questions yet" text="When shoppers ask about one of your products, it appears here." />
        </div>
      ) : (
        <ul className="space-y-3">
          {rows.map((q) => (
            <QuestionRow key={q.id} q={q} onSaved={load} />
          ))}
        </ul>
      )}
    </SellerShell>
  );
}

function QuestionRow({ q, onSaved }: { q: Question; onSaved: () => void }) {
  const [text, setText] = useState(q.answer || '');
  const [editing, setEditing] = useState(!q.answer);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${API}/retail/questions/${q.id}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenStorage.getAccessToken() || ''}` },
        body: JSON.stringify({ answer: text }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message || 'Your answer could not be saved.');
      setEditing(false);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your answer could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
        <Link href={`/retail/products/${q.product_slug}`} className="font-semibold text-[#0F172A] hover:underline">
          {q.product_name}
        </Link>
        <span>· {new Date(q.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        {!q.answer ? <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">Waiting for answer</span> : null}
      </div>
      <p className="mb-3 text-sm text-[#0F172A]">
        <b className="text-[#7A2E4A]">Q</b> {q.question}
      </p>
      {editing ? (
        <form onSubmit={save} className="space-y-2">
          <label htmlFor={`a-${q.id}`} className="sr-only">
            Your answer
          </label>
          <textarea
            id={`a-${q.id}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Your answer"
            className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-3 text-sm outline-none focus:border-[#0F172A]"
          />
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <div className="flex gap-2">
            <button type="submit" disabled={busy || text.trim().length < 2} className="h-10 rounded-full bg-[#0F172A] px-4 text-sm font-semibold text-white disabled:opacity-50">
              {busy ? 'Saving…' : 'Post answer'}
            </button>
            {q.answer ? (
              <button type="button" onClick={() => setEditing(false)} className="h-10 rounded-full px-4 text-sm font-semibold text-[#475569]">
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl bg-[#F8FAFC] p-3">
          <p className="text-sm text-[#334155]">{q.answer}</p>
          <button type="button" onClick={() => setEditing(true)} className="text-sm font-semibold text-[#7A2E4A] hover:underline">
            Edit
          </button>
        </div>
      )}
    </li>
  );
}

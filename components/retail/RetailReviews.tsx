'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { tokenStorage } from '@/lib/auth';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

type Review = { id: string; rating: number; title: string | null; comment: string | null; author_name: string | null; created_at: string };
type Eligibility = { canReview: boolean; hasReviewed: boolean; reason: 'login' | 'not_purchased' | 'reviewed' | null };

function Stars({ value, size = 'h-4 w-4' }: { value: number; size?: string }) {
  return (
    <span className="inline-flex" aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} className={`${size} ${i <= Math.round(value) ? 'text-[#0F172A]' : 'text-[#E2E8F0]'}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M10 1.8l2.5 5.1 5.6.8-4 3.9.9 5.6L10 14.6l-5 2.6.9-5.6-4-3.9 5.6-.8z" />
        </svg>
      ))}
    </span>
  );
}

/** Reviews on a retail product. Anyone can read them; only buyers of the product can write one. */
export default function RetailReviews({ productId, productName, onCount }: { productId: string; productName: string; onCount?: (n: number) => void }) {
  const [data, setData] = useState<{ reviews: Review[]; rating: number; review_count: number } | null>(null);
  const [eligibility, setEligibility] = useState<Eligibility | null>(null);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [fit, setFit] = useState<'' | 'small' | 'true' | 'large'>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const token = tokenStorage.getAccessToken();
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
    Promise.all([
      fetch(`${API}/retail/reviews/product/${productId}?limit=20`).then((r) => (r.ok ? r.json() : null)),
      fetch(`${API}/retail/reviews/check/${productId}`, { headers }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([list, check]) => {
        if (cancelled) return;
        setData(list || { reviews: [], rating: 0, review_count: 0 });
        onCount?.(Number(list?.review_count) || 0);
        setEligibility(check);
      })
      .catch(() => !cancelled && setData({ reviews: [], rating: 0, review_count: 0 }));
    return () => {
      cancelled = true;
    };
  }, [productId, refresh]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) {
      setError('Choose a star rating.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${API}/retail/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenStorage.getAccessToken() || ''}` },
        body: JSON.stringify({ productId, rating, title, comment, fit: fit || undefined }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message || 'Your review could not be saved.');
      setOpen(false);
      setRefresh((n) => n + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your review could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  const count = data?.review_count || 0;
  const reviews = data?.reviews || [];
  const stars = (n: number) => '★★★★★'.slice(0, Math.round(n)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(n));
  // Bars from the loaded reviews (up to 20), scaled to the full count.
  const bars = [5, 4, 3, 2, 1].map((n) => {
    const hits = reviews.filter((r) => Math.round(r.rating) === n).length;
    const share = reviews.length ? hits / reviews.length : 0;
    return { n, share, shown: Math.round(share * count) };
  });
  const initials = (name: string) =>
    name
      .split(/[\s.@_-]+/)
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?';
  const displayName = (name: string | null) => {
    const base = (name || 'Verified buyer').split('@')[0].trim();
    const parts = base.split(/\s+/);
    return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : base;
  };
  const ago = (iso: string) => {
    const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
    if (days < 1) return 'Today';
    if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
    if (days < 30) return `${Math.floor(days / 7)} week${days < 14 ? '' : 's'} ago`;
    if (days < 365) return `${Math.floor(days / 30)} month${days < 60 ? '' : 's'} ago`;
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <section id="reviews" className="scroll-mt-24" aria-label="Reviews">
      <div className="pdp-rev-head">
        {count ? (
          <div className="pdp-rev-summary">
            <div className="pdp-rev-big">
              <b>{data!.rating.toFixed(1)}</b>
              <div className="stars" aria-hidden="true">{stars(data!.rating)}</div>
              <span>
                {count} review{count === 1 ? '' : 's'}
              </span>
            </div>
            <div className="pdp-rev-bars">
              {bars.map((b) => (
                <div className="pdp-rev-bar-row" key={b.n}>
                  <span>{b.n}★</span>
                  <div className="pdp-rev-bar-track">
                    <div className="pdp-rev-bar-fill" style={{ width: `${Math.round(b.share * 100)}%` }} />
                  </div>
                  <span style={{ minWidth: 22, textAlign: 'right' }}>{b.shown}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-[#64748B]">No reviews yet. Buyers of this item can leave the first one.</p>
        )}
        <div>
          {eligibility?.canReview && !open ? (
            <button type="button" onClick={() => setOpen(true)} className="pdp-btn-dark">
              Write a review
            </button>
          ) : eligibility?.reason === 'login' ? (
            <Link href="/auth/login?redirect=%2Fretail" className="pdp-link">
              Sign in to review
            </Link>
          ) : eligibility?.reason === 'not_purchased' ? (
            <p className="text-xs text-[#64748B]">Only buyers of this item can review it.</p>
          ) : eligibility?.reason === 'reviewed' ? (
            <p className="text-xs text-[#64748B]">Thanks — you reviewed this item.</p>
          ) : null}
        </div>
      </div>

      {open ? (
        <form onSubmit={submit} className="mb-6 max-w-xl space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <p className="text-sm font-semibold text-[#0F172A]">How was {productName}?</p>
          <div className="flex gap-1" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((i) => (
              <button key={i} type="button" role="radio" aria-checked={rating === i} aria-label={`${i} star${i === 1 ? '' : 's'}`} onClick={() => setRating(i)} className="p-0.5">
                <svg className={`h-7 w-7 ${i <= rating ? 'text-[#c99a44]' : 'text-[#E2E8F0] hover:text-[#94A3B8]'}`} viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 1.8l2.5 5.1 5.6.8-4 3.9.9 5.6L10 14.6l-5 2.6.9-5.6-4-3.9 5.6-.8z" />
                </svg>
              </button>
            ))}
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-[#0F172A]">How does it fit? (optional)</legend>
            <div className="flex flex-wrap gap-2">
              {([
                ['small', 'Runs small'],
                ['true', 'True to size'],
                ['large', 'Runs large'],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={fit === value}
                  onClick={() => setFit(fit === value ? '' : value)}
                  className={`h-9 rounded-full border px-3.5 text-sm font-semibold ${fit === value ? 'border-[#0F172A] bg-[#0F172A] text-white' : 'border-[#E2E8F0] text-[#334155] hover:border-[#0F172A]'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            placeholder="Headline (optional)"
            className="h-11 w-full rounded-xl border border-[#E2E8F0] px-3.5 text-sm outline-none focus:border-[#0F172A]"
          />
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={2000}
            rows={4}
            placeholder="Fit, quality, how it compares to the photos…"
            className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-3 text-sm outline-none focus:border-[#0F172A]"
          />
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="pdp-btn-dark disabled:opacity-50">
              {busy ? 'Posting…' : 'Post review'}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="h-10 rounded-full px-4 text-sm font-semibold text-[#475569]">
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {reviews.length ? (
        <div>
          {reviews.map((r) => (
            <div className="pdp-review" key={r.id}>
              <div className="pdp-review-top">
                <span className="pdp-review-ava" aria-hidden="true">
                  {initials(r.author_name || 'Verified buyer')}
                </span>
                <b>{displayName(r.author_name)}</b>
                <span className="pdp-verified">✓ Verified buyer</span>
                <span className="date">{ago(r.created_at)}</span>
              </div>
              <div className="stars" aria-label={`${r.rating} out of 5`}>
                {stars(r.rating)}
              </div>
              {r.title ? <p style={{ fontWeight: 700, color: 'var(--ink)' }}>{r.title}</p> : null}
              {r.comment ? <p>{r.comment}</p> : null}
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

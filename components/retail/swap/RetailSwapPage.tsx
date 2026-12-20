/* eslint-disable @next/next/no-img-element */
'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { tokenStorage } from '@/lib/auth';
import { useAuth } from '@/contexts/AuthContext';
import { formatTry } from '@/lib/retail/occasions';
import { useWantsText } from '@/components/social2/SwapOfferModal';
import type { Listing } from '@/lib/social2/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

type SwapItem = Listing & { accepts_mine?: string[] };
type Browse = { my_parts: Listing[]; matches: SwapItem[]; others: SwapItem[]; total: number };

/* Retail Takas runs on the members' swap (same listings, offers, shipping and disputes as Social › Takas). */
const CATS: Array<{ key: string; label: string }> = [
  { key: '', label: 'All' },
  { key: 'Ayakkabı', label: 'Footwear' },
  { key: 'Giyim', label: 'Clothing' },
  { key: 'Çanta', label: 'Bags' },
  { key: 'Aksesuar', label: 'Accessories' },
  { key: 'Kozmetik', label: 'Beauty' },
];

function SwapCard({ l }: { l: SwapItem }) {
  const wants = useWantsText();
  const img = l.images?.[0];
  return (
    <Link href={`/social/product/${l.id}`} className="sw-card">
      <span className="sw-card-img">{img ? <img src={img} alt="" loading="lazy" /> : null}</span>
      <span className="sw-card-body">
        <b className="sw-card-title">{l.title}</b>
        <span className="sw-card-meta">{[l.size && `Size ${l.size}`, l.condition].filter(Boolean).join(' · ')}</span>
        <span className="sw-card-val">Worth {formatTry(Number(l.swap_value || l.price) || 0)}</span>
        <span className="sw-card-wants">⇄ Wants: {wants(l.swap_wants)}</span>
        {l.accepts_mine?.length ? <span className="sw-card-fit">Accepts your item</span> : null}
      </span>
    </Link>
  );
}

export default function RetailSwapPage() {
  const router = useRouter();
  const params = useSearchParams();
  const { isAuthenticated } = useAuth();
  const [data, setData] = useState<Browse | null>(null);
  const [cat, setCat] = useState(params.get('category') || '');
  const [q, setQ] = useState(params.get('q') || '');
  const [search, setSearch] = useState(params.get('q') || '');

  useEffect(() => {
    let alive = true;
    const qs = new URLSearchParams();
    if (cat) qs.set('category', cat);
    if (search) qs.set('q', search);
    const token = tokenStorage.getAccessToken();
    fetch(`${API_URL}/social/swap?${qs}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => alive && setData(d ?? { my_parts: [], matches: [], others: [], total: 0 }))
      .catch(() => alive && setData({ my_parts: [], matches: [], others: [], total: 0 }));
    return () => {
      alive = false;
    };
  }, [cat, search, isAuthenticated]);

  const listed = useMemo(() => {
    if (!data) return [];
    const seen = new Set<string>();
    return [...data.matches, ...data.others].filter((l) => !l.is_mine && !seen.has(l.id) && seen.add(l.id));
  }, [data]);
  const fits = listed.filter((l) => l.accepts_mine?.length);
  const rest = listed.filter((l) => !l.accepts_mine?.length);

  const startListing = () => {
    if (!isAuthenticated) {
      router.push('/auth/login?redirect=/social/account?s=items');
      return;
    }
    router.push('/social/account?s=items');
  };

  return (
    <main id="main" className="gp-page gp-swap-page">
      <div className="gp-pg-hdr">
        <div className="crumbs">
          <Link href="/retail">Home</Link> / Swap
        </div>
        <h1>Swap</h1>
        <p>Swap things you no longer use for something you want — with other members, checked by Gedikpascha.</p>
      </div>

      <section className="gp-sec sw-actions">
        <button type="button" className="gp-btn-dark" onClick={startListing}>
          + Put an item up for swap
        </button>
        <Link className="sw-btn-light" href={isAuthenticated ? '/social/exchange?tab=offers' : '/auth/login?redirect=/social/exchange?tab=offers'}>
          My offers &amp; swaps
        </Link>
        <Link className="sw-btn-light" href="/social/exchange">
          How swapping works
        </Link>
      </section>

      <section className="gp-sec">
        <form
          className="sw-search"
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(q.trim());
          }}
        >
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search swap listings" aria-label="Search swap listings" />
          <button type="submit">Search</button>
        </form>
        <div className="sw-chips" role="group" aria-label="Category">
          {CATS.map((c) => (
            <button key={c.key || 'all'} type="button" className={cat === c.key ? 'on' : ''} aria-pressed={cat === c.key} onClick={() => setCat(c.key)}>
              {c.label}
            </button>
          ))}
        </div>
      </section>

      {data === null ? (
        <section className="gp-sec">
          <p>Loading swap listings…</p>
        </section>
      ) : (
        <>
          {fits.length > 0 && (
            <section className="gp-sec">
              <h2 className="sw-h2">They accept what you have</h2>
              <div className="sw-grid">
                {fits.map((l) => (
                  <SwapCard key={l.id} l={l} />
                ))}
              </div>
            </section>
          )}
          <section className="gp-sec">
            {fits.length > 0 && <h2 className="sw-h2">More swap listings</h2>}
            {rest.length ? (
              <div className="sw-grid">
                {rest.map((l) => (
                  <SwapCard key={l.id} l={l} />
                ))}
              </div>
            ) : fits.length === 0 ? (
              <div className="sw-empty">
                <h2>No swap listings here yet</h2>
                <p>Be the first: put an item you don’t use up for swap.</p>
                <button type="button" className="gp-btn-dark" onClick={startListing}>
                  Put an item up for swap
                </button>
              </div>
            ) : null}
          </section>
        </>
      )}
    </main>
  );
}

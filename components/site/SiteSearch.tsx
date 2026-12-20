'use client';

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { useUi } from '@/components/i18n/UiText';
import type { World } from './site-chrome';
import { WorldGlyph } from './WorldGlyph';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

type Suggestion =
  | { type: 'product' | 'retail-product'; id: string; name: string; slug: string; brand?: string; image?: string | null }
  | { type: 'category' | 'brand' | 'retail-brand'; id: string; name: string; slug: string; image?: string | null };

function searchHref(world: World, q: string) {
  const enc = encodeURIComponent(q);
  if (world === 's') return q ? `/social/explore?q=${enc}` : '/social/explore';
  if (world === 'p') return q ? `/retail/products?search=${enc}` : '/retail/products';
  return q ? `/wholesale/products?search=${enc}` : '/wholesale/products';
}

function suggestionHref(s: Suggestion) {
  switch (s.type) {
    case 'product':
      return `/wholesale/products/${s.slug}`;
    case 'retail-product':
      return `/retail/products/${s.slug}`;
    case 'category':
      return `/wholesale/products?category=${s.slug}`;
    case 'brand':
      return `/wholesale/brands/${s.slug}`;
    case 'retail-brand':
      return `/retail/brands/${s.slug}`;
  }
}

/**
 * One search box for the three marketplaces. The chip shows where the search goes
 * (the current world by default) and can be switched or cleared to pick another.
 * Wholesale and retail keep the live suggestions the old search bar had.
 */
export default function SiteSearch({ world, home = false }: { world: World; home?: boolean }) {
  const ui = useUi();
  const router = useRouter();
  const [scope, setScope] = useState<World>(world);
  // On the bridge page the box searches without a world chip until one is picked.
  const [chip, setChip] = useState(!home);
  useEffect(() => setChip(!home), [home]);
  const [picking, setPicking] = useState(false);
  const [q, setQ] = useState('');
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLFormElement>(null);

  useEffect(() => setScope(world), [world]);

  const NAME: Record<World, string> = { t: ui('In wholesale', 'Toptanda'), p: ui('In retail', 'Perakendede'), s: ui('In social', 'Sosyalde') };

  useEffect(() => {
    const term = q.trim();
    if (scope === 's' || term.length < 2) {
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(`${API}/wholesale-products/search-suggestions?q=${encodeURIComponent(term)}&limit=8`, {
          signal: ctrl.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        const all: Suggestion[] = (data.suggestions || []).filter((s: Suggestion) => s && s.type);
        // Show the chosen world's results first; the other world stays reachable.
        const mine = (s: Suggestion) =>
          scope === 'p' ? s.type === 'retail-product' || s.type === 'retail-brand' : s.type !== 'retail-product' && s.type !== 'retail-brand';
        setItems([...all.filter(mine), ...all.filter((s) => !mine(s))].slice(0, 8));
        setActive(-1);
      } catch {
        /* aborted or offline */
      }
    }, 220);
    return () => {
      window.clearTimeout(t);
      ctrl.abort();
    };
  }, [q, scope]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
        setPicking(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    setQ('');
    router.push(href);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (open && active >= 0 && items[active]) return go(suggestionHref(items[active]));
    go(searchHref(scope, q.trim()));
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!items.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (i <= 0 ? items.length - 1 : i - 1));
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const typeLabel = (s: Suggestion) =>
    s.type === 'product'
      ? ui('Wholesale', 'Toptan')
      : s.type === 'retail-product'
        ? ui('Retail', 'Perakende')
        : s.type === 'category'
          ? ui('Category', 'Kategori')
          : ui('Store', 'Mağaza');

  return (
    <form ref={boxRef} className="gps-search" role="search" onSubmit={submit} autoComplete="off">
      <Search className="gps-search-ic" size={18} aria-hidden="true" />
      <span className="gps-scope" hidden={!chip}>
        <button
          type="button"
          className="gps-scope-chip"
          data-w={scope}
          aria-haspopup="listbox"
          aria-expanded={picking}
          onClick={() => setPicking((v) => !v)}
        >
          <WorldGlyph world={scope} size={13} />
          {NAME[scope]}
          <X size={12} strokeWidth={2.6} aria-hidden="true" />
        </button>
        {picking ? (
          <span className="gps-scope-list" role="listbox" aria-label={ui('Where to search', 'Nerede aransın')}>
            {(['t', 'p', 's'] as World[]).map((w) => (
              <button
                key={w}
                type="button"
                role="option"
                aria-selected={w === scope}
                data-w={w}
                className={w === scope ? 'on' : undefined}
                onClick={() => {
                  setScope(w);
                  setPicking(false);
                }}
              >
                <WorldGlyph world={w} size={14} />
                {NAME[w]}
              </button>
            ))}
          </span>
        ) : null}
      </span>
      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKey}
        type="text"
        placeholder={ui('Search products, suppliers or stores', 'Ürün, toptancı ya da mağaza ara')}
        aria-label={ui('Search', 'Ara')}
      />
      <button type="submit" className="gps-search-go">
        <Search size={16} strokeWidth={2.4} aria-hidden="true" />
        {ui('Search', 'Ara')}
      </button>

      {open && items.length > 0 ? (
        <ul className="gps-suggest" role="listbox">
          {items.map((s, i) => (
            <li key={`${s.type}-${s.id}`}>
              <button
                type="button"
                role="option"
                aria-selected={i === active}
                className={i === active ? 'on' : undefined}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(suggestionHref(s))}
              >
                {s.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.image} alt="" />
                ) : (
                  <span className="gps-suggest-ph" aria-hidden="true">
                    <Search size={14} />
                  </span>
                )}
                <span className="gps-suggest-tx">
                  <b>{s.name}</b>
                  {'brand' in s && s.brand ? <small>{s.brand}</small> : null}
                </span>
                <em>{typeLabel(s)}</em>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}

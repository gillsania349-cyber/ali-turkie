'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useUi } from '@/components/i18n/UiText';
import { WORLD_HOME, type World } from './site-chrome';
import { WorldGlyph } from './WorldGlyph';
import { sizedImageUrl } from '@/lib/image-size';

/* ---------- image box ---------- */

export function Ph({ src, alt = '', className = '', eager = false, width = 800 }: { src?: string | null; alt?: string; className?: string; eager?: boolean; width?: number }) {
  const url = sizedImageUrl(src, width);
  return (
    <span className={`gpw-ph ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" /> : null}
    </span>
  );
}

/* ---------- world head: breadcrumb, title, three facts ---------- */

export function WorldHero({
  world,
  title,
  sub,
  stats,
  children,
}: {
  world: World;
  title: string;
  sub: string;
  stats: Array<[string, string]>;
  children?: ReactNode;
}) {
  return (
    <section className="gpw-hero">
      <div className="gps-wrap">
        <nav className="gpw-crumb" aria-label="Breadcrumb">
          <Link href="/">Gedikpascha</Link>
          <ChevronRight size={13} aria-hidden="true" />
          <b>{title}</b>
        </nav>
        <div className="gpw-head">
          <span className="gpw-head-ic">
            <WorldGlyph world={world} size={26} />
          </span>
          <div>
            <h1>{title}</h1>
            <p>{sub}</p>
          </div>
          {stats.length ? (
            <div className="gpw-stats">
              {stats.map(([b, s]) => (
                <div key={s}>
                  <b>{b}</b>
                  {s}
                </div>
              ))}
            </div>
          ) : null}
        </div>
        {children}
      </div>
    </section>
  );
}

/* ---------- inner page head (listings, search): crumbs, icon, title ---------- */

export function PageHead({
  world,
  title,
  sub,
  crumbs = [],
  stats = [],
  children,
}: {
  world: World;
  title: ReactNode;
  sub?: ReactNode;
  crumbs?: Array<{ label: string; href?: string }>;
  stats?: Array<[string, string]>;
  children?: ReactNode;
}) {
  return (
    <div className="gpw gpw-pagehead" data-w={world}>
      <section className="gpw-hero">
        <div className="gps-wrap">
          <nav className="gpw-crumb" aria-label="Breadcrumb">
            <Link href="/">Gedikpascha</Link>
            {crumbs.map((c, i) => (
              <span key={`${c.label}-${i}`} style={{ display: 'contents' }}>
                <ChevronRight size={13} aria-hidden="true" />
                {c.href && i < crumbs.length - 1 ? <Link href={c.href}>{c.label}</Link> : <b>{c.label}</b>}
              </span>
            ))}
          </nav>
          <div className="gpw-head">
            <span className="gpw-head-ic">
              <WorldGlyph world={world} size={26} />
            </span>
            <div>
              <h1>{title}</h1>
              {sub ? <p>{sub}</p> : null}
            </div>
            {stats.length ? (
              <div className="gpw-stats">
                {stats.map(([b, s]) => (
                  <div key={s}>
                    <b>{b}</b>
                    {s}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
          {children}
        </div>
      </section>
    </div>
  );
}

/* ---------- campaign slider + two side tiles ---------- */

export type Slide = { img: string; pill: string; title: string; text: string; cta: string; href?: string; onClick?: () => void };
export type Mini = { img: string; title: string; text: string; code?: string; href?: string; onClick?: () => void };

export function Promo({ slides, minis }: { slides: Slide[]; minis: Mini[] }) {
  const ui = useUi();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || slides.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setInterval(() => setI((v) => (v + 1) % slides.length), 6000);
    return () => window.clearInterval(t);
  }, [paused, slides.length]);
  const go = (d: number) => setI((v) => (v + d + slides.length) % slides.length);

  return (
    <div className="gpw-promo">
      <div
        className="gpw-slider"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        aria-roledescription="carousel"
      >
        {slides.map((s, k) => {
          const body = (
            <>
              <Ph src={s.img} eager={k === 0} />
              <span className="gpw-sl-tx">
                <span className="gpw-pill">
                  <i />
                  {s.pill}
                </span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <span className="gps-btn">
                  {s.cta}
                  <ArrowRight size={15} />
                </span>
              </span>
            </>
          );
          return s.href ? (
            <Link key={s.title} href={s.href} className={`gpw-slide${k === i ? ' on' : ''}`} aria-hidden={k !== i} tabIndex={k === i ? 0 : -1}>
              {body}
            </Link>
          ) : (
            <button
              key={s.title}
              type="button"
              className={`gpw-slide${k === i ? ' on' : ''}`}
              style={{ border: 0, padding: 0, textAlign: 'left' }}
              onClick={s.onClick}
              aria-hidden={k !== i}
              tabIndex={k === i ? 0 : -1}
            >
              {body}
            </button>
          );
        })}
        {slides.length > 1 ? (
          <>
            <div className="gpw-sl-dots">
              {slides.map((s, k) => (
                <button key={s.title} type="button" className={k === i ? 'on' : undefined} aria-label={`${k + 1}`} onClick={() => setI(k)} />
              ))}
            </div>
            <div className="gpw-sl-nav">
              <button type="button" onClick={() => go(-1)} aria-label={ui('Previous', 'Önceki')}>
                <ChevronLeft size={18} />
              </button>
              <button type="button" onClick={() => go(1)} aria-label={ui('Next', 'Sonraki')}>
                <ChevronRight size={18} />
              </button>
            </div>
          </>
        ) : null}
      </div>
      <div className="gpw-side">
        {minis.map((m) => {
          const body = (
            <>
              <Ph src={m.img} />
              <span className="gpw-mi-tx">
                <b>{m.title}</b>
                <small>{m.text}</small>
                {m.code ? <span className="gpw-code">{m.code}</span> : null}
              </span>
            </>
          );
          return m.href ? (
            <Link key={m.title} href={m.href} className="gpw-mini">
              {body}
            </Link>
          ) : (
            <button key={m.title} type="button" className="gpw-mini" onClick={m.onClick}>
              {body}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- section heading ---------- */

export function SecHead({ title, sub, more, icon, extra }: { title: ReactNode; sub?: string; more?: { href: string; label: string }; icon?: ReactNode; extra?: ReactNode }) {
  return (
    <div className="gpw-sec-h">
      <div>
        <h2>
          {icon}
          {title}
        </h2>
        {sub ? <p>{sub}</p> : null}
      </div>
      {extra}
      {more ? (
        <Link className="gpw-more" href={more.href}>
          {more.label}
          <ChevronRight size={16} />
        </Link>
      ) : null}
    </div>
  );
}

/* ---------- category circles ---------- */

export function CatCircles({ items, more }: { items: Array<{ label: string; href: string; img: string; live?: boolean }>; more?: { href: string; label: string } }) {
  const ui = useUi();
  return (
    <section className="gpw-sec">
      <div className="gps-wrap">
        <SecHead title={ui('Categories', 'Kategoriler')} more={more} />
        <div className="gpw-cats">
          {items.map((c) => (
            <Link key={c.label} href={c.href} className={`gpw-cat${c.live ? ' live' : ''}`}>
              <Ph src={c.img} />
              <span className="gpw-cat-l">
                {c.live ? <i className="gps-livedot" aria-hidden="true" /> : null}
                {c.label}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- countdown ---------- */

/** Time left until `end` (or the end of today when no end is given). */
export function useCountdown(end?: string | number | Date | null) {
  const [left, setLeft] = useState<[string, string, string] | null>(null);
  useEffect(() => {
    const target = () => {
      if (end) {
        const t = new Date(end).getTime();
        if (t > Date.now()) return t;
      }
      const d = new Date();
      d.setHours(23, 59, 59, 999);
      return d.getTime();
    };
    const tick = () => {
      const ms = Math.max(0, target() - Date.now());
      const h = Math.floor(ms / 36e5);
      const m = Math.floor((ms % 36e5) / 6e4);
      const s = Math.floor((ms % 6e4) / 1e3);
      setLeft([String(h).padStart(2, '0'), String(m).padStart(2, '0'), String(s).padStart(2, '0')]);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [end]);
  return left;
}

export function Countdown({ end, label }: { end?: string | number | Date | null; label: string }) {
  const left = useCountdown(end);
  if (!left) return null;
  return (
    <span className="gpw-cd" aria-label={label}>
      {label}
      <span>{left[0]}</span>
      <i>:</i>
      <span>{left[1]}</span>
      <i>:</i>
      <span>{left[2]}</span>
    </span>
  );
}

/* ---------- stars ---------- */

export function Stars({ value }: { value: number }) {
  return (
    <span className="gpw-stars" aria-hidden="true">
      <span style={{ width: `${Math.max(0, Math.min(5, value)) * 20}%` }} />
    </span>
  );
}

/* ---------- "sell here" band ---------- */

export function SellBand({
  world,
  img,
  title,
  text,
  points,
  cta,
  href,
  onClick,
}: {
  world: World;
  img: string;
  title: string;
  text: string;
  points: string[];
  cta: string;
  href?: string;
  onClick?: () => void;
}) {
  const ui = useUi();
  const cls = `gps-btn gps-btn-${world}`;
  return (
    <section className="gpw-sec">
      <div className="gps-wrap">
        <div className="gpw-sell" data-w={world}>
          <Ph src={img} alt={title} />
          <div className="gpw-sell-b">
            <span className="gpw-pill">
              <i />
              {ui('Sell on Gedikpascha', 'Gedikpascha’da sat')}
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
            <ul>
              {points.map((p) => (
                <li key={p}>
                  <Check size={15} strokeWidth={2.6} />
                  {p}
                </li>
              ))}
            </ul>
            {href ? (
              <Link className={cls} href={href}>
                {cta}
                <ArrowRight size={15} />
              </Link>
            ) : (
              <button type="button" className={cls} onClick={onClick}>
                {cta}
                <ArrowRight size={15} />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export { WORLD_HOME };

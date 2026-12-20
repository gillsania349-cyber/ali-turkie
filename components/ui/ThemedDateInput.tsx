'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '@/contexts/LocaleContext';

/**
 * Date (or date + time) picker in the site's style, replacing the browser's
 * built-in calendar. Values use the same strings as <input type="date"> /
 * "datetime-local": "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm".
 */
interface Props {
  value: string;
  onChange: (value: string) => void;
  withTime?: boolean;
  min?: string;
  max?: string;
  placeholder?: string;
  ariaLabel?: string;
  /** Classes for the visible box (to match the surrounding form). */
  className?: string;
  /** Render without a border, e.g. inside a combined "from → to" box. */
  bare?: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (v: string | undefined) => {
  if (!v) return null;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!m) return null;
  return { y: +m[1], mo: +m[2] - 1, d: +m[3], h: m[4] ? +m[4] : 9, mi: m[5] ? +m[5] : 0 };
};

export default function ThemedDateInput({ value, onChange, withTime, min, max, placeholder, ariaLabel, className = '', bare }: Props) {
  const { locale } = useLocale();
  const tr = locale === 'tr';
  const lang = tr ? 'tr-TR' : 'en-GB';
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const cur = parse(value);
  const today = new Date();
  const [view, setView] = useState(() => ({ y: cur?.y ?? today.getFullYear(), m: cur?.mo ?? today.getMonth() }));
  const [time, setTime] = useState({ h: cur?.h ?? 9, mi: cur?.mi ?? 0 });

  useEffect(() => {
    if (!open) return;
    const p = parse(value);
    if (p) {
      setView({ y: p.y, m: p.mo });
      setTime({ h: p.h, mi: p.mi });
    }
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, value]);

  const minDay = min ? min.slice(0, 10) : null;
  const maxDay = max ? max.slice(0, 10) : null;
  const disabled = (day: string) => (minDay !== null && day < minDay) || (maxDay !== null && day > maxDay);

  const weekdays = useMemo(() => {
    // Monday-first week, short names in the site language.
    const base = new Date(2024, 0, 1); // a Monday
    return Array.from({ length: 7 }, (_, i) =>
      new Date(base.getFullYear(), 0, 1 + i).toLocaleDateString(lang, { weekday: 'short' }).slice(0, 2),
    );
  }, [lang]);

  const cells = useMemo(() => {
    const first = new Date(view.y, view.m, 1);
    const offset = (first.getDay() + 6) % 7; // Monday = 0
    return Array.from({ length: 42 }, (_, i) => new Date(view.y, view.m, 1 - offset + i));
  }, [view]);

  const emit = (day: string, t = time) => onChange(withTime ? `${day}T${pad(t.h)}:${pad(t.mi)}` : day);
  const selectedDay = cur ? `${cur.y}-${pad(cur.mo + 1)}-${pad(cur.d)}` : null;

  const label = cur
    ? new Date(cur.y, cur.mo, cur.d, cur.h, cur.mi).toLocaleString(lang, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
      })
    : placeholder || (withTime ? (tr ? 'Tarih ve saat seçin' : 'Pick date & time') : tr ? 'Tarih seçin' : 'Pick a date');

  const moveMonth = (n: number) => setView((v) => {
    const d = new Date(v.y, v.m + n, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  });

  return (
    <div ref={rootRef} className={`relative ${bare ? 'min-w-0 flex-1' : ''}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex w-full items-center justify-between gap-2 text-left text-sm ${
          bare ? 'h-full bg-transparent px-2.5' : 'h-10 rounded-xl border border-gray-200 bg-white px-3 hover:border-gray-300'
        } ${open && !bare ? 'border-[#18181B] ring-2 ring-[#18181B]/10' : ''} ${className}`}
      >
        <span className={`truncate ${cur ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>{label}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0 text-[#64748B]" aria-hidden="true">
          <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
          <path d="M3.5 9.5h17M8 3v4M16 3v4" strokeLinecap="round" />
        </svg>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={ariaLabel || (tr ? 'Tarih seçici' : 'Date picker')}
          className="absolute left-0 top-[calc(100%+6px)] z-[700] w-[17.5rem] rounded-2xl border border-[#E8E3E6] bg-white p-3 shadow-[0_18px_40px_rgba(33,22,34,0.16)]"
        >
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={() => moveMonth(-1)} className="flex h-8 w-8 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F6F1F3]" aria-label={tr ? 'Önceki ay' : 'Previous month'}>
              ‹
            </button>
            <span className="text-sm font-semibold capitalize text-[#211622]">
              {new Date(view.y, view.m, 1).toLocaleDateString(lang, { month: 'long', year: 'numeric' })}
            </span>
            <button type="button" onClick={() => moveMonth(1)} className="flex h-8 w-8 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F6F1F3]" aria-label={tr ? 'Sonraki ay' : 'Next month'}>
              ›
            </button>
          </div>

          <div className="grid grid-cols-7 gap-0.5 text-center">
            {weekdays.map((w) => (
              <span key={w} className="py-1 text-[11px] font-semibold uppercase text-[#94A3B8]">
                {w}
              </span>
            ))}
            {cells.map((d) => {
              const day = ymd(d);
              const inMonth = d.getMonth() === view.m;
              const isSel = day === selectedDay;
              const isToday = day === ymd(today);
              const off = disabled(day);
              return (
                <button
                  key={day}
                  type="button"
                  disabled={off}
                  onClick={() => {
                    emit(day);
                    if (!withTime) setOpen(false);
                  }}
                  className={`h-9 rounded-lg text-[13px] transition-colors ${
                    isSel
                      ? 'bg-[var(--gp-acc,#7A2E4A)] font-semibold text-white'
                      : off
                        ? 'cursor-not-allowed text-[#D4D4D8]'
                        : inMonth
                          ? 'text-[#211622] hover:bg-[var(--gp-acc-soft,#F3E4EA)]'
                          : 'text-[#B5ADB3] hover:bg-[#F6F1F3]'
                  } ${isToday && !isSel ? 'ring-1 ring-inset ring-[var(--gp-acc,#7A2E4A)]/50 font-semibold' : ''}`}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>

          {withTime ? (
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F1ECEF] pt-3">
              <span className="text-xs font-semibold text-[#64748B]">{tr ? 'Saat' : 'Time'}</span>
              <div className="flex items-center gap-1">
                <select
                  value={time.h}
                  onChange={(e) => {
                    const t = { ...time, h: +e.target.value };
                    setTime(t);
                    if (selectedDay) emit(selectedDay, t);
                  }}
                  className="h-8 rounded-lg border border-gray-200 bg-white px-1.5 text-sm"
                  aria-label={tr ? 'Saat' : 'Hour'}
                >
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>
                      {pad(h)}
                    </option>
                  ))}
                </select>
                <span className="text-sm text-[#64748B]">:</span>
                <select
                  value={time.mi}
                  onChange={(e) => {
                    const t = { ...time, mi: +e.target.value };
                    setTime(t);
                    if (selectedDay) emit(selectedDay, t);
                  }}
                  className="h-8 rounded-lg border border-gray-200 bg-white px-1.5 text-sm"
                  aria-label={tr ? 'Dakika' : 'Minute'}
                >
                  {[0, 15, 30, 45].map((m) => (
                    <option key={m} value={m}>
                      {pad(m)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : null}

          <div className="mt-3 flex items-center justify-between border-t border-[#F1ECEF] pt-2.5">
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
              className="rounded-lg px-2 py-1 text-xs font-semibold text-[#64748B] hover:bg-[#F6F1F3]"
            >
              {tr ? 'Temizle' : 'Clear'}
            </button>
            {withTime ? (
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg bg-[#18181B] px-3 py-1.5 text-xs font-semibold !text-white hover:bg-[var(--gp-acc,#7A2E4A)]">
                {tr ? 'Tamam' : 'Done'}
              </button>
            ) : (
              <button
                type="button"
                disabled={disabled(ymd(today))}
                onClick={() => {
                  emit(ymd(today));
                  setOpen(false);
                }}
                className="rounded-lg px-2 py-1 text-xs font-semibold text-[var(--gp-acc,#7A2E4A)] hover:bg-[var(--gp-acc-soft,#F3E4EA)] disabled:opacity-40"
              >
                {tr ? 'Bugün' : 'Today'}
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

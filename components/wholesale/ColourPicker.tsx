'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

export type Colour = { name: string; value: string };

/** Common product colours (fashion, shoes, home). */
export const ALL_COLOURS: Colour[] = [
  { name: 'Black', value: '#111111' }, { name: 'White', value: '#FFFFFF' }, { name: 'Off White', value: '#F5F1E8' },
  { name: 'Cream', value: '#F3E9D2' }, { name: 'Ivory', value: '#FFFFF0' }, { name: 'Beige', value: '#D6C3A5' },
  { name: 'Sand', value: '#C9B28A' }, { name: 'Stone', value: '#B8AE9C' }, { name: 'Tan', value: '#D2B48C' },
  { name: 'Camel', value: '#C19A6B' }, { name: 'Khaki', value: '#A3A06B' }, { name: 'Olive', value: '#6B6B2F' },
  { name: 'Brown', value: '#7C4A2D' }, { name: 'Dark Brown', value: '#4A2C1A' }, { name: 'Chocolate', value: '#5C3317' },
  { name: 'Coffee', value: '#6F4E37' }, { name: 'Mink', value: '#8E7C72' }, { name: 'Taupe', value: '#8B8589' },
  { name: 'Gray', value: '#9CA3AF' }, { name: 'Light Gray', value: '#D1D5DB' }, { name: 'Dark Gray', value: '#4B5563' },
  { name: 'Anthracite', value: '#383E42' }, { name: 'Smoke', value: '#738276' }, { name: 'Silver', value: '#C0C0C0' },
  { name: 'Navy', value: '#1E3A5F' }, { name: 'Blue', value: '#3B82F6' }, { name: 'Light Blue', value: '#93C5FD' },
  { name: 'Sky Blue', value: '#7DD3FC' }, { name: 'Royal Blue', value: '#1D4ED8' }, { name: 'Indigo', value: '#4F46E5' },
  { name: 'Denim', value: '#1560BD' }, { name: 'Turquoise', value: '#14B8A6' }, { name: 'Teal', value: '#0F766E' },
  { name: 'Mint', value: '#86EFAC' }, { name: 'Green', value: '#16A34A' }, { name: 'Dark Green', value: '#14532D' },
  { name: 'Emerald', value: '#059669' }, { name: 'Lime', value: '#84CC16' }, { name: 'Yellow', value: '#FACC15' },
  { name: 'Mustard', value: '#D4A017' }, { name: 'Gold', value: '#C9A227' }, { name: 'Orange', value: '#F97316' },
  { name: 'Coral', value: '#FB7185' }, { name: 'Salmon', value: '#FA8072' }, { name: 'Peach', value: '#FDBA74' },
  { name: 'Red', value: '#DC2626' }, { name: 'Dark Red', value: '#7F1D1D' }, { name: 'Burgundy', value: '#7A2E4A' },
  { name: 'Claret', value: '#7F1734' }, { name: 'Pink', value: '#F472B6' }, { name: 'Light Pink', value: '#FBCFE8' },
  { name: 'Powder Pink', value: '#F4C2C2' }, { name: 'Fuchsia', value: '#C026D3' }, { name: 'Rose', value: '#E11D48' },
  { name: 'Lilac', value: '#C8A2C8' }, { name: 'Lavender', value: '#C4B5FD' }, { name: 'Purple', value: '#7C3AED' },
  { name: 'Plum', value: '#6B2D5C' }, { name: 'Copper', value: '#B87333' }, { name: 'Bronze', value: '#CD7F32' },
  { name: 'Transparent', value: '#E5E7EB' }, { name: 'Multicolour', value: '#C084FC' },
];

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

interface Props {
  /** Colours tagged on photos etc., listed first. */
  extra?: Colour[];
  /** Already added (shown with a tick, can't be picked again). */
  taken: string[];
  onPick: (colour: Colour) => void;
}

/** Searchable colour list with an option to create your own colour. */
export default function ColourPicker({ extra = [], taken, onPick }: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newValue, setNewValue] = useState('#8B5CF6');
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => searchRef.current?.focus(), 0);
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
  }, [open]);

  const list = useMemo(() => {
    const all = [...extra, ...ALL_COLOURS].filter((c, i, arr) => c.name && arr.findIndex((x) => same(x.name, c.name)) === i);
    const needle = q.trim().toLowerCase();
    return needle ? all.filter((c) => c.name.toLowerCase().includes(needle)) : all;
  }, [extra, q]);

  const pick = (c: Colour) => {
    if (taken.some((t) => same(t, c.name))) return;
    onPick(c);
    setOpen(false);
    setQ('');
    setCreating(false);
  };

  const startCreate = () => {
    setNewName(q.trim());
    setCreating(true);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex h-11 w-full items-center justify-between gap-2 rounded-xl border bg-white px-4 text-sm text-[#0F172A] ${
          open ? 'border-[#18181B] ring-2 ring-[#18181B]/10' : 'border-[#E2E8F0] hover:border-[#94A3B8]'
        }`}
      >
        <span className="text-[#64748B]">+ Add a colour…</span>
        <svg viewBox="0 0 20 20" className={`h-4 w-4 text-[#64748B] transition-transform ${open ? 'rotate-180' : ''}`} fill="currentColor" aria-hidden="true">
          <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z" />
        </svg>
      </button>

      {open ? (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-[600] overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_18px_40px_rgba(15,23,42,0.14)]">
          <div className="border-b border-[#F1F5F9] p-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                ref={searchRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (list[0]) pick(list[0]);
                    else if (q.trim()) startCreate();
                  }
                }}
                placeholder="Search colours…"
                className="h-10 w-full bg-transparent text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8]"
              />
            </div>
          </div>

          <ul role="listbox" className="max-h-64 overflow-y-auto p-1.5">
            {list.length ? (
              list.map((c) => {
                const isTaken = taken.some((t) => same(t, c.name));
                return (
                  <li key={c.name}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isTaken}
                      disabled={isTaken}
                      onClick={() => pick(c)}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-[#0F172A] hover:bg-[#F6F1F3] disabled:cursor-default disabled:opacity-50 disabled:hover:bg-transparent"
                    >
                      <span className="h-5 w-5 shrink-0 rounded-full border border-black/15" style={{ backgroundColor: c.value }} />
                      <span className="flex-1">{c.name}</span>
                      {isTaken ? <span className="text-xs font-semibold text-[var(--gp-acc,#7A2E4A)]">Added ✓</span> : null}
                    </button>
                  </li>
                );
              })
            ) : (
              <li className="px-3 py-3 text-sm text-[#64748B]">No colour called “{q}”. Create it below.</li>
            )}
          </ul>

          <div className="border-t border-[#F1F5F9] bg-[#FAFAFA] p-2.5">
            {creating ? (
              <div className="flex flex-wrap items-center gap-2">
                <label className="relative h-10 w-10 shrink-0 cursor-pointer overflow-hidden rounded-full border border-black/15" title="Pick the shade">
                  <span className="absolute inset-0" style={{ backgroundColor: newValue }} />
                  <input type="color" value={newValue} onChange={(e) => setNewValue(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" aria-label="Colour shade" />
                </label>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newName.trim()) {
                      e.preventDefault();
                      pick({ name: newName.trim(), value: newValue });
                    }
                  }}
                  placeholder="Colour name, e.g. Stone Grey"
                  autoFocus
                  className="h-10 min-w-0 flex-1 rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm outline-none focus:border-[#0F172A]"
                />
                <button
                  type="button"
                  disabled={!newName.trim() || taken.some((t) => same(t, newName))}
                  onClick={() => pick({ name: newName.trim(), value: newValue })}
                  className="h-10 rounded-xl bg-[#0F172A] px-4 text-sm font-semibold !text-white hover:bg-[var(--gp-acc,#7A2E4A)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Add
                </button>
                <button type="button" onClick={() => setCreating(false)} className="h-10 rounded-xl px-2 text-sm text-[#64748B] hover:text-[#0F172A]">
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={startCreate}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-[var(--gp-acc,#7A2E4A)] hover:bg-[var(--gp-acc-soft,#F3E4EA)]"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-dashed border-[var(--gp-acc,#7A2E4A)] text-xs">+</span>
                {q.trim() ? `Create colour “${q.trim()}”` : 'Create your own colour'}
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

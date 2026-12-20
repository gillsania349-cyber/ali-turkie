'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export type ColorOption = { name: string; value: string };

/** Large named-color catalog for search suggestions (CSS + common fashion colors). */
const NAMED_COLORS: ColorOption[] = [
  { name: 'Alice Blue', value: '#F0F8FF' },
  { name: 'Antique White', value: '#FAEBD7' },
  { name: 'Aqua', value: '#00FFFF' },
  { name: 'Aquamarine', value: '#7FFFD4' },
  { name: 'Azure', value: '#F0FFFF' },
  { name: 'Beige', value: '#D4C4A8' },
  { name: 'Bisque', value: '#FFE4C4' },
  { name: 'Black', value: '#000000' },
  { name: 'Blanched Almond', value: '#FFEBCD' },
  { name: 'Blue', value: '#3B82F6' },
  { name: 'Blue Violet', value: '#8A2BE2' },
  { name: 'Brown', value: '#92400E' },
  { name: 'Burlywood', value: '#DEB887' },
  { name: 'Burgundy', value: '#7F1D1D' },
  { name: 'Cadet Blue', value: '#5F9EA0' },
  { name: 'Camel', value: '#C19A6B' },
  { name: 'Charcoal', value: '#36454F' },
  { name: 'Chartreuse', value: '#7FFF00' },
  { name: 'Chocolate', value: '#D2691E' },
  { name: 'Coral', value: '#FF7F50' },
  { name: 'Cornflower Blue', value: '#6495ED' },
  { name: 'Cornsilk', value: '#FFF8DC' },
  { name: 'Crimson', value: '#DC143C' },
  { name: 'Cyan', value: '#00FFFF' },
  { name: 'Dark Blue', value: '#00008B' },
  { name: 'Dark Cyan', value: '#008B8B' },
  { name: 'Dark Goldenrod', value: '#B8860B' },
  { name: 'Dark Gray', value: '#A9A9A9' },
  { name: 'Dark Green', value: '#006400' },
  { name: 'Dark Khaki', value: '#BDB76B' },
  { name: 'Dark Magenta', value: '#8B008B' },
  { name: 'Dark Olive Green', value: '#556B2F' },
  { name: 'Dark Orange', value: '#FF8C00' },
  { name: 'Dark Orchid', value: '#9932CC' },
  { name: 'Dark Red', value: '#8B0000' },
  { name: 'Dark Salmon', value: '#E9967A' },
  { name: 'Dark Sea Green', value: '#8FBC8F' },
  { name: 'Dark Slate Blue', value: '#483D8B' },
  { name: 'Dark Slate Gray', value: '#2F4F4F' },
  { name: 'Dark Turquoise', value: '#00CED1' },
  { name: 'Dark Violet', value: '#9400D3' },
  { name: 'Deep Pink', value: '#FF1493' },
  { name: 'Deep Sky Blue', value: '#00BFFF' },
  { name: 'Dim Gray', value: '#696969' },
  { name: 'Dodger Blue', value: '#1E90FF' },
  { name: 'Firebrick', value: '#B22222' },
  { name: 'Floral White', value: '#FFFAF0' },
  { name: 'Forest Green', value: '#228B22' },
  { name: 'Fuchsia', value: '#FF00FF' },
  { name: 'Gainsboro', value: '#DCDCDC' },
  { name: 'Ghost White', value: '#F8F8FF' },
  { name: 'Gold', value: '#FFD700' },
  { name: 'Goldenrod', value: '#DAA520' },
  { name: 'Gray', value: '#6B7280' },
  { name: 'Green', value: '#22C55E' },
  { name: 'Green Yellow', value: '#ADFF2F' },
  { name: 'Honeydew', value: '#F0FFF0' },
  { name: 'Hot Pink', value: '#FF69B4' },
  { name: 'Indian Red', value: '#CD5C5C' },
  { name: 'Indigo', value: '#4B0082' },
  { name: 'Ivory', value: '#FFFFF0' },
  { name: 'Khaki', value: '#F0E68C' },
  { name: 'Lavender', value: '#E6E6FA' },
  { name: 'Lavender Blush', value: '#FFF0F5' },
  { name: 'Lawn Green', value: '#7CFC00' },
  { name: 'Lemon Chiffon', value: '#FFFACD' },
  { name: 'Light Blue', value: '#ADD8E6' },
  { name: 'Light Coral', value: '#F08080' },
  { name: 'Light Cyan', value: '#E0FFFF' },
  { name: 'Light Goldenrod Yellow', value: '#FAFAD2' },
  { name: 'Light Gray', value: '#D3D3D3' },
  { name: 'Light Green', value: '#90EE90' },
  { name: 'Light Pink', value: '#FFB6C1' },
  { name: 'Light Salmon', value: '#FFA07A' },
  { name: 'Light Sea Green', value: '#20B2AA' },
  { name: 'Light Sky Blue', value: '#87CEFA' },
  { name: 'Light Slate Gray', value: '#778899' },
  { name: 'Light Steel Blue', value: '#B0C4DE' },
  { name: 'Light Yellow', value: '#FFFFE0' },
  { name: 'Lime', value: '#00FF00' },
  { name: 'Lime Green', value: '#32CD32' },
  { name: 'Linen', value: '#FAF0E6' },
  { name: 'Magenta', value: '#FF00FF' },
  { name: 'Maroon', value: '#800000' },
  { name: 'Medium Aquamarine', value: '#66CDAA' },
  { name: 'Medium Blue', value: '#0000CD' },
  { name: 'Medium Orchid', value: '#BA55D3' },
  { name: 'Medium Purple', value: '#9370DB' },
  { name: 'Medium Sea Green', value: '#3CB371' },
  { name: 'Medium Slate Blue', value: '#7B68EE' },
  { name: 'Medium Spring Green', value: '#00FA9A' },
  { name: 'Medium Turquoise', value: '#48D1CC' },
  { name: 'Medium Violet Red', value: '#C71585' },
  { name: 'Midnight Blue', value: '#191970' },
  { name: 'Mint Cream', value: '#F5FFFA' },
  { name: 'Misty Rose', value: '#FFE4E1' },
  { name: 'Moccasin', value: '#FFE4B5' },
  { name: 'Mustard', value: '#FFDB58' },
  { name: 'Navajo White', value: '#FFDEAD' },
  { name: 'Navy', value: '#000080' },
  { name: 'Navy Blue', value: '#1E3A8A' },
  { name: 'Off White', value: '#FAF9F6' },
  { name: 'Old Lace', value: '#FDF5E6' },
  { name: 'Olive', value: '#808000' },
  { name: 'Olive Drab', value: '#6B8E23' },
  { name: 'Orange', value: '#F97316' },
  { name: 'Orange Red', value: '#FF4500' },
  { name: 'Orchid', value: '#DA70D6' },
  { name: 'Pale Goldenrod', value: '#EEE8AA' },
  { name: 'Pale Green', value: '#98FB98' },
  { name: 'Pale Turquoise', value: '#AFEEEE' },
  { name: 'Pale Violet Red', value: '#DB7093' },
  { name: 'Papaya Whip', value: '#FFEFD5' },
  { name: 'Peach', value: '#FFE5B4' },
  { name: 'Peach Puff', value: '#FFDAB9' },
  { name: 'Peru', value: '#CD853F' },
  { name: 'Pink', value: '#EC4899' },
  { name: 'Plum', value: '#DDA0DD' },
  { name: 'Powder Blue', value: '#B0E0E6' },
  { name: 'Purple', value: '#A855F7' },
  { name: 'Rebecca Purple', value: '#663399' },
  { name: 'Red', value: '#EF4444' },
  { name: 'Rosy Brown', value: '#BC8F8F' },
  { name: 'Royal Blue', value: '#4169E1' },
  { name: 'Saddle Brown', value: '#8B4513' },
  { name: 'Salmon', value: '#FA8072' },
  { name: 'Sandy Brown', value: '#F4A460' },
  { name: 'Sea Green', value: '#2E8B57' },
  { name: 'Seashell', value: '#FFF5EE' },
  { name: 'Sienna', value: '#A0522D' },
  { name: 'Silver', value: '#C0C0C0' },
  { name: 'Sky Blue', value: '#87CEEB' },
  { name: 'Slate Blue', value: '#6A5ACD' },
  { name: 'Slate Gray', value: '#708090' },
  { name: 'Snow', value: '#FFFAFA' },
  { name: 'Spring Green', value: '#00FF7F' },
  { name: 'Steel Blue', value: '#4682B4' },
  { name: 'Tan', value: '#D2B48C' },
  { name: 'Teal', value: '#008080' },
  { name: 'Thistle', value: '#D8BFD8' },
  { name: 'Tomato', value: '#FF6347' },
  { name: 'Turquoise', value: '#14B8A6' },
  { name: 'Violet', value: '#EE82EE' },
  { name: 'Wheat', value: '#F5DEB3' },
  { name: 'White', value: '#FFFFFF' },
  { name: 'White Smoke', value: '#F5F5F5' },
  { name: 'Yellow', value: '#EAB308' },
  { name: 'Yellow Green', value: '#9ACD32' },
];

const DEFAULT_PRESETS: ColorOption[] = [
  { name: 'Red', value: '#EF4444' },
  { name: 'Blue', value: '#3B82F6' },
  { name: 'Navy Blue', value: '#1E3A8A' },
  { name: 'Green', value: '#22C55E' },
  { name: 'Yellow', value: '#EAB308' },
  { name: 'Orange', value: '#F97316' },
  { name: 'Purple', value: '#A855F7' },
  { name: 'Pink', value: '#EC4899' },
  { name: 'Black', value: '#000000' },
  { name: 'White', value: '#FFFFFF' },
  { name: 'Gray', value: '#6B7280' },
  { name: 'Brown', value: '#92400E' },
  { name: 'Beige', value: '#D4C4A8' },
  { name: 'Burgundy', value: '#7F1D1D' },
  { name: 'Turquoise', value: '#14B8A6' },
];

function normalizeHex(input: string): string | null {
  const raw = input.trim().replace(/\s+/g, '');
  if (!raw) return null;
  const withHash = raw.startsWith('#') ? raw : `#${raw}`;
  if (/^#[0-9A-Fa-f]{6}$/.test(withHash)) return withHash.toUpperCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(withHash)) {
    const a = withHash[1];
    const b = withHash[2];
    const c = withHash[3];
    return `#${a}${a}${b}${b}${c}${c}`.toUpperCase();
  }
  return null;
}

function parseRgb(input: string): string | null {
  const raw = input.trim().toLowerCase();
  const fn = raw.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*[\d.]+)?\s*\)$/);
  const csv = raw.match(/^(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})$/);
  const m = fn || csv;
  if (!m) return null;
  const r = Number(m[1]);
  const g = Number(m[2]);
  const b = Number(m[3]);
  if ([r, g, b].some((n) => n < 0 || n > 255)) return null;
  const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexDistance(a: string, b: string): number {
  const parse = (h: string) => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
  try {
    const [ar, ag, ab] = parse(a);
    const [br, bg, bb] = parse(b);
    return Math.abs(ar - br) + Math.abs(ag - bg) + Math.abs(ab - bb);
  } catch {
    return 9999;
  }
}

function mergeCatalog(presets: ColorOption[]): ColorOption[] {
  const map = new Map<string, ColorOption>();
  for (const c of [...NAMED_COLORS, ...presets]) {
    const key = c.name.toLowerCase();
    if (!map.has(key)) map.set(key, c);
  }
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

function isLightHex(value: string): boolean {
  const hex = (value || '').replace('#', '');
  if (hex.length !== 6) return false;
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  // Perceived brightness — light swatches need a stronger outline
  return (r * 299 + g * 587 + b * 114) / 1000 > 200;
}

function Swatch({ value, className = '' }: { value: string; className?: string }) {
  const color = value || '#E2E8F0';
  return (
    <span
      className={`inline-block shrink-0 rounded-md ${isLightHex(color) ? 'border border-gray-300 ring-1 ring-inset ring-black/5' : 'border border-black/15'} ${className}`}
      style={{ backgroundColor: color }}
      aria-hidden
    />
  );
}

type Props = {
  colorName?: string;
  colorValue?: string;
  presets?: ColorOption[];
  onChange: (colorName: string, colorValue: string) => void;
  label?: string;
  compact?: boolean;
};

/** Searchable color picker: pick from suggestions (name / hex / RGB) or create a named custom color. */
export default function ImageColorPicker({
  colorName = '',
  colorValue = '',
  presets = DEFAULT_PRESETS,
  onChange,
  label = 'Image color',
  compact = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [customName, setCustomName] = useState(colorName || '');
  const [customSwatch, setCustomSwatch] = useState(colorValue || '#000000');
  const [panelPos, setPanelPos] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
  } | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const catalog = useMemo(() => mergeCatalog(presets), [presets]);
  const hasColor = Boolean(colorName || colorValue);

  const updatePanelPos = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, 280), window.innerWidth - 16);
    let left = rect.left;
    if (left + width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - width - 8);
    if (left < 8) left = 8;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const preferUp = spaceBelow < 320 && rect.top > spaceBelow;
    if (preferUp) {
      setPanelPos({ bottom: window.innerHeight - rect.top + 8, left, width });
    } else {
      setPanelPos({ top: rect.bottom + 8, left, width });
    }
  };

  useLayoutEffect(() => {
    if (!open) {
      setPanelPos(null);
      return;
    }
    updatePanelPos();
    const onReposition = () => updatePanelPos();
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return () => {
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setCustomName(colorName || '');
    setCustomSwatch(normalizeHex(colorValue || '') || '#000000');
    setSearch('');
    const t = window.setTimeout(() => searchRef.current?.focus(), 30);
    return () => window.clearTimeout(t);
  }, [open, colorName, colorValue]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const { suggestions, codeMatch } = useMemo(() => {
    const q = search.trim();
    if (!q) {
      return { suggestions: presets.slice(0, 18), codeMatch: null as ColorOption | null };
    }

    const hex = normalizeHex(q);
    const rgb = parseRgb(q);
    const code = hex || rgb;

    if (code) {
      const exactName = catalog.find((c) => c.value.toUpperCase() === code);
      const near = catalog
        .map((c) => ({ c, d: hexDistance(c.value.toUpperCase(), code) }))
        .filter((x) => x.d <= 90)
        .sort((a, b) => a.d - b.d)
        .slice(0, 12)
        .map((x) => x.c);

      const matched: ColorOption = exactName || { name: `Custom ${code}`, value: code };
      const rest = near.filter((c) => c.value.toUpperCase() !== code);
      return {
        suggestions: [matched, ...rest].slice(0, 18),
        codeMatch: matched,
      };
    }

    const lower = q.toLowerCase();
    const byName = catalog.filter((c) => c.name.toLowerCase().includes(lower)).slice(0, 24);
    return { suggestions: byName, codeMatch: null };
  }, [catalog, presets, search]);

  const applyCustom = () => {
    const name = customName.trim();
    if (!name) return;
    const hex = normalizeHex(customSwatch) || '#000000';
    onChange(name, hex);
    setOpen(false);
  };

  const pick = (option: ColorOption) => {
    onChange(option.name, option.value);
    setOpen(false);
  };

  const panel = open && panelPos && typeof document !== 'undefined'
    ? createPortal(
        <div
          ref={panelRef}
          className="fixed z-[9999] max-h-[min(28rem,calc(100vh-1rem))] overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl"
          style={{
            top: panelPos.top,
            bottom: panelPos.bottom,
            left: panelPos.left,
            width: panelPos.width,
            maxWidth: 'calc(100vw - 1rem)',
          }}
        >
          <div className="border-b border-[#EEF2F7] p-2.5">
            <div className="relative">
              <svg
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.3-4.3M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z" />
              </svg>
              <input
                ref={searchRef}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name…"
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-8 pr-3 text-xs text-[#0F172A] outline-none placeholder:text-[#94A3B8] focus:border-[#CBD5E1] focus:bg-white"
              />
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-[#64748B]">
              Type a color <span className="font-medium text-[#0F172A]">name</span>, or a code in{' '}
              <span className="font-medium text-[#0F172A]">RGB</span> (e.g. 239, 68, 68) or{' '}
              <span className="font-medium text-[#0F172A]">hex</span> (e.g. #EF4444). Then pick a suggestion below.
            </p>
          </div>

          <div className="max-h-56 overflow-y-auto p-2.5">
            <button
              type="button"
              onClick={() => {
                onChange('', '');
                setOpen(false);
              }}
              className={`mb-2 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs ${
                !hasColor ? 'bg-[#F1F5F9] font-semibold text-[#0F172A]' : 'text-[#64748B] hover:bg-[#F8FAFC]'
              }`}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-md border border-dashed border-gray-300">—</span>
              No color
            </button>

            {codeMatch ? (
              <p className="mb-2 px-1 text-[10px] font-medium text-[#64748B]">
                Code match — click a suggestion to apply
              </p>
            ) : search.trim() ? (
              <p className="mb-2 px-1 text-[10px] font-medium text-[#64748B]">
                Suggestions — click one to apply
              </p>
            ) : null}

            {suggestions.length === 0 ? (
              <p className="px-1 py-3 text-center text-xs text-[#94A3B8]">
                No suggestions. Try another name/code, or create a custom color below.
              </p>
            ) : (
              <div className="grid grid-cols-5 gap-2">
                {suggestions.map((preset) => {
                  const selected =
                    colorName === preset.name &&
                    (colorValue || '').toLowerCase() === preset.value.toLowerCase();
                  return (
                    <button
                      key={`${preset.name}-${preset.value}`}
                      type="button"
                      title={`${preset.name} (${preset.value})`}
                      onClick={() => pick(preset)}
                      className={`group flex flex-col items-center gap-1 rounded-lg p-1 transition-colors hover:bg-[#F8FAFC] ${
                        selected ? 'bg-[#F1F5F9] ring-1 ring-[#18181B]' : ''
                      }`}
                    >
                      <Swatch value={preset.value} className="h-8 w-8" />
                      <span className="line-clamp-2 w-full text-center text-[10px] leading-tight text-[#334155]">
                        {preset.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="border-t border-[#EEF2F7] bg-[#FAFBFC] p-2.5">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#94A3B8]">Custom color</p>
            <p className="mb-2 text-[10px] text-[#64748B]">Create your own — write a name only (no code).</p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="color"
                value={normalizeHex(customSwatch) || '#000000'}
                onChange={(e) => setCustomSwatch(e.target.value.toUpperCase())}
                className="h-9 w-10 cursor-pointer rounded-lg border border-gray-300 bg-white p-0.5"
                title="Pick swatch color"
              />
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Your color name"
                className="min-w-[8rem] flex-1 rounded-lg border border-gray-300 px-2 py-1.5 text-xs text-[#0F172A] outline-none focus:ring-2 focus:ring-[#18181B]"
              />
              <button
                type="button"
                onClick={applyCustom}
                disabled={!customName.trim()}
                className="rounded-lg bg-[#18181B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F172A] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Apply
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )
    : null;

  return (
    <div ref={rootRef} className="relative">
      {label ? <label className="mb-1.5 block text-xs font-medium text-[#0F172A]">{label}</label> : null}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center gap-2 rounded-xl border border-gray-300 bg-white text-left text-sm text-[#0F172A] transition-colors hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-[#18181B] ${
          compact ? 'px-2.5 py-1.5' : 'px-3 py-2'
        }`}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        {hasColor ? (
          <Swatch value={colorValue || '#CBD5E1'} className="h-5 w-5" />
        ) : (
          <span className="flex h-5 w-5 items-center justify-center rounded-md border border-dashed border-gray-300 text-[10px] text-[#94A3B8]">
            —
          </span>
        )}
        <span className="min-w-0 flex-1 truncate">
          {hasColor ? colorName || colorValue : 'No color'}
        </span>
        {hasColor && colorValue ? (
          <span className="hidden font-mono text-[10px] text-[#64748B] sm:inline">{colorValue}</span>
        ) : null}
        <svg className="h-4 w-4 shrink-0 text-[#64748B]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {panel}
    </div>
  );
}

export { DEFAULT_PRESETS as IMAGE_COLOR_PRESETS, NAMED_COLORS as IMAGE_NAMED_COLORS };

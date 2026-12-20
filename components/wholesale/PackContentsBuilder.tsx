'use client';

import { useMemo, useState } from 'react';
import NumberStepper from '@/components/ui/NumberStepper';
import PhotoThumb from '@/components/wholesale/PhotoThumb';
import ThemedSelect from '@/components/ui/ThemedSelect';
import ColourPicker from '@/components/wholesale/ColourPicker';
import { packsFromInventory } from '@/lib/wholesale/pack-inventory';

export type PackColor = {
  id: string;
  name: string;
  value: string;
  imageIndices: number[];
};

export type PackVariant = {
  id: string;
  color: string;
  colorValue: string;
  size: string;
  fixedQuantity: number;
  stock: number;
  inventory?: number | null;
  imageIndices: number[];
};

export type PackForContents = {
  id: string;
  quantity: string;
  hasFixedQuantities: boolean;
  allowBuyerMix?: boolean;
  colors: PackColor[];
  sizes: string[];
  variants: PackVariant[];
  colorExtraPrices?: Record<string, string>;
};

type ImageColor = { name: string; value: string };

type Props = {
  pack: PackForContents;
  imageColors: ImageColor[];
  images: Array<{ url: string; colorName?: string; isPrimary?: boolean }>;
  isLuxuryColorName: (name: string) => boolean;
  /** Add pieces of inventory for one size × color line. */
  onAddLine: (
    colorName: string,
    colorValue: string,
    size: string,
    pieces: number,
    perPack?: number,
  ) => 'added' | 'incremented' | 'pack-full';
  /** Copy this pack into a new pack for another colour (same sizes, pieces and price). */
  onDuplicateForColor?: (colorName: string, colorValue: string) => void;
  /** Grid: set stock or pieces-per-package for one colour × size (creates the line if needed). */
  onSetCell?: (colorName: string, colorValue: string, size: string, field: 'inventory' | 'perPack', value: number) => void;
  /** Upload photos for one colour (they are tagged with that colour). */
  onUploadColorPhotos?: (colorName: string, colorValue: string, files: File[]) => void;
  /** Delete one photo (index in `images`). */
  onRemovePhoto?: (index: number) => void;
  /** Make one photo (index in `images`) the main photo buyers see first. */
  onMakeMainPhoto?: (index: number) => void;
  onUpdateLineQty: (variantId: string, qty: number) => boolean;
  onUpdateInventory: (variantId: string, pieces: number) => void;
  onRemoveLine: (variantId: string) => void;
  onRemoveColor: (colorId: string) => void;
  onRemoveSize: (size: string) => void;
  onOpenColorImages: (colorId: string) => void;
  onSetPurchaseMode: (mode: 'fixed' | 'mixed') => void;
  /** Flexible packs: set the minimum number of products per order. */
  onSetMinimum?: (value: string) => void;
  onLuxuryExtraChange: (colorName: string, value: string) => void;
  getPurchaseMode: () => 'fixed' | 'mixed';
  getTotalFixedQty: () => number;
};

const bySizeThenColor = (a: PackVariant, b: PackVariant) =>
  a.size.localeCompare(b.size, undefined, { numeric: true }) || a.color.localeCompare(b.color);

/**
 * Pack builder: the seller first enters inventory (size → color → pieces), then sets how many
 * pieces of each line go into one package. Packages available are worked out from inventory.
 */
/** Draft colours / sizes per pack (survive the builder re-mounting, e.g. when the pack type changes). */
const draftByPack = new Map<string, { colours: Array<{ name: string; value: string }>; sizes: string[] }>();

export default function PackContentsBuilder({
  pack,
  imageColors,
  images,
  isLuxuryColorName,
  onAddLine,
  onUpdateLineQty,
  onUpdateInventory,
  onRemoveLine,
  onRemoveColor,
  onRemoveSize,
  onOpenColorImages,
  onSetPurchaseMode,
  onSetMinimum,
  onLuxuryExtraChange,
  getPurchaseMode,
  getTotalFixedQty,
  onDuplicateForColor,
  onSetCell,
  onUploadColorPhotos,
  onRemovePhoto,
  onMakeMainPhoto,
}: Props) {
  const [size, setSize] = useState('');
  const [colorName, setColorName] = useState('');
  const [pieces, setPieces] = useState('');
  const [perPackInput, setPerPackInput] = useState('');
  const [hint, setHint] = useState('');

  const selectedColor = imageColors.find((c) => c.name === colorName) || pack.colors.find((c) => c.name === colorName);
  const packTarget = Math.max(1, parseInt(pack.quantity || '0', 10) || 0);
  const fixedTotal = getTotalFixedQty();
  const mode = getPurchaseMode();
  const fixed = mode === 'fixed';

  const lines = useMemo(() => {
    // Only real lines (hide leftover empty color×size grid cells from older saves)
    const seen = new Set<string>();
    const out: PackVariant[] = [];
    for (const v of pack.variants) {
      if ((v.stock || 0) <= 0 && (v.fixedQuantity || 0) <= 0 && v.inventory == null) continue;
      const key = `${v.color}||${v.size}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(v);
    }
    return out.sort(bySizeThenColor);
  }, [pack.variants]);

  const totalInventory = lines.reduce((sum, v) => sum + (v.inventory || 0), 0);
  const missingInventory = lines.some((v) => v.inventory == null);
  const packagesReady = fixed ? packsFromInventory(lines) : Math.floor(totalInventory / packTarget);
  // The line that runs out first decides how many fixed packages can be made.
  const limitingLine =
    fixed && packagesReady !== null
      ? lines
          .filter((v) => (v.fixedQuantity || 0) > 0)
          .find((v) => Math.floor((v.inventory || 0) / v.fixedQuantity) === packagesReady)
      : undefined;
  const loosePieces =
    fixed && packagesReady !== null
      ? lines.reduce((sum, v) => sum + Math.max(0, (v.inventory || 0) - packagesReady * (v.fixedQuantity || 0)), 0)
      : 0;

  const qtyStatus = fixedTotal === packTarget ? 'ok' : fixedTotal > packTarget ? 'over' : 'under';
  const packFullMessage = `One package holds ${pack.quantity || '?'} pieces and ${fixedTotal} are already set. Lower another line first, or increase “Pieces in 1 package” at the top.`;

  // Fixed packs: "how many packages" × "pieces of this size in 1 package" = stock.
  const typed = Math.max(0, parseInt(pieces, 10) || 0);
  const per = Math.max(0, parseInt(perPackInput, 10) || 0);
  const lineCount = fixed ? typed * per : typed;
  const pickedSizeAndColour = Boolean(size.trim() && colorName.trim());
  const canAdd = pickedSizeAndColour && lineCount > 0;

  const addLine = () => {
    const sizeTrim = size.trim();
    const name = colorName.trim();
    if (!canAdd) return;
    const value = selectedColor?.value || '#64748B';
    const result = onAddLine(name, value, sizeTrim, lineCount, fixed ? per : undefined);
    setHint(
      result === 'incremented'
        ? `Added ${lineCount} more pieces to ${name} · ${sizeTrim}.`
        : fixed
          ? `${name} · ${sizeTrim} added: ${typed} packages × ${per} = ${lineCount} pieces in stock, ${per} in each package.`
          : '',
    );
    setColorName('');
    setPieces('');
    setPerPackInput('');
  };

  // ---------- Colours × sizes grid ----------
  const [pickColour, setPickColour] = useState('');
  const [colourLabel, setColourLabel] = useState('');
  const [sizeDraft, setSizeDraft] = useState('');
  const [bulkStock, setBulkStock] = useState('');
  const [bulkPer, setBulkPer] = useState('');
  // Colours / sizes added before any number is typed: kept per pack so switching the pack type keeps them.
  const [localColours, setLocalColoursState] = useState<Array<{ name: string; value: string }>>(() => draftByPack.get(pack.id)?.colours ?? []);
  const [localSizes, setLocalSizesState] = useState<string[]>(() => draftByPack.get(pack.id)?.sizes ?? []);
  const setLocalColours = (next: Array<{ name: string; value: string }> | ((prev: Array<{ name: string; value: string }>) => Array<{ name: string; value: string }>)) =>
    setLocalColoursState((prev) => {
      const value = typeof next === 'function' ? next(prev) : next;
      draftByPack.set(pack.id, { colours: value, sizes: draftByPack.get(pack.id)?.sizes ?? [] });
      return value;
    });
  const setLocalSizes = (next: string[] | ((prev: string[]) => string[])) =>
    setLocalSizesState((prev) => {
      const value = typeof next === 'function' ? next(prev) : next;
      draftByPack.set(pack.id, { colours: draftByPack.get(pack.id)?.colours ?? [], sizes: value });
      return value;
    });

  const PRESET_COLOURS: Array<{ name: string; value: string }> = [
    { name: 'Black', value: '#111111' }, { name: 'White', value: '#FFFFFF' }, { name: 'Gray', value: '#9CA3AF' },
    { name: 'Navy', value: '#1E3A5F' }, { name: 'Blue', value: '#3B82F6' }, { name: 'Red', value: '#DC2626' },
    { name: 'Green', value: '#16A34A' }, { name: 'Beige', value: '#D6C3A5' }, { name: 'Brown', value: '#7C4A2D' },
    { name: 'Tan', value: '#D2B48C' }, { name: 'Pink', value: '#F472B6' }, { name: 'Purple', value: '#7C3AED' },
    { name: 'Yellow', value: '#FACC15' }, { name: 'Orange', value: '#F97316' }, { name: 'Khaki', value: '#A3A06B' },
    { name: 'Multicolour', value: '#C084FC' },
  ];
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const colourChoices = [...imageColors, ...PRESET_COLOURS].filter(
    (c, i, all) => c.name && all.findIndex((x) => same(x.name, c.name)) === i,
  );
  const gridColours = [
    ...pack.colors.map((c) => ({ name: c.name, value: c.value })),
    ...localColours,
  ].filter((c, i, all) => all.findIndex((x) => same(x.name, c.name)) === i);
  const gridSizes = [...pack.sizes, ...localSizes]
    .filter((sz, i, all) => sz && all.findIndex((x) => same(x, sz)) === i)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const lineFor = (colour: string, sz: string) => lines.find((v) => same(v.color, colour) && same(v.size, sz));

  const addColour = () => {
    // Typed names like "Black" get the matching swatch colour too.
    const base =
      colourChoices.find((c) => same(c.name, pickColour)) ||
      colourChoices.find((c) => colourLabel.trim() && same(c.name, colourLabel));
    const name = (colourLabel.trim() || base?.name || '').trim();
    if (!name || gridColours.some((c) => same(c.name, name))) {
      setPickColour('');
      setColourLabel('');
      return;
    }
    setLocalColours((prev) => [...prev, { name, value: base?.value || '#64748B' }]);
    setPickColour('');
    setColourLabel('');
  };
  const removeColour = (name: string) => {
    setLocalColours((prev) => prev.filter((c) => !same(c.name, name)));
    const meta = pack.colors.find((c) => same(c.name, name));
    if (meta) onRemoveColor(meta.id);
  };
  const addSizes = () => {
    const out: string[] = [];
    for (const raw of sizeDraft.split(/[,\s]+/)) {
      const part = raw.trim();
      if (!part) continue;
      const range = part.match(/^(\d+)-(\d+)$/);
      if (range) {
        const [a, b] = [+range[1], +range[2]].sort((x, y) => x - y);
        for (let n = a; n <= b && n - a < 40; n++) out.push(String(n));
      } else out.push(part);
    }
    setLocalSizes((prev) => [...prev, ...out.filter((sz) => !gridSizes.some((g) => same(g, sz)) )]);
    setSizeDraft('');
  };
  const removeSize = (sz: string) => {
    setLocalSizes((prev) => prev.filter((x) => !same(x, sz)));
    if (pack.sizes.some((x) => same(x, sz))) onRemoveSize(sz);
  };
  const applyBulk = () => {
    if (!onSetCell) return;
    const stockN = bulkStock.trim() === '' ? null : Math.max(0, parseInt(bulkStock, 10) || 0);
    const perN = bulkPer.trim() === '' ? null : Math.max(0, parseInt(bulkPer, 10) || 0);
    for (const c of gridColours) {
      for (const sz of gridSizes) {
        // Pieces-per-package first: it may create the line; stock is then set on top of it.
        if (fixed && perN !== null) onSetCell(c.name, c.value, sz, 'perPack', perN);
        if (stockN !== null) onSetCell(c.name, c.value, sz, 'inventory', stockN);
      }
    }
    setBulkStock('');
    setBulkPer('');
  };

  // Fixed packs: each colour is its own package (no mixed colours).
  const colourPacks = gridColours.map((c) => {
    const cl = lines.filter((v) => same(v.color, c.name));
    const inPack = cl.filter((v) => (v.fixedQuantity || 0) > 0);
    const sum = inPack.reduce((n, v) => n + (v.fixedQuantity || 0), 0);
    const status: 'ok' | 'over' | 'under' | 'empty' = !inPack.length ? 'empty' : sum === packTarget ? 'ok' : sum > packTarget ? 'over' : 'under';
    const packages =
      status === 'ok' && inPack.every((v) => v.inventory != null)
        ? Math.min(...inPack.map((v) => Math.floor((v.inventory || 0) / (v.fixedQuantity || 1))))
        : null;
    const limiting = packages !== null ? inPack.find((v) => Math.floor((v.inventory || 0) / (v.fixedQuantity || 1)) === packages) : undefined;
    const text = [...inPack]
      .sort((a, b) => a.size.localeCompare(b.size, undefined, { numeric: true }))
      .map((v) => `${v.fixedQuantity} × ${v.size}`)
      .join(' + ');
    const noStock = inPack.length > 0 && inPack.every((v) => !(v.inventory || 0));
    return { colour: c, sum, status, packages, limiting, text, lineCount: cl.length, noStock };
  });
  const readyColours = colourPacks.filter((cp) => cp.packages !== null);
  const totalColourPackages = readyColours.reduce((n, cp) => n + (cp.packages || 0), 0);

  // Plain-language pieces for the summary.
  const contents = lines.filter((v) => (v.fixedQuantity || 0) > 0);
  const contentsText = contents.map((v) => `${v.fixedQuantity} × ${v.color} ${v.size}`).join(' + ');
  const fillPct = Math.min(100, Math.round((fixedTotal / packTarget) * 100));
  const missing = packTarget - fixedTotal;
  const notInPack = lines.filter((v) => !(v.fixedQuantity > 0) && (v.inventory || 0) > 0);

  const Step = ({ n, title, sub }: { n: number; title: string; sub?: string }) => (
    <div className="mb-3 flex items-start gap-3">
      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-xs font-bold text-white">{n}</span>
      <div>
        <p className="text-[15px] font-semibold text-[#0F172A]">{title}</p>
        {sub ? <p className="mt-0.5 text-sm text-[#64748B]">{sub}</p> : null}
      </div>
    </div>
  );

  return (
    <div className="mt-4 space-y-6 border-t border-gray-200 pt-5">
      {/* Step 1 — how buyers buy */}
      <section>
        <Step n={1} title="How will buyers buy this pack?" />
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              {
                mode: 'fixed' as const,
                label: 'Same package for everyone',
                tag: 'Fixed package',
                example: `Each colour is its own package with a size mix you set. Example: Black = 2 × 41 + 2 × 42 (${packTarget} pieces). Buyers pick the colour.`,
              },
              {
                mode: 'mixed' as const,
                label: 'Buyer chooses sizes & colours',
                tag: 'Flexible package',
                example: `The buyer picks any sizes and colours from your stock — at least ${packTarget} pieces per order.`,
              },
            ] as const
          ).map((opt) => {
            const active = mode === opt.mode;
            return (
              <button
                key={opt.mode}
                type="button"
                onClick={() => onSetPurchaseMode(opt.mode)}
                aria-pressed={active}
                className={`relative rounded-xl border-2 p-4 text-left transition-colors ${
                  active ? 'border-[#0F172A] bg-[#0F172A] text-white' : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#94A3B8]'
                }`}
              >
                <span className={`mb-1 inline-block text-[11px] font-semibold uppercase tracking-wide ${active ? 'text-white/70' : 'text-[#64748B]'}`}>{opt.tag}</span>
                <span className="block text-sm font-semibold">{opt.label}</span>
                <span className={`mt-1 block text-xs leading-relaxed ${active ? 'text-white/80' : 'text-[#64748B]'}`}>{opt.example}</span>
                {active ? <span className="absolute right-3 top-3 text-sm">✓</span> : null}
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 2 — colours, sizes and the stock grid */}
      <section>
        <Step
          n={2}
          title="Add colours and sizes"
          sub={
            fixed
              ? 'Then fill the table: photos of each colour, how many you have of each, and how many go in one package.'
              : 'Then fill the table: photos of each colour and how many pieces you have of each.'
          }
        />

        {/* Colours */}
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:p-4">
          <p className="mb-2 text-sm font-semibold text-[#0F172A]">
            Colours <span className="text-red-500">*</span>
          </p>
          <ColourPicker
            extra={imageColors}
            taken={gridColours.map((c) => c.name)}
            onPick={(c) => setLocalColours((prev) => (prev.some((x) => same(x.name, c.name)) ? prev : [...prev, c]))}
          />
          {gridColours.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {gridColours.map((c) => (
                <span key={c.name} className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-sm font-medium text-[#0F172A]">
                  <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: c.value }} />
                  {c.name}
                  <button type="button" onClick={() => removeColour(c.name)} className="ml-0.5 text-[#94A3B8] hover:text-red-600" aria-label={`Remove ${c.name}`}>
                    ×
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-[#64748B]">No colours yet. Search the list, or create your own colour at the bottom of it.</p>
          )}
        </div>

        {/* Sizes */}
        <div className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:p-4">
          <p className="mb-2 text-sm font-semibold text-[#0F172A]">
            Sizes <span className="text-red-500">*</span>
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={sizeDraft}
              onChange={(e) => setSizeDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  addSizes();
                }
              }}
              placeholder="e.g. 41, 42, 43, 44  or  40-44  or  S, M, L"
              className="h-10 min-w-0 flex-1 rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] outline-none focus:border-[#94A3B8]"
            />
            <button
              type="button"
              onClick={addSizes}
              disabled={!sizeDraft.trim()}
              className="h-10 whitespace-nowrap rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
            >
              Add sizes
            </button>
          </div>
          {gridSizes.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {gridSizes.map((sz) => (
                <span key={sz} className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-sm font-medium text-[#0F172A]">
                  {sz}
                  <button type="button" onClick={() => removeSize(sz)} className="ml-0.5 text-[#94A3B8] hover:text-red-600" aria-label={`Remove size ${sz}`}>
                    ×
                  </button>
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {gridColours.length && gridSizes.length ? (
          <>
            {!fixed ? (
              <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50 p-3.5">
                <div className="flex flex-wrap items-end gap-4">
                  <div className="w-48">
                    <label className="mb-1.5 block text-sm font-semibold text-[#0F172A]">Minimum products per order</label>
                    <NumberStepper min={1} step={1} value={pack.quantity} onChange={(v) => onSetMinimum?.(v)} placeholder="3" />
                  </div>
                  <p className="min-w-[12rem] flex-1 pb-2 text-sm text-sky-900">
                    Buyers must choose at least <b>{packTarget}</b> product{packTarget === 1 ? '' : 's'} in total, in any sizes and colours.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSetPurchaseMode('fixed')}
                  className="mt-2 text-xs font-semibold text-sky-800 underline hover:text-[#0F172A]"
                >
                  Sell in packages per colour instead (switch to “Same package for everyone”)
                </button>
              </div>
            ) : null}

            {/* The grid: one block per colour, one row per size */}
            <div className="mt-3 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
              <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
                <thead className="bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  <tr>
                    <th className="w-36 border-b border-[#E2E8F0] px-3 py-2">Photos</th>
                    <th className="border-b border-[#E2E8F0] px-3 py-2">Colour</th>
                    <th className="border-b border-[#E2E8F0] px-3 py-2">Size</th>
                    {fixed ? <th className="border-b border-[#E2E8F0] px-3 py-2 text-center">In 1 package</th> : null}
                    <th className="border-b border-[#E2E8F0] px-3 py-2 text-center">In stock</th>
                    {fixed ? <th className="border-b border-[#E2E8F0] px-3 py-2 text-center">Packages</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {gridColours.map((c) => {
                    return gridSizes.map((sz, i) => {
                      const line = lineFor(c.name, sz);
                      return (
                        <tr key={`${c.name}-${sz}`} className={i === 0 ? 'border-t-2 border-[#E2E8F0]' : 'border-t border-[#F1F5F9]'}>
                          {i === 0 ? (
                            <>
                              <td rowSpan={gridSizes.length} className="border-r border-[#F1F5F9] px-3 py-2 align-middle">
                                {(() => {
                                  const colourPhotos = images
                                    .map((img, index) => ({ img, index }))
                                    .filter(({ img }) => same(img.colorName || '', c.name));
                                  return (
                                    <div className="flex w-[7.5rem] flex-col gap-2">
                                      {colourPhotos.length ? (
                                        <div className="flex flex-wrap gap-2 pt-1.5">
                                          {colourPhotos.map(({ img, index }) => (
                                            <PhotoThumb
                                              key={img.url}
                                              url={img.url}
                                              isMain={Boolean(img.isPrimary)}
                                              onRemove={onRemovePhoto ? () => onRemovePhoto(index) : undefined}
                                              onMakeMain={onMakeMainPhoto ? () => onMakeMainPhoto(index) : undefined}
                                            />
                                          ))}
                                        </div>
                                      ) : null}
                                      <label className="flex w-full cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-1 py-2 text-center text-[11px] font-semibold text-[#475569] hover:border-[#0F172A] hover:text-[#0F172A]">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="mb-0.5 h-4 w-4" aria-hidden="true">
                                          <rect x="3" y="5" width="18" height="14" rx="2" />
                                          <circle cx="9" cy="10" r="1.6" />
                                          <path d="m21 16-5-5-8 8" />
                                        </svg>
                                        {colourPhotos.length ? 'Add more' : 'Add photos'}
                                        <input
                                          type="file"
                                          accept="image/*"
                                          multiple
                                          className="hidden"
                                          onChange={(e) => {
                                            const files = Array.from(e.target.files || []).filter((file) => file.type.startsWith('image/'));
                                            e.target.value = '';
                                            if (files.length) onUploadColorPhotos?.(c.name, c.value, files);
                                          }}
                                        />
                                      </label>
                                    </div>
                                  );
                                })()}
                              </td>
                              <td rowSpan={gridSizes.length} className="border-r border-[#F1F5F9] px-3 py-2 align-middle">
                                <span className="inline-flex items-center gap-2 font-medium text-[#0F172A]">
                                  <span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ backgroundColor: c.value }} />
                                  {c.name}
                                </span>
                              </td>
                            </>
                          ) : null}
                          <td className="px-3 py-1.5 font-semibold text-[#0F172A]">{sz}</td>
                          {fixed ? (
                            <td className="px-3 py-1.5">
                              <input
                                type="number"
                                min={0}
                                value={line?.fixedQuantity ? line.fixedQuantity : ''}
                                onChange={(e) => onSetCell?.(c.name, c.value, sz, 'perPack', parseInt(e.target.value, 10) || 0)}
                                placeholder="0"
                                aria-label={`${c.name} ${sz} in one package`}
                                className="mx-auto block h-9 w-28 rounded-lg border border-emerald-200 bg-emerald-50 px-2 text-center text-sm outline-none focus:border-emerald-500"
                              />
                            </td>
                          ) : null}
                          <td className="px-3 py-1.5">
                            <input
                              type="number"
                              min={0}
                              value={line?.inventory ? line.inventory : ''}
                              onChange={(e) => onSetCell?.(c.name, c.value, sz, 'inventory', parseInt(e.target.value, 10) || 0)}
                              placeholder="0"
                              aria-label={`${c.name} ${sz} in stock`}
                              className="mx-auto block h-9 w-28 rounded-lg border border-[#E2E8F0] px-2 text-center text-sm outline-none focus:border-[#0F172A]"
                            />
                            {fixed
                              ? (() => {
                                  // How this size's stock splits: pieces that go into packages, and pieces left over.
                                  const cp = colourPacks.find((x) => same(x.colour.name, c.name));
                                  const n = cp && cp.status === 'ok' && cp.packages !== null && !cp.noStock ? cp.packages : null;
                                  const inv = line?.inventory || 0;
                                  const per = line?.fixedQuantity || 0;
                                  if (n === null || inv <= 0) return null;
                                  const used = n * per;
                                  const left = inv - used;
                                  return (
                                    <span className="mt-1 block text-center text-[11px] leading-tight tabular-nums">
                                      {per > 0 ? (
                                        <span className="text-[#64748B]">
                                          {n} × {per} = {used} in packages
                                        </span>
                                      ) : (
                                        <span className="text-[#64748B]">not in the package</span>
                                      )}
                                      {left > 0 ? (
                                        <span className="block font-semibold text-amber-700">{left} left over</span>
                                      ) : (
                                        <span className="block font-semibold text-emerald-700">all used ✓</span>
                                      )}
                                    </span>
                                  );
                                })()
                              : null}
                          </td>
                          {fixed && i === 0
                            ? (() => {
                                // Packages this colour makes (same number as in the bar below).
                                const cp = colourPacks.find((x) => same(x.colour.name, c.name));
                                const n = cp && cp.packages !== null && !cp.noStock ? cp.packages : null;
                                return (
                                  <td rowSpan={gridSizes.length} className="border-l border-[#F1F5F9] px-3 py-2 text-center align-middle">
                                    {n !== null ? (
                                      <>
                                        <span className="block text-2xl font-bold tabular-nums text-[#0F172A]">{n}</span>
                                        <span className="text-[11px] font-medium text-[#64748B]">package{n === 1 ? '' : 's'}</span>
                                        {(() => {
                                          // Leftover per size, so the seller sees exactly what is not in a package.
                                          const bySize = gridSizes
                                            .map((sz2) => {
                                              const l2 = lineFor(c.name, sz2);
                                              return { size: sz2, left: Math.max(0, (l2?.inventory || 0) - n * (l2?.fixedQuantity || 0)) };
                                            })
                                            .filter((x) => x.left > 0);
                                          const left = bySize.reduce((acc, x) => acc + x.left, 0);
                                          return left > 0 ? (
                                            <div className="mt-2 rounded-xl bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900 ring-1 ring-amber-200">
                                              <span className="block font-semibold">
                                                + {left} piece{left === 1 ? '' : 's'} left over
                                              </span>
                                              <ul className="mt-1 space-y-0.5 tabular-nums">
                                                {bySize.map((x) => (
                                                  <li key={x.size}>
                                                    Size <span className="font-semibold">{x.size}</span>: {x.left} piece{x.left === 1 ? '' : 's'}
                                                  </li>
                                                ))}
                                              </ul>
                                            </div>
                                          ) : (
                                            <span className="mt-2 block text-[11px] font-semibold text-emerald-700">No pieces left over</span>
                                          );
                                        })()}
                                      </>
                                    ) : (
                                      <span className="text-xs text-[#94A3B8]">—</span>
                                    )}
                                  </td>
                                );
                              })()
                            : null}
                        </tr>
                      );
                    }).concat(
                      fixed
                        ? (() => {
                            const cp = colourPacks.find((x) => same(x.colour.name, c.name));
                            if (!cp) return [];
                            const tone =
                              cp.status === 'ok' ? 'bg-emerald-50 text-emerald-900' : cp.status === 'over' ? 'bg-red-50 text-red-800' : 'bg-amber-50 text-amber-900';
                            return [
                              <tr key={`${c.name}-package`} className={`border-t border-[#F1F5F9] ${tone}`}>
                                <td colSpan={6} className="px-3 py-1.5 text-[11px] leading-snug">
                                  <span className="font-semibold">{c.name} package:</span>{' '}
                                  {cp.status === 'empty'
                                    ? `set “In 1 package” for its sizes (total ${packTarget} pieces).`
                                    : `${cp.text} = ${cp.sum} of ${packTarget} pieces`}
                                  {cp.status === 'under' ? ` — add ${packTarget - cp.sum} more` : null}
                                  {cp.status === 'over' ? ` — remove ${cp.sum - packTarget}` : null}
                                  {cp.status === 'ok' ? (
                                    <span className="font-semibold">
                                      {' '}
                                      ✓ · {cp.packages === null || cp.noStock ? 'now enter the stock for each size' : `${cp.packages} package${cp.packages === 1 ? '' : 's'}`}
                                      {cp.limiting && cp.packages !== null && !cp.noStock ? ` (size ${cp.limiting.size} runs out first)` : ''}
                                    </span>
                                  ) : null}
                                  {(() => {
                                    // Progress bar: fills as pieces are added to this colour's package.
                                    const pct = packTarget > 0 ? Math.min(100, Math.round((cp.sum / packTarget) * 100)) : 0;
                                    const bar =
                                      cp.status === 'ok' ? 'bg-emerald-500' : cp.status === 'over' ? 'bg-red-500' : 'bg-amber-400';
                                    const label =
                                      cp.status === 'ok' ? 'text-emerald-700' : cp.status === 'over' ? 'text-red-700' : 'text-amber-800';
                                    return (
                                      <div className="mt-1.5 flex max-w-md items-center gap-2">
                                        <div
                                          role="progressbar"
                                          aria-valuemin={0}
                                          aria-valuemax={packTarget}
                                          aria-valuenow={cp.sum}
                                          aria-label={`${c.name} package`}
                                          className="h-1.5 flex-1 overflow-hidden rounded-full bg-white ring-1 ring-black/5"
                                        >
                                          <div
                                            className={`h-full rounded-full transition-[width,background-color] duration-500 ease-out ${bar}`}
                                            style={{ width: `${pct}%` }}
                                          />
                                        </div>
                                        <span className={`shrink-0 text-[10px] font-bold tabular-nums ${label}`}>
                                          {cp.sum}/{packTarget} {cp.status === 'over' ? '· too many' : cp.status === 'ok' ? '✓' : `· ${pct}%`}
                                        </span>
                                      </div>
                                    );
                                  })()}
                                  {(() => {
                                    // Ready package: offer to use the same package for the other colours.
                                    if (cp.status === 'empty' || !onSetCell) return null;
                                    const others = colourPacks.filter(
                                      (o) => !same(o.colour.name, c.name) && o.text !== cp.text,
                                    );
                                    if (!others.length) return null;
                                    const copyTo = (targets: typeof others) => {
                                      for (const t of targets) {
                                        for (const sz of gridSizes) {
                                          const per = lineFor(c.name, sz)?.fixedQuantity || 0;
                                          const has = lineFor(t.colour.name, sz);
                                          if (per > 0 || (has && (has.fixedQuantity || 0) > 0)) {
                                            onSetCell(t.colour.name, t.colour.value, sz, 'perPack', per);
                                          }
                                        }
                                      }
                                    };
                                    return (
                                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                        <span className="text-[11px] font-medium text-[#475569]">Use the same package for:</span>
                                        {others.map((o) => (
                                          <button
                                            key={o.colour.name}
                                            type="button"
                                            onClick={() => copyTo([o])}
                                            className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 text-xs font-semibold text-emerald-900 shadow-sm transition hover:border-emerald-600 hover:bg-emerald-50 active:scale-[0.98]"
                                          >
                                            <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: o.colour.value }} />
                                            {o.colour.name}
                                          </button>
                                        ))}
                                        {others.length > 1 ? (
                                          <button
                                            type="button"
                                            onClick={() => copyTo(others)}
                                            className="inline-flex h-7 items-center rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98]"
                                          >
                                            All colours
                                          </button>
                                        ) : null}
                                      </div>
                                    );
                                  })()}
                                </td>
                              </tr>,
                            ];
                          })()
                        : [],
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="mt-3 rounded-xl border border-dashed border-[#E2E8F0] bg-white px-4 py-6 text-center text-sm text-[#64748B]">
            Add at least one colour and one size — the table appears here automatically.
          </div>
        )}
      </section>

      {/* Step 3 — one package per colour (fixed) */}
      {fixed && lines.length > 0 ? (
        <section>
          <Step
            n={3}
            title="What is inside one package?"
            sub={`Each colour is its own package — no mixed colours. Each colour's “In 1 package” must add up to ${packTarget} pieces.`}
          />
          <div className="space-y-2">
            {colourPacks.map((cp) => (
              <div
                key={cp.colour.name}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-sm ${
                  cp.status === 'ok' ? 'border-emerald-200 bg-emerald-50' : cp.status === 'over' ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'
                }`}
              >
                <span className="inline-flex items-center gap-2 font-semibold text-[#0F172A]">
                  <span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ backgroundColor: cp.colour.value }} />
                  1 {cp.colour.name} package = {cp.text || <span className="font-normal text-[#64748B]">nothing yet</span>}
                </span>
                <span className="font-bold tabular-nums text-[#0F172A]">
                  {cp.sum} of {packTarget} {cp.status === 'ok' ? '✓' : ''}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Result */}
      {lines.length > 0 ? (
        <section className="rounded-xl border border-[#0F172A]/10 bg-[#0F172A] p-4 text-white">
          <p className="text-xs font-semibold uppercase tracking-wide text-white/60">Result</p>
          {fixed ? (
            readyColours.length ? (
              <>
                <p className="mt-1 text-2xl font-bold">
                  You can sell {totalColourPackages} package{totalColourPackages === 1 ? '' : 's'}
                </p>
                <ul className="mt-2 space-y-1 text-sm text-white/85">
                  {colourPacks.map((cp) => (
                    <li key={cp.colour.name} className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full border border-white/30" style={{ backgroundColor: cp.colour.value }} />
                      {cp.colour.name}:{' '}
                      {cp.packages !== null ? (
                        <b>
                          {cp.packages} package{cp.packages === 1 ? '' : 's'}
                        </b>
                      ) : (
                        <span className="text-amber-200">not ready — fill its package to {packTarget} pieces and enter stock</span>
                      )}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-white/60">Buyers pick a colour and get that colour's package.</p>
              </>
            ) : (
              <p className="mt-1 text-sm">Fill each colour's package to {packTarget} pieces and enter its stock to see how many packages you can sell.</p>
            )
          ) : (
            <>
              <p className="mt-1 text-2xl font-bold">{totalInventory} pieces in stock</p>
              <p className="mt-1 text-sm text-white/80">
                Buyers choose any sizes and colours — at least <b>{packTarget}</b> piece{packTarget === 1 ? '' : 's'} per order. Change it in “Minimum products per order” above.
              </p>
            </>
          )}
          <p className="mt-2 text-xs text-white/50">Each order takes its pieces out of your stock automatically.</p>
        </section>
      ) : null}

      {/* Luxury extras */}
      {pack.colors.some((c) => isLuxuryColorName(c.name)) ? (
        <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
          <p className="text-sm font-semibold text-[#0F172A]">Luxury colour extra (₺ / piece)</p>
          {pack.colors
            .filter((c) => isLuxuryColorName(c.name))
            .map((c) => (
              <div key={c.id} className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F172A]">
                  <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: c.value }} />
                  {c.name}
                </span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={pack.colorExtraPrices?.[c.name] ?? ''}
                  onChange={(e) => onLuxuryExtraChange(c.name, e.target.value)}
                  placeholder="0"
                  className="h-9 w-28 rounded-lg border border-amber-200 bg-white px-2 text-sm outline-none"
                />
              </div>
            ))}
        </div>
      ) : null}
    </div>
  );
}

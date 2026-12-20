'use client';

import { useId, useRef, useState } from 'react';
import ImageColorPicker, { type ColorOption } from '@/components/ui/ImageColorPicker';

export type OtherGalleryImage = {
  /** Stable key for React lists (url or id). */
  key: string;
  url: string;
  colorName: string;
  colorValue: string;
  /** Present when the file is not uploaded yet (wholesale create/edit). */
  file?: File;
  /** Existing DB image id when editing. */
  id?: string;
};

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

const MAX_BYTES_DEFAULT = 10 * 1024 * 1024;

type Props = {
  images: OtherGalleryImage[];
  onChange: (next: OtherGalleryImage[]) => void;
  /**
   * Process selected files one-by-one. Call `report(done, total)` after each file.
   * Return the gallery entries to append.
   */
  processFiles: (
    files: File[],
    report: (done: number, total: number) => void,
  ) => Promise<OtherGalleryImage[]>;
  presets?: ColorOption[];
  /** Show colour tagging (off when photos get their colour elsewhere, e.g. the Packs grid). */
  showColors?: boolean;
  maxBytes?: number;
  maxCount?: number;
  progressVerb?: 'Loading' | 'Uploading';
  inputId?: string;
  className?: string;
};

/**
 * Multi-image gallery: progress while adding many files, then select / swap /
 * delete / assign colors (one photo or select-all → one color).
 */
export default function OtherImagesGallery({
  images,
  onChange,
  processFiles,
  presets = DEFAULT_PRESETS,
  showColors = true,
  maxBytes = MAX_BYTES_DEFAULT,
  maxCount,
  progressVerb = 'Loading',
  inputId,
  className = '',
}: Props) {
  const autoId = useId();
  const fileInputId = inputId || `other-images-${autoId}`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [dragTarget, setDragTarget] = useState(false);
  const [error, setError] = useState('');
  const busy = progress != null;

  const runFiles = async (fileList: FileList | File[] | null) => {
    if (!fileList || busy) return;
    setError('');
    let files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (!files.length) {
      setError('Choose image files (PNG, JPG, GIF).');
      return;
    }
    const oversized = files.filter((f) => f.size > maxBytes);
    if (oversized.length) {
      setError(`${oversized.length} file(s) over ${Math.round(maxBytes / (1024 * 1024))}MB were skipped.`);
      files = files.filter((f) => f.size <= maxBytes);
    }
    if (maxCount != null) {
      const room = Math.max(0, maxCount - images.length);
      files = files.slice(0, room);
      if (!files.length) {
        setError(`You can add at most ${maxCount} other images.`);
        return;
      }
    }
    if (!files.length) return;

    setProgress({ done: 0, total: files.length });
    try {
      const added = await processFiles(files, (done, total) => {
        setProgress({ done, total });
      });
      if (added.length) {
        onChange([...images, ...added]);
        setSelectedKeys(added.map((a) => a.key));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add images.');
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const toggleSelect = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const selectAll = () => setSelectedKeys(images.map((img) => img.key));
  const clearSelect = () => setSelectedKeys([]);

  const removeAt = (key: string) => {
    onChange(images.filter((img) => img.key !== key));
    setSelectedKeys((prev) => prev.filter((k) => k !== key));
  };

  const swap = (key: string, dir: -1 | 1) => {
    const index = images.findIndex((img) => img.key === key);
    const target = index + dir;
    if (index < 0 || target < 0 || target >= images.length) return;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const applyColorToSelected = (colorName: string, colorValue: string) => {
    if (!selectedKeys.length || !colorName.trim()) return;
    const selected = new Set(selectedKeys);
    onChange(
      images.map((img) =>
        selected.has(img.key) ? { ...img, colorName, colorValue } : img,
      ),
    );
    setSelectedKeys([]);
  };

  const applyColorOne = (key: string, colorName: string, colorValue: string) => {
    onChange(
      images.map((img) => (img.key === key ? { ...img, colorName, colorValue } : img)),
    );
  };

  const pct =
    progress && progress.total > 0
      ? Math.round((progress.done / progress.total) * 100)
      : 0;

  return (
    <div className={className}>
      <label className="block text-base font-semibold text-[#0F172A] mb-1">Other Images</label>
      <ol className="mb-4 space-y-1 text-sm text-[#64748B] leading-relaxed list-decimal list-inside">
        <li>
          Click below and select <span className="font-medium text-[#0F172A]">multiple</span> photos
          at once.
        </li>
        <li>Wait for the counter to finish if you picked many files.</li>
        <li>Swap or delete photos, then select them to assign a color (or Select all).</li>
      </ol>

      <div
        className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
          dragTarget ? 'border-sky-500 bg-sky-50' : 'border-sky-200 bg-sky-50/40 hover:border-sky-400'
        } ${busy ? 'pointer-events-none opacity-80' : ''}`}
        onDragEnter={(e) => {
          e.preventDefault();
          setDragTarget(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragTarget(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragTarget(false);
          void runFiles(e.dataTransfer.files);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          id={fileInputId}
          className="hidden"
          disabled={busy}
          onChange={(e) => void runFiles(e.target.files)}
        />
        <label htmlFor={fileInputId} className={`block ${busy ? '' : 'cursor-pointer'}`}>
          <svg
            className="w-12 h-12 text-sky-600 mx-auto mb-3"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <p className="text-sm font-semibold text-[#0F172A] mb-1">
            {dragTarget ? 'Drop images here' : 'Click to select multiple images'}
          </p>
          <p className="text-sm text-[#64748B]">
            Or drag &amp; drop · PNG, JPG, GIF · up to {Math.round(maxBytes / (1024 * 1024))}MB each
          </p>
        </label>

        {progress ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-white/90 px-6">
            <p className="text-base font-semibold text-[#0F172A]">
              {progressVerb} {progress.done}/{progress.total}
            </p>
            <div className="mt-3 h-2 w-full max-w-xs overflow-hidden rounded-full bg-sky-100">
              <div
                className="h-full rounded-full bg-sky-600 transition-all duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="mt-2 text-sm text-[#64748B]">{pct}% complete</p>
          </div>
        ) : null}
      </div>

      {error ? (
        <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>
      ) : null}

      {images.length > 0 ? (
        <div className="mt-4 space-y-4">
          <div
            className={`${showColors ? '' : 'hidden '}rounded-xl border-2 p-4 transition-colors ${
              selectedKeys.length ? 'border-emerald-400 bg-emerald-50' : 'border-amber-200 bg-amber-50/70'
            }`}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-base font-semibold text-[#0F172A]">Assign color to selected photos</p>
                <p className="mt-0.5 text-sm leading-relaxed text-[#64748B]">
                  {selectedKeys.length
                    ? `${selectedKeys.length} photo${selectedKeys.length === 1 ? '' : 's'} selected — pick a color below`
                    : 'Click photos to select them, then pick a color (or Select all for one color)'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={selectAll}
                  className="text-sm font-medium text-sky-800 underline hover:text-sky-950"
                >
                  Select all
                </button>
                {selectedKeys.length > 0 ? (
                  <button
                    type="button"
                    onClick={clearSelect}
                    className="text-sm font-medium text-[#64748B] underline hover:text-[#0F172A]"
                  >
                    Clear
                  </button>
                ) : null}
              </div>
            </div>
            <ImageColorPicker
              label="Color for selected photos"
              colorName=""
              colorValue=""
              presets={presets}
              onChange={(name, value) => applyColorToSelected(name, value)}
            />
            {!selectedKeys.length ? (
              <p className="mt-2 text-sm text-amber-800">
                Select at least one photo first, then choose a color.
              </p>
            ) : (
              <p className="mt-2 text-sm text-emerald-800">
                Choosing a color will tag all selected photos at once.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-[#0F172A]">
              {images.length} photo{images.length === 1 ? '' : 's'} uploaded
            </p>
            <label
              htmlFor={fileInputId}
              className={`text-sm font-medium text-sky-800 underline hover:text-sky-950 ${
                busy ? 'pointer-events-none opacity-50' : 'cursor-pointer'
              }`}
            >
              + Add more photos
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {images.map((image, index) => {
              const selected = selectedKeys.includes(image.key);
              return (
                <div
                  key={image.key}
                  className={`rounded-xl border-2 bg-white transition-all ${
                    selected
                      ? 'border-emerald-600 shadow-sm ring-2 ring-emerald-300'
                      : 'border-gray-200 hover:border-sky-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleSelect(image.key)}
                    className="relative block aspect-[4/3] w-full overflow-hidden rounded-t-[0.65rem] bg-gray-100 text-left"
                    title={selected ? 'Click to unselect' : 'Click to select for color'}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image.url}
                      alt={`Product photo ${index + 1}`}
                      className="h-full w-full object-cover pointer-events-none"
                      draggable={false}
                    />
                    <span
                      className={`absolute top-1.5 left-1.5 flex h-5 w-5 items-center justify-center rounded-md border-2 text-[10px] font-bold ${
                        selected
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-white bg-black/40 text-transparent'
                      }`}
                    >
                      {selected ? '✓' : ''}
                    </span>
                    <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-[10px] font-medium text-white">
                      {index + 1}
                    </span>
                    {!showColors ? null : image.colorName ? (
                      <span className="absolute bottom-1.5 left-1.5 right-1.5 inline-flex items-center gap-1 truncate rounded-full bg-white/95 px-1.5 py-0.5 text-[10px] font-medium text-[#0F172A] shadow">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                          style={{ backgroundColor: image.colorValue || '#CBD5E1' }}
                        />
                        {image.colorName}
                      </span>
                    ) : (
                      <span className="absolute bottom-1.5 left-1.5 right-1.5 rounded-full bg-black/55 px-1.5 py-0.5 text-center text-[10px] font-medium text-white">
                        No color yet
                      </span>
                    )}
                  </button>

                  <div className="flex items-center justify-between gap-1.5 border-t border-gray-100 px-1.5 py-1.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => swap(image.key, -1)}
                        disabled={index === 0}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-sm font-semibold text-[#0F172A] hover:border-[#CBD5E1] hover:bg-white disabled:cursor-not-allowed disabled:opacity-35"
                        title="Move left"
                        aria-label="Move left"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        onClick={() => swap(image.key, 1)}
                        disabled={index === images.length - 1}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-sm font-semibold text-[#0F172A] hover:border-[#CBD5E1] hover:bg-white disabled:cursor-not-allowed disabled:opacity-35"
                        title="Move right"
                        aria-label="Move right"
                      >
                        →
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAt(image.key)}
                      className="inline-flex h-7 items-center rounded-md border border-red-200 bg-red-50 px-2 text-[11px] font-semibold text-red-700 hover:border-red-300 hover:bg-red-100"
                      title="Delete image"
                    >
                      Delete
                    </button>
                  </div>

                  <div className="relative z-10 px-1.5 pb-1.5">
                    <ImageColorPicker
                      compact
                      label="This photo only"
                      colorName={image.colorName}
                      colorValue={image.colorValue}
                      presets={presets}
                      onChange={(name, value) => applyColorOne(image.key, name, value)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Local-file processor for wholesale (blob URLs until product save). */
export async function processLocalImageFiles(
  files: File[],
  report: (done: number, total: number) => void,
): Promise<OtherGalleryImage[]> {
  const out: OtherGalleryImage[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    // Yield so the progress UI can paint between large files
    await new Promise((r) => setTimeout(r, 0));
    const url = URL.createObjectURL(file);
    out.push({
      key: `local-${Date.now()}-${i}-${file.name}`,
      url,
      colorName: '',
      colorValue: '',
      file,
    });
    report(i + 1, files.length);
  }
  return out;
}

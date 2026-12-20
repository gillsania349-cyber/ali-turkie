'use client';

import { useMemo, useState } from 'react';

export interface EditVariation {
  id?: string;
  variationType: string;
  name: string;
  value: string;
  isAvailable: boolean;
  /** 0-based indices into the product's image list. */
  imageIndices: number[];
}

interface VariationImageEditorProps {
  variations: EditVariation[];
  onChange: (next: EditVariation[]) => void;
  /** Product images in save order; indices address this list. */
  images: Array<{ imageUrl: string; isPrimary: boolean }>;
}

const COLOR_TYPES = ['color', 'colour'];
const isColorType = (type: string) =>
  COLOR_TYPES.includes(type.trim().toLowerCase());

/**
 * Lets a retailer say which photos each variation shows.
 *
 * The variations themselves are deliberately read-only: a retail listing sells
 * exactly the colours and sizes bought from wholesale, and stock is tracked per
 * combination, so inventing one here would create a variation nothing can ever
 * fulfil. New ones appear on their own when the next wholesale order is
 * delivered.
 */
export default function VariationImageEditor({
  variations,
  onChange,
  images,
}: VariationImageEditorProps) {
  const [pickerFor, setPickerFor] = useState<number | null>(null);
  const [pickerSelection, setPickerSelection] = useState<number[]>([]);

  // Grouped for display; the flat array stays the source of truth so saving
  // preserves order and never loses a row.
  const grouped = useMemo(() => {
    const groups = new Map<
      string,
      Array<{ variation: EditVariation; index: number }>
    >();
    variations.forEach((variation, index) => {
      const key = variation.variationType.trim().toLowerCase() || 'other';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push({ variation, index });
    });
    return [...groups.entries()];
  }, [variations]);

  const updateAt = (index: number, patch: Partial<EditVariation>) => {
    onChange(variations.map((v, i) => (i === index ? { ...v, ...patch } : v)));
  };

  const openPicker = (index: number) => {
    setPickerSelection([...(variations[index]?.imageIndices ?? [])]);
    setPickerFor(index);
  };

  const applyPicker = () => {
    if (pickerFor === null) return;
    updateAt(pickerFor, {
      imageIndices: [...pickerSelection].sort((a, b) => a - b),
    });
    setPickerFor(null);
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Variations &amp; Image Links
        </h3>
        <p className="text-sm text-gray-500 mt-1">
          These are the colours and sizes you bought from wholesale. Link photos
          to a colour and the product page shows those photos when a shopper
          picks it. Leave a variation unlinked to show every photo.
        </p>
      </div>

      {images.length === 0 && variations.length > 0 && (
        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-4">
          Upload images above before linking them to a variation.
        </p>
      )}

      {variations.length === 0 ? (
        <p className="text-sm text-gray-500">
          This product has no variations. They are added automatically when a
          wholesale order containing them is delivered.
        </p>
      ) : (
        <div className="space-y-5">
          {grouped.map(([type, rows]) => (
            <div key={type}>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                {type}
              </p>
              <div className="space-y-2">
                {rows.map(({ variation, index }) => {
                  const linked = variation.imageIndices.filter((i) => images[i]);
                  const colour = isColorType(variation.variationType);
                  return (
                    <div
                      key={variation.id ?? `${type}-${index}`}
                      className="flex flex-wrap items-center gap-3 rounded-lg border border-gray-200 px-3 py-2"
                    >
                      {colour && (
                        <span
                          className="h-7 w-7 shrink-0 rounded-full border border-gray-300"
                          style={{
                            backgroundColor: /^#[0-9a-fA-F]{3,6}$/.test(variation.value)
                              ? variation.value
                              : '#e5e7eb',
                          }}
                          aria-hidden="true"
                        />
                      )}

                      <span className="flex-1 min-w-[120px] text-sm font-medium text-gray-900">
                        {variation.name}
                      </span>

                      <button
                        type="button"
                        onClick={() => openPicker(index)}
                        disabled={images.length === 0 || !colour}
                        title={
                          !colour
                            ? 'Photos are linked to colours'
                            : images.length === 0
                              ? 'Upload images first'
                              : 'Choose which photos show this colour'
                        }
                        className="flex items-center gap-2 px-3 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-700 hover:border-[var(--gp-acc,#7A2E4A)] hover:text-[var(--gp-acc,#7A2E4A)] disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {linked.length > 0 ? (
                          <>
                            <span className="flex -space-x-1.5">
                              {linked.slice(0, 3).map((i) => (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  key={i}
                                  src={images[i].imageUrl}
                                  alt=""
                                  className="w-6 h-6 rounded border border-white object-cover"
                                />
                              ))}
                            </span>
                            {linked.length} linked
                          </>
                        ) : (
                          'Link images'
                        )}
                      </button>

                      <label className="flex items-center gap-1.5 text-sm text-gray-600">
                        <input
                          type="checkbox"
                          checked={variation.isAvailable}
                          onChange={(e) =>
                            updateAt(index, { isAvailable: e.target.checked })
                          }
                          className="rounded border-gray-300"
                        />
                        Available
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Image picker */}
      {pickerFor !== null && (
        <div className="fixed inset-0 z-[6000] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setPickerFor(null)}
          />
          <div className="relative bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 z-10">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold text-gray-900">
                Link images to &ldquo;{variations[pickerFor]?.name || 'variation'}&rdquo;
              </h4>
              <button
                type="button"
                onClick={() => setPickerFor(null)}
                className="text-gray-400 hover:text-gray-600 text-xl leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <p className="text-sm text-gray-500 mb-4">
              Select the photos that show this variation. Shoppers see these when
              they select it; with none selected they see all photos.
            </p>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-h-[400px] overflow-y-auto">
              {images.map((img, index) => {
                const selected = pickerSelection.includes(index);
                return (
                  <button
                    key={`${img.imageUrl}-${index}`}
                    type="button"
                    onClick={() =>
                      setPickerSelection((prev) =>
                        prev.includes(index)
                          ? prev.filter((i) => i !== index)
                          : [...prev, index],
                      )
                    }
                    className={`relative aspect-square rounded-lg border-2 overflow-hidden transition-colors ${
                      selected
                        ? 'border-[var(--gp-acc,#7A2E4A)] ring-2 ring-[var(--gp-acc,#7A2E4A)]/30'
                        : 'border-gray-200 hover:border-[var(--gp-acc,#7A2E4A)]'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.imageUrl} alt="" className="w-full h-full object-cover" />
                    {selected && (
                      <span className="absolute top-1 left-1 w-5 h-5 rounded bg-[#18181B] !text-white text-xs flex items-center justify-center">
                        ✓
                      </span>
                    )}
                    {img.isPrimary && (
                      <span className="absolute top-1 right-1 bg-gray-900 text-white text-[10px] px-1.5 py-0.5 rounded">
                        Primary
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
              <span className="text-sm text-gray-500">
                {pickerSelection.length} selected
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPickerSelection([])}
                  className="px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setPickerFor(null)}
                  className="px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={applyPicker}
                  className="px-4 py-2 text-sm font-medium bg-[#18181B] !text-white rounded-lg hover:bg-black"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

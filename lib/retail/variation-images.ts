/**
 * Resolving which product photos belong to the variation a shopper picked.
 *
 * A variation stores `image_indices`: 0-based positions into the product's own
 * images, ordered by `display_order`. When a shopper selects a colour, the
 * gallery shows only those photos. Kept separate from the components so the
 * rules are testable without a DOM.
 */

export {
  filterImagesByIndices,
  remapIndicesAfterImageRemoval,
  remapIndicesAfterImageSwap,
} from '@/lib/product-variation-images';

export interface VariationWithImages {
  id: string;
  name: string;
  value?: string;
  is_available: boolean;
  display_order: number;
  /** 0-based indices into the product image list. Empty/absent = show all. */
  image_indices?: number[] | null;
}

/** Types checked first, so a colour beats a size when both link images. */
const PRIORITY_TYPES = ['color', 'colour'];

/**
 * Reads a variation's image links, tolerating the shapes the API can return
 * (`image_indices` array, legacy single `image_index`, null, or absent).
 */
export function readImageIndices(
  variation:
    | (VariationWithImages & { image_index?: number | null })
    | null
    | undefined,
): number[] | null {
  if (!variation) return null;
  const raw =
    variation.image_indices ??
    (variation.image_index != null ? [variation.image_index] : null);
  if (!Array.isArray(raw) || raw.length === 0) return null;

  const cleaned = [
    ...new Set(raw.filter((i) => Number.isInteger(i) && i >= 0)),
  ].sort((a, b) => a - b);
  return cleaned.length > 0 ? cleaned : null;
}

/**
 * Given the grouped variations and the shopper's current selection, returns the
 * image indices the gallery should show, or null to show the full set.
 *
 * Colour wins when several selected variations link images: shoppers change
 * colour to see a different product, whereas a size rarely looks different.
 */
export function resolveVariationImageIndices(
  groups: Record<string, VariationWithImages[]>,
  selections: Record<string, string>,
): number[] | null {
  const typesInPriorityOrder = [
    ...Object.keys(groups).filter((t) => PRIORITY_TYPES.includes(t.toLowerCase())),
    ...Object.keys(groups).filter(
      (t) => !PRIORITY_TYPES.includes(t.toLowerCase()),
    ),
  ];

  for (const type of typesInPriorityOrder) {
    const selectedName = selections[type];
    if (!selectedName) continue;
    const variation = groups[type]?.find((v) => v.name === selectedName);
    const indices = readImageIndices(variation);
    if (indices) return indices;
  }
  return null;
}



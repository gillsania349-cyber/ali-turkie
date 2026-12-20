/**
 * Image-link helpers shared by the retail and social product pages.
 *
 * Both store a variation's linked photos as 0-based indices into the product's
 * own image list, so the rule for turning those indices into a gallery is the
 * same in both places.
 */

/**
 * Narrows a gallery to the linked photos.
 *
 * Out-of-range indices are skipped rather than yielding holes, and a link that
 * resolves to nothing falls back to the full set — a shopper must never be
 * shown an empty gallery because of a stale link.
 */
export function filterImagesByIndices<T>(
  images: T[],
  indices: number[] | null | undefined,
): T[] {
  if (!indices || indices.length === 0) return images;
  const picked = indices
    .map((i) => images[i])
    .filter((img): img is T => img !== undefined);
  return picked.length > 0 ? picked : images;
}

/** True when two index links address the same photos in the same order. */
export function sameImageIndices(
  a: number[] | null | undefined,
  b: number[] | null | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return !a === !b;
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

/**
 * Keeps image links pointing at the same photos after one is deleted.
 *
 * Indices are positional, so deleting photo #1 shifts every later photo down by
 * one. Without this, a colour linked to photo #2 would silently start showing
 * photo #3 after an unrelated deletion.
 */
export function remapIndicesAfterImageRemoval(
  indices: number[] | null | undefined,
  removedIndex: number,
): number[] {
  if (!Array.isArray(indices) || indices.length === 0) return [];
  return indices
    .filter((i) => i !== removedIndex)
    .map((i) => (i > removedIndex ? i - 1 : i));
}

/**
 * Keeps image links pointing at the same photos after two are swapped.
 *
 * The edit screen reorders images by swapping neighbours, so a link to either
 * position has to follow its photo to its new slot.
 */
export function remapIndicesAfterImageSwap(
  indices: number[] | null | undefined,
  a: number,
  b: number,
): number[] {
  if (!Array.isArray(indices) || indices.length === 0) return [];
  return [
    ...new Set(
      indices.map((i) => {
        if (i === a) return b;
        if (i === b) return a;
        return i;
      }),
    ),
  ].sort((x, y) => x - y);
}

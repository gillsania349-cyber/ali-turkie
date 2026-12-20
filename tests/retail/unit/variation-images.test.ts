import { describe, expect, it } from 'vitest';

import {
  readImageIndices,
  resolveVariationImageIndices,
  filterImagesByIndices,
  remapIndicesAfterImageRemoval,
  remapIndicesAfterImageSwap,
  type VariationWithImages,
} from '@/lib/retail/variation-images';

const variation = (
  over: Partial<VariationWithImages> & { name: string },
): VariationWithImages => ({
  id: `v-${over.name}`,
  is_available: true,
  display_order: 0,
  ...over,
});

describe('readImageIndices', () => {
  it('returns null when there is no link', () => {
    expect(readImageIndices(null)).toBeNull();
    expect(readImageIndices(undefined)).toBeNull();
    expect(readImageIndices(variation({ name: 'Red' }))).toBeNull();
    expect(
      readImageIndices(variation({ name: 'Red', image_indices: [] })),
    ).toBeNull();
    expect(
      readImageIndices(variation({ name: 'Red', image_indices: null })),
    ).toBeNull();
  });

  it('reads the array form', () => {
    expect(
      readImageIndices(variation({ name: 'Red', image_indices: [2, 0] })),
    ).toEqual([0, 2]);
  });

  it('accepts the legacy single image_index', () => {
    expect(
      readImageIndices({ ...variation({ name: 'Red' }), image_index: 3 }),
    ).toEqual([3]);
  });

  it('prefers image_indices when both are present', () => {
    expect(
      readImageIndices({
        ...variation({ name: 'Red', image_indices: [1, 2] }),
        image_index: 0,
      }),
    ).toEqual([1, 2]);
  });

  it('discards negative, fractional and non-finite indices', () => {
    expect(
      readImageIndices(
        variation({ name: 'Red', image_indices: [-1, 1.5, NaN, 2] }),
      ),
    ).toEqual([2]);
  });

  it('de-duplicates', () => {
    expect(
      readImageIndices(variation({ name: 'Red', image_indices: [1, 1, 1] })),
    ).toEqual([1]);
  });
});

describe('resolveVariationImageIndices', () => {
  const groups: Record<string, VariationWithImages[]> = {
    color: [
      variation({ name: 'Red', image_indices: [0, 1] }),
      variation({ name: 'Blue', image_indices: [2] }),
      variation({ name: 'Bare' }),
    ],
    size: [variation({ name: 'M', image_indices: [3] }), variation({ name: 'L' })],
  };

  it('returns the selected colour link', () => {
    expect(resolveVariationImageIndices(groups, { color: 'Blue' })).toEqual([2]);
  });

  it('returns null when nothing is selected', () => {
    expect(resolveVariationImageIndices(groups, {})).toBeNull();
  });

  it('returns null when the selected variation has no link', () => {
    expect(resolveVariationImageIndices(groups, { color: 'Bare' })).toBeNull();
  });

  it('prefers colour over size when both link images', () => {
    expect(
      resolveVariationImageIndices(groups, { color: 'Red', size: 'M' }),
    ).toEqual([0, 1]);
  });

  it('falls back to a non-colour type when the colour has no link', () => {
    expect(
      resolveVariationImageIndices(groups, { color: 'Bare', size: 'M' }),
    ).toEqual([3]);
  });

  it('handles the British spelling of colour', () => {
    const ukGroups = {
      colour: [variation({ name: 'Red', image_indices: [1] })],
      size: [variation({ name: 'M', image_indices: [2] })],
    };
    expect(
      resolveVariationImageIndices(ukGroups, { colour: 'Red', size: 'M' }),
    ).toEqual([1]);
  });

  it('is case-insensitive about the type name', () => {
    const mixed = {
      Color: [variation({ name: 'Red', image_indices: [1] })],
      Size: [variation({ name: 'M', image_indices: [2] })],
    };
    expect(
      resolveVariationImageIndices(mixed, { Color: 'Red', Size: 'M' }),
    ).toEqual([1]);
  });

  it('ignores a selection naming a variation that does not exist', () => {
    expect(resolveVariationImageIndices(groups, { color: 'Chartreuse' })).toBeNull();
  });

  it('returns null for an empty group set', () => {
    expect(resolveVariationImageIndices({}, { color: 'Red' })).toBeNull();
  });
});

describe('filterImagesByIndices', () => {
  const images = ['a', 'b', 'c', 'd'];

  it('returns every image when there is no link', () => {
    expect(filterImagesByIndices(images, null)).toEqual(images);
    expect(filterImagesByIndices(images, [])).toEqual(images);
  });

  it('narrows to the linked images in index order', () => {
    expect(filterImagesByIndices(images, [2, 0])).toEqual(['c', 'a']);
  });

  it('skips out-of-range indices instead of leaving holes', () => {
    expect(filterImagesByIndices(images, [0, 9])).toEqual(['a']);
  });

  it('falls back to all images when nothing resolves', () => {
    // A stale link must never leave the shopper with an empty gallery.
    expect(filterImagesByIndices(images, [9, 10])).toEqual(images);
  });

  it('handles an empty image list', () => {
    expect(filterImagesByIndices([], [0])).toEqual([]);
  });
});

describe('remapIndicesAfterImageRemoval', () => {
  it('drops the removed index', () => {
    expect(remapIndicesAfterImageRemoval([0, 1, 2], 1)).toEqual([0, 1]);
  });

  it('shifts later indices down so links keep their photo', () => {
    expect(remapIndicesAfterImageRemoval([2, 3], 0)).toEqual([1, 2]);
  });

  it('leaves earlier indices untouched', () => {
    expect(remapIndicesAfterImageRemoval([0, 1], 3)).toEqual([0, 1]);
  });

  it('returns an empty array when the only link is removed', () => {
    expect(remapIndicesAfterImageRemoval([2], 2)).toEqual([]);
  });

  it('tolerates null and empty input', () => {
    expect(remapIndicesAfterImageRemoval(null, 0)).toEqual([]);
    expect(remapIndicesAfterImageRemoval([], 0)).toEqual([]);
  });
});

describe('remapIndicesAfterImageSwap', () => {
  it('follows a photo moved to a new slot', () => {
    expect(remapIndicesAfterImageSwap([0], 0, 1)).toEqual([1]);
  });

  it('swaps in both directions', () => {
    expect(remapIndicesAfterImageSwap([1], 0, 1)).toEqual([0]);
  });

  it('leaves unrelated indices alone', () => {
    expect(remapIndicesAfterImageSwap([3], 0, 1)).toEqual([3]);
  });

  it('keeps a link that covers both swapped slots intact', () => {
    expect(remapIndicesAfterImageSwap([0, 1], 0, 1)).toEqual([0, 1]);
  });

  it('returns sorted output', () => {
    expect(remapIndicesAfterImageSwap([2, 0], 0, 3)).toEqual([2, 3]);
  });

  it('tolerates null and empty input', () => {
    expect(remapIndicesAfterImageSwap(null, 0, 1)).toEqual([]);
    expect(remapIndicesAfterImageSwap([], 0, 1)).toEqual([]);
  });
});

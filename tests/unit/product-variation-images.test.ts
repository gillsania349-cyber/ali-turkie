import { describe, expect, it } from 'vitest';

import {
  filterImagesByIndices,
  sameImageIndices,
  remapIndicesAfterImageRemoval,
  remapIndicesAfterImageSwap,
} from '@/lib/product-variation-images';

describe('sameImageIndices', () => {
  // This guards a render loop: the gallery resets its active thumbnail whenever
  // the link changes, so an equal-but-new array must compare as unchanged.
  it('treats the identical reference as equal', () => {
    const a = [0, 1];
    expect(sameImageIndices(a, a)).toBe(true);
  });

  it('treats equal contents in different arrays as equal', () => {
    expect(sameImageIndices([0, 1], [0, 1])).toBe(true);
  });

  it('treats two nulls as equal', () => {
    expect(sameImageIndices(null, null)).toBe(true);
    expect(sameImageIndices(undefined, null)).toBe(true);
  });

  it('treats null and an array as different', () => {
    expect(sameImageIndices(null, [0])).toBe(false);
    expect(sameImageIndices([0], null)).toBe(false);
  });

  it('is order-sensitive, because gallery order is meaningful', () => {
    expect(sameImageIndices([0, 1], [1, 0])).toBe(false);
  });

  it('detects different lengths', () => {
    expect(sameImageIndices([0], [0, 1])).toBe(false);
  });

  it('treats null and an empty array as different', () => {
    // null = "no link"; [] = a link that selected nothing. Both render every
    // image, but they are not the same stored state.
    expect(sameImageIndices(null, [])).toBe(false);
  });
});

describe('filterImagesByIndices (shared)', () => {
  it('is re-exported and behaves the same for both marketplaces', () => {
    expect(filterImagesByIndices(['a', 'b', 'c'], [1])).toEqual(['b']);
    expect(filterImagesByIndices(['a', 'b', 'c'], undefined)).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  it('never returns an empty gallery for a fully stale link', () => {
    expect(filterImagesByIndices(['a'], [5, 6])).toEqual(['a']);
  });
});

describe('remap helpers on realistic edit sequences', () => {
  it('survives deleting the first of three linked photos', () => {
    // Colour linked to photos 0 and 2; seller deletes photo 0.
    expect(remapIndicesAfterImageRemoval([0, 2], 0)).toEqual([1]);
  });

  it('survives two consecutive deletions', () => {
    let link = remapIndicesAfterImageRemoval([1, 3], 0); // -> [0, 2]
    link = remapIndicesAfterImageRemoval(link, 0); // -> [1]
    expect(link).toEqual([1]);
  });

  it('survives a move then a delete', () => {
    let link = remapIndicesAfterImageSwap([2], 2, 1); // photo moved to slot 1
    expect(link).toEqual([1]);
    link = remapIndicesAfterImageRemoval(link, 0); // earlier photo deleted
    expect(link).toEqual([0]);
  });

  it('is a no-op when the moved photos are unrelated to the link', () => {
    expect(remapIndicesAfterImageSwap([4], 0, 1)).toEqual([4]);
  });
});

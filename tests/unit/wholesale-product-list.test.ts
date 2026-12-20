import { describe, expect, it } from 'vitest';
import { normalizeWholesaleProductList } from '@/lib/wholesale/product-list';

describe('normalizeWholesaleProductList', () => {
  it('returns arrays as-is', () => {
    const arr = [{ id: '1' }];
    expect(normalizeWholesaleProductList(arr)).toBe(arr);
  });

  it('unwraps { products }', () => {
    const products = [{ id: 'a' }];
    expect(normalizeWholesaleProductList({ products, pagination: {} })).toEqual(products);
  });

  it('unwraps { data }', () => {
    const data = [{ id: 'b' }];
    expect(normalizeWholesaleProductList({ data })).toEqual(data);
  });

  it('returns [] for invalid payloads', () => {
    expect(normalizeWholesaleProductList(null)).toEqual([]);
    expect(normalizeWholesaleProductList({})).toEqual([]);
    expect(normalizeWholesaleProductList('bad')).toEqual([]);
  });
});

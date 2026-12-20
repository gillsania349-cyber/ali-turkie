import { describe, expect, it } from 'vitest';

import {
  buildWholesaleProductsQuery,
  hasCategoryConstraint,
} from '@/lib/wholesale/product-query';

const parse = (qs: string) => new URLSearchParams(qs);

describe('buildWholesaleProductsQuery — category handling', () => {
  it('sends the category slug so the API can resolve it', () => {
    const q = parse(
      buildWholesaleProductsQuery(1, 24, undefined, undefined, undefined, {
        category: 'electronics',
      }),
    );
    expect(q.get('category')).toBe('electronics');
  });

  it('sends the slug even when no id resolved for it', () => {
    // This is the bug: the listing page can only resolve slugs for categories
    // that HAVE products, so "electronics" produced an empty id. Dropping the
    // filter returned the whole catalogue instead of no products.
    const q = parse(
      buildWholesaleProductsQuery(1, 24, undefined, '', undefined, {
        category: 'electronics',
      }),
    );
    expect(q.get('category')).toBe('electronics');
    expect(q.has('categoryId')).toBe(false);
  });

  it('omits the category entirely when none was chosen', () => {
    const q = parse(buildWholesaleProductsQuery(1, 24));
    expect(q.has('category')).toBe(false);
    expect(q.has('categoryId')).toBe(false);
  });

  it('treats the "all" sentinel as no filter, for slug and id alike', () => {
    const q = parse(
      buildWholesaleProductsQuery(1, 24, undefined, 'all', undefined, {
        category: 'all',
      }),
    );
    expect(q.has('category')).toBe(false);
    expect(q.has('categoryId')).toBe(false);
  });

  it('can send both, which the API resolves slug-first', () => {
    const q = parse(
      buildWholesaleProductsQuery(1, 24, undefined, 'cat-uuid', undefined, {
        category: 'fashion',
      }),
    );
    expect(q.get('category')).toBe('fashion');
    expect(q.get('categoryId')).toBe('cat-uuid');
  });
});

describe('hasCategoryConstraint', () => {
  it('is false when nothing constrains the category', () => {
    expect(hasCategoryConstraint(undefined, {})).toBe(false);
    expect(hasCategoryConstraint('', { category: '' })).toBe(false);
  });

  it('is true from a slug alone', () => {
    // The regression guard: a chosen category with no resolvable id must still
    // constrain the query.
    expect(hasCategoryConstraint('', { category: 'electronics' })).toBe(true);
  });

  it('is true from an id alone', () => {
    expect(hasCategoryConstraint('cat-uuid', {})).toBe(true);
  });

  it('is false when both are the "all" sentinel', () => {
    expect(hasCategoryConstraint('all', { category: 'all' })).toBe(false);
  });
});

describe('buildWholesaleProductsQuery — the rest of the contract', () => {
  it('always carries page and limit', () => {
    const q = parse(buildWholesaleProductsQuery(3, 48));
    expect(q.get('page')).toBe('3');
    expect(q.get('limit')).toBe('48');
  });

  it('joins array filters with commas', () => {
    const q = parse(
      buildWholesaleProductsQuery(1, 24, undefined, undefined, undefined, {
        colors: ['red', 'blue'],
        sizes: ['M'],
        brandIds: ['b1', 'b2'],
      }),
    );
    expect(q.get('colors')).toBe('red,blue');
    expect(q.get('sizes')).toBe('M');
    expect(q.get('brandIds')).toBe('b1,b2');
  });

  it('omits empty arrays rather than sending blanks', () => {
    const q = parse(
      buildWholesaleProductsQuery(1, 24, undefined, undefined, undefined, {
        colors: [],
        sizes: [],
      }),
    );
    expect(q.has('colors')).toBe(false);
    expect(q.has('sizes')).toBe(false);
  });

  it('keeps a zero price bound instead of dropping it as falsy', () => {
    const q = parse(
      buildWholesaleProductsQuery(1, 24, undefined, undefined, undefined, {
        priceMin: 0,
        priceMax: 100,
      }),
    );
    expect(q.get('priceMin')).toBe('0');
    expect(q.get('priceMax')).toBe('100');
  });

  it('sends inStock=false explicitly, since false is a real choice', () => {
    const q = parse(
      buildWholesaleProductsQuery(1, 24, undefined, undefined, undefined, {
        inStock: false,
      }),
    );
    expect(q.get('inStock')).toBe('false');
  });

  it('serialises dynamic filters as JSON under "filters"', () => {
    const q = parse(
      buildWholesaleProductsQuery(1, 24, undefined, undefined, undefined, {
        dynamicFilters: { material: ['cotton'] },
      }),
    );
    expect(JSON.parse(q.get('filters') || '{}')).toEqual({
      material: ['cotton'],
    });
  });

  it('omits an empty dynamic-filter object', () => {
    const q = parse(
      buildWholesaleProductsQuery(1, 24, undefined, undefined, undefined, {
        dynamicFilters: {},
      }),
    );
    expect(q.has('filters')).toBe(false);
  });

  it('url-encodes a search term with spaces and symbols', () => {
    const q = parse(buildWholesaleProductsQuery(1, 24, 'blue shirt & tie'));
    expect(q.get('search')).toBe('blue shirt & tie');
  });

  it('drops the subcategory "all" sentinel', () => {
    const q = parse(
      buildWholesaleProductsQuery(1, 24, undefined, undefined, undefined, {
        subcategoryId: 'all',
      }),
    );
    expect(q.has('subcategoryId')).toBe(false);
  });
});

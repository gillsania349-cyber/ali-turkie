import { describe, expect, it } from 'vitest';

import reducer, {
  fetchCategories,
  selectCategoriesFor,
  selectCategoriesLoadingFor,
  selectCategoriesErrorFor,
  selectCategoriesInitializedFor,
  shouldFetchCategoriesFor,
  selectCategories,
  type CategoryScope,
} from '@/store/slices/categoriesSlice';

type SliceState = ReturnType<typeof reducer>;
const wrap = (categories: SliceState) => ({ categories });

const cat = (slug: string) => ({
  id: `id-${slug}`,
  name: slug,
  slug,
  subcategories: [],
});

const fulfilled = (scope: CategoryScope, slugs: string[]) => ({
  type: fetchCategories.fulfilled.type,
  payload: { scope, categories: slugs.map(cat) },
  meta: { arg: scope },
});

describe('categories slice — scope isolation', () => {
  it('starts empty for every scope', () => {
    const state = reducer(undefined, { type: '@@INIT' });
    for (const scope of ['any', 'wholesale', 'retail', 'social'] as CategoryScope[]) {
      expect(selectCategoriesFor(scope)(wrap(state))).toEqual([]);
      expect(selectCategoriesInitializedFor(scope)(wrap(state))).toBe(false);
      expect(shouldFetchCategoriesFor(scope)(wrap(state))).toBe(true);
    }
  });

  it('stores a fetch under its own scope only', () => {
    const state = reducer(undefined, fulfilled('wholesale', ['fashion']));
    expect(
      selectCategoriesFor('wholesale')(wrap(state)).map((c) => c.slug),
    ).toEqual(['fashion']);
    expect(selectCategoriesFor('retail')(wrap(state))).toEqual([]);
    expect(selectCategoriesFor('any')(wrap(state))).toEqual([]);
  });

  it('does not let one scope satisfy another scope cache', () => {
    // The bug this guards: if fetching wholesale marked retail as fetched, the
    // retail menu would render the wholesale list (or nothing at all).
    const state = reducer(undefined, fulfilled('wholesale', ['fashion']));
    expect(shouldFetchCategoriesFor('wholesale')(wrap(state))).toBe(false);
    expect(shouldFetchCategoriesFor('retail')(wrap(state))).toBe(true);
  });

  it('keeps two scopes side by side with different contents', () => {
    let state = reducer(undefined, fulfilled('wholesale', ['fashion']));
    state = reducer(state, fulfilled('retail', ['fashion', 'electronics']));
    expect(selectCategoriesFor('wholesale')(wrap(state))).toHaveLength(1);
    expect(selectCategoriesFor('retail')(wrap(state))).toHaveLength(2);
  });

  it('tracks loading per scope', () => {
    const state = reducer(undefined, {
      type: fetchCategories.pending.type,
      meta: { arg: 'wholesale' },
    });
    expect(selectCategoriesLoadingFor('wholesale')(wrap(state))).toBe(true);
    expect(selectCategoriesLoadingFor('retail')(wrap(state))).toBe(false);
  });

  it('records a rejection against the scope that failed', () => {
    const state = reducer(undefined, {
      type: fetchCategories.rejected.type,
      payload: { scope: 'retail', message: 'boom' },
      meta: { arg: 'retail' },
    });
    expect(selectCategoriesErrorFor('retail')(wrap(state))).toBe('boom');
    expect(selectCategoriesErrorFor('wholesale')(wrap(state))).toBeNull();
    expect(selectCategoriesLoadingFor('retail')(wrap(state))).toBe(false);
  });

  it('falls back to the scope from meta when a rejection carries no payload', () => {
    const state = reducer(undefined, {
      type: fetchCategories.rejected.type,
      meta: { arg: 'social' },
    });
    expect(selectCategoriesErrorFor('social')(wrap(state))).toBe(
      'Failed to fetch categories',
    );
  });

  it('treats a scopeless action as the union scope', () => {
    const state = reducer(undefined, {
      type: fetchCategories.fulfilled.type,
      payload: { scope: 'any', categories: [cat('fashion')] },
      meta: { arg: undefined },
    });
    expect(selectCategories(wrap(state))).toHaveLength(1);
  });

  it('marks a scope initialised once its fetch lands, even when empty', () => {
    // An empty result is a real answer: "this marketplace has no categories
    // with products". The UI must stop showing skeletons.
    const state = reducer(undefined, fulfilled('wholesale', []));
    expect(selectCategoriesInitializedFor('wholesale')(wrap(state))).toBe(true);
  });

  it('returns a referentially stable empty list for an unknown scope', () => {
    // A fresh array here would hand useSelector a new value every render and
    // spin React-Redux into a re-render loop.
    const state = reducer(undefined, { type: '@@INIT' });
    const broken = { ...state, byScope: {} } as unknown as SliceState;
    const first = selectCategoriesFor('wholesale')(wrap(broken));
    const second = selectCategoriesFor('wholesale')(wrap(broken));
    expect(first).toBe(second);
  });

  it('re-fetches a scope once its cache has expired', () => {
    const state = reducer(undefined, fulfilled('wholesale', ['fashion']));
    const stale = {
      ...state,
      byScope: {
        ...state.byScope,
        wholesale: {
          ...state.byScope.wholesale,
          lastFetched: Date.now() - 11 * 60 * 1000,
        },
      },
    } as SliceState;
    expect(shouldFetchCategoriesFor('wholesale')(wrap(stale))).toBe(true);
  });
});

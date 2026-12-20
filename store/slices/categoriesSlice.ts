import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { publicCategoriesApi } from '@/lib/api';
import { FALLBACK_WHOLESALE_CATEGORIES } from '@/lib/wholesale/fallback-categories';

interface Subcategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
}

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  subcategories: Subcategory[];
}

/**
 * Which marketplace's menu this list is for.
 *
 * A category is only worth offering where it actually has products: the
 * wholesale menu links to /wholesale/products, so listing a category whose
 * only products are retail or social listings sends the shopper to a page with
 * nothing on it. 'any' keeps the union, for surfaces that span all three.
 */
export type CategoryScope = 'any' | 'wholesale' | 'retail' | 'social';

interface CategoryBucket {
  categories: Category[];
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
}

interface CategoriesState {
  byScope: Record<CategoryScope, CategoryBucket>;
}

const emptyBucket = (): CategoryBucket => ({
  categories: [],
  loading: false,
  error: null,
  lastFetched: null,
});

/**
 * Stable fallback for a scope that is somehow absent from state (rehydrated or
 * partially-initialised store). Returning a fresh object here would hand
 * useSelector a new array on every render and spin React-Redux into a
 * re-render loop, so this instance is shared and never mutated.
 */
const EMPTY_BUCKET: CategoryBucket = Object.freeze({
  categories: Object.freeze([]) as unknown as Category[],
  loading: false,
  error: null,
  lastFetched: null,
});

const initialState: CategoriesState = {
  byScope: {
    any: emptyBucket(),
    wholesale: emptyBucket(),
    retail: emptyBucket(),
    social: emptyBucket(),
  },
};

// Cache duration: 10 minutes
const CACHE_DURATION = 10 * 60 * 1000;

const bucketOf = (
  state: { categories: CategoriesState },
  scope: CategoryScope,
): CategoryBucket => state.categories.byScope[scope] ?? EMPTY_BUCKET;

// Fetch categories with subcategories from backend (public endpoint)
export const fetchCategories = createAsyncThunk<
  { scope: CategoryScope; categories: Category[] },
  CategoryScope | void
>('categories/fetchCategories', async (scopeArg) => {
  const scope: CategoryScope = scopeArg || 'any';
  const fallback =
    scope === 'retail' || scope === 'social'
      ? []
      : (FALLBACK_WHOLESALE_CATEGORIES as Category[]);
  try {
    const data = await publicCategoriesApi.getAllCategories(
      scope === 'any' ? undefined : scope,
    );
    const categories = Array.isArray(data) ? data : [];
    // Empty response usually means backend/DB is down or unseeded — keep the menu usable.
    return { scope, categories: categories.length ? categories : fallback };
  } catch {
    return { scope, categories: fallback };
  }
});

const categoriesSlice = createSlice({
  name: 'categories',
  initialState,
  reducers: {
    clearError: (state) => {
      (Object.keys(state.byScope) as CategoryScope[]).forEach((scope) => {
        state.byScope[scope].error = null;
      });
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCategories.pending, (state, action) => {
        const scope: CategoryScope = action.meta.arg || 'any';
        state.byScope[scope].loading = true;
        state.byScope[scope].error = null;
      })
      .addCase(
        fetchCategories.fulfilled,
        (
          state,
          action: PayloadAction<{ scope: CategoryScope; categories: Category[] }>,
        ) => {
          const { scope, categories } = action.payload;
          state.byScope[scope] = {
            categories,
            loading: false,
            error: null,
            lastFetched: Date.now(),
          };
        },
      )
      .addCase(fetchCategories.rejected, (state, action) => {
        const payload = action.payload as
          | { scope: CategoryScope; message: string }
          | undefined;
        const scope: CategoryScope = payload?.scope || action.meta.arg || 'any';
        state.byScope[scope].loading = false;
        state.byScope[scope].error =
          payload?.message || 'Failed to fetch categories';
        state.byScope[scope].lastFetched = Date.now();
      });
  },
});

export const { clearError } = categoriesSlice.actions;

// ---- Scoped selectors -------------------------------------------------------

export const selectCategoriesFor =
  (scope: CategoryScope) => (state: { categories: CategoriesState }) =>
    bucketOf(state, scope).categories;

export const selectCategoriesLoadingFor =
  (scope: CategoryScope) => (state: { categories: CategoriesState }) =>
    bucketOf(state, scope).loading;

export const selectCategoriesErrorFor =
  (scope: CategoryScope) => (state: { categories: CategoriesState }) =>
    bucketOf(state, scope).error;

/** False until this scope's first fetch completes, so the UI can show
 *  skeletons on the very first paint instead of an empty strip. */
export const selectCategoriesInitializedFor =
  (scope: CategoryScope) => (state: { categories: CategoriesState }) =>
    bucketOf(state, scope).lastFetched !== null;

export const shouldFetchCategoriesFor =
  (scope: CategoryScope) => (state: { categories: CategoriesState }) => {
    const { lastFetched, categories } = bucketOf(state, scope);
    if (!lastFetched) return true;
    const empty = categories.length === 0;
    const wait =
      empty && (scope === 'wholesale' || scope === 'any') ? 30_000 : CACHE_DURATION;
    return Date.now() - lastFetched > wait;
  };

// ---- Unscoped selectors (the union across all marketplaces) -----------------

export const selectCategories = selectCategoriesFor('any');
export const selectCategoriesLoading = selectCategoriesLoadingFor('any');
export const selectCategoriesError = selectCategoriesErrorFor('any');
export const selectCategoriesInitialized = selectCategoriesInitializedFor('any');
export const shouldFetchCategories = shouldFetchCategoriesFor('any');

export default categoriesSlice.reducer;

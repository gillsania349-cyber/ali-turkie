import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { productsApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';

// Types
export interface WholesaleProduct {
  id: string;
  name: string;
  slug: string;
  sku?: string;
  wholesale_price: number;
  sale_percentage?: number;
  stock_quantity: number;
  low_stock_threshold?: number;
  status: string;
  images?: Array<{
    id: string;
    image_url: string;
    is_primary: boolean;
    display_order: number;
  }>;
  brand_name?: string;
  category_name?: string;
  rating?: number;
  review_count?: number;
  favourites_count?: number;
  is_featured?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PublicListingParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  /** Category slug straight from the URL; resolved server-side. */
  category?: string;
  subcategoryId?: string;
  sortBy?: string;
  filter?: string;
  priceRange?: string;
  priceMin?: number;
  priceMax?: number;
  minOrder?: string | number;
  brandIds?: string;
  rating?: string;
  inStock?: string;
  packMode?: string;
  freeShipping?: string;
  colors?: string;
  sizes?: string;
  dynamicFilters?: string | Record<string, string[]>;
}

export interface MyProductsParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  status?: string;
  /** When true, append fetched products to existing list (for Load More) */
  append?: boolean;
}

function serializeParams(params: Record<string, any>): string {
  const sorted = Object.keys(params)
    .filter((k) => k !== 'append' && params[k] !== undefined && params[k] !== '' && params[k] !== 'all')
    .sort()
    .reduce((acc, k) => ({ ...acc, [k]: params[k] }), {});
  return JSON.stringify(sorted);
}

// Public listing state (for /wholesale/products)
interface PublicListingState {
  products: WholesaleProduct[];
  pagination: { page: number; totalPages: number; total: number };
  params: PublicListingParams;
  cacheKey: string;
  loading: boolean;
  error: string | null;
}

// My products state (for /wholesale/dashboard/products)
interface MyProductsState {
  products: WholesaleProduct[];
  pagination: { page: number; totalPages: number; total: number };
  params: MyProductsParams;
  cacheKey: string;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
}

interface WholesaleProductsState {
  publicListing: PublicListingState;
  myProducts: MyProductsState;
  crudLoading: boolean;
  crudError: string | null;
}

const initialPublicListing: PublicListingState = {
  products: [],
  pagination: { page: 1, totalPages: 1, total: 0 },
  params: {},
  cacheKey: '',
  loading: false,
  error: null,
};

const initialMyProducts: MyProductsState = {
  products: [],
  pagination: { page: 1, totalPages: 1, total: 0 },
  params: {},
  cacheKey: '',
  loading: false,
  loadingMore: false,
  error: null,
};

const initialState: WholesaleProductsState = {
  publicListing: initialPublicListing,
  myProducts: initialMyProducts,
  crudLoading: false,
  crudError: null,
};

// Thunk: Fetch public products (only fetches if params changed - cache)
export const fetchPublicProducts = createAsyncThunk<
  { products: WholesaleProduct[]; pagination: { page: number; totalPages: number; total: number } },
  // `append` keeps the products already on screen and adds the new page after
  // them, so "Load More" grows the list instead of replacing it.
  PublicListingParams & { force?: boolean; append?: boolean }
>(
  'wholesaleProducts/fetchPublic',
  async (params, { rejectWithValue, getState }) => {
    const { force, ...fetchParams } = params;
    const key = serializeParams({ ...fetchParams, force: undefined });
    const state = getState() as { wholesaleProducts: WholesaleProductsState };
    if (!force && state.wholesaleProducts.publicListing.cacheKey === key && state.wholesaleProducts.publicListing.products.length > 0) {
      return {
        products: state.wholesaleProducts.publicListing.products,
        pagination: state.wholesaleProducts.publicListing.pagination,
      };
    }
    try {
      const page = fetchParams.page ?? 1;
      const limit = fetchParams.limit ?? 24;
      let priceMin: number | undefined;
      let priceMax: number | undefined;
      if (fetchParams.priceMin !== undefined) priceMin = Number(fetchParams.priceMin);
      if (fetchParams.priceMax !== undefined) priceMax = Number(fetchParams.priceMax);
      if (typeof fetchParams.priceRange === 'string' && fetchParams.priceRange !== 'all') {
        if (fetchParams.priceRange.endsWith('-')) {
          priceMin = parseFloat(fetchParams.priceRange.replace('-', ''));
        } else {
          const [min, max] = fetchParams.priceRange.split('-').map(Number);
          if (!isNaN(min)) priceMin = min;
          if (!isNaN(max)) priceMax = max;
        }
      }
      let dynamicFiltersObj: Record<string, string[]> | undefined;
      if (fetchParams.dynamicFilters) {
        try {
          dynamicFiltersObj = typeof fetchParams.dynamicFilters === 'string'
            ? JSON.parse(fetchParams.dynamicFilters)
            : fetchParams.dynamicFilters;
        } catch {
          dynamicFiltersObj = undefined;
        }
      }
      const filters: any = {
        category: fetchParams.category,
        subcategoryId: fetchParams.subcategoryId,
        filter: fetchParams.filter,
        priceMin,
        priceMax,
        minOrder: fetchParams.minOrder ? Number(fetchParams.minOrder) : undefined,
        brandIds: fetchParams.brandIds ? fetchParams.brandIds.split(',').filter(Boolean) : undefined,
        rating: fetchParams.rating ? Number(fetchParams.rating) : undefined,
        inStock: fetchParams.inStock === 'true' ? true : undefined,
        packMode: fetchParams.packMode && fetchParams.packMode !== 'all' ? fetchParams.packMode : undefined,
        freeShipping: fetchParams.freeShipping === 'true' ? true : undefined,
        colors: fetchParams.colors ? fetchParams.colors.split(',').filter(Boolean) : undefined,
        sizes: fetchParams.sizes ? fetchParams.sizes.split(',').filter(Boolean) : undefined,
        dynamicFilters: dynamicFiltersObj,
      };
      const data = await productsApi.getAllProducts(
        page,
        limit,
        fetchParams.search,
        fetchParams.categoryId && fetchParams.categoryId !== 'all' ? fetchParams.categoryId : undefined,
        fetchParams.sortBy,
        filters
      ) as { products?: WholesaleProduct[]; pagination?: { total: number; totalPages: number; page: number } };
      const products = data.products || [];
      const pagination = data.pagination || { page: 1, totalPages: 1, total: 0 };
      return {
        products,
        pagination: {
          page: pagination.page ?? page,
          totalPages: pagination.totalPages ?? 1,
          total: pagination.total ?? 0,
        },
      };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch products');
    }
  }
);

// Thunk: Fetch my products (dashboard - only fetches if params changed)
export const fetchMyProducts = createAsyncThunk<
  { products: WholesaleProduct[]; pagination: { page: number; totalPages: number; total: number }; append?: boolean },
  MyProductsParams & { force?: boolean }
>(
  'wholesaleProducts/fetchMy',
  async (params, { rejectWithValue, getState }) => {
    const { force, append, ...fetchParams } = params;
    // Skip cache when appending (Load More)
    if (!append) {
      const key = serializeParams({ ...fetchParams, force: undefined });
      const state = getState() as { wholesaleProducts: WholesaleProductsState };
      if (!force && state.wholesaleProducts.myProducts.cacheKey === key && state.wholesaleProducts.myProducts.products.length > 0) {
        return {
          products: state.wholesaleProducts.myProducts.products,
          pagination: state.wholesaleProducts.myProducts.pagination,
        };
      }
    }
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) return rejectWithValue('Not authenticated');
      const page = fetchParams.page ?? 1;
      const limit = fetchParams.limit ?? 12;
      const response = await productsApi.getMyProducts(
        token,
        page,
        limit,
        fetchParams.search,
        fetchParams.categoryId !== 'all' ? fetchParams.categoryId : undefined,
        fetchParams.status !== 'all' ? fetchParams.status : undefined
      ) as { products?: WholesaleProduct[]; pagination?: { totalPages: number; total: number } };
      const products = response.products || [];
      const pagination = response.pagination || { totalPages: 1, total: 0 };
      return {
        products,
        pagination: {
          page,
          totalPages: pagination.totalPages ?? 1,
          total: pagination.total ?? 0,
        },
        append: !!append,
      };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch products');
    }
  }
);

// Thunk: Create product
export const createProduct = createAsyncThunk<
  WholesaleProduct,
  { data: any; accessToken: string }
>(
  'wholesaleProducts/create',
  async ({ data, accessToken }, { rejectWithValue }) => {
    try {
      const response = await productsApi.createProduct(data, accessToken) as WholesaleProduct;
      return response;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || error.message || 'Failed to create product'
      );
    }
  }
);

// Thunk: Update product
export const updateProduct = createAsyncThunk<
  WholesaleProduct,
  { productId: string; data: any; accessToken: string }
>(
  'wholesaleProducts/update',
  async ({ productId, data, accessToken }, { rejectWithValue }) => {
    try {
      const response = await productsApi.updateProduct(productId, data, accessToken) as WholesaleProduct;
      return response;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || error.message || 'Failed to update product'
      );
    }
  }
);

// Thunk: Delete product
export const deleteProduct = createAsyncThunk<
  string,
  { productId: string; accessToken: string }
>(
  'wholesaleProducts/delete',
  async ({ productId, accessToken }, { rejectWithValue }) => {
    try {
      await productsApi.deleteProduct(productId, accessToken);
      return productId;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || error.message || 'Failed to delete product'
      );
    }
  }
);

const slice = createSlice({
  name: 'wholesaleProducts',
  initialState,
  reducers: {
    clearPublicError: (state) => {
      state.publicListing.error = null;
    },
    clearMyProductsError: (state) => {
      state.myProducts.error = null;
    },
    clearCrudError: (state) => {
      state.crudError = null;
    },
    invalidatePublicCache: (state) => {
      state.publicListing.cacheKey = '';
    },
    invalidateMyProductsCache: (state) => {
      state.myProducts.cacheKey = '';
    },
  },
  extraReducers: (builder) => {
    // Fetch public products
    builder
      .addCase(fetchPublicProducts.pending, (state, action) => {
        const key = serializeParams(action.meta.arg);
        const cached = state.publicListing.cacheKey === key && !action.meta.arg.force;
        if (!cached && !action.meta.arg.append) {
          state.publicListing.loading = true;
          state.publicListing.error = null;
        }
      })
      .addCase(fetchPublicProducts.fulfilled, (state, action) => {
        state.publicListing.loading = false;
        if (action.meta.arg.append) {
          // Guard against duplicates if a page is requested twice.
          const seen = new Set(state.publicListing.products.map((item) => item.id));
          state.publicListing.products = [
            ...state.publicListing.products,
            ...action.payload.products.filter((item) => !seen.has(item.id)),
          ];
        } else {
          state.publicListing.products = action.payload.products;
        }
        state.publicListing.pagination = {
          ...action.payload.pagination,
          // Keep the real page/total; only the loaded count grows.
          page: action.payload.pagination.page,
        };
        state.publicListing.params = action.meta.arg;
        state.publicListing.cacheKey = serializeParams(action.meta.arg);
        state.publicListing.error = null;
      })
      .addCase(fetchPublicProducts.rejected, (state, action) => {
        state.publicListing.loading = false;
        state.publicListing.error = (action.payload as string) || 'Failed to fetch products';
      });

    // Fetch my products
    builder
      .addCase(fetchMyProducts.pending, (state, action) => {
        if (action.meta.arg.append) {
          state.myProducts.loadingMore = true;
          state.myProducts.error = null;
        } else {
          const key = serializeParams(action.meta.arg);
          const cached = state.myProducts.cacheKey === key && !action.meta.arg.force;
          if (!cached) {
            state.myProducts.loading = true;
            state.myProducts.error = null;
          }
        }
      })
      .addCase(fetchMyProducts.fulfilled, (state, action) => {
        state.myProducts.loading = false;
        state.myProducts.loadingMore = false;
        if (action.payload.append) {
          state.myProducts.products = [...state.myProducts.products, ...action.payload.products];
        } else {
          state.myProducts.products = action.payload.products;
        }
        state.myProducts.pagination = action.payload.pagination;
        state.myProducts.params = action.meta.arg;
        state.myProducts.cacheKey = serializeParams(action.meta.arg);
        state.myProducts.error = null;
      })
      .addCase(fetchMyProducts.rejected, (state, action) => {
        state.myProducts.loading = false;
        state.myProducts.loadingMore = false;
        state.myProducts.error = (action.payload as string) || 'Failed to fetch products';
      });

    // Create product
    builder
      .addCase(createProduct.pending, (state) => {
        state.crudLoading = true;
        state.crudError = null;
      })
      .addCase(createProduct.fulfilled, (state) => {
        state.crudLoading = false;
        state.crudError = null;
        state.myProducts.cacheKey = ''; // Invalidate so next fetch gets fresh data
      })
      .addCase(createProduct.rejected, (state, action) => {
        state.crudLoading = false;
        state.crudError = (action.payload as string) || 'Failed to create product';
      });

    // Update product
    builder
      .addCase(updateProduct.pending, (state) => {
        state.crudLoading = true;
        state.crudError = null;
      })
      .addCase(updateProduct.fulfilled, (state, action) => {
        state.crudLoading = false;
        state.crudError = null;
        const idx = state.myProducts.products.findIndex((p) => p.id === action.payload.id);
        if (idx >= 0) {
          state.myProducts.products[idx] = action.payload;
        }
      })
      .addCase(updateProduct.rejected, (state, action) => {
        state.crudLoading = false;
        state.crudError = (action.payload as string) || 'Failed to update product';
      });

    // Delete product
    builder
      .addCase(deleteProduct.pending, (state) => {
        state.crudLoading = true;
        state.crudError = null;
      })
      .addCase(deleteProduct.fulfilled, (state, action) => {
        state.crudLoading = false;
        state.crudError = null;
        state.myProducts.products = state.myProducts.products.filter((p) => p.id !== action.payload);
        state.myProducts.pagination.total = Math.max(0, (state.myProducts.pagination.total || 0) - 1);
      })
      .addCase(deleteProduct.rejected, (state, action) => {
        state.crudLoading = false;
        state.crudError = (action.payload as string) || 'Failed to delete product';
      });
  },
});

export const {
  clearPublicError,
  clearMyProductsError,
  clearCrudError,
  invalidatePublicCache,
  invalidateMyProductsCache,
} = slice.actions;

// Selectors
export const selectPublicProducts = (state: { wholesaleProducts: WholesaleProductsState }) =>
  state.wholesaleProducts.publicListing.products;
export const selectPublicPagination = (state: { wholesaleProducts: WholesaleProductsState }) =>
  state.wholesaleProducts.publicListing.pagination;
export const selectPublicLoading = (state: { wholesaleProducts: WholesaleProductsState }) =>
  state.wholesaleProducts.publicListing.loading;
export const selectPublicError = (state: { wholesaleProducts: WholesaleProductsState }) =>
  state.wholesaleProducts.publicListing.error;
export const selectPublicCacheKey = (state: { wholesaleProducts: WholesaleProductsState }) =>
  state.wholesaleProducts.publicListing.cacheKey;

export const selectMyProducts = (state: { wholesaleProducts: WholesaleProductsState }) =>
  state.wholesaleProducts.myProducts.products;
export const selectMyProductsPagination = (state: { wholesaleProducts: WholesaleProductsState }) =>
  state.wholesaleProducts.myProducts.pagination;
export const selectMyProductsLoading = (state: { wholesaleProducts: WholesaleProductsState }) =>
  state.wholesaleProducts.myProducts.loading;
export const selectMyProductsLoadingMore = (state: { wholesaleProducts: WholesaleProductsState }) =>
  state.wholesaleProducts.myProducts.loadingMore;
export const selectMyProductsError = (state: { wholesaleProducts: WholesaleProductsState }) =>
  state.wholesaleProducts.myProducts.error;

export const selectCrudLoading = (state: { wholesaleProducts: WholesaleProductsState }) =>
  state.wholesaleProducts.crudLoading;
export const selectCrudError = (state: { wholesaleProducts: WholesaleProductsState }) =>
  state.wholesaleProducts.crudError;

export default slice.reducer;

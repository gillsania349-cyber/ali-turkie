import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { productsApi } from '@/lib/api';
import { normalizeWholesaleProductList } from '@/lib/wholesale/product-list';
import { getWholesaleProductImageUrl, isDemoWholesaleProductName } from '@/lib/wholesale/product-images';

interface Product {
  id: string;
  name: string;
  slug: string;
  wholesale_price: number;
  sale_percentage?: number;
  rating?: number;
  review_count?: number;
  total_sold?: number;
  images?: Array<{
    id: string;
    image_url: string;
    is_primary: boolean;
    display_order: number;
  }>;
  wholesale_brands?: {
    display_name: string;
  };
}

interface PopularProductsState {
  products: Product[];
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
}

const initialState: PopularProductsState = {
  products: [],
  loading: false,
  error: null,
  lastFetched: null,
};

// Cache duration: 5 minutes
const CACHE_DURATION = 5 * 60 * 1000;

// Fetch popular products (best sold) from backend
export const fetchPopularProducts = createAsyncThunk<Product[], void>(
  'popularProducts/fetchPopularProducts',
  async () => {
    try {
      const data = await productsApi.getPopularProducts(24);
      return normalizeWholesaleProductList(data) as Product[];
    } catch {
      return [];
    }
  }
);

const popularProductsSlice = createSlice({
  name: 'popularProducts',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPopularProducts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPopularProducts.fulfilled, (state, action: PayloadAction<Product[]>) => {
        state.loading = false;
        state.products = normalizeWholesaleProductList(action.payload) as Product[];
        state.lastFetched = Date.now();
        state.error = null;
      })
      .addCase(fetchPopularProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch popular products';
        state.lastFetched = Date.now();
      });
  },
});

export const { clearError } = popularProductsSlice.actions;

// Selectors
function filterHomeCatalogProducts(list: Product[]): Product[] {
  return list.filter(
    (p) => !isDemoWholesaleProductName(p.name) && Boolean(getWholesaleProductImageUrl(p)),
  );
}

export const selectPopularProducts = (state: { popularProducts: PopularProductsState }) => {
  const list = state.popularProducts.products;
  const normalized = Array.isArray(list) ? list : (normalizeWholesaleProductList(list) as Product[]);
  return filterHomeCatalogProducts(normalized);
};
export const selectPopularProductsLoading = (state: { popularProducts: PopularProductsState }) =>
  state.popularProducts.loading;
export const selectPopularProductsError = (state: { popularProducts: PopularProductsState }) =>
  state.popularProducts.error;
export const shouldFetchPopularProducts = (state: { popularProducts: PopularProductsState }) => {
  const { lastFetched, products } = state.popularProducts;
  if (!lastFetched) return true;
  // Retry sooner when the last response was empty (e.g. backend was offline).
  const empty = !Array.isArray(products) || products.length === 0;
  const wait = empty ? 30_000 : CACHE_DURATION;
  return Date.now() - lastFetched > wait;
};

export default popularProductsSlice.reducer;


/** False until the first fetch completes, so the UI can show skeletons
 *  on the very first paint instead of an empty strip. */
export const selectPopularProductsInitialized = (state: { popularProducts: PopularProductsState }) =>
  state.popularProducts.lastFetched !== null;

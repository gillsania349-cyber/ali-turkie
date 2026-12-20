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

interface NewArrivalsState {
  products: Product[];
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
}

const initialState: NewArrivalsState = {
  products: [],
  loading: false,
  error: null,
  lastFetched: null,
};

// Cache duration: 5 minutes
const CACHE_DURATION = 5 * 60 * 1000;

// Fetch new arrivals from backend
export const fetchNewArrivals = createAsyncThunk<Product[], void>(
  'newArrivals/fetchNewArrivals',
  async () => {
    try {
      const data = await productsApi.getNewArrivals(24);
      return normalizeWholesaleProductList(data) as Product[];
    } catch {
      return [];
    }
  }
);

const newArrivalsSlice = createSlice({
  name: 'newArrivals',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNewArrivals.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchNewArrivals.fulfilled, (state, action: PayloadAction<Product[]>) => {
        state.loading = false;
        state.products = normalizeWholesaleProductList(action.payload) as Product[];
        state.lastFetched = Date.now();
        state.error = null;
      })
      .addCase(fetchNewArrivals.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch new arrivals';
        state.lastFetched = Date.now();
      });
  },
});

export const { clearError } = newArrivalsSlice.actions;

// Selectors
function filterHomeCatalogProducts(list: Product[]): Product[] {
  return list.filter(
    (p) => !isDemoWholesaleProductName(p.name) && Boolean(getWholesaleProductImageUrl(p)),
  );
}

export const selectNewArrivals = (state: { newArrivals: NewArrivalsState }) => {
  const list = state.newArrivals.products;
  const normalized = Array.isArray(list) ? list : (normalizeWholesaleProductList(list) as Product[]);
  return filterHomeCatalogProducts(normalized);
};
export const selectNewArrivalsLoading = (state: { newArrivals: NewArrivalsState }) =>
  state.newArrivals.loading;
export const selectNewArrivalsError = (state: { newArrivals: NewArrivalsState }) =>
  state.newArrivals.error;
export const shouldFetchNewArrivals = (state: { newArrivals: NewArrivalsState }) => {
  const { lastFetched, products } = state.newArrivals;
  if (!lastFetched) return true;
  const empty = !Array.isArray(products) || products.length === 0;
  const wait = empty ? 30_000 : CACHE_DURATION;
  return Date.now() - lastFetched > wait;
};

export default newArrivalsSlice.reducer;


/** False until the first fetch completes, so the UI can show skeletons
 *  on the very first paint instead of an empty strip. */
export const selectNewArrivalsInitialized = (state: { newArrivals: NewArrivalsState }) =>
  state.newArrivals.lastFetched !== null;

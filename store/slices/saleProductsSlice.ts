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

interface SaleProductsState {
  products: Product[];
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
}

const initialState: SaleProductsState = {
  products: [],
  loading: false,
  error: null,
  lastFetched: null,
};

// Cache duration: 5 minutes
const CACHE_DURATION = 5 * 60 * 1000;

// Fetch sale products from backend
export const fetchSaleProducts = createAsyncThunk<Product[], void>(
  'saleProducts/fetchSaleProducts',
  async () => {
    try {
      const data = await productsApi.getSaleProducts(24);
      return normalizeWholesaleProductList(data) as Product[];
    } catch {
      return [];
    }
  }
);

const saleProductsSlice = createSlice({
  name: 'saleProducts',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSaleProducts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSaleProducts.fulfilled, (state, action: PayloadAction<Product[]>) => {
        state.loading = false;
        state.products = normalizeWholesaleProductList(action.payload) as Product[];
        state.lastFetched = Date.now();
        state.error = null;
      })
      .addCase(fetchSaleProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch sale products';
        state.lastFetched = Date.now();
      });
  },
});

export const { clearError } = saleProductsSlice.actions;

// Selectors
function filterHomeCatalogProducts(list: Product[]): Product[] {
  return list.filter(
    (p) => !isDemoWholesaleProductName(p.name) && Boolean(getWholesaleProductImageUrl(p)),
  );
}

export const selectSaleProducts = (state: { saleProducts: SaleProductsState }) => {
  const list = state.saleProducts.products;
  const normalized = Array.isArray(list) ? list : (normalizeWholesaleProductList(list) as Product[]);
  return filterHomeCatalogProducts(normalized);
};
export const selectSaleProductsLoading = (state: { saleProducts: SaleProductsState }) =>
  state.saleProducts.loading;
export const selectSaleProductsError = (state: { saleProducts: SaleProductsState }) =>
  state.saleProducts.error;
export const shouldFetchSaleProducts = (state: { saleProducts: SaleProductsState }) => {
  const { lastFetched, products } = state.saleProducts;
  if (!lastFetched) return true;
  const empty = !Array.isArray(products) || products.length === 0;
  const wait = empty ? 30_000 : CACHE_DURATION;
  return Date.now() - lastFetched > wait;
};

export default saleProductsSlice.reducer;


/** False until the first fetch completes, so the UI can show skeletons
 *  on the very first paint instead of an empty strip. */
export const selectSaleProductsInitialized = (state: { saleProducts: SaleProductsState }) =>
  state.saleProducts.lastFetched !== null;

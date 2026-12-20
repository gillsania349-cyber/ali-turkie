import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { brandApi } from '@/lib/api';

interface FeaturedBrand {
  id: string;
  brandName: string;
  displayName: string;
  description?: string;
  country: string;
  contactEmail: string;
  phone?: string;
  website?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  category?: string;
  status: 'pending' | 'approved' | 'rejected';
  followersCount?: number;
  totalFollowers?: number;
  totalProducts?: number;
  rating?: number | null;
  ratingCount?: number;
  categoryName?: string;
}

interface FeaturedBrandsState {
  brands: FeaturedBrand[];
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
}

const initialState: FeaturedBrandsState = {
  brands: [],
  loading: false,
  error: null,
  lastFetched: null,
};

// Cache duration: 5 minutes
const CACHE_DURATION = 5 * 60 * 1000;

// Fetch featured brands (approved only) from backend
export const fetchFeaturedBrands = createAsyncThunk(
  'featuredBrands/fetchFeaturedBrands',
  async () => {
    try {
      // Public approved-brands endpoint — visible to logged-out visitors too.
      const data = (await brandApi.getApprovedBrands(1, 20)) as
        | { brands?: any[]; data?: any[] }
        | any[];

      // Handle different response formats
      if (data && !Array.isArray(data) && data.brands && Array.isArray(data.brands)) {
        return data.brands;
      }
      if (data && !Array.isArray(data) && data.data && Array.isArray(data.data)) {
        return data.data;
      }
      if (Array.isArray(data)) {
        return data;
      }
      return [];
    } catch {
      // Backend may be offline at startup — keep the page usable with an empty list.
      return [];
    }
  }
);

const featuredBrandsSlice = createSlice({
  name: 'featuredBrands',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFeaturedBrands.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFeaturedBrands.fulfilled, (state, action: PayloadAction<FeaturedBrand[]>) => {
        state.loading = false;
        // Filter to only show approved brands
        state.brands = action.payload.filter(brand => brand.status === 'approved');
        state.lastFetched = Date.now();
        state.error = null;
      })
      .addCase(fetchFeaturedBrands.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch featured brands';
        state.brands = [];
        state.lastFetched = Date.now();
      });
  },
});

export const { clearError } = featuredBrandsSlice.actions;

// Selectors
export const selectFeaturedBrands = (state: { featuredBrands: FeaturedBrandsState }) => 
  state.featuredBrands.brands;
export const selectFeaturedBrandsLoading = (state: { featuredBrands: FeaturedBrandsState }) => 
  state.featuredBrands.loading;
export const selectFeaturedBrandsError = (state: { featuredBrands: FeaturedBrandsState }) => 
  state.featuredBrands.error;
export const shouldFetchFeaturedBrands = (state: { featuredBrands: FeaturedBrandsState }) => {
  const { lastFetched, brands } = state.featuredBrands;
  if (!lastFetched) return true;
  const empty = !Array.isArray(brands) || brands.length === 0;
  const wait = empty ? 30_000 : CACHE_DURATION;
  return Date.now() - lastFetched > wait;
};

export default featuredBrandsSlice.reducer;


/** False until the first fetch completes, so the UI can show skeletons
 *  on the very first paint instead of an empty strip. */
export const selectFeaturedBrandsInitialized = (state: { featuredBrands: FeaturedBrandsState }) =>
  state.featuredBrands.lastFetched !== null;

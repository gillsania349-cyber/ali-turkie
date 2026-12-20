import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { favouritesApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';

// Types
export interface FavouriteProduct {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  wholesalePrice: number;
  salePercentage: number;
  minOrderQuantity: number;
  rating: number;
  reviewCount: number;
  favouritesCount: number;
  imageUrl: string | null;
  brandName: string;
}

export interface FavouriteItem {
  id: string;
  favouritedAt: string;
  product: FavouriteProduct;
  isFavourited: boolean;
}

interface FavouritesState {
  items: FavouriteItem[];
  favouritedIds: Set<string>;
  count: number;
  loading: boolean;
  error: string | null;
  isInitialized: boolean;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const initialState: FavouritesState = {
  items: [],
  favouritedIds: new Set(),
  count: 0,
  loading: false,
  error: null,
  isInitialized: false,
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  },
};

// Async thunks
export const fetchFavourites = createAsyncThunk(
  'favourites/fetchFavourites',
  async ({ page = 1, limit = 20 }: { page?: number; limit?: number } = {}, { rejectWithValue }) => {
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) {
        return { items: [], pagination: initialState.pagination };
      }

      const data = await favouritesApi.getUserFavourites(token, page, limit);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch favourites');
    }
  }
);

export const fetchFavouritesCount = createAsyncThunk(
  'favourites/fetchFavouritesCount',
  async (_, { rejectWithValue }) => {
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) {
        return { count: 0 };
      }

      const data = await favouritesApi.getFavouritesCount(token);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch favourites count');
    }
  }
);

export const toggleFavourite = createAsyncThunk(
  'favourites/toggleFavourite',
  async (productId: string, { rejectWithValue }) => {
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) {
        throw new Error('Please login to add to favourites');
      }

      const data = await favouritesApi.toggleFavourite(productId, token) as { isFavourited?: boolean };
      return { productId, ...data };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to toggle favourite');
    }
  }
);

export const addFavourite = createAsyncThunk(
  'favourites/addFavourite',
  async (productId: string, { rejectWithValue }) => {
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) {
        throw new Error('Please login to add to favourites');
      }

      const data = await favouritesApi.addFavourite(productId, token) as { isFavourited?: boolean };
      return { productId, ...data };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to add to favourites');
    }
  }
);

export const removeFavourite = createAsyncThunk(
  'favourites/removeFavourite',
  async (productId: string, { rejectWithValue }) => {
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) {
        throw new Error('Please login to remove from favourites');
      }

      const data = await favouritesApi.removeFavourite(productId, token) as { isFavourited?: boolean };
      return { productId, ...data };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to remove from favourites');
    }
  }
);

export const checkFavouriteBatch = createAsyncThunk(
  'favourites/checkFavouriteBatch',
  async (productIds: string[], { rejectWithValue }) => {
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) {
        return { favouritedIds: [] };
      }

      const data = await favouritesApi.checkFavouriteBatch(productIds, token);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to check favourites');
    }
  }
);

export const clearAllFavourites = createAsyncThunk(
  'favourites/clearAllFavourites',
  async (_, { rejectWithValue }) => {
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) {
        throw new Error('Please login to clear favourites');
      }

      await favouritesApi.clearAllFavourites(token);
      return {};
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to clear favourites');
    }
  }
);

const favouritesSlice = createSlice({
  name: 'favourites',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    resetFavourites: (state) => {
      state.items = [];
      state.favouritedIds = new Set();
      state.count = 0;
      state.isInitialized = false;
      state.pagination = initialState.pagination;
    },
    // Optimistic update for toggle
    optimisticToggle: (state, action: PayloadAction<string>) => {
      const productId = action.payload;
      const newFavouritedIds = new Set(state.favouritedIds);
      if (newFavouritedIds.has(productId)) {
        newFavouritedIds.delete(productId);
        state.count = Math.max(0, state.count - 1);
      } else {
        newFavouritedIds.add(productId);
        state.count += 1;
      }
      state.favouritedIds = newFavouritedIds;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch favourites
      .addCase(fetchFavourites.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFavourites.fulfilled, (state, action: PayloadAction<any>) => {
        state.loading = false;
        state.isInitialized = true;
        state.items = action.payload.favourites || [];
        state.pagination = action.payload.pagination || initialState.pagination;
        state.count = action.payload.pagination?.total || 0;

        // Build favouritedIds set from items
        state.favouritedIds = new Set(
          (action.payload.favourites || []).map((item: FavouriteItem) => item.product.id)
        );
      })
      .addCase(fetchFavourites.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        state.isInitialized = true;
      })

      // Fetch favourites count
      .addCase(fetchFavouritesCount.fulfilled, (state, action: PayloadAction<any>) => {
        state.count = action.payload.count || 0;
      })

      // Toggle favourite
      .addCase(toggleFavourite.pending, (state) => {
        state.error = null;
      })
      .addCase(toggleFavourite.fulfilled, (state, action: PayloadAction<any>) => {
        const { productId, isFavourited } = action.payload;

        // Create a new Set to trigger re-render
        const newFavouritedIds = new Set(state.favouritedIds);

        if (isFavourited) {
          newFavouritedIds.add(productId);
          state.count += 1;
        } else {
          newFavouritedIds.delete(productId);
          state.count = Math.max(0, state.count - 1);
          // Remove from items array if exists
          state.items = state.items.filter(item => item.product.id !== productId);
        }

        state.favouritedIds = newFavouritedIds;
      })
      .addCase(toggleFavourite.rejected, (state, action) => {
        state.error = action.payload as string;
      })

      // Add favourite
      .addCase(addFavourite.fulfilled, (state, action: PayloadAction<any>) => {
        const { productId } = action.payload;
        const newFavouritedIds = new Set(state.favouritedIds);
        newFavouritedIds.add(productId);
        state.favouritedIds = newFavouritedIds;
        state.count += 1;
      })
      .addCase(addFavourite.rejected, (state, action) => {
        state.error = action.payload as string;
      })

      // Remove favourite
      .addCase(removeFavourite.fulfilled, (state, action: PayloadAction<any>) => {
        const { productId } = action.payload;
        const newFavouritedIds = new Set(state.favouritedIds);
        newFavouritedIds.delete(productId);
        state.favouritedIds = newFavouritedIds;
        state.count = Math.max(0, state.count - 1);
        state.items = state.items.filter(item => item.product.id !== productId);
      })
      .addCase(removeFavourite.rejected, (state, action) => {
        state.error = action.payload as string;
      })

      // Check favourite batch
      .addCase(checkFavouriteBatch.fulfilled, (state, action: PayloadAction<any>) => {
        const { favouritedIds } = action.payload;
        // Create new Set and merge with existing favouritedIds
        const newFavouritedIds = new Set(state.favouritedIds);
        (favouritedIds || []).forEach((id: string) => {
          newFavouritedIds.add(id);
        });
        state.favouritedIds = newFavouritedIds;
      })

      // Clear all favourites
      .addCase(clearAllFavourites.fulfilled, (state) => {
        state.items = [];
        state.favouritedIds = new Set();
        state.count = 0;
        state.pagination = initialState.pagination;
      })
      .addCase(clearAllFavourites.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const { clearError, resetFavourites, optimisticToggle } = favouritesSlice.actions;

// Selectors
export const selectFavouriteItems = (state: { favourites: FavouritesState }) => state.favourites.items;
export const selectFavouritedIds = (state: { favourites: FavouritesState }) => state.favourites.favouritedIds;
export const selectFavouritesCount = (state: { favourites: FavouritesState }) => state.favourites.count;
export const selectFavouritesLoading = (state: { favourites: FavouritesState }) => state.favourites.loading;
export const selectFavouritesError = (state: { favourites: FavouritesState }) => state.favourites.error;
export const selectFavouritesIsInitialized = (state: { favourites: FavouritesState }) => state.favourites.isInitialized;
export const selectFavouritesPagination = (state: { favourites: FavouritesState }) => state.favourites.pagination;

// Check if a specific product is favourited
export const selectIsFavourited = (productId: string) => (state: { favourites: FavouritesState }) =>
  state.favourites.favouritedIds.has(productId);

export default favouritesSlice.reducer;

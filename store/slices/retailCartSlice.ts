import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { tokenStorage } from '@/lib/auth';
import type { RootState } from '@/store/store';

// Types
export interface RetailCartItemVariation {
  id: string;
  variation_type: string;
  name: string;
  value?: string;
}

export interface RetailCartItemProduct {
  id: string;
  name: string;
  slug: string;
  retailPrice: number;
  salePrice: number | null;
  status: string;
  stockQuantity: number;
  isDeleted: boolean;
  image: string | null;
  brand: {
    id: string;
    name: string;
    slug: string;
  } | null;
  variations?: RetailCartItemVariation[];
}

export interface RetailCartItem {
  id: string;
  productId: string;
  quantity: number;
  combinationKey: string | null;
  variationSelections: Record<string, string>;
  unitPrice: number | null;
  currentUnitPrice: number;
  itemTotal: number;
  availableStock: number;
  createdAt: string;
  updatedAt: string;
  product: RetailCartItemProduct | null;
}

export interface RetailCartSummary {
  subtotal: number;
  total: number;
  totalItems: number;
  totalPieces: number;
  itemCount: number;
}

export interface GuestRetailCartItem {
  productId: string;
  quantity: number;
  combinationKey?: string;
  unitPrice?: number;
  // Additional info for display
  productName?: string;
  productSlug?: string;
  productImage?: string;
  brandName?: string;
  variationSelections?: Record<string, string>;
  addedAt: number; // timestamp for expiry AND unique identification
}

interface RetailCartState {
  items: RetailCartItem[];
  guestItems: GuestRetailCartItem[];
  summary: RetailCartSummary;
  loading: boolean;
  error: string | null;
  isInitialized: boolean;
  // Per-item loading states for optimistic updates
  addingToCart: boolean;
  updatingItemIds: string[];
  removingItemIds: string[];
}

const initialState: RetailCartState = {
  items: [],
  guestItems: [],
  summary: {
    subtotal: 0,
    total: 0,
    totalItems: 0,
    totalPieces: 0,
    itemCount: 0,
  },
  loading: false,
  error: null,
  isInitialized: false,
  addingToCart: false,
  updatingItemIds: [],
  removingItemIds: [],
};

// Guest cart local storage helpers
const GUEST_CART_KEY = 'retail_guest_cart';
const GUEST_CART_EXPIRY_DAYS = 7;

const getGuestCartFromStorage = (): GuestRetailCartItem[] => {
  if (typeof window === 'undefined') return [];

  try {
    const stored = localStorage.getItem(GUEST_CART_KEY);
    if (!stored) return [];

    const { items, timestamp } = JSON.parse(stored);

    // Check if cart has expired (7 days)
    const expiryTime = GUEST_CART_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
    if (Date.now() - timestamp > expiryTime) {
      localStorage.removeItem(GUEST_CART_KEY);
      return [];
    }

    // Filter out individually expired items
    const validItems = items.filter((item: GuestRetailCartItem) => {
      const itemExpiryTime = GUEST_CART_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
      return Date.now() - item.addedAt < itemExpiryTime;
    });

    return validItems;
  } catch {
    return [];
  }
};

const saveGuestCartToStorage = (items: GuestRetailCartItem[]) => {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify({
      items,
      timestamp: Date.now(),
    }));
  } catch (error) {
    console.error('Failed to save guest cart to storage:', error);
  }
};

const clearGuestCartFromStorage = () => {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem(GUEST_CART_KEY);
  } catch (error) {
    console.error('Failed to clear guest cart from storage:', error);
  }
};

// API calls
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const getAuthHeaders = () => {
  const token = tokenStorage.getAccessToken();
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

// Async thunks
export const fetchRetailCart = createAsyncThunk(
  'retailCart/fetchCart',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_URL}/retail/cart`, {
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch cart');
      }

      return await response.json();
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch cart');
    }
  }
);

export const addToRetailCart = createAsyncThunk(
  'retailCart/addToCart',
  async (
    payload: {
      productId: string;
      quantity: number;
      combinationKey?: string;
      unitPrice?: number;
      // Extra info for guest cart display
      productName?: string;
      productSlug?: string;
      productImage?: string;
      brandName?: string;
      variationSelections?: Record<string, string>;
    },
    { rejectWithValue, getState }
  ) => {
    const token = tokenStorage.getAccessToken();

    // Guest user - add to localStorage
    if (!token) {
      return {
        isGuest: true,
        item: {
          productId: payload.productId,
          quantity: payload.quantity,
          combinationKey: payload.combinationKey,
          unitPrice: payload.unitPrice,
          productName: payload.productName,
          productSlug: payload.productSlug,
          productImage: payload.productImage,
          brandName: payload.brandName,
          variationSelections: payload.variationSelections,
          addedAt: Date.now(),
        },
      };
    }

    // Logged-in user - add to database
    try {
      const response = await fetch(`${API_URL}/retail/cart`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          productId: payload.productId,
          quantity: payload.quantity,
          combinationKey: payload.combinationKey,
          unitPrice: payload.unitPrice,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to add to cart');
      }

      return await response.json();
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to add to cart');
    }
  }
);

export const updateRetailCartItem = createAsyncThunk(
  'retailCart/updateCartItem',
  async (
    payload: { cartItemId: string; quantity: number },
    { rejectWithValue }
  ) => {
    try {
      const response = await fetch(`${API_URL}/retail/cart/${payload.cartItemId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ quantity: payload.quantity }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to update cart item');
      }

      return { cartItemId: payload.cartItemId, quantity: payload.quantity };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update cart item');
    }
  }
);

export const removeFromRetailCart = createAsyncThunk(
  'retailCart/removeFromCart',
  async (cartItemId: string, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_URL}/retail/cart/${cartItemId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error('Failed to remove from cart');
      }

      return { cartItemId };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to remove from cart');
    }
  }
);

export const clearRetailCart = createAsyncThunk(
  'retailCart/clearCart',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_URL}/retail/cart`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error('Failed to clear cart');
      }

      return await response.json();
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to clear cart');
    }
  }
);

export const syncGuestRetailCart = createAsyncThunk(
  'retailCart/syncGuestCart',
  async (_, { getState, rejectWithValue }) => {
    const state = getState() as { retailCart: RetailCartState };
    const guestItems = state.retailCart.guestItems;

    if (guestItems.length === 0) {
      return { items: [], summary: initialState.summary };
    }

    try {
      const response = await fetch(`${API_URL}/retail/cart/sync`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          items: guestItems.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
            combinationKey: item.combinationKey,
            unitPrice: item.unitPrice,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to sync cart');
      }

      return await response.json();
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to sync cart');
    }
  }
);

// Slice
const retailCartSlice = createSlice({
  name: 'retailCart',
  initialState,
  reducers: {
    initializeRetailCart: (state) => {
      const token = tokenStorage.getAccessToken();

      if (!token) {
        // Load guest cart from localStorage
        state.guestItems = getGuestCartFromStorage();
        state.summary = calculateGuestCartSummary(state.guestItems);
      }

      state.isInitialized = true;
    },
    addToGuestRetailCart: (state, action: PayloadAction<GuestRetailCartItem>) => {
      // If the item has a combinationKey (variation), always create a new entry
      // so that the same product with different variations appears as separate line items.
      // Items without variations can be merged by productId.
      if (action.payload.combinationKey) {
        // Always create a separate entry for items with variations
        state.guestItems.push(action.payload);
      } else {
        const existingIndex = state.guestItems.findIndex(
          item =>
            item.productId === action.payload.productId &&
            !item.combinationKey
        );

        if (existingIndex >= 0) {
          state.guestItems[existingIndex].quantity += action.payload.quantity;
        } else {
          state.guestItems.push(action.payload);
        }
      }

      saveGuestCartToStorage(state.guestItems);
      state.summary = calculateGuestCartSummary(state.guestItems);
    },
    updateGuestRetailCartItem: (
      state,
      action: PayloadAction<{ productId: string; combinationKey?: string; addedAt?: number; quantity: number }>
    ) => {
      // Use addedAt for unique identification when available (variation items)
      const index = action.payload.addedAt
        ? state.guestItems.findIndex(item => item.addedAt === action.payload.addedAt)
        : state.guestItems.findIndex(
          item =>
            item.productId === action.payload.productId &&
            item.combinationKey === action.payload.combinationKey
        );

      if (index >= 0) {
        state.guestItems[index].quantity = action.payload.quantity;
        saveGuestCartToStorage(state.guestItems);
        state.summary = calculateGuestCartSummary(state.guestItems);
      }
    },
    removeFromGuestRetailCart: (
      state,
      action: PayloadAction<{ productId: string; combinationKey?: string; addedAt?: number }>
    ) => {
      // Use addedAt for unique identification when available (variation items)
      if (action.payload.addedAt) {
        state.guestItems = state.guestItems.filter(
          item => item.addedAt !== action.payload.addedAt
        );
      } else {
        state.guestItems = state.guestItems.filter(
          item =>
            !(item.productId === action.payload.productId &&
              item.combinationKey === action.payload.combinationKey)
        );
      }
      saveGuestCartToStorage(state.guestItems);
      state.summary = calculateGuestCartSummary(state.guestItems);
    },
    clearGuestRetailCart: (state) => {
      state.guestItems = [];
      state.summary = initialState.summary;
      clearGuestCartFromStorage();
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch cart — only sets loading on initial fetch
      .addCase(fetchRetailCart.pending, (state) => {
        if (state.items.length === 0) {
          state.loading = true;
        }
        state.error = null;
      })
      .addCase(fetchRetailCart.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.summary = action.payload.summary;
      })
      .addCase(fetchRetailCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Add to cart — per-item loading
      .addCase(addToRetailCart.pending, (state) => {
        state.addingToCart = true;
        state.error = null;
      })
      .addCase(addToRetailCart.fulfilled, (state, action) => {
        state.addingToCart = false;

        if (action.payload.isGuest) {
          // Add to guest cart
          retailCartSlice.caseReducers.addToGuestRetailCart(state, {
            type: 'retailCart/addToGuestRetailCart',
            payload: action.payload.item,
          });
        }
        // For logged-in users, the component will refetch cart
      })
      .addCase(addToRetailCart.rejected, (state, action) => {
        state.addingToCart = false;
        state.error = action.payload as string;
      })
      // Update cart item — optimistic update with per-item loading
      .addCase(updateRetailCartItem.pending, (state, action) => {
        const { cartItemId, quantity } = action.meta.arg;
        state.updatingItemIds.push(cartItemId);
        state.error = null;
        // Optimistic update
        const item = state.items.find(i => i.id === cartItemId);
        if (item) {
          item.quantity = quantity;
          item.itemTotal = item.currentUnitPrice * quantity;
          state.summary = calculateCartSummary(state.items);
        }
      })
      .addCase(updateRetailCartItem.fulfilled, (state, action) => {
        state.updatingItemIds = state.updatingItemIds.filter(
          id => id !== action.payload.cartItemId
        );
      })
      .addCase(updateRetailCartItem.rejected, (state, action) => {
        const cartItemId = action.meta.arg.cartItemId;
        state.updatingItemIds = state.updatingItemIds.filter(id => id !== cartItemId);
        state.error = action.payload as string;
        // TODO: Rollback would require storing previous state
      })
      // Remove from cart — optimistic update with per-item loading
      .addCase(removeFromRetailCart.pending, (state, action) => {
        const cartItemId = action.meta.arg;
        state.removingItemIds.push(cartItemId);
        state.error = null;
        // Optimistic removal
        state.items = state.items.filter(item => item.id !== cartItemId);
        state.summary = calculateCartSummary(state.items);
      })
      .addCase(removeFromRetailCart.fulfilled, (state, action) => {
        state.removingItemIds = state.removingItemIds.filter(
          id => id !== action.payload.cartItemId
        );
      })
      .addCase(removeFromRetailCart.rejected, (state, action) => {
        const cartItemId = action.meta.arg;
        state.removingItemIds = state.removingItemIds.filter(id => id !== cartItemId);
        state.error = action.payload as string;
        // Item was already removed optimistically — refetch to restore
      })
      // Clear cart
      .addCase(clearRetailCart.pending, (state) => {
        state.error = null;
      })
      .addCase(clearRetailCart.fulfilled, (state) => {
        state.items = [];
        state.summary = initialState.summary;
      })
      .addCase(clearRetailCart.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Sync guest cart
      .addCase(syncGuestRetailCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(syncGuestRetailCart.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.summary = action.payload.summary;
        state.guestItems = [];
        clearGuestCartFromStorage();
      })
      .addCase(syncGuestRetailCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

// Helper functions
function calculateCartSummary(items: RetailCartItem[]): RetailCartSummary {
  const subtotal = items.reduce((sum, item) => sum + item.itemTotal, 0);
  return {
    subtotal,
    total: subtotal, // For retail, total = subtotal (no tax/shipping added yet)
    totalItems: items.length,
    totalPieces: items.reduce((sum, item) => sum + item.quantity, 0),
    itemCount: items.length,
  };
}

function calculateGuestCartSummary(items: GuestRetailCartItem[]): RetailCartSummary {
  const subtotal = items.reduce((sum, item) => sum + (item.unitPrice || 0) * item.quantity, 0);
  return {
    subtotal,
    total: subtotal, // For retail, total = subtotal (no tax/shipping added yet)
    totalItems: items.length,
    totalPieces: items.reduce((sum, item) => sum + item.quantity, 0),
    itemCount: items.length,
  };
}

export const {
  initializeRetailCart,
  addToGuestRetailCart,
  updateGuestRetailCartItem,
  removeFromGuestRetailCart,
  clearGuestRetailCart,
} = retailCartSlice.actions;

// Selectors
export const selectRetailCartItems = (state: RootState) => state.retailCart.items;
export const selectGuestRetailCartItems = (state: RootState) => state.retailCart.guestItems;
export const selectRetailCartSummary = (state: RootState) => state.retailCart.summary;
export const selectRetailCartLoading = (state: RootState) => state.retailCart.loading;
export const selectRetailCartIsInitialized = (state: RootState) => state.retailCart.isInitialized;
export const selectRetailCartError = (state: RootState) => state.retailCart.error;
export const selectRetailAddingToCart = (state: RootState) => state.retailCart.addingToCart;
export const selectRetailUpdatingItemIds = (state: RootState) => state.retailCart.updatingItemIds;
export const selectRetailRemovingItemIds = (state: RootState) => state.retailCart.removingItemIds;

export default retailCartSlice.reducer;

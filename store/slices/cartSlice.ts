import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { cartApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';

// Types
export interface CartItemVariation {
  id: string;
  variation_type: string;
  name: string;
  value?: string;
}

export interface CartItemProduct {
  id: string;
  name: string;
  slug: string;
  wholesalePrice: number;
  salePercentage?: number;
  vatRate?: number | null;
  status: string;
  stockQuantity: number;
  isDeleted: boolean;
  image: string | null;
  /** Seller minimum order quantity in pieces */
  minOrderQuantity?: number;
  brand: {
    id: string;
    name: string;
    slug: string;
  } | null;
}

export interface CartItemPackSize {
  id: string;
  label: string;
  quantity: number;
  packPrice: number;
  unitPrice: number;
  isAvailable: boolean;
  variations?: CartItemVariation[];
}

export interface CartItem {
  id: string;
  productId: string;
  packSizeId: string | null;
  quantity: number;
  selectedVariations: Record<string, number>;
  unitPrice: number | null;
  packPrice: number | null;
  currentUnitPrice: number;
  currentPackPrice: number;
  itemTotal: number;
  createdAt: string;
  updatedAt: string;
  product: CartItemProduct | null;
  packSize: CartItemPackSize | null;
}

export interface CartSummary {
  subtotal: number;
  totalItems: number;
  totalPieces: number;
  itemCount: number;
}

export interface GuestCartItem {
  productId: string;
  packSizeId?: string;
  quantity: number;
  selectedVariations?: Record<string, number>;
  unitPrice?: number;
  packPrice?: number;
  vatRate?: number;
  // Additional info for display
  productName?: string;
  productSlug?: string;
  productImage?: string;
  brandName?: string;
  packLabel?: string;
  packQuantity?: number;
  /** Seller MOQ in pieces — used for cart/checkout messaging */
  minOrderQuantity?: number;
  addedAt: number; // timestamp for expiry
}

interface CartState {
  items: CartItem[];
  guestItems: GuestCartItem[];
  summary: CartSummary;
  loading: boolean;
  addingToCart: boolean;
  updatingItemIds: string[];
  removingItemIds: string[];
  error: string | null;
  isInitialized: boolean;
}

const initialState: CartState = {
  items: [],
  guestItems: [],
  summary: {
    subtotal: 0,
    totalItems: 0,
    totalPieces: 0,
    itemCount: 0,
  },
  loading: false,
  addingToCart: false,
  updatingItemIds: [],
  removingItemIds: [],
  error: null,
  isInitialized: false,
};

// Guest cart local storage helpers
const GUEST_CART_KEY = 'wholesale_guest_cart';
const GUEST_CART_EXPIRY_DAYS = 7;

const getGuestCartFromStorage = (): GuestCartItem[] => {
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
    const validItems = items.filter((item: GuestCartItem) => {
      const itemExpiryTime = GUEST_CART_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
      return Date.now() - item.addedAt < itemExpiryTime;
    });

    return validItems;
  } catch {
    return [];
  }
};

const saveGuestCartToStorage = (items: GuestCartItem[]) => {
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
  localStorage.removeItem(GUEST_CART_KEY);
};

// Calculate guest cart summary
const calculateGuestCartSummary = (items: GuestCartItem[]): CartSummary => {
  const subtotal = items.reduce((sum, item) => {
    const price = item.packPrice || 0;
    return sum + price * item.quantity;
  }, 0);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  const totalPieces = items.reduce((sum, item) => {
    const packQty = item.packQuantity || 1;
    return sum + item.quantity * packQty;
  }, 0);

  return {
    subtotal,
    totalItems,
    totalPieces,
    itemCount: items.length,
  };
};

// Async thunks
export const fetchCart = createAsyncThunk(
  'cart/fetchCart',
  async (_, { rejectWithValue }) => {
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) {
        // Return guest cart from local storage
        const guestItems = getGuestCartFromStorage();
        return { isGuest: true, guestItems };
      }

      const data = await cartApi.getCart(token) as { items?: CartItem[]; summary?: CartSummary };
      return { isGuest: false, data };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch cart');
    }
  }
);

export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async (
    payload: {
      productId: string;
      packSizeId?: string;
      quantity: number;
      selectedVariations?: Record<string, number>;
      unitPrice?: number;
      packPrice?: number;
      vatRate?: number;
      // For guest cart display
      productName?: string;
      productSlug?: string;
      productImage?: string;
      brandName?: string;
      packLabel?: string;
      packQuantity?: number;
      minOrderQuantity?: number;
    },
    { getState, rejectWithValue }
  ) => {
    try {
      const token = tokenStorage.getAccessToken();

      if (!token) {
        // Add to guest cart (local storage)
        const guestItems = getGuestCartFromStorage();

        // When selectedVariations are provided, always create separate entries
        // (e.g., same pack with Red vs Blue = separate cart items)
        const hasVariations = payload.selectedVariations && Object.keys(payload.selectedVariations).length > 0;

        if (!hasVariations) {
          // No variations: check if same product+pack exists and merge
          const existingIndex = guestItems.findIndex(
            (item) =>
              item.productId === payload.productId &&
              item.packSizeId === payload.packSizeId &&
              (!item.selectedVariations || Object.keys(item.selectedVariations).length === 0)
          );

          if (existingIndex >= 0) {
            guestItems[existingIndex].quantity += payload.quantity;
            if (payload.minOrderQuantity != null) {
              guestItems[existingIndex].minOrderQuantity = payload.minOrderQuantity;
            }
            saveGuestCartToStorage(guestItems);
            return { isGuest: true, guestItems };
          }
        }

        // Add new item (always for items with variations, or first-time for items without)
        guestItems.push({
          productId: payload.productId,
          packSizeId: payload.packSizeId,
          quantity: payload.quantity,
          selectedVariations: payload.selectedVariations,
          unitPrice: payload.unitPrice,
          packPrice: payload.packPrice,
          vatRate: payload.vatRate,
          productName: payload.productName,
          productSlug: payload.productSlug,
          productImage: payload.productImage,
          brandName: payload.brandName,
          packLabel: payload.packLabel,
          packQuantity: payload.packQuantity,
          minOrderQuantity: payload.minOrderQuantity,
          addedAt: Date.now(),
        });

        saveGuestCartToStorage(guestItems);
        return { isGuest: true, guestItems };
      }

      // Add to database cart
      const data = await cartApi.addToCart(
        {
          productId: payload.productId,
          packSizeId: payload.packSizeId,
          quantity: payload.quantity,
          selectedVariations: payload.selectedVariations,
          unitPrice: payload.unitPrice,
          packPrice: payload.packPrice,
        },
        token
      ) as { items?: CartItem[]; summary?: CartSummary };

      return { isGuest: false, data };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to add to cart');
    }
  }
);

export const updateCartItem = createAsyncThunk(
  'cart/updateCartItem',
  async (
    payload: {
      cartItemId: string;
      quantity?: number;
      selectedVariations?: Record<string, number>;
    },
    { rejectWithValue }
  ) => {
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) {
        throw new Error('Must be logged in to update cart');
      }

      const data = await cartApi.updateCartItem(
        payload.cartItemId,
        {
          quantity: payload.quantity,
          selectedVariations: payload.selectedVariations,
        },
        token
      );

      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update cart item');
    }
  }
);

export const removeCartItem = createAsyncThunk(
  'cart/removeCartItem',
  async (cartItemId: string, { rejectWithValue }) => {
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) {
        throw new Error('Must be logged in to remove cart item');
      }

      const data = await cartApi.removeCartItem(cartItemId, token);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to remove cart item');
    }
  }
);

export const removeGuestCartItem = createAsyncThunk(
  'cart/removeGuestCartItem',
  async (
    payload: { productId: string; packSizeId?: string; addedAt?: number },
    { rejectWithValue }
  ) => {
    try {
      const guestItems = getGuestCartFromStorage();
      const filteredItems = guestItems.filter((item) => {
        // When addedAt is provided, use it as the unique identifier
        if (payload.addedAt && item.addedAt) {
          return item.addedAt !== payload.addedAt;
        }
        // Fallback to productId + packSizeId match
        return !(item.productId === payload.productId &&
          item.packSizeId === payload.packSizeId);
      });
      saveGuestCartToStorage(filteredItems);
      return filteredItems;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to remove guest cart item');
    }
  }
);

export const updateGuestCartItem = createAsyncThunk(
  'cart/updateGuestCartItem',
  async (
    payload: {
      productId: string;
      packSizeId?: string;
      quantity: number;
      selectedVariations?: Record<string, number>;
      addedAt?: number;
    },
    { rejectWithValue }
  ) => {
    try {
      const guestItems = getGuestCartFromStorage();
      const itemIndex = guestItems.findIndex((item) => {
        // When addedAt is provided, use it as the unique identifier
        if (payload.addedAt && item.addedAt) {
          return item.addedAt === payload.addedAt;
        }
        // Fallback to productId + packSizeId match
        return item.productId === payload.productId &&
          item.packSizeId === payload.packSizeId;
      });

      if (itemIndex >= 0) {
        guestItems[itemIndex].quantity = payload.quantity;
        if (payload.selectedVariations !== undefined) {
          guestItems[itemIndex].selectedVariations = payload.selectedVariations;
        }
        saveGuestCartToStorage(guestItems);
      }

      return guestItems;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update guest cart item');
    }
  }
);

export const clearCart = createAsyncThunk(
  'cart/clearCart',
  async (_, { rejectWithValue }) => {
    try {
      const token = tokenStorage.getAccessToken();

      if (!token) {
        // Clear guest cart
        clearGuestCartFromStorage();
        return { isGuest: true };
      }

      await cartApi.clearCart(token);
      return { isGuest: false };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to clear cart');
    }
  }
);

export const syncGuestCartToDatabase = createAsyncThunk(
  'cart/syncGuestCartToDatabase',
  async (_, { rejectWithValue }) => {
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) {
        throw new Error('Must be logged in to sync cart');
      }

      const guestItems = getGuestCartFromStorage();
      if (guestItems.length === 0) {
        // No guest items to sync, just fetch current cart
        const data = await cartApi.getCart(token);
        return data;
      }

      // Sync guest items to database
      const itemsToSync = guestItems.map((item) => ({
        productId: item.productId,
        packSizeId: item.packSizeId,
        quantity: item.quantity,
        selectedVariations: item.selectedVariations,
        unitPrice: item.unitPrice,
        packPrice: item.packPrice,
      }));

      const data = await cartApi.syncCart(itemsToSync, token);

      // Clear guest cart after successful sync
      clearGuestCartFromStorage();

      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to sync cart');
    }
  }
);

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    initializeGuestCart: (state) => {
      const guestItems = getGuestCartFromStorage();
      state.guestItems = guestItems;
      state.summary = calculateGuestCartSummary(guestItems);
      state.isInitialized = true;
    },
    setCartFromAuth: (state, action: PayloadAction<any>) => {
      // Called when auth verification returns cart data
      if (action.payload) {
        state.items = action.payload.items || [];
        state.summary = action.payload.summary || initialState.summary;
        state.guestItems = [];
        state.isInitialized = true;
      }
    },
    resetCart: (state) => {
      state.items = [];
      state.guestItems = [];
      state.summary = initialState.summary;
      state.isInitialized = false;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch cart
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.loading = false;
        state.isInitialized = true;

        if (action.payload.isGuest) {
          state.guestItems = action.payload.guestItems || [];
          state.items = [];
          state.summary = calculateGuestCartSummary(action.payload.guestItems || []);
        } else {
          state.items = action.payload.data?.items || [];
          state.summary = action.payload.data?.summary || initialState.summary;
          state.guestItems = [];
        }
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        state.isInitialized = true;
      })

      // Add to cart
      .addCase(addToCart.pending, (state) => {
        state.addingToCart = true;
        state.error = null;
      })
      .addCase(addToCart.fulfilled, (state, action) => {
        state.addingToCart = false;

        if (action.payload.isGuest) {
          state.guestItems = action.payload.guestItems || [];
          state.summary = calculateGuestCartSummary(action.payload.guestItems || []);
        } else {
          state.items = action.payload.data?.items || [];
          state.summary = action.payload.data?.summary || initialState.summary;
        }
      })
      .addCase(addToCart.rejected, (state, action) => {
        state.addingToCart = false;
        state.error = action.payload as string;
      })

      // Update cart item — no loading skeleton, just track which item is updating
      .addCase(updateCartItem.pending, (state, action) => {
        const cartItemId = action.meta.arg.cartItemId;
        if (!state.updatingItemIds.includes(cartItemId)) {
          state.updatingItemIds.push(cartItemId);
        }
        state.error = null;
      })
      .addCase(updateCartItem.fulfilled, (state, action: PayloadAction<any>) => {
        state.updatingItemIds = [];
        state.items = action.payload?.items || [];
        state.summary = action.payload?.summary || initialState.summary;
      })
      .addCase(updateCartItem.rejected, (state, action) => {
        state.updatingItemIds = [];
        state.error = action.payload as string;
      })

      // Remove cart item — no loading skeleton, just track which item is being removed
      .addCase(removeCartItem.pending, (state, action) => {
        const cartItemId = action.meta.arg;
        if (!state.removingItemIds.includes(cartItemId)) {
          state.removingItemIds.push(cartItemId);
        }
        state.error = null;
      })
      .addCase(removeCartItem.fulfilled, (state, action: PayloadAction<any>) => {
        state.removingItemIds = [];
        state.items = action.payload?.items || [];
        state.summary = action.payload?.summary || initialState.summary;
      })
      .addCase(removeCartItem.rejected, (state, action) => {
        state.removingItemIds = [];
        state.error = action.payload as string;
      })

      // Remove guest cart item
      .addCase(removeGuestCartItem.fulfilled, (state, action: PayloadAction<GuestCartItem[]>) => {
        state.guestItems = action.payload;
        state.summary = calculateGuestCartSummary(action.payload);
      })

      // Update guest cart item
      .addCase(updateGuestCartItem.fulfilled, (state, action: PayloadAction<GuestCartItem[]>) => {
        state.guestItems = action.payload;
        state.summary = calculateGuestCartSummary(action.payload);
      })

      // Clear cart
      .addCase(clearCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(clearCart.fulfilled, (state, action) => {
        state.loading = false;
        state.items = [];
        state.guestItems = [];
        state.summary = initialState.summary;
      })
      .addCase(clearCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Sync guest cart to database
      .addCase(syncGuestCartToDatabase.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(syncGuestCartToDatabase.fulfilled, (state, action: PayloadAction<any>) => {
        state.loading = false;
        state.items = action.payload?.items || [];
        state.summary = action.payload?.summary || initialState.summary;
        state.guestItems = []; // Clear guest items after sync
      })
      .addCase(syncGuestCartToDatabase.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError, initializeGuestCart, setCartFromAuth, resetCart } = cartSlice.actions;

// Selectors
export const selectCartItems = (state: { cart: CartState }) => state.cart.items;
export const selectGuestCartItems = (state: { cart: CartState }) => state.cart.guestItems;
export const selectCartSummary = (state: { cart: CartState }) => state.cart.summary;
export const selectCartLoading = (state: { cart: CartState }) => state.cart.loading;
export const selectCartError = (state: { cart: CartState }) => state.cart.error;
export const selectCartIsInitialized = (state: { cart: CartState }) => state.cart.isInitialized;
export const selectAddingToCart = (state: { cart: CartState }) => state.cart.addingToCart;
export const selectUpdatingItemIds = (state: { cart: CartState }) => state.cart.updatingItemIds;
export const selectRemovingItemIds = (state: { cart: CartState }) => state.cart.removingItemIds;

// Get all cart items (either logged-in or guest)
export const selectAllCartItems = (state: { cart: CartState }) => {
  const token = typeof window !== 'undefined' ? tokenStorage.getAccessToken() : null;
  return token ? state.cart.items : state.cart.guestItems;
};

// Get cart item count (distinct items)
export const selectCartItemCount = (state: { cart: CartState }) => state.cart.summary.itemCount;

// Get total cart items quantity (sum of all quantities)
export const selectCartTotalItems = (state: { cart: CartState }) => state.cart.summary.totalItems;

// Get total cart value
export const selectCartTotal = (state: { cart: CartState }) => state.cart.summary.subtotal;

export default cartSlice.reducer;

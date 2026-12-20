import { configureStore } from '@reduxjs/toolkit';
import { enableMapSet } from 'immer';
import categoriesReducer from './slices/categoriesSlice';
import featuredBrandsReducer from './slices/featuredBrandsSlice';
import popularProductsReducer from './slices/popularProductsSlice';
import newArrivalsReducer from './slices/newArrivalsSlice';
import saleProductsReducer from './slices/saleProductsSlice';
import wholesaleProductsReducer from './slices/wholesaleProductsSlice';
import cartReducer from './slices/cartSlice';
import retailCartReducer from './slices/retailCartSlice';
import favouritesReducer from './slices/favouritesSlice';
import socialUiReducer from './slices/socialUiSlice';

enableMapSet();

export const store = configureStore({
  reducer: {
    categories: categoriesReducer,
    featuredBrands: featuredBrandsReducer,
    popularProducts: popularProductsReducer,
    newArrivals: newArrivalsReducer,
    saleProducts: saleProductsReducer,
    wholesaleProducts: wholesaleProductsReducer,
    cart: cartReducer,
    retailCart: retailCartReducer,
    favourites: favouritesReducer,
    socialUi: socialUiReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore Set-backed state and hydrate payloads that intentionally carry Sets.
        ignoredPaths: [
          'favourites.favouritedIds',
          'socialUi.likedPosts',
          'socialUi.likedProducts',
          'socialUi.savedPosts',
          'socialUi.savedProducts',
          'socialUi.viewedStories',
          'socialUi.viewedReels',
          'socialUi.readNotifications',
          'socialUi.followedUsers',
        ],
        ignoredActions: [
          'favourites/fetchFavourites/fulfilled',
          'favourites/checkFavouriteBatch/fulfilled',
          'socialUi/hydrateSocialUiState',
        ],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

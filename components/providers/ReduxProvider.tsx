'use client';

import { Provider } from 'react-redux';
import { store } from '@/store/store';
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { initializeRetailCart, fetchRetailCart } from '@/store/slices/retailCartSlice';
import { tokenStorage } from '@/lib/auth';

function CartInitializer() {
  const dispatch = useDispatch();

  useEffect(() => {
    // Initialize retail cart on app load (loads guest cart from localStorage)
    dispatch(initializeRetailCart());
    
    // Check if user has token and fetch their cart
    const token = tokenStorage.getAccessToken();
    if (token) {
      dispatch(fetchRetailCart() as any);
    }

    // Listen for storage changes (login/logout events in other tabs)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'sb-access-token' || e.key === 'sb-refresh-token') {
        const newToken = tokenStorage.getAccessToken();
        if (newToken) {
          dispatch(fetchRetailCart() as any);
        } else {
          dispatch(initializeRetailCart());
        }
      }
    };

    // Custom event for same-window auth changes
    const handleAuthChange = () => {
      const token = tokenStorage.getAccessToken();
      if (token) {
        dispatch(fetchRetailCart() as any);
      } else {
        dispatch(initializeRetailCart());
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('authChange', handleAuthChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('authChange', handleAuthChange);
    };
  }, [dispatch]);

  return null;
}

export function ReduxProvider({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <CartInitializer />
      {children}
    </Provider>
  );
}


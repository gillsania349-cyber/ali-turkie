'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { tokenStorage } from '@/lib/auth';
import { authApi, cartApi } from '@/lib/api';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '@/store/store';
import {
  setCartFromAuth,
  resetCart,
  syncGuestCartToDatabase,
  initializeGuestCart,
} from '@/store/slices/cartSlice';

interface User {
  id: string;
  name: string | null;
  email: string | null;
  isAdmin: boolean;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (accessToken: string, refreshToken: string, userInfo?: { name?: string; email?: string }) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const dispatch = useDispatch<AppDispatch>();

  // Fetch cart data from backend
  const fetchCartData = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      // Initialize guest cart from local storage
      dispatch(initializeGuestCart());
      return;
    }

    try {
      const cartData: any = await cartApi.getCart(token);
      dispatch(setCartFromAuth(cartData));
    } catch (error) {
      console.error('Failed to fetch cart:', error);
      // Still set empty cart to mark as initialized
      dispatch(setCartFromAuth({ items: [], summary: { subtotal: 0, totalItems: 0, totalPieces: 0, itemCount: 0 } }));
    }
  }, [dispatch]);

  // Fetch user data from backend (includes isAdmin)
  const fetchUserData = async (): Promise<User | null> => {
    const token = tokenStorage.getAccessToken();
    if (!token) return null;

    try {
      const response: any = await authApi.getMe(token);
      if (response.user) {
        return {
          id: response.user.id || '',
          name: tokenStorage.getUserName(),
          email: tokenStorage.getUserEmail() || response.user.email || null,
          isAdmin: response.user.user_metadata?.isAdmin === true || response.user.user_metadata?.role === 'admin',
        };
      }
    } catch (error: any) {
      // Only clear tokens if it's a 401 (unauthorized) error
      // Other errors (network, 500, etc.) shouldn't log the user out
      if (error?.status === 401) {
        tokenStorage.clearTokens();
      }
      // Return null but don't clear tokens for other errors
    }
    return null;
  };

  // Initialize auth state
  useEffect(() => {
    const initAuth = async () => {
      const isAuth = tokenStorage.isAuthenticated();
      if (isAuth) {
        // Don't refresh token immediately on init - just fetch user data
        // Token refresh will happen automatically via interceptor if needed
        const userData = await fetchUserData();
        setUser(userData);
        // Fetch cart data for authenticated user
        await fetchCartData();
      } else {
        setUser(null);
        // Initialize guest cart from local storage
        dispatch(initializeGuestCart());
      }
      setIsLoading(false);
    };

    initAuth();

    // Listen for auth changes
    const handleAuthChange = async () => {
      const isAuth = tokenStorage.isAuthenticated();
      if (isAuth) {
        const userData = await fetchUserData();
        setUser(userData);
      } else {
        setUser(null);
      }
    };

    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('authChange', handleAuthChange);

    return () => {
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('authChange', handleAuthChange);
    };
  }, [fetchCartData, dispatch]);

  const login = async (accessToken: string, refreshToken: string, userInfo?: { name?: string; email?: string }) => {
    tokenStorage.setTokens(accessToken, refreshToken, userInfo);

    // Fetch user data from backend (includes isAdmin)
    const userData = await fetchUserData();
    setUser(userData);

    // Sync guest cart to database (this will merge with any existing cart)
    dispatch(syncGuestCartToDatabase());

    // Trigger event for other components
    window.dispatchEvent(new Event('authChange'));
  };

  const logout = () => {
    tokenStorage.clearTokens();
    setUser(null);
    // Reset cart state on logout
    dispatch(resetCart());
    // Initialize guest cart from local storage (will be empty)
    dispatch(initializeGuestCart());
    window.dispatchEvent(new Event('authChange'));
  };

  const refreshUser = async () => {
    if (tokenStorage.isAuthenticated()) {
      const userData = await fetchUserData();
      setUser(userData);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

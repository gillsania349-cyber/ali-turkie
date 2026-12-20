'use client';

// Token storage utilities
export const tokenStorage = {
  getAccessToken: (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('access_token');
  },

  getRefreshToken: (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('refresh_token');
  },

  setTokens: (accessToken: string, refreshToken: string, userInfo?: { name?: string; email?: string }) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('refresh_token', refreshToken);
    if (userInfo) {
      if (userInfo.name) localStorage.setItem('user_name', userInfo.name);
      if (userInfo.email) localStorage.setItem('user_email', userInfo.email);
    }
    // Keep SSR-friendly auth cookies in sync with client tokens.
    void fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken, refreshToken }),
    }).catch(() => {});
  },

  clearTokens: () => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_name');
    localStorage.removeItem('user_email');
    void fetch('/api/auth/session', { method: 'DELETE' }).catch(() => {});
  },

  isAuthenticated: (): boolean => {
    return !!tokenStorage.getAccessToken();
  },

  getUserName: (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('user_name');
  },

  getUserEmail: (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('user_email');
  },

  getUserId: (): string | null => {
    if (typeof window === 'undefined') return null;
    const token = tokenStorage.getAccessToken();
    if (!token) return null;
    
    try {
      // JWT tokens have 3 parts separated by dots
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      const payload = JSON.parse(jsonPayload);
      return payload.sub || null; // 'sub' is the standard JWT claim for user ID
    } catch (error) {
      console.error('Failed to decode token:', error);
      return null;
    }
  },
};

'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { sapi } from '@/lib/social2/api';
import type { Counts, Me } from '@/lib/social2/types';

type Theme = 'light' | 'dark' | 'system';

type Ctx = {
  me: Me | null;
  meLoading: boolean;
  counts: Counts;
  refresh: () => Promise<void>;
  setMe: (me: Me) => void;
  theme: Theme;
  resolvedTheme: 'light' | 'dark';
  setTheme: (t: Theme) => void;
  /** Returns true when signed in; otherwise sends the visitor to log in and back. */
  requireAuth: () => boolean;
};

const EMPTY: Counts = { messages: 0, notifications: 0, tasks: 0, cart: 0, swap_offers: 0, lessons: 0 };
const SocialCtx = createContext<Ctx | null>(null);
const THEME_KEY = 'gp_social_theme';

export function SocialProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [me, setMe] = useState<Me | null>(null);
  const [meLoading, setMeLoading] = useState(true);
  const [counts, setCounts] = useState<Counts>(EMPTY);
  const [theme, setThemeState] = useState<Theme>('light');
  const [systemDark, setSystemDark] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(THEME_KEY) as Theme | null;
      if (stored === 'light' || stored === 'dark' || stored === 'system') setThemeState(stored);
    } catch {
      /* storage unavailable */
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => setSystemDark(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    try {
      localStorage.setItem(THEME_KEY, t);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setMe(null);
      setCounts(EMPTY);
      setMeLoading(false);
      return;
    }
    try {
      const [m, c] = await Promise.all([sapi.me(), sapi.counts()]);
      setMe(m);
      setCounts(c);
    } catch {
      /* keep previous */
    } finally {
      setMeLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isLoading) return;
    void refresh();
  }, [isLoading, refresh, pathname]);

  // Badges stay fresh while the tab is open.
  useEffect(() => {
    if (!isAuthenticated) return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') sapi.counts().then(setCounts).catch(() => {});
    }, 30_000);
    return () => clearInterval(id);
  }, [isAuthenticated]);

  const requireAuth = useCallback(() => {
    if (isAuthenticated) return true;
    const back = typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/social';
    router.push(`/auth/login?redirect=${encodeURIComponent(back)}`);
    return false;
  }, [isAuthenticated, router]);

  const value = useMemo<Ctx>(
    () => ({
      me,
      meLoading: meLoading || isLoading,
      counts,
      refresh,
      setMe,
      theme,
      resolvedTheme: theme === 'system' ? (systemDark ? 'dark' : 'light') : theme,
      setTheme,
      requireAuth,
    }),
    [me, meLoading, isLoading, counts, refresh, theme, systemDark, setTheme, requireAuth],
  );

  return <SocialCtx.Provider value={value}>{children}</SocialCtx.Provider>;
}

export function useSocial() {
  const ctx = useContext(SocialCtx);
  if (!ctx) throw new Error('useSocial must be used inside SocialProvider');
  return ctx;
}

'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  LOCALE_STORAGE_KEY,
  translate,
  type MessageKey,
  type SiteLocale,
} from '@/lib/i18n/messages';

interface LocaleContextValue {
  locale: SiteLocale;
  ready: boolean;
  setLocale: (locale: SiteLocale) => void;
  t: (key: MessageKey) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function readStoredLocale(): SiteLocale {
  if (typeof window === 'undefined') return 'en';
  const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
  return stored === 'tr' ? 'tr' : 'en';
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<SiteLocale>('en');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const next = readStoredLocale();
    setLocaleState(next);
    document.documentElement.lang = next;
    setReady(true);
  }, []);

  const setLocale = useCallback((next: SiteLocale) => {
    // Fade the page out while the text swaps, so the half-translated frame and the
    // width changes aren't seen. AutoTranslate clears this once the new language is in.
    const root = document.documentElement;
    if (root.lang !== next) {
      root.setAttribute('data-i18n-pending', '');
      window.setTimeout(() => root.removeAttribute('data-i18n-pending'), 1500);
    }
    setLocaleState(next);
    window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    document.documentElement.lang = next;
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      ready,
      setLocale,
      t: (key) => translate(locale, key),
    }),
    [locale, ready, setLocale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    return {
      locale: 'en' as SiteLocale,
      ready: true,
      setLocale: () => {},
      t: (key: MessageKey) => translate('en', key),
    };
  }
  return ctx;
}

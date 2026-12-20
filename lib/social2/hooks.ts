'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import type { Loc } from './format';

/** `t(en, tr)` — inline bilingual strings, like the rest of the site (useUi). */
export function useT() {
  const { locale } = useLocale();
  const t = useCallback((en: string, tr: string) => (locale === 'tr' ? tr : en), [locale]);
  return { t, locale: locale as Loc };
}

const cache = new Map<string, unknown>();

/**
 * Small stale-while-revalidate hook. Data is cached per key for the session,
 * so going back to a page shows it instantly and refreshes in the background.
 */
export function useData<T>(key: string | null, fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | undefined>(() => (key ? (cache.get(key) as T | undefined) : undefined));
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(key) && !cache.has(key ?? ''));
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const seq = useRef(0);

  const reload = useCallback(async () => {
    if (!key) return;
    const n = ++seq.current;
    try {
      const fresh = await fetcherRef.current();
      if (n !== seq.current) return;
      cache.set(key, fresh);
      setData(fresh);
      setError(null);
    } catch (e) {
      if (n !== seq.current) return;
      setError(e);
    } finally {
      if (n === seq.current) setLoading(false);
    }
  }, [key]);

  useEffect(() => {
    if (!key) {
      setData(undefined);
      setLoading(false);
      return;
    }
    const cached = cache.get(key) as T | undefined;
    setData(cached);
    setLoading(cached === undefined);
    void reload();
  }, [key, reload]);

  const mutate = useCallback(
    (next: T | ((prev: T | undefined) => T)) => {
      setData((prev) => {
        const value = typeof next === 'function' ? (next as (p: T | undefined) => T)(prev) : next;
        if (key) cache.set(key, value);
        return value;
      });
    },
    [key],
  );

  return { data, error, loading, reload, mutate };
}

export function invalidate(prefix: string) {
  for (const k of [...cache.keys()]) if (k.startsWith(prefix)) cache.delete(k);
}

export function useDebounced<T>(value: T, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

export function useMediaQuery(query: string) {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

/** A boolean flag kept in localStorage (e.g. a dismissed card). Reads safely during SSR. */
export function useLocalFlag(key: string): [boolean, (v: boolean) => void] {
  const subscribe = useCallback(
    (cb: () => void) => {
      const on = (e: StorageEvent) => e.key === key && cb();
      window.addEventListener('storage', on);
      window.addEventListener(`gp-flag:${key}`, cb);
      return () => {
        window.removeEventListener('storage', on);
        window.removeEventListener(`gp-flag:${key}`, cb);
      };
    },
    [key],
  );
  const value = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key) === '1';
      } catch {
        return false;
      }
    },
    () => true,
  );
  const set = useCallback(
    (v: boolean) => {
      try {
        if (v) localStorage.setItem(key, '1');
        else localStorage.removeItem(key);
      } catch {
        /* storage unavailable */
      }
      window.dispatchEvent(new Event(`gp-flag:${key}`));
    },
    [key],
  );
  return [value, set];
}

/** The current time, fixed for the life of the component (keeps render pure). */
export function useNow() {
  const [now] = useState(() => Date.now());
  return now;
}

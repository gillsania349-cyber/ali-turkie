'use client';

import { useEffect, useState } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import type { SiteLocale } from '@/lib/i18n/messages';
import { shouldTranslate } from '@/lib/i18n/translate-catalog';

const STORAGE_KEY = 'gedikpascha-catalog-i18n';
const cache = new Map<string, string>();
const listeners = new Set<() => void>();
const pending = new Set<string>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let storageLoaded = false;

function cacheKey(locale: SiteLocale, text: string) {
  return `${locale}:${text}`;
}

function loadStorage() {
  if (storageLoaded || typeof window === 'undefined') return;
  storageLoaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, string>;
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'string') cache.set(key, value);
    }
  } catch {
    /* ignore broken cache */
  }
}

function saveStorage() {
  try {
    const entries = [...cache.entries()].slice(-400);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    /* quota */
  }
}

function notify() {
  listeners.forEach((listener) => listener());
}

function scheduleFlush(locale: SiteLocale) {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flush(locale);
  }, 80);
}

async function flush(locale: SiteLocale) {
  const texts = [...pending].slice(0, 20);
  texts.forEach((text) => pending.delete(text));
  if (!texts.length) return;
  try {
    const response = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts, target: locale }),
    });
    if (!response.ok) return;
    const data = (await response.json()) as { translations?: Record<string, string> };
    for (const [text, translated] of Object.entries(data.translations ?? {})) {
      cache.set(cacheKey(locale, text), translated);
    }
    saveStorage();
    notify();
    if (pending.size) scheduleFlush(locale);
  } catch {
    /* keep the stored text until the next visit */
  }
}

export function requestCatalogTranslation(text: string, locale: SiteLocale) {
  loadStorage();
  const trimmed = text.trim();
  if (!trimmed) return;
  if (cache.has(cacheKey(locale, trimmed))) return;
  if (!shouldTranslate(trimmed, locale)) {
    cache.set(cacheKey(locale, trimmed), trimmed);
    return;
  }
  pending.add(trimmed);
  scheduleFlush(locale);
}

export function readCatalogTranslation(text: string, locale: SiteLocale): string {
  loadStorage();
  const trimmed = text.trim();
  if (!trimmed) return text;
  return cache.get(cacheKey(locale, trimmed)) ?? text;
}

export function useTranslatedText(text: string | null | undefined): string {
  const { locale, ready } = useLocale();
  const source = text ?? '';
  const [shown, setShown] = useState(source);

  useEffect(() => {
    if (!ready) return;
    const sync = () => setShown(readCatalogTranslation(source, locale));
    sync();
    requestCatalogTranslation(source, locale);
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, [source, locale, ready]);

  return shown;
}

export function TranslatedText({
  text,
  className,
}: {
  text?: string | null;
  className?: string;
}) {
  const shown = useTranslatedText(text);
  return <span className={className}>{shown}</span>;
}

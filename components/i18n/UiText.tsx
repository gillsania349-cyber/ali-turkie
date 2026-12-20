'use client';

import { useCallback } from 'react';
import { useLocale } from '@/contexts/LocaleContext';

export function useUi() {
  const { locale } = useLocale();
  return useCallback((en: string, tr: string) => (locale === 'tr' ? tr : en), [locale]);
}

export function UiText({ en, tr }: { en: string; tr: string }) {
  const text = useUi()(en, tr);
  return <>{text}</>;
}

export function localizeUnits(text: string, locale: 'en' | 'tr'): string {
  if (locale !== 'en') return text;
  return text.replace(/koli/gi, 'packs').replace(/adet/gi, 'pcs');
}

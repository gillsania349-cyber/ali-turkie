'use client';

import { useLocale } from '@/contexts/LocaleContext';
import type { SiteLocale } from '@/lib/i18n/messages';

const OPTIONS: { id: SiteLocale; label: string }[] = [
  { id: 'en', label: 'EN' },
  { id: 'tr', label: 'TR' },
];

export default function LanguageSwitcher({
  tone = 'light',
}: {
  tone?: 'light' | 'dark';
}) {
  const { locale, setLocale, t } = useLocale();

  return (
    <div
      role="group"
      aria-label={t('lang.label')}
      className={`inline-flex items-center rounded-full border text-[11px] font-bold overflow-hidden ${
        tone === 'dark'
          ? 'border-white/30 bg-white/10'
          : 'border-[#e3e3e3] bg-white'
      }`}
    >
      {OPTIONS.map((option) => {
        const active = locale === option.id;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => setLocale(option.id)}
            aria-pressed={active}
            className={`px-2.5 py-1 transition-colors ${
              active
                ? tone === 'dark'
                  ? 'bg-white text-[#111114]'
                  : 'bg-[#1A1A1F] text-white'
                : tone === 'dark'
                  ? 'text-white/80 hover:text-white'
                  : 'text-[#6b6b72] hover:text-[#111114]'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

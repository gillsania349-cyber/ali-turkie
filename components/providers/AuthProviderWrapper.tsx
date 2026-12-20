'use client';

import { AuthProvider } from '@/contexts/AuthContext';
import { LocaleProvider } from '@/contexts/LocaleContext';
import AutoTranslate from '@/components/i18n/AutoTranslate';

export function AuthProviderWrapper({ children }: { children: React.ReactNode }) {
  return (
    <LocaleProvider>
      <AutoTranslate />
      <AuthProvider>{children}</AuthProvider>
    </LocaleProvider>
  );
}

import type { ReactNode } from 'react';
import SiteHeaderShell from '@/components/site/SiteHeaderShell';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <SiteHeaderShell world={null}>{children}</SiteHeaderShell>;
}

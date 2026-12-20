'use client';

import { usePathname } from 'next/navigation';
import SellerShell from '@/components/dashboard/SellerShell';

// Pages rebuilt on the shared dashboard UI bring no padding of their own.
const SHARED = [/^\/retail\/dashboard\/?$/, /^\/retail\/dashboard\/orders/, /^\/retail\/dashboard\/products(\/new)?\/?$/];

export default function RetailDashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';
  return (
    <SellerShell section="retail" padded={SHARED.some((r) => r.test(pathname))}>
      {children}
    </SellerShell>
  );
}

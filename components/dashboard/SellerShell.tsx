'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import SellerSidebar from '@/components/dashboard/SellerSidebar';

/** Seller dashboard frame: sign-in guard, sidebar and the light canvas. */
export default function SellerShell({
  section,
  children,
  padded = true,
}: {
  section: 'wholesale' | 'retail';
  children: ReactNode;
  padded?: boolean;
}) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname() || `/${section}/dashboard`;

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace(`/auth/login?redirect=${encodeURIComponent(pathname)}`);
  }, [isAuthenticated, isLoading, pathname, router]);

  const showCanvas = !isLoading && isAuthenticated;

  return (
    <div className="seller-shell min-h-screen bg-[#F8FAFC]">
      <SellerSidebar section={section} />
      <main className="min-w-0 pt-14 lg:ml-64 lg:pt-0">
        {!showCanvas ? (
          <div className="flex min-h-[60vh] items-center justify-center">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#0F172A]" />
          </div>
        ) : padded ? (
          <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}

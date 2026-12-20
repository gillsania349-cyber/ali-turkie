'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { tokenStorage } from '@/lib/auth';
import SellerPayoutsView from '@/components/payments/SellerPayoutsView';

export default function RetailPayoutsPage() {
  const router = useRouter();

  useEffect(() => {
    if (!tokenStorage.getAccessToken()) {
      router.push('/auth/login?redirect=/retail/dashboard/payouts');
    }
  }, [router]);

  // The retail dashboard layout already provides the sidebar + main wrapper.
  return <SellerPayoutsView accent="purple" title="Payouts" />;
}

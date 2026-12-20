'use client';

import SellerShell from '@/components/dashboard/SellerShell';
import SellerRfqs from '@/components/dashboard/SellerRfqs';

export default function WholesaleSellerRfqsPage() {
  return (
    <SellerShell section="wholesale">
      <SellerRfqs />
    </SellerShell>
  );
}

'use client';

import SellerShell from '@/components/dashboard/SellerShell';
import SellerOverview from '@/components/dashboard/SellerOverview';

export default function WholesaleDashboardPage() {
  return (
    <SellerShell section="wholesale">
      <SellerOverview section="wholesale" />
    </SellerShell>
  );
}

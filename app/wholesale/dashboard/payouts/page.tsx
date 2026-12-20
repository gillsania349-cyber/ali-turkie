'use client';

import SellerShell from '@/components/dashboard/SellerShell';
import SellerPayoutsView from '@/components/payments/SellerPayoutsView';

export default function WholesalePayoutsPage() {
  return (
    <SellerShell section="wholesale">
      <SellerPayoutsView accent="blue" title="Payouts" />
    </SellerShell>
  );
}

'use client';

import SellerShell from '@/components/dashboard/SellerShell';
import SellerMessages from '@/components/dashboard/SellerMessages';

export default function WholesaleMessagesPage() {
  return (
    <SellerShell section="wholesale">
      <SellerMessages section="wholesale" />
    </SellerShell>
  );
}

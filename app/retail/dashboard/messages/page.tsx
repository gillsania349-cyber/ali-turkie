'use client';

import SellerShell from '@/components/dashboard/SellerShell';
import SellerMessages from '@/components/dashboard/SellerMessages';

export default function RetailMessagesPage() {
  return (
    <SellerShell section="retail">
      <SellerMessages section="retail" />
    </SellerShell>
  );
}

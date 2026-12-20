'use client';

import SellerShell from '@/components/dashboard/SellerShell';
import { SellerOrdersList } from '@/components/dashboard/SellerOrders';

export default function WholesaleSellerOrdersPage() {
  return (
    <SellerShell section="wholesale">
      <SellerOrdersList section="wholesale" />
    </SellerShell>
  );
}

'use client';

import SellerShell from '@/components/dashboard/SellerShell';
import { SellerProductsTable } from '@/components/dashboard/SellerProducts';

export default function WholesaleSellerProductsPage() {
  return (
    <SellerShell section="wholesale">
      <SellerProductsTable section="wholesale" />
    </SellerShell>
  );
}

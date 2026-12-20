'use client';

import { useParams } from 'next/navigation';
import SellerShell from '@/components/dashboard/SellerShell';
import { SellerOrderDetail } from '@/components/dashboard/SellerOrders';

export default function WholesaleSellerOrderPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <SellerShell section="wholesale">
      <SellerOrderDetail section="wholesale" id={id} />
    </SellerShell>
  );
}

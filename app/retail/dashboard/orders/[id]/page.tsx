'use client';

import { useParams } from 'next/navigation';
import { SellerOrderDetail } from '@/components/dashboard/SellerOrders';

export default function RetailSellerOrderPage() {
  const { id } = useParams<{ id: string }>();
  return <SellerOrderDetail section="retail" id={id} />;
}

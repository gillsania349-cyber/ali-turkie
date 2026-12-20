'use client';

import SellerShell from '@/components/dashboard/SellerShell';
import SellerNotifications from '@/components/dashboard/SellerNotifications';

export default function WholesaleNotificationsPage() {
  return (
    <SellerShell section="wholesale">
      <SellerNotifications section="wholesale" />
    </SellerShell>
  );
}

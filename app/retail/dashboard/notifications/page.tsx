'use client';

import SellerShell from '@/components/dashboard/SellerShell';
import SellerNotifications from '@/components/dashboard/SellerNotifications';

export default function RetailNotificationsPage() {
  return (
    <SellerShell section="retail">
      <SellerNotifications section="retail" />
    </SellerShell>
  );
}

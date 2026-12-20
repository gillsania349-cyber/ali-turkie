'use client';

import { Suspense } from 'react';
import SellerShell from '@/components/dashboard/SellerShell';
import AccountPageClient from '@/app/wholesale/account/AccountPageClient';

/** Seller applications, inside the seller panel. */
export default function PanelApplicationsPage() {
  return (
    <SellerShell section="wholesale">
      <Suspense fallback={<div className="min-h-[50vh]" />}>
        <AccountPageClient embedded fixedTab="applications" />
      </Suspense>
    </SellerShell>
  );
}

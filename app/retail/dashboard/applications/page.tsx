'use client';

import { Suspense } from 'react';
import SellerShell from '@/components/dashboard/SellerShell';
import AccountPageClient from '@/app/wholesale/account/AccountPageClient';

/** Seller applications, inside the seller panel. */
export default function PanelApplicationsPage() {
  return (
    <SellerShell section="retail">
      <Suspense fallback={<div className="min-h-[50vh]" />}>
        <div className="wholesale-theme">
          <AccountPageClient embedded fixedTab="applications" />
        </div>
      </Suspense>
    </SellerShell>
  );
}

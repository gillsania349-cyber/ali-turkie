'use client';

import { Suspense } from 'react';
import SellerShell from '@/components/dashboard/SellerShell';
import AccountPageClient from '@/app/wholesale/account/AccountPageClient';

/** Saved details, inside the seller panel. */
export default function PanelSavedDetailsPage() {
  return (
    <SellerShell section="retail">
      <Suspense fallback={<div className="min-h-[50vh]" />}>
        <div className="wholesale-theme">
          <AccountPageClient embedded fixedTab="details" />
        </div>
      </Suspense>
    </SellerShell>
  );
}

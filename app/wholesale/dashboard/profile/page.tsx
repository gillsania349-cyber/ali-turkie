'use client';

import { Suspense } from 'react';
import SellerShell from '@/components/dashboard/SellerShell';
import AccountPageClient from '@/app/wholesale/account/AccountPageClient';

/** Saved details, inside the seller panel. */
export default function PanelSavedDetailsPage() {
  return (
    <SellerShell section="wholesale">
      <Suspense fallback={<div className="min-h-[50vh]" />}>
        <AccountPageClient embedded fixedTab="details" />
      </Suspense>
    </SellerShell>
  );
}

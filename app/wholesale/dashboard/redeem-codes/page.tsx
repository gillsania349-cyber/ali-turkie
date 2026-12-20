'use client';

import SellerShell from '@/components/dashboard/SellerShell';
import SellerRedeemCodes from '@/components/dashboard/SellerRedeemCodes';

export default function WholesaleRedeemCodesPage() {
  return (
    <SellerShell section="wholesale" padded={false}>
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <SellerRedeemCodes section="wholesale" />
      </div>
    </SellerShell>
  );
}

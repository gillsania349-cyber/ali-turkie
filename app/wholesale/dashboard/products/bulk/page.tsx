'use client';

import SellerShell from '@/components/dashboard/SellerShell';
import SellerBulkImport from '@/components/dashboard/SellerBulkImport';

export default function WholesaleBulkImportPage() {
  return (
    <SellerShell section="wholesale">
      <SellerBulkImport section="wholesale" />
    </SellerShell>
  );
}

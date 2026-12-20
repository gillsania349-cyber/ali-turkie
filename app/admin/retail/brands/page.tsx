'use client';

import { Suspense } from 'react';
import AdminBrandsBoard from '@/components/admin/AdminBrandsBoard';

export default function AdminRetailBrandsPage() {
  return (
    <Suspense fallback={null}>
      <AdminBrandsBoard kind="retail" />
    </Suspense>
  );
}

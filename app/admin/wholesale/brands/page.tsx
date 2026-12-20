'use client';

import { Suspense } from 'react';
import AdminBrandsBoard from '@/components/admin/AdminBrandsBoard';

export default function AdminWholesaleBrandsPage() {
  return (
    <Suspense fallback={null}>
      <AdminBrandsBoard kind="wholesale" />
    </Suspense>
  );
}

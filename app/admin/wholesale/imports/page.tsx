'use client';

import { Suspense } from 'react';
import AdminImportsBoard from '@/components/admin/AdminImportsBoard';

export default function AdminWholesaleImportsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#64748B]">Loading bulk uploads…</div>}>
      <AdminImportsBoard kind="wholesale" />
    </Suspense>
  );
}

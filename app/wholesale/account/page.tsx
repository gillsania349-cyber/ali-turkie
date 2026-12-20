import { Suspense } from 'react';
import AccountPageClient from './AccountPageClient';

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAFAFA]" />}>
      <AccountPageClient />
    </Suspense>
  );
}

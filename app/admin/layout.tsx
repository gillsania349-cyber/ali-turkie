'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminSidebar, { AdminIdentity } from '@/components/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuth();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated || !user?.isAdmin) {
        router.push('/');
      } else {
        setIsChecking(false);
      }
    }
  }, [isAuthenticated, user, isLoading, router]);

  if (isLoading || isChecking) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#18181B] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm text-[#64748B]">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user?.isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#F4F7FB]">
      <AdminSidebar />
      <div className="min-h-screen lg:ml-64">
        <header className="sticky top-0 z-20 hidden items-center justify-end gap-3 border-b border-[#E2E8F0]/80 bg-[#F4F7FB]/95 px-6 py-3 backdrop-blur lg:flex lg:px-8">
          <AdminIdentity />
        </header>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}


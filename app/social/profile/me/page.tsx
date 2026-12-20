'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSocial } from '@/components/social2/SocialContext';

export default function MyProfileRedirect() {
  const { me, meLoading, requireAuth } = useSocial();
  const router = useRouter();
  useEffect(() => {
    if (meLoading) return;
    if (me) router.replace(`/social/profile/${me.username}`);
    else requireAuth();
  }, [me, meLoading, router, requireAuth]);
  return null;
}

'use client';

import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { syncFavsWithAccount } from '@/lib/retail/favs';

/** Once signed in, merges this browser's favourites with the account's list. */
export default function RetailFavsSync() {
  const { isAuthenticated } = useAuth();
  useEffect(() => {
    if (isAuthenticated) void syncFavsWithAccount();
  }, [isAuthenticated]);
  return null;
}

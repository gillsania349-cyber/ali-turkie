'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { brandApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export type SellerStatus = {
  /** Any wholesale brand registration exists (pending or approved). */
  wholesaleRegistered: boolean;
  wholesaleApproved: boolean;
  retailRegistered: boolean;
  retailApproved: boolean;
};

const NONE: SellerStatus = {
  wholesaleRegistered: false,
  wholesaleApproved: false,
  retailRegistered: false,
  retailApproved: false,
};

/** Same lookups the old wholesale and retail navbars did, shared by the new header. */
export function useSellerStatus(): SellerStatus {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [status, setStatus] = useState<SellerStatus>(NONE);

  useEffect(() => {
    if (isLoading) return;
    let cancelled = false;
    const check = async () => {
      const token = tokenStorage.getAccessToken();
      if (!isAuthenticated || !user || !token) {
        if (!cancelled) setStatus(NONE);
        return;
      }
      const next = { ...NONE };
      try {
        const brand = (await brandApi.getMyBrand(token)) as { status?: string; message?: string } | null;
        if (brand && typeof brand === 'object' && brand.status) {
          next.wholesaleRegistered = true;
          next.wholesaleApproved = String(brand.status).toLowerCase().trim() === 'approved';
        }
      } catch {
        /* no wholesale brand */
      }
      try {
        const res = await fetch(`${API}/retail-brands/my-brand`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const brand = await res.json();
          if (brand?.id) {
            next.retailRegistered = true;
            next.retailApproved = brand.status === 'approved';
          }
        }
      } catch {
        /* no retail brand */
      }
      if (!cancelled) setStatus(next);
    };
    check();
    const onAuth = () => check();
    window.addEventListener('authChange', onAuth);
    return () => {
      cancelled = true;
      window.removeEventListener('authChange', onAuth);
    };
  }, [isAuthenticated, user, isLoading]);

  return status;
}

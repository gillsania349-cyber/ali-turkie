'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { tokenStorage } from '@/lib/auth';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface FollowButtonProps {
  brandId: string;
  className?: string;
}

/** Follow / unfollow a wholesale store; saved on the buyer's account (Favourites › Stores). */
export default function FollowButton({ brandId, className }: FollowButtonProps) {
  const router = useRouter();
  const [following, setFollowing] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!token || !brandId) return;
    let cancelled = false;
    fetch(`${API}/wholesale/favourite-brands/${brandId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d) setFollowing(Boolean(d.isFavourite ?? d.favourite ?? d.following));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [brandId]);

  const toggle = async (e: React.MouseEvent) => {
    // Cards are links; following must not open the store.
    e.preventDefault();
    e.stopPropagation();
    const token = tokenStorage.getAccessToken();
    if (!token) {
      router.push(`/auth/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    const next = !following;
    setFollowing(next);
    setBusy(true);
    try {
      const res = await fetch(next ? `${API}/wholesale/favourite-brands` : `${API}/wholesale/favourite-brands/${brandId}`, {
        method: next ? 'POST' : 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: next ? JSON.stringify({ brandId }) : undefined,
      });
      if (!res.ok) setFollowing(!next);
    } catch {
      setFollowing(!next);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={following}
      className={className ?? `text-sm font-medium ${following ? 'text-[#64748B]' : 'text-[#18181B] hover:text-[#0F172A]'}`}
    >
      {following ? 'Following' : 'Follow'}
    </button>
  );
}

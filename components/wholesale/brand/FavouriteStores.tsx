'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { tokenStorage } from '@/lib/auth';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

type Store = { id: string; brandName: string; displayName: string; logoUrl: string | null; country: string | null; totalProducts: number };

/** Stores the buyer saved with the heart on a store page. Hidden when there are none. */
export default function FavouriteStores() {
  const [stores, setStores] = useState<Store[]>([]);

  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    let cancelled = false;
    fetch(`${API}/wholesale/favourite-brands`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => !cancelled && setStores(d?.brands || []))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const remove = async (id: string) => {
    setStores((list) => list.filter((s) => s.id !== id));
    await fetch(`${API}/wholesale/favourite-brands/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenStorage.getAccessToken() || ''}` },
    }).catch(() => undefined);
  };

  if (!stores.length) return null;

  return (
    <section className="mb-8" aria-labelledby="fav-stores">
      <h2 id="fav-stores" className="mb-3 text-lg font-semibold text-[#0F172A]">
        Favourite stores <span className="text-sm font-normal text-[#64748B]">({stores.length})</span>
      </h2>
      <div className="flex gap-3 overflow-x-auto pb-1">
        {stores.map((s) => (
          <div key={s.id} className="group relative flex w-64 shrink-0 items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3.5 hover:border-gray-300">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-[#F8FAFC] font-bold text-[#475569]">
              {s.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.logoUrl} alt="" className="h-full w-full object-contain" />
              ) : (
                (s.displayName || s.brandName).charAt(0).toUpperCase()
              )}
            </span>
            <Link href={`/wholesale/brands/${encodeURIComponent(s.brandName || s.displayName)}`} className="min-w-0 flex-1 after:absolute after:inset-0">
              <span className="block truncate text-sm font-semibold text-[#0F172A]">{s.displayName || s.brandName}</span>
              <span className="block text-xs text-[#64748B]">
                {s.totalProducts} {s.totalProducts === 1 ? 'product' : 'products'}
                {s.country ? ` · ${s.country}` : ''}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => remove(s.id)}
              className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--gp-acc-lt,#b04a74)] hover:bg-[var(--gp-acc-wash,#fbf1f5)]"
              aria-label={`Remove ${s.displayName} from favourites`}
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 20.5s-7.5-4.4-7.5-10.1A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.8c0 5.7-7.5 10.1-7.5 10.1Z" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

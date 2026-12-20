'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';

interface LoadMoreButtonProps {
  hasMore: boolean;
  /**
   * Callback mode (preferred): appends the next page to the list already on
   * screen without navigating.
   */
  onLoadMore?: () => void;
  isLoading?: boolean;
  /**
   * Navigation mode: bumps ?page= in the URL. Only correct for pages whose
   * server loader accumulates every page up to N (e.g. wholesale brands) —
   * otherwise the new page replaces the current one instead of extending it.
   */
  nextPage?: number;
  basePath?: string;
}

export default function LoadMoreButton({
  hasMore,
  onLoadMore,
  isLoading,
  nextPage,
  basePath = '/wholesale/products',
}: LoadMoreButtonProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const busy = Boolean(isLoading) || isPending;

  const handleClick = () => {
    if (!hasMore || busy) return;

    if (onLoadMore) {
      onLoadMore();
      return;
    }

    if (typeof nextPage === 'number') {
      startTransition(() => {
        const params = new URLSearchParams(searchParams.toString());
        params.set('page', nextPage.toString());
        router.push(`${basePath}?${params.toString()}`);
      });
    }
  };

  if (!hasMore) return null;

  return (
    <div className="mt-8 md:mt-12 flex justify-center">
      <button
        onClick={handleClick}
        disabled={busy}
        className="px-8 py-3.5 bg-white border border-gray-200 text-[#0F172A] font-semibold rounded-xl hover:bg-[#FAFAFA] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {busy ? 'Loading...' : 'Load More'}
      </button>
    </div>
  );
}

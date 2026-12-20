'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useT } from '@/lib/social2/hooks';

/** Explore · Reels · Live switch, in the same place on all three pages. */
export function DiscoverTabs() {
  const { t } = useT();
  const p = usePathname();
  return (
    <nav className="g-seg g-discover-tabs" aria-label={t('Discover', 'Keşfet')}>
      <Link href="/social/explore" aria-current={p.startsWith('/social/explore') ? 'page' : undefined}>
        {t('Explore', 'Keşfet')}
      </Link>
      <Link href="/social/reels" aria-current={p.startsWith('/social/reels') ? 'page' : undefined}>
        Reels
      </Link>
      <Link href="/social/live" aria-current={p.startsWith('/social/live') ? 'page' : undefined}>
        <span style={{ width: 7, height: 7, borderRadius: 9, background: 'var(--live)', display: 'inline-block' }} />
        {t('Live', 'Canlı')}
      </Link>
    </nav>
  );
}

'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { WORLD_ANIM_KEY, worldFromPath, type World } from './site-chrome';
import { playWorldWipe } from './world-wipe';

/**
 * A link into one of the three worlds. When it leads to a different world than the
 * current page, the world's colour opens from the click point (the prototype's wipe)
 * before the page changes; inside the same world it is a plain link.
 */
export default function WorldLink({
  w,
  href,
  children,
  onClick,
  ...rest
}: { w: World; href: string; children?: ReactNode } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <Link
      href={href}
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented) return;
        const here = worldFromPath(pathname);
        if (here === w) return;
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        try {
          sessionStorage.setItem(WORLD_ANIM_KEY, here || 'home');
        } catch {
          /* storage blocked */
        }
        const played = playWorldWipe({ world: w, from: e.currentTarget, href, navigate: () => router.push(href) });
        if (played) e.preventDefault();
      }}
    >
      {children}
    </Link>
  );
}

import type { ReactNode } from 'react';

/** Remount products segment on each visit so lists are not restored from soft-nav cache. */
export default function WholesaleProductsTemplate({ children }: { children: ReactNode }) {
  return children;
}

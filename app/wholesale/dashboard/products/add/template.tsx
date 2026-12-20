import type { ReactNode } from 'react';

/**
 * Unlike layout, template remounts on every navigation into this segment.
 * That clears React form state restored by soft-nav / client router cache.
 */
export default function WholesaleAddProductTemplate({ children }: { children: ReactNode }) {
  return children;
}

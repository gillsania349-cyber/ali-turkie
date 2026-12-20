import type { ReactNode } from 'react';

/** Always serve a fresh add-product segment (no sticky router cache). */
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function WholesaleAddProductLayout({ children }: { children: ReactNode }) {
  return children;
}

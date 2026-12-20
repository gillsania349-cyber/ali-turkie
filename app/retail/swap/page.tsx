import { Suspense } from 'react';
import type { Metadata } from 'next';
import RetailNavbar from '@/components/retail/RetailNavbar';
import RetailFooter from '@/components/retail/RetailFooter';
import RetailSwapPage from '@/components/retail/swap/RetailSwapPage';
import './swap.css';

export const metadata: Metadata = {
  title: 'Swap — Gedikpascha Retail',
  description: 'Swap unused shoes, beauty and clothing with other members. Every swap is checked by Gedikpascha.',
};

export default function SwapPage() {
  return (
    <>
      <RetailNavbar />
      <Suspense fallback={<main className="gp-page gp-swap-page" />}>
        <RetailSwapPage />
      </Suspense>
      <RetailFooter />
    </>
  );
}

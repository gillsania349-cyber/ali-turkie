import type { Metadata } from 'next';
import RetailNavbar from '@/components/retail/RetailNavbar';
import RetailFooter from '@/components/retail/RetailFooter';
import RetailOrdersPage from '@/components/retail/RetailOrdersPage';
import './orders.css';

export const metadata: Metadata = {
  title: 'My Orders — Gedikpascha Retail',
  description: 'Track your orders, cancel, or request a return or exchange.',
};

export default function OrdersPage() {
  return (
    <>
      <RetailNavbar />
      <RetailOrdersPage />
      <RetailFooter />
    </>
  );
}

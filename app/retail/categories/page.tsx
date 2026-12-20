import RetailNavbar from '@/components/retail/RetailNavbar';
import RetailFooter from '@/components/retail/RetailFooter';
import RetailCategoriesPage from '@/components/retail/RetailCategoriesPage';
import type { Metadata } from 'next';
import './categories.css';

export const metadata: Metadata = {
  title: 'Categories — Gedikpascha Retail',
  description: 'Browse footwear, beauty and clothing by category.',
};

export default function CategoriesPage() {
  return (
    <>
      <RetailNavbar />
      <RetailCategoriesPage />
      <RetailFooter />
    </>
  );
}

import type { Metadata } from 'next';
import RetailNavbar from '@/components/retail/RetailNavbar';
import RetailFooter from '@/components/retail/RetailFooter';
import RetailFavouritesPage from '@/components/retail/RetailFavouritesPage';
import './favourites.css';

export const metadata: Metadata = {
  title: 'Favourites — Gedikpascha Retail',
  description: 'Products you saved on this device.',
};

export default function FavouritesPage() {
  return (
    <>
      <RetailNavbar />
      <RetailFavouritesPage />
      <RetailFooter />
    </>
  );
}

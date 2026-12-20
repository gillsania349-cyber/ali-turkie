import { Suspense } from 'react';
import RetailNavbar from '@/components/retail/RetailNavbar';
import RetailFooter from '@/components/retail/RetailFooter';
import RetailExplorePage from '@/components/retail/RetailExplorePage';
import '../explore.css';

export default function RetailProductsPage() {
  return (
    <>
      <RetailNavbar />
      <Suspense fallback={<main className="gp-page gp-explore"><div className="gp-pg-hdr"><h1>Explore</h1></div></main>}>
        <RetailExplorePage />
      </Suspense>
      <RetailFooter />
    </>
  );
}

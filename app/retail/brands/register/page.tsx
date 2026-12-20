'use client';

import RetailNavbar from '@/components/retail/RetailNavbar';
import RetailFooter from '@/components/retail/RetailFooter';
import SellerApplication from '@/components/seller/SellerApplication';
import { retailBrandApi } from '@/lib/api';

export default function RegisterRetailBrandPage() {
  return (
    <>
      <RetailNavbar />
      {/* gp-page keeps the content clear of the retail icon rail on desktop */}
      <div className="gp-page">
        <SellerApplication section="retail" api={retailBrandApi} />
      </div>
      <RetailFooter />
    </>
  );
}

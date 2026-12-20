'use client';

import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SellerApplication from '@/components/seller/SellerApplication';
import { brandApi } from '@/lib/api';

export default function RegisterBrandPage() {
  return (
    <>
      <Navbar />
      <SellerApplication section="wholesale" api={brandApi} />
      <Footer />
    </>
  );
}

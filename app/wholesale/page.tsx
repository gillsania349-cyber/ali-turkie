import WholesaleHomeFootwearGrid from '@/components/wholesale/WholesaleHomeFootwearGrid';
import WholesaleHomeSpotlight from '@/components/wholesale/WholesaleHomeSpotlight';
import WholesaleFeaturedStrip from '@/components/wholesale/WholesaleFeaturedStrip';
import WholesaleHeroBand from '@/components/wholesale/WholesaleHeroBand';
import WholesaleHomeStats from '@/components/wholesale/layout/WholesaleHomeStats';
import WholesaleStatStrip from '@/components/wholesale/layout/WholesaleStatStrip';
import WholesaleFaireTrust from '@/components/wholesale/layout/WholesaleFaireTrust';
import WholesaleTrustBand from '@/components/wholesale/layout/WholesaleTrustBand';
import WholesaleHomeHelp from '@/components/wholesale/WholesaleHomeHelp';
import {
  WholesaleCategoryCircles,
  WholesaleFeaturedSuppliers,
  WholesaleNewSeries,
  WholesaleSupplierBand,
} from '@/components/wholesale/WholesaleHomeSections';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';

export default function Home() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <WholesaleHeroBand />
      <div className="ws-home-wrap">
        <WholesaleStatStrip />
        <WholesaleCategoryCircles />
        <WholesaleFeaturedStrip />
        <WholesaleNewSeries />
        <WholesaleHomeFootwearGrid />
        <WholesaleHomeSpotlight />
        <WholesaleFeaturedSuppliers />
        <WholesaleFaireTrust />
        <WholesaleTrustBand />
        <WholesaleHomeStats />
        <WholesaleHomeHelp />
        <WholesaleSupplierBand />
      </div>
      <Footer />
    </div>
  );
}

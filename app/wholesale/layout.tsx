import type { ReactNode } from 'react';
import { Inter } from 'next/font/google';
import { Toaster } from 'sonner';
import './wholesale-icons.css';
import WholesaleCartDrawer from '@/components/wholesale/WholesaleCartDrawer';
import WholesaleAssistant from '@/components/wholesale/WholesaleAssistant';
import WholesaleFavouritesSync from '@/components/wholesale/WholesaleFavouritesSync';
import SiteHeaderShell from '@/components/site/SiteHeaderShell';

const wsInter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap',
});

export default function WholesaleLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`wholesale-theme min-h-screen flex flex-col ${wsInter.className}`}>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&display=block"
      />
      <SiteHeaderShell world="t">{children}</SiteHeaderShell>
      <WholesaleCartDrawer />
      <WholesaleAssistant />
      <WholesaleFavouritesSync />
      <Toaster position="top-center" richColors />
    </div>
  );
}

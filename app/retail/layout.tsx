import type { Metadata } from 'next';
import { Bricolage_Grotesque, Inter, JetBrains_Mono } from 'next/font/google';
import CartToastHost from '@/components/retail/CartToastHost';
import SectionSwitcher from '@/components/SectionSwitcher';
import SiteHeaderShell from '@/components/site/SiteHeaderShell';
import RetailViewportVar from '@/components/retail/RetailViewportVar';
import RetailFavsSync from '@/components/retail/RetailFavsSync';
import './gp-retail.css';
import './gp-retail-pdp.css';
import './gp-motion.css';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-bricolage',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
});

/* Set --gp-vw on the .gp-retail parent (not <html>) before paint to avoid hydration mismatch */
const VIEWPORT_VAR_SCRIPT =
  "(function(){var s=document.currentScript;var el=s&&s.parentElement;if(!el)return;el.style.setProperty('--gp-vw',document.documentElement.clientWidth+'px');})();";

export const metadata: Metadata = {
  title: 'Gedikpascha Retail',
  description: 'Shoes, beauty and clothing from verified brands.',
};

export default function RetailLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`gp-retail ${bricolage.variable} ${inter.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      {/* set the page width before the first paint, so sections don't shift once React loads */}
      <script dangerouslySetInnerHTML={{ __html: VIEWPORT_VAR_SCRIPT }} />
      <RetailViewportVar />
      <SectionSwitcher railOffset showLanguage={false} />
      <SiteHeaderShell world="p">{children}</SiteHeaderShell>
      <CartToastHost />
      <RetailFavsSync />
    </div>
  );
}

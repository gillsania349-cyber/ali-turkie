import { type ReactNode } from 'react';
import { Onest } from 'next/font/google';
import { SocialShell } from '@/components/social2/Shell';
import SectionSwitcher from '@/components/SectionSwitcher';
import './styles/base.css';
import './styles/pages.css';

const onest = Onest({ subsets: ['latin', 'latin-ext'], variable: '--font-onest', display: 'swap' });

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Sosyal · Gedikpascha',
  description: 'Gedikpascha Sosyal: paylaş, ürün sat, takas yap, canlı yayında sat ve hoca bul.',
};

export default function SocialLayout({ children }: { children: ReactNode }) {
  return (
    <div className={onest.variable}>
      <SectionSwitcher showLanguage={false} />
      <SocialShell>{children}</SocialShell>
    </div>
  );
}

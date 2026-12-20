import { ReactNode } from 'react';
import LegalSidebar from './_components/LegalSidebar';
import SiteHeaderShell from '@/components/site/SiteHeaderShell';

export default function LegalLayout({ children }: { children: ReactNode }) {
  return (
    <SiteHeaderShell world={null}>
    <div className="legal-shell">
      <div className="legal-shell-inner">
        <header className="legal-shell-header">
          <p className="legal-shell-brand">Gedikpascha</p>
          <p className="legal-shell-title">Yasal belgeler</p>
          <p className="legal-shell-sub">
            Gizlilik, kullanım koşulları, iade ve diğer platform politikaları
          </p>
        </header>

        <div className="legal-shell-grid">
          <LegalSidebar />
          <article className="legal-content prose prose-slate max-w-none prose-headings:font-semibold prose-headings:text-[#0F172A] prose-h1:mb-4 prose-h1:mt-0 prose-h1:text-2xl prose-h1:tracking-tight md:prose-h1:text-[1.75rem] prose-h2:mt-10 prose-h2:mb-3 prose-h2:border-b prose-h2:border-[#EEF2F6] prose-h2:pb-2.5 prose-h2:text-lg prose-h3:mt-6 prose-h3:mb-2 prose-h3:text-base prose-p:my-4 prose-p:leading-relaxed prose-p:text-[#334155] prose-ul:my-4 prose-ol:my-4 prose-li:my-2 prose-li:leading-relaxed prose-li:text-[#334155] prose-a:font-medium prose-a:text-[var(--gp-acc,#7A2E4A)] prose-a:no-underline hover:prose-a:underline">
            {children}
          </article>
        </div>
      </div>
    </div>
    </SiteHeaderShell>
  );
}

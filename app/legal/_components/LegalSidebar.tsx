'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LEGAL_LINKS } from './legal-links';

export default function LegalSidebar() {
  const pathname = usePathname() || '';
  const router = useRouter();

  const goBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
      return;
    }
    router.push('/');
  };

  return (
    <aside className="legal-sidebar">
      <div className="legal-sidebar-card">
        <div className="legal-sidebar-actions">
          <button type="button" onClick={goBack} className="legal-back">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Go back
          </button>
          <Link href="/legal" className={pathname === '/legal' ? 'legal-index-link is-active' : 'legal-index-link'}>
            All documents
          </Link>
        </div>

        <p className="legal-sidebar-label">Yasal belgeler</p>

        <nav className="legal-nav" aria-label="Legal documents">
          {LEGAL_LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link key={link.href} href={link.href} className={active ? 'is-active' : undefined} aria-current={active ? 'page' : undefined}>
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}

import Link from 'next/link';

interface Crumb {
  label: string;
  href?: string;
}

interface WholesalePageHeroProps {
  title: string;
  crumbs?: Crumb[];
  subtitle?: string;
  children?: React.ReactNode;
}

export default function WholesalePageHero({
  title,
  crumbs = [{ label: 'Anasayfa', href: '/wholesale' }],
  subtitle,
  children,
}: WholesalePageHeroProps) {
  return (
    <div className="ws-page-hero">
      <div className="wholesale-shell">
        <nav className="flex flex-wrap items-center gap-1 text-xs text-white/60 mb-2">
          {crumbs.map((crumb, i) => (
            <span key={`${crumb.label}-${i}`} className="inline-flex items-center gap-1">
              {i > 0 && (
                <span className="material-symbols-outlined text-sm text-white/40">chevron_right</span>
              )}
              {crumb.href ? (
                <Link href={crumb.href} className="hover:text-white transition-colors">
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-white/80">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
        <h1>{title}</h1>
        {subtitle ? <p className="text-sm text-white/70 max-w-2xl">{subtitle}</p> : null}
        {children}
      </div>
    </div>
  );
}

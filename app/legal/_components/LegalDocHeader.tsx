import Link from 'next/link';

type LegalDocHeaderProps = {
  eyebrow: string;
  title: string;
  summary: string;
  updatedLabel?: string;
  related?: Array<{ href: string; label: string }>;
};

export default function LegalDocHeader({
  eyebrow,
  title,
  summary,
  updatedLabel = 'Güncel sürüm',
  related,
}: LegalDocHeaderProps) {
  return (
    <header className="legal-doc-hero not-prose">
      <div className="legal-doc-hero-top">
        <span className="legal-doc-eyebrow">{eyebrow}</span>
        <span className="legal-doc-updated">{updatedLabel}</span>
      </div>
      <h1 className="legal-doc-title">{title}</h1>
      <p className="legal-doc-summary">{summary}</p>
      {related && related.length > 0 ? (
        <div className="legal-doc-related">
          {related.map((item) => (
            <Link key={item.href} href={item.href} className="legal-doc-related-link">
              {item.label}
              <span aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      ) : null}
    </header>
  );
}

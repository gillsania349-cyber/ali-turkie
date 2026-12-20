'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { TranslatedText } from '@/components/i18n/TranslatedText';
import { useUi } from '@/components/i18n/UiText';

/** Breadcrumb trail of the product pages. A label is [English, Turkish] or a product/category name. */
export default function Crumbs({ items }: { items: Array<{ label: string | [string, string]; href?: string }> }) {
  const ui = useUi();
  return (
    <nav className="gpw gpw-crumb gpd-crumb" aria-label="Breadcrumb">
      <Link href="/">Gedikpascha</Link>
      {items.map((c, i) => {
        const label = Array.isArray(c.label) ? ui(c.label[0], c.label[1]) : <TranslatedText text={c.label} />;
        return (
          <span key={i} style={{ display: 'contents' }}>
            <ChevronRight size={13} aria-hidden="true" />
            {c.href ? <Link href={c.href}>{label}</Link> : <b>{label}</b>}
          </span>
        );
      })}
    </nav>
  );
}

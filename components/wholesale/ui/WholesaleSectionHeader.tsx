'use client';

import Link from 'next/link';
import { useUi } from '@/components/i18n/UiText';

type WholesaleSectionHeaderProps = {
  /** English title; `titleTr` is shown when the site is in Turkish. */
  title: string;
  titleTr?: string;
  href?: string;
  linkLabel?: string;
};

export default function WholesaleSectionHeader({ title, titleTr, href, linkLabel }: WholesaleSectionHeaderProps) {
  const ui = useUi();
  return (
    <div className="wholesale-sec-hdr">
      <h2>{titleTr ? ui(title, titleTr) : title}</h2>
      {href ? <Link href={href}>{linkLabel ?? ui('See all →', 'Tümünü gör →')}</Link> : null}
    </div>
  );
}

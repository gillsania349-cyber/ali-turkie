import type { Metadata } from 'next';
import Link from 'next/link';
import { LEGAL_LINKS } from './_components/legal-links';
import LegalFooterNote from './_components/LegalFooterNote';

export const metadata: Metadata = {
  title: 'Yasal Belgeler | Gedikpascha',
  description:
    'Gedikpascha platformunun sözleşmeleri, satış politikaları, teslimat ve iade koşulları ile KVKK aydınlatma metni.',
};

export default function LegalIndexPage() {
  return (
    <>
      <h1>Yasal Belgeler</h1>
      <p>
        Gedikpascha; BABİL DERİ SAN. VE DIŞ TİC. LTD. ŞTİ. tarafından işletilen, B2B, B2C ve C2C
        satış modellerini bir araya getiren marketplace platformudur. Platform üzerinden
        gerçekleştirilen işlemlere uygulanan sözleşme ve politika metinleri aşağıda yer alır.
      </p>

      <div className="not-prose my-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {LEGAL_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="group block rounded-xl border border-[#E2E8F0] bg-[#FAFAFA] p-5 transition-all hover:border-[#18181B] hover:bg-white hover:shadow-md"
          >
            <span className="mb-1.5 block font-semibold text-[#0F172A] group-hover:text-[#18181B]">
              {link.label}
            </span>
            <span className="block text-sm leading-relaxed text-[#64748B]">{link.description}</span>
            <span className="mt-3 inline-flex text-xs font-semibold text-[var(--gp-acc,#7A2E4A)]">
              Open document →
            </span>
          </Link>
        ))}
      </div>

      <LegalFooterNote />
    </>
  );
}

import Link from 'next/link';

export default function WholesaleHomeModeBanner() {
  return (
    <section className="wholesale-shell py-6">
      <div className="grid sm:grid-cols-2 gap-4">
        <Link
          href="/wholesale/products?category=footwear"
          className="flex items-start gap-4 p-5 rounded-lg border-2 border-[var(--ws-bdr)] bg-[var(--ws-surf)] hover:border-[var(--ws-grn)] transition-colors"
        >
          <span className="wholesale-mode-pill wholesale-mode-pill--flex shrink-0">Esnek</span>
          <div>
            <p className="font-bold text-[var(--ws-ink)]">Esnek seçim</p>
            <p className="text-sm text-[var(--ws-muted)] mt-1">
              Bedenleri karıştırın, MOQ&apos;yu tamamlayın
            </p>
          </div>
        </Link>
        <Link
          href="/wholesale/products?category=footwear"
          className="flex items-start gap-4 p-5 rounded-lg border-2 border-[var(--ws-bdr)] bg-[var(--ws-surf)] hover:border-[var(--ws-acc)] transition-colors"
        >
          <span className="wholesale-mode-pill wholesale-mode-pill--fixed shrink-0">Sabit koli</span>
          <div>
            <p className="font-bold text-[var(--ws-ink)]">Sabit koli</p>
            <p className="text-sm text-[var(--ws-muted)] mt-1">
              Hazır koli, kademeli fiyat avantajı
            </p>
          </div>
        </Link>
      </div>
    </section>
  );
}

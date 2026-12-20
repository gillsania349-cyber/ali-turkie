'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WholesalePageHero from '@/components/wholesale/layout/WholesalePageHero';
import { useUi } from '@/components/i18n/UiText';
import { useAuth } from '@/contexts/AuthContext';
import { tokenStorage } from '@/lib/auth';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

type Coupon = {
  id: string;
  code: string;
  discountPercent: number;
  brand: { id: string; name: string; slug: string | null };
  product: { id: string; name: string; slug: string } | null;
  endsAt: string | null;
  usesLeft: number | null;
};

const TONES = ['bg-[var(--ws-acc)]', 'bg-[var(--ws-navy)]', 'bg-[#0f7a4a]'];

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const token = tokenStorage.getAccessToken();
  const res = await fetch(`${API}${path}`, {
    method: init?.method ?? 'GET',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { message?: string })?.message || 'Something went wrong.');
  return data as T;
}

/** Sellers' public redeem codes; saved coupons are kept on the buyer's account. */
export default function WholesaleCouponsPage() {
  const ui = useUi();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [offers, setOffers] = useState<Coupon[] | null>(null);
  const [saved, setSaved] = useState<Coupon[]>([]);
  const [filter, setFilter] = useState<'all' | 'saved'>('all');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    call<{ coupons: Coupon[] }>('/wholesale/coupons')
      .then((d) => setOffers(d.coupons))
      .catch(() => setOffers([]));
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    call<{ coupons: Coupon[] }>('/wholesale/coupons/saved')
      .then((d) => setSaved(d.coupons))
      .catch(() => setSaved([]));
  }, [isAuthenticated]);

  const savedIds = useMemo(() => new Set(saved.map((c) => c.id)), [saved]);
  const visible = filter === 'saved' ? saved : offers ?? [];
  const nextEnd = useMemo(() => {
    const ends = (offers ?? []).map((c) => c.endsAt).filter(Boolean) as string[];
    return ends.length ? ends.sort()[0] : null;
  }, [offers]);

  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(ui('en-GB', 'tr-TR'), { day: 'numeric', month: 'short', year: 'numeric' });

  const requireLogin = useCallback(() => {
    if (isAuthenticated) return true;
    toast.info(ui('Sign in to save coupons to your account.', 'Kuponları hesabınıza kaydetmek için giriş yapın.'));
    router.push('/auth/login?redirect=/wholesale/coupons');
    return false;
  }, [isAuthenticated, router, ui]);

  const save = async (value: string) => {
    if (!requireLogin()) return;
    setBusy(true);
    try {
      const d = await call<{ coupons: Coupon[] }>('/wholesale/coupons/saved', { method: 'POST', body: { code: value } });
      setSaved(d.coupons);
      navigator.clipboard?.writeText(value).catch(() => undefined);
      toast.success(ui(`Coupon saved. Use code ${value} at checkout.`, `Kupon kaydedildi. Ödemede ${value} kodunu kullanın.`));
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : ui('That code is not valid.', 'Bu kod geçerli değil.'));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c: Coupon) => {
    try {
      const d = await call<{ coupons: Coupon[] }>(`/wholesale/coupons/saved/${c.id}`, { method: 'DELETE' });
      setSaved(d.coupons);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not remove the coupon.');
    }
  };

  const redeemTyped = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = code.trim().toUpperCase();
    if (!value) return;
    if (await save(value)) setCode('');
  };

  return (
    <>
      <Navbar />
      <WholesalePageHero
        title={ui('Discount coupons', 'İndirim kuponları')}
        subtitle={ui(
          'Discount codes from our suppliers. Save a code to your account and use it at checkout.',
          'Tedarikçilerimizden indirim kodları. Kodu hesabınıza kaydedin ve ödemede kullanın.',
        )}
        crumbs={[
          { label: ui('Home', 'Anasayfa'), href: '/wholesale' },
          { label: ui('Coupons', 'Kuponlar') },
        ]}
      />

      <main className="wholesale-shell py-8 md:py-12">
        <div className="grid gap-4 md:grid-cols-3 mb-8">
          <Stat label={ui('Active offers', 'Aktif teklifler')} value={offers ? String(offers.length) : '…'} />
          <Stat label={ui('Saved by you', 'Kaydettikleriniz')} value={String(saved.length)} />
          <Stat label={ui('Next expiry', 'Sonraki bitiş')} value={nextEnd ? fmtDate(nextEnd) : '—'} />
        </div>

        <form
          onSubmit={redeemTyped}
          className="bg-[var(--ws-surf)] border border-[var(--ws-bdr)] rounded-xl p-5 md:p-6 mb-8 flex flex-col gap-4 md:flex-row md:items-end"
        >
          <label className="flex-1 text-sm font-semibold text-[var(--ws-ink)]">
            {ui('Have a code from a supplier?', 'Bir tedarikçiden kodunuz mu var?')}
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              placeholder={ui('Enter coupon code', 'Kupon kodunu girin')}
              className="mt-2 w-full rounded-lg border border-[var(--ws-bdr2)] bg-white px-4 py-3 text-base font-medium tracking-wide outline-none focus:border-[var(--ws-acc)]"
            />
          </label>
          <button
            type="submit"
            disabled={busy || !code.trim()}
            className="h-[50px] px-6 rounded-lg bg-[var(--ws-acc)] text-white text-sm font-bold hover:opacity-90 disabled:opacity-50"
          >
            {ui('Save coupon', 'Kuponu kaydet')}
          </button>
        </form>

        <div className="flex flex-wrap gap-2 mb-6">
          <FilterButton active={filter === 'all'} onClick={() => setFilter('all')}>
            {ui('All offers', 'Tüm teklifler')}
          </FilterButton>
          <FilterButton active={filter === 'saved'} onClick={() => setFilter('saved')}>
            {ui('Saved', 'Kaydedilenler')} ({saved.length})
          </FilterButton>
        </div>

        {offers === null && filter === 'all' ? (
          <div className="grid gap-5 lg:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-[170px] animate-pulse rounded-xl bg-[var(--ws-bg2)]" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="bg-white border border-[var(--ws-bdr)] rounded-xl px-6 py-12 text-center text-sm text-[var(--ws-muted)]">
            {filter === 'saved'
              ? isAuthenticated
                ? ui('You have not saved a coupon yet.', 'Henüz bir kupon kaydetmediniz.')
                : ui('Sign in to see the coupons saved to your account.', 'Hesabınıza kayıtlı kuponları görmek için giriş yapın.')
              : ui('No supplier offers right now. Check back soon.', 'Şu an tedarikçi teklifi yok. Yakında tekrar bakın.')}
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {visible.map((offer, i) => {
              const isSaved = savedIds.has(offer.id);
              const href = offer.product ? `/wholesale/products/${offer.product.slug}` : offer.brand.slug ? `/wholesale/brands/${encodeURIComponent(offer.brand.slug)}` : '/wholesale/products';
              return (
                <article key={offer.id} className="flex overflow-hidden rounded-xl border border-[var(--ws-bdr)] bg-white shadow-sm">
                  <div className={`${TONES[i % TONES.length]} text-white w-[132px] shrink-0 flex flex-col items-center justify-center px-3 text-center`}>
                    <p className="text-xl font-black leading-tight">{ui(`${offer.discountPercent}% off`, `%${offer.discountPercent} indirim`)}</p>
                    <p className="mt-3 text-[10px] uppercase tracking-[0.14em] text-white/75">{ui('Offer', 'Teklif')}</p>
                  </div>
                  <div className="flex-1 p-5 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-base font-bold text-[var(--ws-ink)]">{offer.brand.name}</h2>
                        <p className="mt-1 text-sm text-[var(--ws-ink2)] leading-relaxed">
                          {offer.product
                            ? ui(`On “${offer.product.name}”.`, `“${offer.product.name}” ürününde.`)
                            : ui('On all products from this supplier.', 'Bu tedarikçinin tüm ürünlerinde.')}
                        </p>
                      </div>
                      {isSaved && (
                        <span className="shrink-0 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-800">{ui('Saved', 'Kaydedildi')}</span>
                      )}
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <code className="rounded-md border border-dashed border-[var(--ws-bdr2)] bg-[var(--ws-bg2)] px-3 py-1.5 text-sm font-bold tracking-[0.12em] text-[var(--ws-ink)]">
                        {offer.code}
                      </code>
                      {offer.endsAt && (
                        <span className="text-xs text-[var(--ws-muted)]">
                          {ui('Ends', 'Bitiş')} {fmtDate(offer.endsAt)}
                        </span>
                      )}
                    </div>
                    {offer.usesLeft != null && (
                      <p className="mt-2 text-xs text-[var(--ws-muted)]">{ui(`${offer.usesLeft} uses left`, `${offer.usesLeft} kullanım kaldı`)}</p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {isSaved ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(offer.code).catch(() => undefined);
                              toast.success(ui('Code copied.', 'Kod kopyalandı.'));
                            }}
                            className="px-4 py-2 rounded-lg bg-[var(--ws-navy)] text-white text-sm font-semibold hover:opacity-90"
                          >
                            {ui('Copy code', 'Kodu kopyala')}
                          </button>
                          <button
                            type="button"
                            onClick={() => void remove(offer)}
                            className="px-4 py-2 rounded-lg border border-[var(--ws-bdr)] text-sm font-semibold text-[var(--ws-muted)] hover:bg-[var(--ws-bg2)]"
                          >
                            {ui('Remove', 'Kaldır')}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void save(offer.code)}
                          className="px-4 py-2 rounded-lg bg-[var(--ws-navy)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-50"
                        >
                          {ui('Save', 'Kaydet')}
                        </button>
                      )}
                      <Link href={href} className="px-4 py-2 rounded-lg border border-[var(--ws-bdr)] text-sm font-semibold text-[var(--ws-ink)] hover:bg-[var(--ws-bg2)]">
                        {offer.product ? ui('View product', 'Ürüne git') : ui('Visit store', 'Mağazaya git')}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <section className="mt-10 grid gap-4 md:grid-cols-3">
          <Note step="1" title={ui('Save', 'Kaydet')} body={ui('Save an offer or type a code a supplier gave you.', 'Bir teklifi kaydedin veya tedarikçinin verdiği kodu yazın.')} />
          <Note step="2" title={ui('Shop from that supplier', 'O tedarikçiden alışveriş yapın')} body={ui('Each code works on its supplier’s products.', 'Her kod kendi tedarikçisinin ürünlerinde geçerlidir.')} />
          <Note step="3" title={ui('Enter it at checkout', 'Ödemede girin')} body={ui('Type the code in the redeem box at checkout; the discount is applied to that supplier’s items.', 'Kodu ödemedeki indirim kutusuna yazın; indirim o tedarikçinin ürünlerine uygulanır.')} />
        </section>

        <p className="mt-8 text-sm text-[var(--ws-muted)] leading-relaxed">
          {ui(
            'Offers follow the coupon rules in the Terms and Conditions. Saving a code is described in the Privacy Policy.',
            'Teklifler, Kullanım Koşulları içindeki kupon kurallarına tabidir. Kodun saklanması Gizlilik Politikası’nda açıklanır.',
          )}{' '}
          <Link href="/legal/terms" className="font-semibold text-[var(--ws-ink)] underline">
            {ui('Terms and Conditions', 'Kullanım Koşulları')}
          </Link>
          {' · '}
          <Link href="/legal/privacy" className="font-semibold text-[var(--ws-ink)] underline">
            {ui('Privacy Policy', 'Gizlilik Politikası')}
          </Link>
        </p>
      </main>
      <Footer />
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--ws-bdr)] bg-white px-5 py-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ws-muted)]">{label}</p>
      <p className="mt-1 text-2xl font-black text-[var(--ws-ink)]">{value}</p>
    </div>
  );
}

function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-2 rounded-full text-sm font-semibold border ${
        active ? 'bg-[var(--ws-navy)] text-white border-[var(--ws-navy)]' : 'bg-white text-[var(--ws-ink)] border-[var(--ws-bdr)]'
      }`}
    >
      {children}
    </button>
  );
}

function Note({ step, title, body }: { step: string; title: string; body: string }) {
  return (
    <div className="rounded-xl border border-[var(--ws-bdr)] bg-[var(--ws-bg2)] p-5">
      <p className="text-xs font-bold text-[var(--ws-acc)]">{step}</p>
      <h3 className="mt-1 text-sm font-bold text-[var(--ws-ink)]">{title}</h3>
      <p className="mt-1 text-sm text-[var(--ws-ink2)] leading-relaxed">{body}</p>
    </div>
  );
}

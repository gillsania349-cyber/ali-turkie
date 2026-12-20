'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import RetailNavbar from '@/components/retail/RetailNavbar';
import RetailFooter from '@/components/retail/RetailFooter';
import { useAuth } from '@/contexts/AuthContext';
import { useLocale } from '@/contexts/LocaleContext';
import { useUi } from '@/components/i18n/UiText';
import { tokenStorage } from '@/lib/auth';
import { getAdPackage, moneyTry, type AdScope } from '@/lib/advertising/packages';
import { advertisingApi, type AdTargetType } from '@/lib/advertising/api';
import { paymentsApi } from '@/lib/api';
import CheckoutFormFrame from '@/components/payments/CheckoutFormFrame';

type ProductOpt = { id: string; name: string };
type BrandOpt = { id: string; name: string };

function CheckoutInner({ section }: { section: AdScope }) {
  const ui = useUi();
  const { locale } = useLocale();
  const loc = locale === 'tr' ? 'tr' : 'en';
  const router = useRouter();
  const params = useSearchParams();
  const packageId = params.get('package') || '';
  const pkg = useMemo(() => getAdPackage(packageId), [packageId]);
  const { isAuthenticated, isLoading } = useAuth();
  const isRetail = section === 'retail';
  const base = `/${section}/advertise`;
  const campaignsPath = `/${section}/dashboard/campaigns`;
  const productsPath = isRetail ? '/retail-products/my-products' : '/wholesale-products/my-products';
  const brandPath = isRetail ? '/retail-brands/my-brand' : '/wholesale-brands/my-brand';

  const [targetType, setTargetType] = useState<AdTargetType>('product');
  const [products, setProducts] = useState<ProductOpt[]>([]);
  const [brand, setBrand] = useState<BrandOpt | null>(null);
  const [productId, setProductId] = useState('');
  const [productName, setProductName] = useState('');
  const [card, setCard] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('12/30');
  const [cvc, setCvc] = useState('123');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [doneId, setDoneId] = useState('');
  // PayTR live: no test card here; payment happens in PayTR's iframe.
  const [livePay, setLivePay] = useState(false);
  const [payFrame, setPayFrame] = useState<{ url: string; transactionId: string; campaignId: string } | null>(null);

  useEffect(() => {
    paymentsApi
      .config()
      .then((c) => setLivePay(Boolean(c.live)))
      .catch(() => setLivePay(false));
  }, []);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(`/auth/login?redirect=${base}/checkout?package=${packageId}`);
    }
  }, [isAuthenticated, isLoading, router, packageId, base]);

  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
    fetch(`${api}${productsPath}?limit=100`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json().catch(() => ({})))
      .then((data) => {
        const list = (data.products || data || []) as Array<{ id: string; name: string }>;
        setProducts(Array.isArray(list) ? list.map((p) => ({ id: p.id, name: p.name })) : []);
      })
      .catch(() => setProducts([]));

    fetch(`${api}${brandPath}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json().catch(() => null))
      .then((data) => {
        if (!data?.id) {
          setBrand(null);
          return;
        }
        setBrand({
          id: data.id,
          name: data.displayName || data.display_name || data.brandName || data.brand_name || 'My brand',
        });
      })
      .catch(() => setBrand(null));
  }, [productsPath, brandPath]);

  useEffect(() => {
    const p = products.find((x) => x.id === productId);
    if (p) setProductName(p.name);
  }, [productId, products]);

  if (!pkg) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-[#64748B]">{ui('Package not found.', 'Paket bulunamadı.')}</p>
        <Link href={base} className="mt-4 inline-block text-sm font-medium text-[var(--gp-acc,#7A2E4A)]">
          {ui('Back to packages', 'Paketlere dön')}
        </Link>
      </div>
    );
  }

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (targetType === 'brand') {
      if (!brand) {
        setError(
          isRetail
            ? ui('Register a retail brand before advertising it.', 'Marka reklamı için önce perakende marka kaydı yapın.')
            : ui('Register a wholesale brand before advertising it.', 'Marka reklamı için önce toptan marka kaydı yapın.'),
        );
        return;
      }
    } else if (!productId && !productName.trim()) {
      setError(ui('Select or name a product to promote.', 'Tanıtılacak ürünü seçin veya adını yazın.'));
      return;
    }
    if (!livePay && (card.replace(/\D/g, '').length < 15 || !/^\d{2}\/\d{2}$/.test(expiry) || cvc.length < 3)) {
      setError(ui('Check the card number, expiry (MM/YY) and CVC.', 'Kart numarası, son kullanma (AA/YY) ve CVC’yi kontrol edin.'));
      return;
    }
    setBusy(true);
    try {
      const campaign = await advertisingApi.createCampaign({
        packageId: pkg.id,
        scope: section,
        targetType,
        ...(targetType === 'brand'
          ? { brandId: brand!.id, brandName: brand!.name }
          : { productId: productId || undefined, productName: productName || undefined }),
      });
      const paid = await advertisingApi.payCampaign(campaign.id);
      if (paid.payment?.paymentPageUrl) {
        setPayFrame({ url: paid.payment.paymentPageUrl, transactionId: paid.payment.transactionId, campaignId: campaign.id });
      } else {
        setDoneId(campaign.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed');
    } finally {
      setBusy(false);
    }
  };

  if (doneId) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#0F172A]">{ui('Payment received', 'Ödeme alındı')}</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          {ui(
            'Your order is awaiting admin review. Once placed, it will appear as Featured on the site or go live on external channels.',
            'Siparişiniz yönetici incelemesinde. Yerleştirildikten sonra sitede Öne çıkan olarak görünür veya dış kanallarda yayına alınır.',
          )}
        </p>
        <Link
          href={campaignsPath}
          className="mt-6 inline-flex rounded-xl bg-[#18181B] px-5 py-2.5 text-sm font-medium text-white"
        >
          {ui('View campaign traffic', 'Kampanya trafiğini gör')}
        </Link>
      </div>
    );
  }

  if (payFrame) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-bold text-[#0F172A]">{ui('Payment', 'Ödeme')}</h1>
        <p className="mt-1 mb-4 text-sm text-[#64748B]">
          {ui('Your payment is processed securely by PayTR.', 'Ödemeniz PayTR üzerinden güvenli şekilde alınır.')}
        </p>
        <CheckoutFormFrame
          paymentPageUrl={payFrame.url}
          transactionId={payFrame.transactionId}
          onResult={(result) => {
            if (result === 'paid') setDoneId(payFrame.campaignId);
          }}
        />
        <button type="button" onClick={() => setPayFrame(null)} className="mt-4 text-sm text-[#64748B] underline">
          ← {ui('Back', 'Geri')}
        </button>
      </div>
    );
  }

  const field =
    'w-full h-11 rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-[#0F172A] outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10';

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:px-6">
      <Link href={base} className="text-sm font-medium text-[var(--gp-acc,#7A2E4A)] hover:underline">
        ← {ui('All packages', 'Tüm paketler')}
      </Link>
      <h1 className="mt-4 text-2xl font-bold text-[#0F172A]">{ui('Checkout', 'Ödeme')}</h1>
      <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-5">
        <p className="text-sm font-semibold text-[#0F172A]">{loc === 'tr' ? pkg.nameTr : pkg.name}</p>
        <p className="mt-1 text-sm text-[#64748B]">
          {pkg.durationDays} {ui('days', 'gün')} · {moneyTry(pkg.priceTry, loc)}
        </p>
      </div>

      <form onSubmit={pay} className="mt-6 space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
        <fieldset>
          <legend className="text-sm font-medium text-[#0F172A]">
            {ui('What to advertise', 'Ne tanıtılacak')}
          </legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(
              [
                { id: 'product' as const, en: 'Advertise product', tr: 'Ürün tanıt' },
                { id: 'brand' as const, en: 'Advertise brand', tr: 'Marka tanıt' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTargetType(opt.id)}
                className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                  targetType === opt.id
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-gray-200 bg-white text-[#475569] hover:border-gray-300'
                }`}
              >
                {ui(opt.en, opt.tr)}
              </button>
            ))}
          </div>
        </fieldset>

        {targetType === 'brand' ? (
          <div className="rounded-xl border border-gray-100 bg-[#F8FAFC] px-3.5 py-3 text-sm text-[#0F172A]">
            {brand ? (
              <>
                <p className="text-xs font-medium uppercase tracking-wide text-[#94A3B8]">
                  {ui('Your brand', 'Markanız')}
                </p>
                <p className="mt-1 font-semibold">{brand.name}</p>
              </>
            ) : (
              <p className="text-[#64748B]">
                {isRetail
                  ? ui(
                      'No retail brand found. Register a brand in your seller dashboard first.',
                      'Perakende marka bulunamadı. Önce satıcı panelinden marka kaydı yapın.',
                    )
                  : ui(
                      'No wholesale brand found. Register a brand in your seller dashboard first.',
                      'Toptan marka bulunamadı. Önce satıcı panelinden marka kaydı yapın.',
                    )}
              </p>
            )}
          </div>
        ) : (
          <>
            <label className="block text-sm text-[#64748B]">
              {ui('Product to promote', 'Tanıtılacak ürün')}
              <select
                className={`${field} mt-1 text-center`}
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
              >
                <option value="">{ui('Select from my products…', 'Ürünlerimden seç…')}</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm text-[#64748B]">
              {ui('Or type product name', 'Veya ürün adı yazın')}
              <input
                className={`${field} mt-1`}
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder={ui('Product name', 'Ürün adı')}
              />
            </label>
          </>
        )}

        {livePay ? (
          <p className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-[#475569]">
            {ui(
              'You will enter your card on PayTR’s secure page. After payment, an admin reviews and places your campaign.',
              'Kart bilgilerinizi PayTR’ın güvenli sayfasında gireceksiniz. Ödeme sonrası yönetici inceler ve kampanyanızı yayına alır.',
            )}
          </p>
        ) : (
          <>
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <b>{ui('Dummy / test payment.', 'Sahte / test ödeme.')}</b>{' '}
              {ui(
                'No real card is charged. After pay, an admin reviews and places your Featured slot or external campaign.',
                'Gerçek karttan ücret alınmaz. Ödeme sonrası yönetici inceler ve Öne çıkan yerleştirme veya dış kampanyayı yayına alır.',
              )}
            </div>
            <label className="block text-sm text-[#64748B]">
              Card
              <input className={`${field} mt-1`} value={card} onChange={(e) => setCard(e.target.value)} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm text-[#64748B]">
                Expiry
                <input className={`${field} mt-1`} value={expiry} onChange={(e) => setExpiry(e.target.value)} />
              </label>
              <label className="block text-sm text-[#64748B]">
                CVC
                <input className={`${field} mt-1`} value={cvc} onChange={(e) => setCvc(e.target.value)} />
              </label>
            </div>
          </>
        )}

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <button
          type="submit"
          disabled={busy || (targetType === 'brand' && !brand)}
          className="h-11 w-full rounded-xl bg-[#18181B] text-sm font-medium text-white hover:bg-[#0F172A] disabled:opacity-50"
        >
          {busy ? ui('Processing…', 'İşleniyor…') : `${ui('Pay', 'Öde')} ${moneyTry(pkg.priceTry, loc)}`}
        </button>
      </form>
    </div>
  );
}

export default function AdvertiseCheckoutView({ section }: { section: AdScope }) {
  const isRetail = section === 'retail';
  const ShellNav = isRetail ? RetailNavbar : Navbar;
  const ShellFoot = isRetail ? RetailFooter : Footer;

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <ShellNav />
      <Suspense fallback={<div className="p-10 text-center text-sm text-[#64748B]">Loading…</div>}>
        <CheckoutInner section={section} />
      </Suspense>
      <ShellFoot />
    </div>
  );
}

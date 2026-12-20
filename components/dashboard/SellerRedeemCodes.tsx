'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ApiError, redeemCodesApi, type RedeemCode } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';
import { useUi } from '@/components/i18n/UiText';

import ThemedDateInput from '@/components/ui/ThemedDateInput';
type ProductOption = { id: string; name: string };

export default function SellerRedeemCodes({ section }: { section: 'wholesale' | 'retail' }) {
  const ui = useUi();
  const [codes, setCodes] = useState<RedeemCode[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [needsBrand, setNeedsBrand] = useState(false);
  const [code, setCode] = useState('');
  const [percent, setPercent] = useState('10');
  const [productId, setProductId] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const loadSeq = useRef(0);

  const registerHref =
    section === 'wholesale' ? '/wholesale/brands/register' : '/retail/brands/register';

  const load = useCallback(async () => {
    const seq = ++loadSeq.current;
    const token = tokenStorage.getAccessToken();
    if (!token) {
      setError(ui('Please sign in again.', 'Lütfen yeniden giriş yapın.'));
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    setNeedsBrand(false);

    const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

    let listError: string | null = null;
    let codesResult: RedeemCode[] = [];

    try {
      const list = await redeemCodesApi.list(section, token);
      codesResult = list.codes || [];
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setNeedsBrand(true);
        listError = ui(
          'Register and get your brand approved before creating redeem codes.',
          'Kupon kodu oluşturmadan önce markanızı kaydedin ve onaylatın.',
        );
      } else if (err instanceof ApiError) {
        listError = err.message;
      } else if (err instanceof Error) {
        listError =
          err.message === 'Failed to fetch' || /network/i.test(err.message)
            ? ui(
                'Could not reach the server. Check that the backend is running, then retry.',
                'Sunucuya ulaşılamadı. Backend çalışıyor mu kontrol edip yeniden deneyin.',
              )
            : err.message;
      } else {
        listError = ui('Failed to load redeem codes.', 'Kupon kodları yüklenemedi.');
      }
    }

    // Product dropdown is optional — never block the codes list on this call.
    let productRows: ProductOption[] = [];
    try {
      const productsRes = await fetch(
        section === 'wholesale'
          ? `${API}/wholesale-products/my-products?limit=100`
          : `${API}/retail-products/my-products?limit=100`,
        { headers: { Authorization: `Bearer ${token}` } },
      ).then((r) => (r.ok ? r.json() : { products: [] }));
      const rows = Array.isArray(productsRes?.products)
        ? productsRes.products
        : Array.isArray(productsRes?.items)
          ? productsRes.items
          : [];
      productRows = rows
        .map((p: any) => ({ id: String(p.id), name: String(p.name || p.title || 'Product') }))
        .filter((p: ProductOption) => p.id);
    } catch {
      // keep empty product list
    }

    if (seq !== loadSeq.current) return;

    setCodes(codesResult);
    setProducts(productRows);
    setError(listError || '');
    setLoading(false);
  }, [section]); // eslint-disable-line react-hooks/exhaustive-deps -- ui is unstable; section drives reload

  useEffect(() => {
    void load();
    return () => {
      loadSeq.current += 1;
    };
  }, [load]);

  async function createCode(e: React.FormEvent) {
    e.preventDefault();
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    setSaving(true);
    setError('');
    try {
      await redeemCodesApi.create(
        section,
        {
          code: code.trim().toUpperCase(),
          discountPercent: Number(percent),
          productId: productId || null,
          maxUses: maxUses.trim() ? Number(maxUses) : null,
          endsAt: endsAt || null,
          isPublic,
        },
        token,
      );
      setCode('');
      setPercent('10');
      setProductId('');
      setMaxUses('');
      setEndsAt('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create code');
    } finally {
      setSaving(false);
    }
  }

  async function togglePublic(row: RedeemCode) {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    try {
      await redeemCodesApi.update(section, row.id, { isPublic: !row.isPublic }, token);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update');
    }
  }

  async function toggleActive(row: RedeemCode) {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    try {
      await redeemCodesApi.update(section, row.id, { isActive: !row.isActive }, token);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update');
    }
  }

  async function removeCode(id: string) {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    if (!window.confirm(ui('Delete this redeem code?', 'Bu kupon kodunu silmek istiyor musunuz?'))) return;
    try {
      await redeemCodesApi.remove(section, id, token);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete');
    }
  }

  return (
    <div className="p-6 md:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-[#0F172A]">
          {ui('Redeem codes', 'Kupon kodları')}
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          {ui(
            'Create a code with a % discount on the order total for your products. Buyers enter it at checkout.',
            'Ürünlerinizin sipariş tutarına yüzde indirim veren kod oluşturun. Alıcılar ödemede girer.',
          )}
        </p>
      </div>

      {error ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <div className="flex items-center gap-3">
              {needsBrand ? (
                <Link href={registerHref} className="font-semibold underline underline-offset-2">
                  {ui('Apply as seller', 'Satıcı başvurusu')}
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => void load()}
                className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-50"
              >
                {ui('Retry', 'Yeniden dene')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <form onSubmit={createCode} className="mb-8 rounded-xl border border-gray-200 bg-white p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#0F172A]">{ui('New redeem code', 'Yeni kupon kodu')}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-[#0F172A]">{ui('Code', 'Kod')}</span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              required
              minLength={3}
              maxLength={32}
              placeholder="SAVE10"
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 font-mono text-sm uppercase outline-none focus:ring-2 focus:ring-[#18181B]"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-[#0F172A]">{ui('Discount %', 'İndirim %')}</span>
            <input
              type="number"
              min={1}
              max={100}
              step={1}
              value={percent}
              onChange={(e) => setPercent(e.target.value)}
              required
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#18181B]"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-[#0F172A]">{ui('Applies to', 'Kapsam')}</span>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#18181B]"
            >
              <option value="">{ui('All my products', 'Tüm ürünlerim')}</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-[#0F172A]">{ui('Max uses (optional)', 'Maks. kullanım (opsiyonel)')}</span>
            <input
              type="number"
              min={1}
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              placeholder={ui('Unlimited', 'Sınırsız')}
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#18181B]"
            />
          </label>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="block w-full text-sm sm:w-56">
            <span className="mb-1 block font-medium text-[#0F172A]">{ui('Ends on (optional)', 'Bitiş tarihi (opsiyonel)')}</span>
            <ThemedDateInput
              value={endsAt}
              min={new Date().toISOString().slice(0, 10)}
              onChange={setEndsAt}
              ariaLabel={ui('Ends on', 'Bitiş tarihi')}
              placeholder={ui('No end date', 'Bitiş yok')}
              className="!h-11"
            />
          </div>
          <label className="flex items-center gap-2 pb-2.5 text-sm text-[#0F172A]">
            <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="h-4 w-4 accent-[#18181B]" />
            {ui('Show on the coupons page (all buyers can see it)', 'Kuponlar sayfasında göster (tüm alıcılar görür)')}
          </label>
        </div>
        <button
          type="submit"
          disabled={saving || needsBrand}
          className="h-11 rounded-xl bg-[#18181B] px-5 text-sm font-medium text-white hover:bg-[#0F172A] disabled:opacity-50"
        >
          {saving ? ui('Saving…', 'Kaydediliyor…') : ui('Create code', 'Kod oluştur')}
        </button>
      </form>

      {loading ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-[#64748B]">
          {ui('Loading…', 'Yükleniyor…')}
        </div>
      ) : codes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-[#64748B]">
          {ui('No redeem codes yet.', 'Henüz kupon kodu yok.')}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-100 bg-[#FAFAFA] text-xs uppercase tracking-wide text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">{ui('Code', 'Kod')}</th>
                <th className="px-4 py-3 font-semibold">{ui('Discount', 'İndirim')}</th>
                <th className="px-4 py-3 font-semibold">{ui('Scope', 'Kapsam')}</th>
                <th className="px-4 py-3 font-semibold">{ui('Uses', 'Kullanım')}</th>
                <th className="px-4 py-3 font-semibold">{ui('Visibility', 'Görünürlük')}</th>
                <th className="px-4 py-3 font-semibold">{ui('Status', 'Durum')}</th>
                <th className="px-4 py-3 font-semibold" />
              </tr>
            </thead>
            <tbody>
              {codes.map((row) => (
                <tr key={row.id} className="border-b border-gray-50 last:border-0">
                  <td className="px-4 py-3 font-mono font-semibold text-[#0F172A]">{row.code}</td>
                  <td className="px-4 py-3 text-[#0F172A]">{row.discountPercent}%</td>
                  <td className="px-4 py-3 text-[#64748B]">
                    {row.productId
                      ? row.productName || ui('One product', 'Tek ürün')
                      : ui('All products', 'Tüm ürünler')}
                  </td>
                  <td className="px-4 py-3 text-[#64748B]">
                    {row.usesCount}
                    {row.maxUses != null ? ` / ${row.maxUses}` : ''}
                  </td>
                  <td className="px-4 py-3 text-[#64748B]">
                    <button type="button" onClick={() => togglePublic(row)} className="text-xs font-semibold hover:underline">
                      {row.isPublic ? ui('Public · coupons page', 'Herkese açık · kuponlar') : ui('Private · share the code', 'Özel · kodu paylaşın')}
                    </button>
                    {row.endsAt ? <span className="block text-[11px]">{ui('Ends', 'Bitiş')} {new Date(row.endsAt).toLocaleDateString()}</span> : null}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        row.isActive ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {row.isActive ? ui('Active', 'Aktif') : ui('Off', 'Kapalı')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleActive(row)}
                      className="mr-2 text-xs font-semibold text-[#0F172A] hover:underline"
                    >
                      {row.isActive ? ui('Deactivate', 'Pasifleştir') : ui('Activate', 'Aktifleştir')}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeCode(row.id)}
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      {ui('Delete', 'Sil')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

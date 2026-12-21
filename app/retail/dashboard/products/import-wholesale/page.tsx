'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { tokenStorage } from '@/lib/auth';
import { retailProductsApi } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/api-error';
import { useUi } from '@/components/i18n/UiText';

interface ImportablePack {
  id: string;
  label: string;
  quantity: number;
  packPrice: number;
  unitPrice: number | null;
}

/** One of the seller's own wholesale products. */
interface OwnProduct {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  wholesalePrice: number;
  suggestedRetailPrice: number | null;
  status: string;
  stockQuantity: number;
  primaryImage: string | null;
  packSizes: ImportablePack[];
  hasPacks: boolean;
  alreadyImported: boolean;
  importedRetailProduct: { id: string; slug: string } | null;
}

/** A product the retailer bought on the wholesale side. */
interface BoughtProduct {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  supplier: string | null;
  primaryImage: string | null;
  unitCost: number;
  suggestedRetailPrice: number | null;
  /** Bought pieces not in the shop yet. */
  newPieces: number;
  /** Those pieces per `color:X|size:Y`. */
  breakdown: Record<string, number>;
  orders: string[];
  isOwnProduct: boolean;
  importedRetailProduct: { id: string; slug: string; stockQuantity: number } | null;
}

interface ImportableResponse {
  products: OwnProduct[];
  purchased?: BoughtProduct[];
  hasWholesaleBrand: boolean;
  hasRetailBrand: boolean;
}

interface OwnRowState {
  packSizeId: string;
  numberOfPacks: string;
  quantity: string;
  retailPrice: string;
}

type Tab = 'bought' | 'own';

const money = (n: number) => `₺${n.toLocaleString('tr-TR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** "color:White|size:42" → "White · 42" */
const comboLabel = (key: string) =>
  key
    .split('|')
    .map((part) => part.slice(part.indexOf(':') + 1))
    .join(' · ');

function Thumb({ src, alt }: { src: string | null; alt: string }) {
  return (
    <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="h-full w-full object-cover" />
      ) : null}
    </div>
  );
}

export default function ImportWholesalePage() {
  const router = useRouter();
  const ui = useUi();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('bought');
  const [own, setOwn] = useState<OwnProduct[]>([]);
  const [bought, setBought] = useState<BoughtProduct[]>([]);
  const [meta, setMeta] = useState({ hasWholesaleBrand: false, hasRetailBrand: true });
  const [ownState, setOwnState] = useState<Record<string, OwnRowState>>({});
  const [price, setPrice] = useState<Record<string, string>>({});
  const [rowError, setRowError] = useState<Record<string, string>>({});
  const [rowBusy, setRowBusy] = useState<Record<string, boolean>>({});
  const [rowSuccess, setRowSuccess] = useState<Record<string, string>>({});
  const [pageError, setPageError] = useState('');
  const [search, setSearch] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const token = tokenStorage.getAccessToken();
      if (!token) {
        router.push('/auth/login?redirect=/retail/dashboard/products/import-wholesale');
        return;
      }
      const res = (await retailProductsApi.getImportableWholesale(token)) as ImportableResponse;
      setMeta({ hasWholesaleBrand: res.hasWholesaleBrand, hasRetailBrand: res.hasRetailBrand });
      setOwn(res.products || []);
      setBought(res.purchased || []);
      const initial: Record<string, OwnRowState> = {};
      (res.products || []).forEach((p) => {
        initial[p.id] = { packSizeId: p.packSizes[0]?.id || '', numberOfPacks: '1', quantity: '1', retailPrice: '' };
      });
      setOwnState(initial);
      // Pre-fill the suggested shop price for bought products.
      const prices: Record<string, string> = {};
      (res.purchased || []).forEach((p) => {
        if (p.suggestedRetailPrice) prices[p.id] = String(p.suggestedRetailPrice);
      });
      setPrice(prices);
      if (!(res.purchased || []).length && (res.products || []).length) setTab('own');
    } catch (err) {
      setPageError(getApiErrorMessage(err, ui('Could not load your products.', 'Ürünleriniz yüklenemedi.')));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearRow = (id: string) => {
    setRowError((p) => ({ ...p, [id]: '' }));
    setRowSuccess((p) => ({ ...p, [id]: '' }));
  };

  const fail = (id: string, msg: string) => setRowError((p) => ({ ...p, [id]: msg }));

  // ---- bought products ----
  const importBought = async (product: BoughtProduct) => {
    const restock = Boolean(product.importedRetailProduct);
    const raw = (price[product.id] || '').trim();
    const value = raw ? parseFloat(raw) : NaN;
    if (!restock && (isNaN(value) || value <= 0)) return fail(product.id, ui('Enter your shop price.', 'Mağaza fiyatınızı girin.'));
    if (!isNaN(value) && value < product.unitCost) {
      return fail(product.id, ui(`The price cannot be below your cost (${money(product.unitCost)}).`, `Fiyat maliyetinizin (${money(product.unitCost)}) altında olamaz.`));
    }
    const token = tokenStorage.getAccessToken();
    if (!token) return router.push('/auth/login');
    try {
      setRowBusy((p) => ({ ...p, [product.id]: true }));
      clearRow(product.id);
      const res = (await retailProductsApi.importFromWholesale(
        { source: 'purchased', wholesaleProductId: product.id, ...(isNaN(value) ? {} : { retailPrice: value }) },
        token,
      )) as { id: string; slug: string; pieces: number; restocked: boolean };
      setBought((prev) =>
        prev.map((p) =>
          p.id === product.id
            ? {
                ...p,
                newPieces: 0,
                breakdown: {},
                importedRetailProduct: {
                  id: res.id,
                  slug: res.slug,
                  stockQuantity: (p.importedRetailProduct?.stockQuantity || 0) + res.pieces,
                },
              }
            : p,
        ),
      );
      setRowSuccess((p) => ({
        ...p,
        [product.id]: res.restocked
          ? ui(`Added ${res.pieces} pieces to the product in your shop.`, `Mağazanızdaki ürüne ${res.pieces} adet eklendi.`)
          : ui(`Added to your shop as a draft with ${res.pieces} pieces. Publish it when you are ready.`, `${res.pieces} adetle taslak olarak mağazanıza eklendi. Hazır olduğunuzda yayınlayın.`),
      }));
    } catch (err) {
      fail(product.id, getApiErrorMessage(err, ui('Could not import this product.', 'Ürün aktarılamadı.')));
    } finally {
      setRowBusy((p) => ({ ...p, [product.id]: false }));
    }
  };

  // ---- own wholesale products ----
  const ownUnitCost = (p: OwnProduct, s: OwnRowState) => {
    if (!p.hasPacks) return p.wholesalePrice || 0;
    const pack = p.packSizes.find((x) => x.id === s.packSizeId);
    if (!pack) return 0;
    return pack.unitPrice != null ? pack.unitPrice : pack.quantity ? pack.packPrice / pack.quantity : 0;
  };
  const ownUnits = (p: OwnProduct, s: OwnRowState) => {
    if (p.hasPacks) {
      const pack = p.packSizes.find((x) => x.id === s.packSizeId);
      const n = parseInt(s.numberOfPacks, 10);
      return !pack || isNaN(n) || n < 1 ? 0 : n * pack.quantity;
    }
    const q = parseInt(s.quantity, 10);
    return isNaN(q) || q < 1 ? 0 : q;
  };

  const importOwn = async (product: OwnProduct) => {
    const s = ownState[product.id];
    if (!s) return;
    const cost = ownUnitCost(product, s);
    const units = ownUnits(product, s);
    const value = parseFloat(s.retailPrice);
    if (product.hasPacks && !s.packSizeId) return fail(product.id, ui('Choose a pack.', 'Bir koli seçin.'));
    if (units < 1) return fail(product.id, ui('Enter at least 1.', 'En az 1 girin.'));
    if (isNaN(value) || value <= 0) return fail(product.id, ui('Enter your shop price.', 'Mağaza fiyatınızı girin.'));
    if (value < cost) return fail(product.id, ui(`The price cannot be below the cost (${money(cost)}).`, `Fiyat maliyetin (${money(cost)}) altında olamaz.`));
    const token = tokenStorage.getAccessToken();
    if (!token) return router.push('/auth/login');
    try {
      setRowBusy((p) => ({ ...p, [product.id]: true }));
      clearRow(product.id);
      const payload: Record<string, unknown> = { source: 'own', wholesaleProductId: product.id, retailPrice: value };
      if (product.hasPacks) {
        payload.packSizeId = s.packSizeId;
        payload.numberOfPacks = parseInt(s.numberOfPacks, 10);
      } else {
        payload.quantity = parseInt(s.quantity, 10);
      }
      const res = (await retailProductsApi.importFromWholesale(payload, token)) as { id: string; slug: string; pieces: number };
      setOwn((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, alreadyImported: true, importedRetailProduct: { id: res.id, slug: res.slug } } : p)),
      );
      setRowSuccess((p) => ({ ...p, [product.id]: ui(`Added to your shop as a draft with ${res.pieces} pieces.`, `${res.pieces} adetle taslak olarak eklendi.`) }));
    } catch (err) {
      fail(product.id, getApiErrorMessage(err, ui('Could not import this product.', 'Ürün aktarılamadı.')));
    } finally {
      setRowBusy((p) => ({ ...p, [product.id]: false }));
    }
  };

  const q = search.trim().toLowerCase();
  const match = (name: string, sku: string | null) => !q || name.toLowerCase().includes(q) || (sku || '').toLowerCase().includes(q);
  const boughtList = useMemo(() => bought.filter((p) => match(p.name, p.sku)), [bought, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const ownList = useMemo(() => own.filter((p) => match(p.name, p.sku)), [own, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const waiting = bought.filter((p) => p.newPieces > 0).length;

  const input =
    'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--gp-acc,#18181B)]';
  const primaryBtn =
    'w-full rounded-lg bg-[#18181B] px-4 py-2 text-sm font-medium !text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-60';

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex h-64 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-[#18181B]" />
        </div>
      </div>
    );
  }

  if (!meta.hasRetailBrand) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
          <h2 className="mb-2 text-xl font-semibold text-gray-900">{ui('Sell what you bought', 'Aldıklarınızı satın')}</h2>
          <p className="mb-6 text-sm text-gray-600">
            {waiting > 0
              ? ui(
                  `You bought ${waiting} product(s) on wholesale. Open an approved retail store to list them here without typing anything again.`,
                  `Toptan ${waiting} ürün aldınız. Hiçbir bilgiyi yeniden yazmadan burada listelemek için onaylı bir perakende mağaza açın.`,
                )
              : ui('You need an approved retail store before you can import products.', 'Ürün aktarmak için onaylı bir perakende mağazanız olmalı.')}
          </p>
          <Link href="/retail/brands/register" className="inline-flex rounded-lg bg-[#18181B] px-5 py-2.5 text-sm font-medium !text-white hover:bg-black">
            {ui('Open a retail store', 'Perakende mağaza aç')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="mb-1 text-xl font-semibold text-gray-900 sm:text-2xl">{ui('Import from wholesale', 'Toptandan aktar')}</h2>
          <p className="text-xs text-gray-600 sm:text-sm">
            {ui(
              'Put what you bought from wholesalers in your shop: name, photos, category, sizes and colours are copied, and stock is set from your orders. You only set the price.',
              'Toptancılardan aldıklarınızı mağazanıza koyun: ad, fotoğraflar, kategori, beden ve renkler kopyalanır, stok siparişlerinizden gelir. Siz sadece fiyatı belirlersiniz.',
            )}
          </p>
        </div>
        <Link href="/retail/dashboard/products" className="whitespace-nowrap text-sm font-medium text-gray-900 underline">
          ← {ui('Back to products', 'Ürünlere dön')}
        </Link>
      </div>

      {pageError ? <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{pageError}</div> : null}

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div role="tablist" className="inline-flex rounded-xl border border-gray-200 bg-white p-1">
          <button
            role="tab"
            aria-selected={tab === 'bought'}
            onClick={() => setTab('bought')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === 'bought' ? 'bg-[#18181B] !text-white' : 'text-gray-700 hover:bg-gray-50'}`}
          >
            {ui('Bought from wholesalers', 'Toptancılardan aldıklarım')}
            {waiting > 0 ? <span className="ml-2 rounded-full bg-red-600 px-1.5 py-0.5 text-[11px] !text-white">{waiting}</span> : null}
          </button>
          {meta.hasWholesaleBrand ? (
            <button
              role="tab"
              aria-selected={tab === 'own'}
              onClick={() => setTab('own')}
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === 'own' ? 'bg-[#18181B] !text-white' : 'text-gray-700 hover:bg-gray-50'}`}
            >
              {ui('My wholesale products', 'Toptan ürünlerim')}
            </button>
          ) : null}
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={ui('Search by name or SKU…', 'Ad veya stok koduyla ara…')}
          className={`${input} sm:max-w-xs`}
        />
      </div>

      {tab === 'bought' ? (
        boughtList.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
            <p className="mb-4 text-sm text-gray-600">
              {ui(
                'Nothing to import yet. Products from your paid wholesale orders show up here.',
                'Henüz aktarılacak ürün yok. Ödenmiş toptan siparişlerinizdeki ürünler burada görünür.',
              )}
            </p>
            <Link href="/wholesale/products" className="inline-flex rounded-lg bg-[#18181B] px-5 py-2.5 text-sm font-medium !text-white hover:bg-black">
              {ui('Shop wholesale', 'Toptan alışveriş yap')}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {boughtList.map((p) => {
              const linked = p.importedRetailProduct;
              const busy = !!rowBusy[p.id];
              const combos = Object.entries(p.breakdown);
              return (
                <div key={p.id} className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
                  <div className="flex flex-col gap-4 lg:flex-row">
                    <div className="flex gap-4 lg:w-2/5">
                      <Thumb src={p.primaryImage} alt={p.name} />
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-gray-900">{p.name}</h3>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {p.supplier ? `${p.supplier} · ` : ''}
                          {ui('your cost', 'maliyetiniz')} {money(p.unitCost)} / {ui('piece', 'adet')}
                        </p>
                        {p.orders.length ? (
                          <p className="text-xs text-gray-500">
                            {ui('Orders', 'Siparişler')}: {p.orders.join(', ')}
                          </p>
                        ) : null}
                        {linked ? (
                          <p className="mt-1 text-xs font-medium text-green-700">
                            {ui('In your shop', 'Mağazanızda')} · {linked.stockQuantity} {ui('in stock', 'stokta')} ·{' '}
                            <Link href={`/retail/dashboard/products/${linked.id}/edit`} className="underline">
                              {ui('Edit listing', 'İlanı düzenle')}
                            </Link>
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {p.newPieces > 0 ? (
                      <div className="flex-1">
                        <p className="mb-2 text-sm text-gray-800">
                          <b>{p.newPieces}</b> {ui('new pieces to put in your shop', 'yeni adet mağazanıza eklenecek')}
                        </p>
                        {combos.length ? (
                          <div className="mb-3 flex flex-wrap gap-1.5">
                            {combos.map(([k, n]) => (
                              <span key={k} className="rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
                                {comboLabel(k)} × {n}
                              </span>
                            ))}
                          </div>
                        ) : null}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-medium text-gray-600">
                              {linked ? ui('Shop price (leave empty to keep it)', 'Mağaza fiyatı (aynı kalsın diye boş bırakın)') : ui('Your shop price / piece', 'Mağaza fiyatınız / adet')}
                            </label>
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              value={price[p.id] ?? ''}
                              onChange={(e) => {
                                setPrice((prev) => ({ ...prev, [p.id]: e.target.value }));
                                clearRow(p.id);
                              }}
                              placeholder={`≥ ${p.unitCost.toFixed(2)}`}
                              className={input}
                            />
                          </div>
                          <div className="flex items-end">
                            <button onClick={() => importBought(p)} disabled={busy} className={primaryBtn}>
                              {busy
                                ? ui('Importing…', 'Aktarılıyor…')
                                : linked
                                  ? ui(`Add ${p.newPieces} pieces to stock`, `Stoka ${p.newPieces} adet ekle`)
                                  : ui('Put in my shop', 'Mağazama koy')}
                            </button>
                          </div>
                        </div>
                        {p.suggestedRetailPrice && !linked ? (
                          <p className="mt-2 text-xs text-gray-500">
                            {ui('Suggested price', 'Önerilen fiyat')}: {money(p.suggestedRetailPrice)}
                          </p>
                        ) : null}
                      </div>
                    ) : (
                      <div className="flex flex-1 items-center">
                        <p className="w-full rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                          {ui('Everything you bought of this product is in your shop.', 'Bu üründen aldığınız her şey mağazanızda.')}
                        </p>
                      </div>
                    )}
                  </div>
                  {rowError[p.id] ? <p className="mt-2 text-xs text-red-600">{rowError[p.id]}</p> : null}
                  {rowSuccess[p.id] ? <p className="mt-2 text-xs text-green-700">{rowSuccess[p.id]}</p> : null}
                </div>
              );
            })}
          </div>
        )
      ) : ownList.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
          <p className="mb-4 text-sm text-gray-600">{ui('You have no wholesale products yet.', 'Henüz toptan ürününüz yok.')}</p>
          <Link href="/wholesale/dashboard/products/add" className="inline-flex rounded-lg bg-[#18181B] px-5 py-2.5 text-sm font-medium !text-white hover:bg-black">
            {ui('Add a wholesale product', 'Toptan ürün ekle')}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {ownList.map((product) => {
            const s = ownState[product.id];
            if (!s) return null;
            const cost = ownUnitCost(product, s);
            const units = ownUnits(product, s);
            const busy = !!rowBusy[product.id];
            return (
              <div key={product.id} className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
                <div className="flex flex-col gap-4 lg:flex-row">
                  <div className="flex gap-4 lg:w-1/3">
                    <Thumb src={product.primaryImage} alt={product.name} />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-gray-900">{product.name}</h3>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {ui('Wholesale', 'Toptan')}: {money(product.wholesalePrice)}
                      </p>
                      <span
                        className={`mt-1 inline-block rounded px-2 py-0.5 text-[11px] font-medium ${
                          product.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {product.status}
                      </span>
                    </div>
                  </div>

                  {product.alreadyImported ? (
                    <div className="flex flex-1 items-center">
                      <div className="flex w-full items-center justify-between gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3">
                        <p className="text-sm text-green-700">{ui('Already in your retail store.', 'Zaten perakende mağazanızda.')}</p>
                        {product.importedRetailProduct?.id ? (
                          <Link href={`/retail/dashboard/products/${product.importedRetailProduct.id}/edit`} className="whitespace-nowrap text-sm font-medium text-green-800 underline">
                            {ui('Edit listing', 'İlanı düzenle')}
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {product.hasPacks ? (
                          <>
                            <div>
                              <label className="mb-1 block text-xs font-medium text-gray-600">{ui('Pack', 'Koli')}</label>
                              <select
                                value={s.packSizeId}
                                onChange={(e) => {
                                  setOwnState((prev) => ({ ...prev, [product.id]: { ...prev[product.id], packSizeId: e.target.value } }));
                                  clearRow(product.id);
                                }}
                                className={input}
                              >
                                {product.packSizes.map((pack) => (
                                  <option key={pack.id} value={pack.id}>
                                    {pack.label} ({pack.quantity} {ui('pcs', 'adet')})
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-medium text-gray-600">{ui('Number of packs', 'Koli sayısı')}</label>
                              <input
                                type="number"
                                min={1}
                                value={s.numberOfPacks}
                                onChange={(e) => {
                                  setOwnState((prev) => ({ ...prev, [product.id]: { ...prev[product.id], numberOfPacks: e.target.value } }));
                                  clearRow(product.id);
                                }}
                                className={input}
                              />
                            </div>
                          </>
                        ) : (
                          <div>
                            <label className="mb-1 block text-xs font-medium text-gray-600">{ui('Quantity (pieces)', 'Adet')}</label>
                            <input
                              type="number"
                              min={1}
                              value={s.quantity}
                              onChange={(e) => {
                                setOwnState((prev) => ({ ...prev, [product.id]: { ...prev[product.id], quantity: e.target.value } }));
                                clearRow(product.id);
                              }}
                              className={input}
                            />
                          </div>
                        )}
                        <div>
                          <label className="mb-1 block text-xs font-medium text-gray-600">{ui('Shop price / piece', 'Mağaza fiyatı / adet')}</label>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={s.retailPrice}
                            onChange={(e) => {
                              setOwnState((prev) => ({ ...prev, [product.id]: { ...prev[product.id], retailPrice: e.target.value } }));
                              clearRow(product.id);
                            }}
                            placeholder={cost ? `≥ ${cost.toFixed(2)}` : '0.00'}
                            className={input}
                          />
                        </div>
                        <div className="flex items-end">
                          <button onClick={() => importOwn(product)} disabled={busy} className={primaryBtn}>
                            {busy ? ui('Importing…', 'Aktarılıyor…') : ui('Import', 'Aktar')}
                          </button>
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-gray-500">
                        {ui('Cost', 'Maliyet')}: <span className="font-medium">{money(cost)}</span> · {ui('Stock created', 'Oluşacak stok')}:{' '}
                        <span className="font-medium">{units}</span> {ui('pieces', 'adet')}
                      </p>
                    </div>
                  )}
                </div>
                {rowError[product.id] ? <p className="mt-2 text-xs text-red-600">{rowError[product.id]}</p> : null}
                {rowSuccess[product.id] ? <p className="mt-2 text-xs text-green-700">{rowSuccess[product.id]}</p> : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

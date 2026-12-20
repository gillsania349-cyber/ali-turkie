'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { tokenStorage } from '@/lib/auth';
import { retailProductsApi } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/api-error';

interface ImportablePack {
  id: string;
  label: string;
  quantity: number;
  packPrice: number;
  unitPrice: number | null;
}

interface ImportableProduct {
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

interface ImportableResponse {
  products: ImportableProduct[];
  hasWholesaleBrand: boolean;
  hasRetailBrand: boolean;
}

// Per-product form state kept separate from the (immutable) product list.
interface RowState {
  packSizeId: string;
  numberOfPacks: string;
  quantity: string;
  retailPrice: string;
}

export default function ImportWholesalePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<ImportableProduct[]>([]);
  const [meta, setMeta] = useState<{ hasWholesaleBrand: boolean; hasRetailBrand: boolean }>({
    hasWholesaleBrand: true,
    hasRetailBrand: true,
  });
  const [rowState, setRowState] = useState<Record<string, RowState>>({});
  const [rowError, setRowError] = useState<Record<string, string>>({});
  const [rowSubmitting, setRowSubmitting] = useState<Record<string, boolean>>({});
  const [rowSuccess, setRowSuccess] = useState<Record<string, string>>({});
  const [pageError, setPageError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const token = tokenStorage.getAccessToken();
        if (!token) {
          router.push('/auth/login?redirect=/retail/dashboard/products/import-wholesale');
          return;
        }

        const res = (await retailProductsApi.getImportableWholesale(token)) as ImportableResponse;
        setMeta({
          hasWholesaleBrand: res.hasWholesaleBrand,
          hasRetailBrand: res.hasRetailBrand,
        });
        setProducts(res.products || []);

        // Seed default form state per product.
        const initial: Record<string, RowState> = {};
        (res.products || []).forEach((p) => {
          const defaultPack = p.packSizes[0];
          initial[p.id] = {
            packSizeId: defaultPack?.id || '',
            numberOfPacks: '1',
            quantity: '1',
            retailPrice: '',
          };
        });
        setRowState(initial);
      } catch (err) {
        setPageError(getApiErrorMessage(err, 'Failed to load your wholesale products.'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [router]);

  const updateRow = (productId: string, patch: Partial<RowState>) => {
    setRowState((prev) => ({ ...prev, [productId]: { ...prev[productId], ...patch } }));
    setRowError((prev) => ({ ...prev, [productId]: '' }));
    setRowSuccess((prev) => ({ ...prev, [productId]: '' }));
  };

  // Derived helpers for a given product row.
  const getUnitCost = (product: ImportableProduct, state: RowState): number => {
    if (product.hasPacks) {
      const pack = product.packSizes.find((p) => p.id === state.packSizeId);
      if (!pack) return 0;
      return pack.unitPrice != null ? pack.unitPrice : pack.quantity ? pack.packPrice / pack.quantity : 0;
    }
    return product.wholesalePrice || 0;
  };

  const getTotalUnits = (product: ImportableProduct, state: RowState): number => {
    if (product.hasPacks) {
      const pack = product.packSizes.find((p) => p.id === state.packSizeId);
      const packs = parseInt(state.numberOfPacks, 10);
      if (!pack || isNaN(packs) || packs < 1) return 0;
      return packs * pack.quantity;
    }
    const qty = parseInt(state.quantity, 10);
    return isNaN(qty) || qty < 1 ? 0 : qty;
  };

  const handleImport = async (product: ImportableProduct) => {
    const state = rowState[product.id];
    if (!state) return;

    const unitCost = getUnitCost(product, state);
    const totalUnits = getTotalUnits(product, state);
    const retailPrice = parseFloat(state.retailPrice);

    // Client-side validation with clear, specific messages.
    if (product.hasPacks && !state.packSizeId) {
      setRowError((p) => ({ ...p, [product.id]: 'Please choose a pack to import.' }));
      return;
    }
    if (totalUnits < 1) {
      setRowError((p) => ({
        ...p,
        [product.id]: product.hasPacks
          ? 'Number of packs must be at least 1.'
          : 'Quantity must be at least 1.',
      }));
      return;
    }
    if (!state.retailPrice.trim() || isNaN(retailPrice) || retailPrice <= 0) {
      setRowError((p) => ({ ...p, [product.id]: 'Enter a retail selling price greater than 0.' }));
      return;
    }
    if (retailPrice < unitCost) {
      setRowError((p) => ({
        ...p,
        [product.id]: `Retail price cannot be below the unit cost (${unitCost.toFixed(2)}).`,
      }));
      return;
    }

    try {
      setRowSubmitting((p) => ({ ...p, [product.id]: true }));
      setRowError((p) => ({ ...p, [product.id]: '' }));
      const token = tokenStorage.getAccessToken();
      if (!token) {
        router.push('/auth/login');
        return;
      }

      const payload: any = {
        wholesaleProductId: product.id,
        retailPrice,
      };
      if (product.hasPacks) {
        payload.packSizeId = state.packSizeId;
        payload.numberOfPacks = parseInt(state.numberOfPacks, 10);
      } else {
        payload.quantity = parseInt(state.quantity, 10);
      }

      const created = (await retailProductsApi.importFromWholesale(payload, token)) as { id?: string; slug?: string };

      // Mark this product as imported so the row shows the "already imported" state.
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id
            ? {
                ...p,
                alreadyImported: true,
                importedRetailProduct: created?.id
                  ? { id: created.id, slug: created.slug || '' }
                  : p.importedRetailProduct,
              }
            : p,
        ),
      );
      setRowSuccess((p) => ({ ...p, [product.id]: `Imported ${totalUnits} unit(s) into your retail store as a draft.` }));
    } catch (err) {
      setRowError((p) => ({ ...p, [product.id]: getApiErrorMessage(err, 'Failed to import this product.') }));
    } finally {
      setRowSubmitting((p) => ({ ...p, [product.id]: false }));
    }
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q),
    );
  }, [products, search]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#7A2E4A]" />
        </div>
      </div>
    );
  }

  // Gate: user must own both an approved wholesale brand and retail store.
  if (!meta.hasWholesaleBrand || !meta.hasRetailBrand) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Import from Wholesale</h2>
          <p className="text-sm text-gray-600 mb-6">
            {!meta.hasWholesaleBrand
              ? 'You need an approved wholesale brand to import wholesale products into your retail store.'
              : 'You need an approved retail store before you can import products.'}
          </p>
          <Link
            href={!meta.hasWholesaleBrand ? '/wholesale/brands/register' : '/retail/brands/register'}
            className="inline-flex px-5 py-2.5 bg-[#18181B] !text-white rounded-lg text-sm font-medium hover:bg-black"
          >
            {!meta.hasWholesaleBrand ? 'Register a Wholesale Brand' : 'Register a Retail Store'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 mb-1">Import from Wholesale</h2>
          <p className="text-xs sm:text-sm text-gray-600">
            Cross-list your own wholesale products into your retail store. Pack-based products are imported as
            whole packs and sold as individual units. You set the retail price.
          </p>
        </div>
        <Link
          href="/retail/dashboard/products"
          className="text-sm font-medium text-[#7A2E4A] hover:text-[#5C2238] whitespace-nowrap"
        >
          ← Back to Products
        </Link>
      </div>

      {pageError && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm text-red-700">{pageError}</p>
        </div>
      )}

      {/* Search */}
      {products.length > 0 && (
        <div className="mb-6">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your wholesale products..."
            className="w-full sm:max-w-md px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#7A2E4A]"
          />
        </div>
      )}

      {products.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center">
          <p className="text-sm text-gray-600 mb-4">You have no wholesale products to import yet.</p>
          <Link
            href="/wholesale/dashboard/products/add"
            className="inline-flex px-5 py-2.5 bg-[#18181B] !text-white rounded-lg text-sm font-medium hover:bg-black"
          >
            Add a Wholesale Product
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredProducts.map((product) => {
            const state = rowState[product.id];
            if (!state) return null;
            const unitCost = getUnitCost(product, state);
            const totalUnits = getTotalUnits(product, state);
            const submitting = !!rowSubmitting[product.id];
            const err = rowError[product.id];
            const success = rowSuccess[product.id];

            return (
              <div key={product.id} className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5">
                <div className="flex flex-col lg:flex-row gap-4">
                  {/* Image + name */}
                  <div className="flex gap-4 lg:w-1/3">
                    <div className="w-20 h-20 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                      {product.primaryImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={product.primaryImage} alt={product.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300">
                          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-gray-900 truncate">{product.name}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">Wholesale: {product.wholesalePrice}</p>
                      {product.hasPacks && (
                        <p className="text-xs text-gray-500">{product.packSizes.length} pack option(s)</p>
                      )}
                      <span
                        className={`inline-block mt-1 px-2 py-0.5 rounded text-[11px] font-medium ${
                          product.status === 'active'
                            ? 'bg-green-50 text-green-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {product.status}
                      </span>
                    </div>
                  </div>

                  {/* Import controls */}
                  {product.alreadyImported ? (
                    <div className="flex-1 flex items-center">
                      <div className="w-full bg-green-50 border border-green-200 rounded-lg px-4 py-3 flex items-center justify-between gap-3">
                        <p className="text-sm text-green-700">Already in your retail store.</p>
                        {product.importedRetailProduct?.id && (
                          <Link
                            href={`/retail/dashboard/products/${product.importedRetailProduct.id}/edit`}
                            className="text-sm font-medium text-green-800 underline whitespace-nowrap"
                          >
                            Edit listing
                          </Link>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {/* Pack picker or quantity */}
                        {product.hasPacks ? (
                          <>
                            <div>
                              <label className="block text-xs font-medium text-gray-600 mb-1">Pack</label>
                              <select
                                value={state.packSizeId}
                                onChange={(e) => updateRow(product.id, { packSizeId: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#7A2E4A]"
                              >
                                {product.packSizes.map((pack) => (
                                  <option key={pack.id} value={pack.id}>
                                    {pack.label} ({pack.quantity} units)
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-gray-600 mb-1"># of packs</label>
                              <input
                                type="number"
                                min={1}
                                value={state.numberOfPacks}
                                onChange={(e) => updateRow(product.id, { numberOfPacks: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#7A2E4A]"
                              />
                            </div>
                          </>
                        ) : (
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Quantity (units)</label>
                            <input
                              type="number"
                              min={1}
                              value={state.quantity}
                              onChange={(e) => updateRow(product.id, { quantity: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#7A2E4A]"
                            />
                          </div>
                        )}

                        {/* Retail price */}
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Retail price / unit</label>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={state.retailPrice}
                            onChange={(e) => updateRow(product.id, { retailPrice: e.target.value })}
                            placeholder={unitCost ? `≥ ${unitCost.toFixed(2)}` : '0.00'}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#7A2E4A]"
                          />
                        </div>

                        {/* Import button */}
                        <div className="flex items-end">
                          <button
                            onClick={() => handleImport(product)}
                            disabled={submitting}
                            className="w-full px-4 py-2 bg-[#18181B] !text-white rounded-lg text-sm font-medium hover:bg-black disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            {submitting ? 'Importing…' : 'Import'}
                          </button>
                        </div>
                      </div>

                      {/* Cost / units hint */}
                      <p className="text-xs text-gray-500 mt-2">
                        Unit cost: <span className="font-medium">{unitCost.toFixed(2)}</span>
                        {' · '}
                        Retail stock created: <span className="font-medium">{totalUnits}</span> unit(s)
                      </p>

                      {err && <p className="text-xs text-red-600 mt-2">{err}</p>}
                      {success && <p className="text-xs text-green-600 mt-2">{success}</p>}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

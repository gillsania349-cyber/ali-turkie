'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { tokenStorage } from '@/lib/auth';
import ThemedSelect from '@/components/ui/ThemedSelect';
import {
  ConfirmDialog,
  EmptyState,
  SearchInput,
  SkeletonRows,
  StatusChip,
  StatusTabs,
  TableShell,
  formatTry,
} from '@/components/dashboard/DashUi';

type Section = 'wholesale' | 'retail';

export type SellerProduct = {
  id: string;
  name: string;
  slug: string;
  status: string;
  price: number;
  stock: number;
  lowStockAt: number;
  tracksStock: boolean;
  image: string | null;
  category: string | null;
  minOrder: number;
  isExchangeable: boolean;
  sourceSlug: string | null;
  rejectionReason: string | null;
};

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const LINKS = {
  wholesale: {
    add: '/wholesale/dashboard/products/add',
    edit: (id: string) => `/wholesale/dashboard/products/${id}/edit`,
    view: (slug: string) => `/wholesale/products/${slug}`,
  },
  retail: {
    add: '/retail/dashboard/products/new',
    edit: (id: string) => `/retail/dashboard/products/${id}/edit`,
    view: (slug: string) => `/retail/products/${slug}`,
  },
};

function authHeaders(): Record<string, string> {
  const token = tokenStorage.getAccessToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

type RawProduct = {
  id: string;
  name?: string;
  slug?: string;
  status?: string;
  wholesale_price?: number | string;
  retail_price?: number | string;
  stock_quantity?: number | string;
  low_stock_threshold?: number | string | null;
  track_inventory?: boolean;
  images?: Array<{ image_url?: string; is_primary?: boolean }>;
  category_name?: string | null;
  min_order_quantity?: number | string;
  is_exchangeable?: boolean;
  source_wholesale_slug?: string | null;
  rejection_reason?: string | null;
};

function toProduct(section: Section, p: RawProduct): SellerProduct {
  const images = Array.isArray(p.images) ? p.images : [];
  const primary = images.find((i) => i.is_primary) || images[0];
  return {
    id: p.id,
    name: p.name || 'Untitled',
    slug: p.slug || '',
    status: (p.status || 'draft').toLowerCase(),
    price: Number(section === 'wholesale' ? p.wholesale_price : p.retail_price) || 0,
    stock: Number(p.stock_quantity) || 0,
    lowStockAt: p.low_stock_threshold == null ? 5 : Number(p.low_stock_threshold) || 0,
    tracksStock: p.track_inventory !== false,
    image: primary?.image_url || null,
    category: p.category_name || null,
    minOrder: Number(p.min_order_quantity) || 1,
    isExchangeable: Boolean(p.is_exchangeable),
    sourceSlug: p.source_wholesale_slug || null,
    rejectionReason: p.rejection_reason || null,
  };
}

export const isLowStock = (p: SellerProduct) => p.tracksStock && p.status !== 'deleted' && p.stock <= p.lowStockAt;

/** All of the seller's products (the dashboards work on the full list; sellers rarely have more than a few hundred). */
export function useSellerProducts(section: Section) {
  const [products, setProducts] = useState<SellerProduct[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const path = section === 'wholesale' ? '/wholesale-products/my-products' : '/retail-products/my-products';
    const all: SellerProduct[] = [];
    try {
      for (let page = 1; page <= 10; page++) {
        const res = await fetch(`${API}${path}?page=${page}&limit=100`, {
          headers: authHeaders(),
          cache: 'no-store',
        });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message || 'Could not load products');
        const data = await res.json();
        const rows: RawProduct[] = Array.isArray(data) ? data : data.products || [];
        all.push(...rows.map((p) => toProduct(section, p)));
        if (rows.length < 100) break;
      }
      setProducts(all);
      setError('');
    } catch (e) {
      setProducts([]);
      setError(e instanceof Error ? e.message : 'Could not load products');
    }
  }, [section]);

  useEffect(() => {
    void load();
  }, [load]);

  // Soft-nav / bfcache can restore an old product list; refresh when the page is shown again.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void load();
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load();
    };
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  return { products, setProducts, error, reload: load };
}

const TAB_ORDER = ['all', 'active', 'draft', 'inactive', 'rejected', 'low'];
const TAB_LABEL: Record<string, string> = { all: 'All', active: 'Live', draft: 'Draft', inactive: 'Hidden', rejected: 'Rejected', low: 'Low stock' };

export function SellerProductsTable({ section }: { section: Section }) {
  const router = useRouter();
  const { products, setProducts, error, reload } = useSellerProducts(section);
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [confirm, setConfirm] = useState<null | { kind: 'delete'; product: SellerProduct } | { kind: 'bulk'; enable: boolean }>(null);

  const goAddProduct = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (section !== 'wholesale') return;
      e.preventDefault();
      router.push(`${LINKS.wholesale.add}?new=${Date.now()}`);
    },
    [router, section],
  );

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: 0, low: 0 };
    for (const p of products || []) {
      c.all += 1;
      c[p.status] = (c[p.status] || 0) + 1;
      if (isLowStock(p)) c.low += 1;
    }
    return c;
  }, [products]);

  const [category, setCategory] = useState('all');
  const [priceRange, setPriceRange] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of products || []) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    let rows = (products || []).filter((p) => {
      if (tab === 'low' ? !isLowStock(p) : tab !== 'all' && p.status !== tab) return false;
      if (needle && !p.name.toLowerCase().includes(needle) && !p.slug.includes(needle)) return false;
      if (category !== 'all' && p.category !== category) return false;
      if (priceRange === '0-100' && !(p.price < 100)) return false;
      if (priceRange === '100-500' && !(p.price >= 100 && p.price < 500)) return false;
      if (priceRange === '500-1000' && !(p.price >= 500 && p.price < 1000)) return false;
      if (priceRange === '1000+' && !(p.price >= 1000)) return false;
      return true;
    });

    rows = [...rows].sort((a, b) => {
      switch (sortBy) {
        case 'name-asc':
          return a.name.localeCompare(b.name);
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'stock-asc':
          return a.stock - b.stock;
        case 'stock-desc':
          return b.stock - a.stock;
        default:
          return 0;
      }
    });
    return rows;
  }, [products, search, tab, category, priceRange, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const shown = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  useEffect(() => {
    setPage(1);
  }, [tab, search, category, priceRange, sortBy]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const tabs = TAB_ORDER.filter((t) => t === 'all' || t === tab || (counts[t] || 0) > 0).map((t) => ({
    value: t,
    label: TAB_LABEL[t],
    count: counts[t] || 0,
  }));

  const hasProducts = Boolean(products && products.length > 0);

  const categoryOptions = useMemo(
    () => [{ value: 'all', label: 'All categories' }, ...categories.map((c) => ({ value: c, label: c }))],
    [categories],
  );
  const priceOptions = useMemo(
    () => [
      { value: 'all', label: 'All prices' },
      { value: '0-100', label: 'Under ₺100' },
      { value: '100-500', label: '₺100 – ₺500' },
      { value: '500-1000', label: '₺500 – ₺1,000' },
      { value: '1000+', label: '₺1,000+' },
    ],
    [],
  );
  const sortOptions = useMemo(
    () => [
      { value: 'newest', label: 'Newest' },
      { value: 'name-asc', label: 'Name A–Z' },
      { value: 'name-desc', label: 'Name Z–A' },
      { value: 'price-asc', label: 'Price: low to high' },
      { value: 'price-desc', label: 'Price: high to low' },
      { value: 'stock-asc', label: 'Stock: low to high' },
      { value: 'stock-desc', label: 'Stock: high to low' },
    ],
    [],
  );

  const patch = async (url: string, body: unknown, method = 'PATCH') => {
    const res = await fetch(`${API}${url}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Could not save the change');
    return data;
  };

  const toggleExchange = async (p: SellerProduct) => {
    setProducts((list) => list && list.map((x) => (x.id === p.id ? { ...x, isExchangeable: !p.isExchangeable } : x)));
    try {
      await patch(`/retail-products/my-products/${p.id}/exchangeable`, { isExchangeable: !p.isExchangeable });
    } catch (e) {
      setProducts((list) => list && list.map((x) => (x.id === p.id ? { ...x, isExchangeable: p.isExchangeable } : x)));
      setNotice(e instanceof Error ? e.message : 'Could not save the change');
    }
  };

  const runConfirm = async () => {
    if (!confirm) return;
    const c = confirm;
    setConfirm(null);
    try {
      if (c.kind === 'delete') {
        await patch(`/wholesale-products/${c.product.id}`, undefined, 'DELETE');
        setProducts((list) => list && list.filter((x) => x.id !== c.product.id));
        setNotice(`“${c.product.name}” was removed.`);
      } else {
        await patch('/retail-products/my-products/bulk-status/exchangeable', { isExchangeable: c.enable });
        await reload();
        setNotice(c.enable ? 'All products are open to exchange.' : 'No products are open to exchange now.');
      }
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Could not save the change');
    }
  };

  const unitNote = section === 'wholesale' ? 'per piece' : '';
  const cols = section === 'retail' ? 7 : 6;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0F172A] text-white">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="m3.5 8 8.5-4 8.5 4-8.5 4z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 8v8l8.5 4 8.5-4V8M12 12v8" />
            </svg>
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] md:text-[1.7rem]">Products</h1>
            <p className="mt-1 text-sm text-[#64748B]">
              {products
                ? `${counts.active || 0} live · ${counts.draft || 0} draft${counts.low ? ` · ${counts.low} low on stock` : ''}`
                : 'Your catalogue'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {section === 'retail' ? (
            <Link
              href="/retail/dashboard/products/import-wholesale"
              className="inline-flex h-10 items-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              Import from wholesale
            </Link>
          ) : null}
          <Link
            href={section === 'wholesale' ? '/wholesale/dashboard/products/bulk' : '/retail/dashboard/products/bulk'}
            className="inline-flex h-10 items-center rounded-xl border border-sky-200 bg-sky-50 px-4 text-sm font-semibold text-sky-950 hover:bg-sky-100"
          >
            Bulk upload / API
          </Link>
          <Link
            href={LINKS[section].add}
            prefetch={false}
            onClick={goAddProduct}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-black"
          >
            <span className="text-lg leading-none">+</span> Add product
          </Link>
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <StatusTabs value={tab} onChange={setTab} options={tabs} />
          <SearchInput value={search} onChange={setSearch} placeholder="Search products" />
        </div>

        {hasProducts ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <ThemedSelect
              id="seller-product-category"
              ariaLabel="Category"
              value={category}
              onChange={setCategory}
              options={categoryOptions}
              className="seller-filter-select"
              triggerClassName="seller-filter-select-trigger"
            />

            <ThemedSelect
              id="seller-product-price"
              ariaLabel="Price"
              value={priceRange}
              onChange={setPriceRange}
              options={priceOptions}
              className="seller-filter-select"
              triggerClassName="seller-filter-select-trigger"
            />

            <ThemedSelect
              id="seller-product-sort"
              ariaLabel="Sort"
              value={sortBy}
              onChange={setSortBy}
              options={sortOptions}
              align="right"
              className="seller-filter-select sm:ml-auto"
              triggerClassName="seller-filter-select-trigger"
            />

            {(category !== 'all' || priceRange !== 'all' || sortBy !== 'newest' || search.trim()) && (
              <button
                type="button"
                onClick={() => {
                  setCategory('all');
                  setPriceRange('all');
                  setSortBy('newest');
                  setSearch('');
                }}
                className="h-10 rounded-xl px-3 text-sm font-semibold text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : null}
      </div>

      {error || notice ? (
        <p className={`mb-4 rounded-xl px-4 py-3 text-sm ${error ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-800'}`}>
          {error || notice}
          {notice ? (
            <button type="button" onClick={() => setNotice('')} className="ml-3 font-semibold underline">
              Dismiss
            </button>
          ) : null}
        </p>
      ) : null}

      {section === 'retail' && products && products.length > 0 ? (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-[#64748B]">
          <span>Exchange:</span>
          <button type="button" onClick={() => setConfirm({ kind: 'bulk', enable: true })} className="font-semibold text-[#0F172A] underline-offset-2 hover:underline">
            Open all
          </button>
          <span>·</span>
          <button type="button" onClick={() => setConfirm({ kind: 'bulk', enable: false })} className="font-semibold text-[#0F172A] underline-offset-2 hover:underline">
            Close all
          </button>
          <Link href="/retail/dashboard/exchanges" className="ml-auto font-semibold text-[#0F172A] hover:underline">
            Exchange requests →
          </Link>
        </div>
      ) : null}

      <TableShell>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3">Status</th>
                {section === 'retail' ? <th className="px-4 py-3">Exchange</th> : null}
                <th className="px-4 py-3" />
                <th className="w-0 px-2 py-3" />
              </tr>
            </thead>
            <tbody>
              {!products ? (
                <SkeletonRows cols={cols} />
              ) : shown.length === 0 ? (
                <tr>
                  <td colSpan={cols}>
                    <EmptyState
                      title={products.length ? 'Nothing matches' : 'No products yet'}
                      text={
                        products.length
                          ? 'Try another tab, filter, or search.'
                          : 'Add your first product to start selling.'
                      }
                      action={
                        products.length ? null : (
                          <Link
                            href={LINKS[section].add}
                            prefetch={false}
                            onClick={goAddProduct}
                            className="inline-flex h-10 items-center rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white"
                          >
                            Add product
                          </Link>
                        )
                      }
                    />
                  </td>
                </tr>
              ) : (
                shown.map((p) => (
                  <tr key={p.id} className="border-t border-[#F1F5F9] transition-colors hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#F1F5F9]">
                          {p.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.image} alt="" className="h-full w-full object-cover" loading="lazy" />
                          ) : null}
                        </span>
                        <div className="min-w-0">
                          <Link href={LINKS[section].edit(p.id)} className="line-clamp-1 font-medium text-[#0F172A] hover:underline">
                            {p.name}
                          </Link>
                          <p className="text-xs text-[#94A3B8]">
                            {[p.category, section === 'wholesale' && p.minOrder > 1 ? `MOQ ${p.minOrder}` : null, p.sourceSlug ? 'From wholesale' : null]
                              .filter(Boolean)
                              .join(' · ') || '—'}
                          </p>
                          {p.status === 'rejected' && p.rejectionReason ? <p className="mt-0.5 text-xs text-rose-600">“{p.rejectionReason}”</p> : null}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-semibold text-[#0F172A]">{formatTry(p.price)}</span>
                      {unitNote ? <span className="block text-[11px] text-[#94A3B8]">{unitNote}</span> : null}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={isLowStock(p) ? 'font-semibold text-amber-600' : 'text-[#0F172A]'}>{p.tracksStock ? p.stock : '∞'}</span>
                      {isLowStock(p) ? <span className="block text-[11px] text-amber-600">{p.stock === 0 ? 'Out of stock' : 'Low'}</span> : null}
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={p.status === 'active' ? 'live' : p.status === 'inactive' ? 'hidden' : p.status} />
                    </td>
                    {section === 'retail' ? (
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={p.isExchangeable}
                          aria-label={`Open ${p.name} to exchange`}
                          onClick={() => toggleExchange(p)}
                          className={`relative h-6 w-11 rounded-full transition-colors ${p.isExchangeable ? 'bg-[#0F172A]' : 'bg-[#CBD5E1]'}`}
                        >
                          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${p.isExchangeable ? 'left-[22px]' : 'left-0.5'}`} />
                        </button>
                      </td>
                    ) : null}
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        {p.status === 'active' && p.slug ? (
                          <Link
                            href={LINKS[section].view(p.slug)}
                            target="_blank"
                            className="inline-flex h-8 items-center rounded-lg px-2.5 text-xs font-semibold text-[#64748B] hover:bg-white hover:text-[#0F172A]"
                          >
                            View
                          </Link>
                        ) : null}
                        <Link
                          href={LINKS[section].edit(p.id)}
                          className="inline-flex h-8 items-center rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                        >
                          Edit
                        </Link>
                      </div>
                    </td>
                    <td className="px-2 py-3">
                      {section === 'wholesale' ? (
                        <button
                          type="button"
                          onClick={() => setConfirm({ kind: 'delete', product: p })}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Delete ${p.name}`}
                        >
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                          </svg>
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </TableShell>

      {hasProducts && filtered.length > 0 ? (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[#64748B]">
            Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filtered.length)} of {filtered.length}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-9 items-center rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-semibold text-[#0F172A] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <span className="min-w-[4.5rem] text-center text-sm font-medium text-[#0F172A]">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-9 items-center rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-semibold text-[#0F172A] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.kind === 'delete' ? 'Delete this product?' : confirm?.enable ? 'Open every product to exchange?' : 'Close every product to exchange?'}
        text={
          confirm?.kind === 'delete'
            ? `“${confirm.product.name}” is removed from your store and the catalogue. Past orders keep their details.`
            : 'This changes the exchange setting on all of your retail products.'
        }
        confirmLabel={confirm?.kind === 'delete' ? 'Delete' : 'Apply to all'}
        onCancel={() => setConfirm(null)}
        onConfirm={runConfirm}
      />
    </div>
  );
}

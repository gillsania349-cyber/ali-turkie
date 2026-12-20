'use client';

import { formatTry } from '@/components/dashboard/DashUi';

export type AdminProductDetail = {
  id: string;
  kind: 'wholesale' | 'retail';
  name: string;
  slug: string;
  sku?: string | null;
  barcode?: string | null;
  modelCode?: string | null;
  status: string;
  condition?: string | null;
  rejectionReason?: string | null;
  description?: string | null;
  shortDescription?: string | null;
  price: number;
  wholesalePrice?: number | null;
  retailPrice?: number | null;
  compareAtPrice?: number | null;
  salePercentage?: number | null;
  vatRate?: number | null;
  stockQuantity: number;
  minOrderQuantity?: number | null;
  trackInventory?: boolean;
  lowStockThreshold?: number | null;
  isFeatured?: boolean;
  isExchangeable?: boolean;
  shippingInfo?: string | null;
  isShippingFree?: boolean;
  shippingCost?: number | null;
  estimatedDeliveryDays?: number | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaKeywords?: string | null;
  productDetails?: any;
  categoryName?: string | null;
  subcategoryName?: string | null;
  brandId?: string | null;
  brandName?: string | null;
  brandStatus?: string | null;
  createdAt?: string;
  updatedAt?: string;
  images: Array<{
    id: string;
    imageUrl: string;
    isPrimary: boolean;
    colorName?: string | null;
    colorValue?: string | null;
  }>;
  packSizes: Array<{
    id: string;
    label: string;
    quantity: number;
    packPrice: number;
    unitPrice: number;
    isAvailable: boolean;
    hasFixedQuantities?: boolean;
    allowBuyerMix?: boolean;
    colorExtraPrices?: Record<string, number>;
    variants?: any[];
  }>;
  variations: Array<{
    id: string;
    variationType: string;
    name: string;
    value: string;
    isAvailable: boolean;
  }>;
  redeemCodes?: Array<{
    id: string;
    code: string;
    discountPercent: number;
    isActive: boolean;
    productScoped: boolean;
    maxUses?: number | null;
    usesCount: number;
  }>;
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#94A3B8]">{label}</dt>
      <dd className="mt-0.5 text-sm text-[#0F172A] break-words">{children || '—'}</dd>
    </div>
  );
}

function statusClass(status: string) {
  const s = String(status || '').toLowerCase();
  if (s === 'active') return 'bg-emerald-50 text-emerald-800 ring-emerald-200';
  if (s === 'rejected') return 'bg-rose-50 text-rose-800 ring-rose-200';
  if (s === 'draft') return 'bg-slate-100 text-slate-700 ring-slate-200';
  if (s === 'inactive') return 'bg-amber-50 text-amber-900 ring-amber-200';
  return 'bg-sky-50 text-sky-900 ring-sky-200';
}

type Props = {
  open: boolean;
  loading: boolean;
  detail: AdminProductDetail | null;
  error?: string;
  onClose: () => void;
};

export default function AdminProductDetailDrawer({ open, loading, detail, error, onClose }: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[85] flex justify-end" role="dialog" aria-modal="true">
      <button type="button" className="absolute inset-0 bg-[#0F172A]/45" aria-label="Close" onClick={onClose} />
      <aside className="relative flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#94A3B8]">
              Product details
            </p>
            <h2 className="mt-0.5 truncate text-lg font-semibold text-[#0F172A]">
              {detail?.name || (loading ? 'Loading…' : 'Product')}
            </h2>
            {detail ? (
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ${statusClass(detail.status)}`}
                >
                  {detail.status}
                </span>
                <span className="text-xs text-[#64748B]">{detail.brandName || 'No brand'}</span>
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            aria-label="Close details"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-xl bg-[#F1F5F9]" />
              ))}
            </div>
          ) : error ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </p>
          ) : !detail ? (
            <p className="text-sm text-[#64748B]">No details available.</p>
          ) : (
            <div className="space-y-6">
              {detail.images?.length ? (
                <div>
                  <p className="mb-2 text-sm font-semibold text-[#0F172A]">Images</p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {detail.images.map((img) => (
                      <div
                        key={img.id}
                        className={`relative aspect-square overflow-hidden rounded-xl bg-[#F1F5F9] ring-1 ${
                          img.isPrimary ? 'ring-[#0F172A]' : 'ring-[#E2E8F0]'
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img.imageUrl} alt="" className="h-full w-full object-cover" />
                        {img.isPrimary ? (
                          <span className="absolute left-1 top-1 rounded bg-[#0F172A] px-1.5 py-0.5 text-[9px] font-bold text-white">
                            Main
                          </span>
                        ) : null}
                        {img.colorName ? (
                          <span className="absolute bottom-1 left-1 right-1 truncate rounded bg-white/95 px-1.5 py-0.5 text-[10px] font-medium text-[#0F172A]">
                            {img.colorName}
                          </span>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="rounded-xl bg-[#F8FAFC] px-3 py-2 text-sm text-[#64748B]">No images uploaded.</p>
              )}

              <dl className="grid grid-cols-2 gap-4">
                <Field label="Brand">{detail.brandName}</Field>
                <Field label="Brand status">
                  <span className="capitalize">{detail.brandStatus || '—'}</span>
                </Field>
                <Field label="Category">{detail.categoryName}</Field>
                <Field label="Subcategory">{detail.subcategoryName}</Field>
                <Field label="SKU">{detail.sku}</Field>
                <Field label="Barcode">{detail.barcode}</Field>
                {detail.kind === 'wholesale' ? (
                  <>
                    <Field label="Wholesale price">{formatTry(detail.wholesalePrice ?? detail.price)}</Field>
                    <Field label="Suggested retail">
                      {detail.retailPrice != null ? formatTry(detail.retailPrice) : '—'}
                    </Field>
                    <Field label="MOQ">{detail.minOrderQuantity ?? '—'}</Field>
                    <Field label="Model code">{detail.modelCode}</Field>
                  </>
                ) : (
                  <>
                    <Field label="Retail price">{formatTry(detail.retailPrice ?? detail.price)}</Field>
                    <Field label="Compare-at">
                      {detail.compareAtPrice != null ? formatTry(detail.compareAtPrice) : '—'}
                    </Field>
                  </>
                )}
                <Field label="Sale %">
                  {detail.salePercentage != null ? `${detail.salePercentage}%` : '—'}
                </Field>
                <Field label="VAT %">{detail.vatRate != null ? `${detail.vatRate}%` : '—'}</Field>
                <Field label="Stock">{detail.stockQuantity}</Field>
                <Field label="Slug">{detail.slug}</Field>
              </dl>

              {detail.rejectionReason ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">Rejection reason</p>
                  <p className="mt-1 text-sm text-rose-900">{detail.rejectionReason}</p>
                </div>
              ) : null}

              <div>
                <p className="mb-1 text-sm font-semibold text-[#0F172A]">Short description</p>
                <p className="text-sm leading-relaxed text-[#475569]">
                  {detail.shortDescription || '—'}
                </p>
              </div>
              <div>
                <p className="mb-1 text-sm font-semibold text-[#0F172A]">Full description</p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#475569]">
                  {detail.description || '—'}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] p-4">
                <p className="mb-3 text-sm font-semibold text-[#0F172A]">Seller redeem codes</p>
                {detail.redeemCodes?.length ? (
                  <ul className="space-y-2">
                    {detail.redeemCodes.map((c) => (
                      <li
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2 text-sm"
                      >
                        <span className="font-mono font-semibold text-[#0F172A]">{c.code}</span>
                        <span className="text-[#0F172A]">{c.discountPercent}% off</span>
                        <span className="text-xs text-[#64748B]">
                          {c.productScoped ? 'This product' : 'All brand products'}
                          {c.maxUses != null ? ` · ${c.usesCount}/${c.maxUses} uses` : ` · ${c.usesCount} uses`}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            c.isActive ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {c.isActive ? 'Active' : 'Off'}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-[#64748B]">No redeem codes from this seller for this product.</p>
                )}
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="mb-3 text-sm font-semibold text-[#0F172A]">Shipping</p>
                <dl className="grid grid-cols-2 gap-3">
                  <Field label="Free shipping">{detail.isShippingFree ? 'Yes' : 'No'}</Field>
                  <Field label="Shipping cost">
                    {detail.shippingCost != null ? formatTry(detail.shippingCost) : '—'}
                  </Field>
                  <Field label="Delivery days">{detail.estimatedDeliveryDays ?? '—'}</Field>
                  <Field label="Notes">{detail.shippingInfo}</Field>
                </dl>
              </div>

              {(detail.metaTitle || detail.metaDescription || detail.metaKeywords) && (
                <div className="rounded-2xl border border-[#E2E8F0] p-4">
                  <p className="mb-3 text-sm font-semibold text-[#0F172A]">SEO</p>
                  <dl className="space-y-3">
                    <Field label="Meta title">{detail.metaTitle}</Field>
                    <Field label="Meta description">{detail.metaDescription}</Field>
                    <Field label="Keywords">{detail.metaKeywords}</Field>
                  </dl>
                </div>
              )}

              {detail.kind === 'wholesale' && detail.packSizes?.length ? (
                <div>
                  <p className="mb-2 text-sm font-semibold text-[#0F172A]">
                    Pack sizes ({detail.packSizes.length})
                  </p>
                  <ul className="space-y-2">
                    {detail.packSizes.map((pack) => (
                      <li
                        key={pack.id}
                        className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="text-sm font-semibold text-[#0F172A]">
                            {pack.label || `${pack.quantity} pieces`}
                          </p>
                          <p className="text-sm font-semibold text-[#0F172A]">
                            {formatTry(pack.packPrice)}
                          </p>
                        </div>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          {pack.quantity} pcs · {formatTry(pack.unitPrice)}/pc
                          {pack.allowBuyerMix ? ' · buyer mix' : ''}
                          {pack.hasFixedQuantities ? ' · fixed mix' : ''}
                          {Array.isArray(pack.variants) && pack.variants.length
                            ? ` · ${pack.variants.length} variants`
                            : ''}
                        </p>
                        {pack.colorExtraPrices && Object.keys(pack.colorExtraPrices).length ? (
                          <p className="mt-1 text-xs text-[#475569]">
                            Luxury extras:{' '}
                            {Object.entries(pack.colorExtraPrices)
                              .map(([name, extra]) => `${name} +${formatTry(Number(extra))}`)
                              .join(', ')}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {detail.kind === 'retail' && detail.variations?.length ? (
                <div>
                  <p className="mb-2 text-sm font-semibold text-[#0F172A]">
                    Variations ({detail.variations.length})
                  </p>
                  <ul className="divide-y divide-[#F1F5F9] rounded-xl border border-[#E2E8F0]">
                    {detail.variations.map((v) => (
                      <li key={v.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                        <span className="text-[#64748B]">{v.variationType}</span>
                        <span className="font-medium text-[#0F172A]">
                          {v.name || v.value}
                          {!v.isAvailable ? (
                            <span className="ml-2 text-xs font-normal text-rose-600">unavailable</span>
                          ) : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {detail.productDetails &&
              typeof detail.productDetails === 'object' &&
              Object.keys(detail.productDetails).length ? (
                <div>
                  <p className="mb-2 text-sm font-semibold text-[#0F172A]">Product details</p>
                  <pre className="max-h-48 overflow-auto rounded-xl bg-[#0F172A] p-3 text-xs text-slate-200">
                    {JSON.stringify(detail.productDetails, null, 2)}
                  </pre>
                </div>
              ) : null}

              <dl className="grid grid-cols-2 gap-3 border-t border-[#E2E8F0] pt-4 text-xs text-[#94A3B8]">
                <Field label="Created">
                  {detail.createdAt ? new Date(detail.createdAt).toLocaleString() : '—'}
                </Field>
                <Field label="Updated">
                  {detail.updatedAt ? new Date(detail.updatedAt).toLocaleString() : '—'}
                </Field>
              </dl>

              {detail.slug ? (
                <a
                  href={`/${detail.kind}/products/${detail.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex text-sm font-semibold text-sky-800 underline hover:text-sky-950"
                >
                  Open live listing ↗
                </a>
              ) : null}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { tokenStorage } from '@/lib/auth';
import { brandApi, retailProductsApi } from '@/lib/api';
import { ConfirmDialog, PageHeader } from '@/components/dashboard/DashUi';
import OtherImagesGallery, { type OtherGalleryImage } from '@/components/dashboard/OtherImagesGallery';
import ImageColorPicker from '@/components/ui/ImageColorPicker';
import ProductInfoSectionsEditor from '@/components/dashboard/ProductInfoSectionsEditor';
import { sanitizeInfoSections, type InfoSection } from '@/lib/retail/info-sections';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

type Option = { id: string; name: string };

type RetailImg = {
  key: string;
  url: string;
  colorName: string;
  colorValue: string;
  isPrimary: boolean;
};

const field =
  'mt-1.5 w-full h-11 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm text-[#0F172A] outline-none transition focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10';
const label = 'block text-sm font-medium text-[#0F172A]';
const select = `${field} appearance-none bg-[length:16px] bg-[right_12px_center] bg-no-repeat pl-10 pr-10 text-center`;
const chevron = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748B' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
};

export default function NewRetailProductPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    shortDescription: '',
    description: '',
    categoryId: '',
    subcategoryId: '',
    retailPrice: '',
    compareAtPrice: '',
    stockQuantity: '0',
    lowStockThreshold: '5',
    sku: '',
    isExchangeable: false,
  });
  const [images, setImages] = useState<RetailImg[]>([]);
  const [infoSections, setInfoSections] = useState<InfoSection[]>([]);
  const [categories, setCategories] = useState<Option[]>([]);
  const [subcategories, setSubcategories] = useState<Option[]>([]);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [saving, setSaving] = useState<'' | 'draft' | 'active'>('');
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof typeof form, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));
  const cover = images.find((img) => img.isPrimary) || null;
  const otherImages: OtherGalleryImage[] = images
    .filter((img) => !img.isPrimary)
    .map((img) => ({
      key: img.key,
      url: img.url,
      colorName: img.colorName,
      colorValue: img.colorValue,
    }));

  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    brandApi
      .getCategories(token)
      .then((rows) => setCategories(((rows as Option[]) || []).map((c) => ({ id: c.id, name: c.name }))))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    if (!form.categoryId) return;
    let cancelled = false;
    fetch(`${API}/wholesale-products/subcategories?categoryId=${form.categoryId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => !cancelled && setSubcategories((Array.isArray(rows) ? rows : []).map((s: Option) => ({ id: s.id, name: s.name }))))
      .catch(() => !cancelled && setSubcategories([]));
    return () => {
      cancelled = true;
    };
  }, [form.categoryId]);

  const uploadCover = async (files: FileList | null) => {
    const token = tokenStorage.getAccessToken();
    const file = files?.[0];
    if (!file || !token) return;
    setUploadingCover(true);
    setError('');
    try {
      const res = (await retailProductsApi.uploadProductImage(file, token)) as { url?: string };
      if (!res?.url) throw new Error('Upload failed');
      const next: RetailImg = {
        key: res.url,
        url: res.url,
        colorName: '',
        colorValue: '',
        isPrimary: true,
      };
      setImages((list) => [next, ...list.filter((img) => !img.isPrimary)]);
    } catch {
      setError('Cover image could not be uploaded. Try a smaller JPG or PNG.');
    } finally {
      setUploadingCover(false);
    }
  };

  const processOtherFiles = async (
    files: File[],
    report: (done: number, total: number) => void,
  ): Promise<OtherGalleryImage[]> => {
    const token = tokenStorage.getAccessToken();
    if (!token) throw new Error('Please sign in again.');
    const out: OtherGalleryImage[] = [];
    for (let i = 0; i < files.length; i++) {
      const res = (await retailProductsApi.uploadProductImage(files[i], token)) as { url?: string };
      if (!res?.url) throw new Error(`Could not upload image ${i + 1}`);
      out.push({ key: res.url, url: res.url, colorName: '', colorValue: '' });
      report(i + 1, files.length);
    }
    return out;
  };

  const applyOtherGalleryChange = (nextOthers: OtherGalleryImage[]) => {
    setImages((prev) => {
      const main = prev.find((img) => img.isPrimary);
      const mapped: RetailImg[] = nextOthers.map((o) => ({
        key: o.key,
        url: o.url,
        colorName: o.colorName || '',
        colorValue: o.colorValue || '',
        isPrimary: false,
      }));
      return main ? [main, ...mapped] : mapped;
    });
  };

  const validate = () => {
    if (!form.name.trim()) return 'Give the product a name.';
    if (!(Number(form.retailPrice) > 0)) return 'Set a price above zero.';
    if (form.compareAtPrice && Number(form.compareAtPrice) <= Number(form.retailPrice)) return 'The “was” price must be higher than the price.';
    if (!(Number(form.stockQuantity) >= 0)) return 'Stock cannot be negative.';
    return '';
  };

  const save = async (status: 'draft' | 'active') => {
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(status);
    setError('');
    try {
      const res = await fetch(`${API}/retail-products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenStorage.getAccessToken() || ''}` },
        body: JSON.stringify({
          ...form,
          name: form.name.trim(),
          retailPrice: Number(form.retailPrice),
          compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : undefined,
          stockQuantity: Number(form.stockQuantity) || 0,
          lowStockThreshold: Number(form.lowStockThreshold) || 0,
          categoryId: form.categoryId || undefined,
          subcategoryId: form.subcategoryId || undefined,
          status,
          infoSections: sanitizeInfoSections(infoSections),
          images: images.map((img, i) => ({
            imageUrl: img.url,
            displayOrder: i,
            isPrimary: img.isPrimary || i === 0,
            colorName: img.colorName || undefined,
            colorValue: img.colorValue || undefined,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'The product could not be saved.');
      router.push('/retail/dashboard/products');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The product could not be saved.');
      setSaving('');
    }
  };

  const card = 'rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6';

  return (
    <div>
      <Link href="/retail/dashboard/products" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-[#64748B] hover:text-[#0F172A]">
        ← Products
      </Link>
      <PageHeader title="Add a product" description="Create a listing for your retail store. Save it as a draft until it's ready." />

      {error ? <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <section className={card}>
            <h2 className="mb-4 font-semibold text-[#0F172A]">Details</h2>
            <div className="space-y-4">
              <label className={label}>
                Name
                <input className={field} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Linen relaxed shirt" maxLength={160} />
              </label>
              <label className={label}>
                Short summary
                <input className={field} value={form.shortDescription} onChange={(e) => set('shortDescription', e.target.value)} placeholder="One line shown on product cards" maxLength={200} />
              </label>
              <label className={label}>
                Description
                <textarea
                  className={`${field} h-36 resize-y py-3`}
                  value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                  placeholder="Materials, fit, care and anything a buyer should know"
                />
              </label>
            </div>
          </section>

          <section className={card}>
            <h2 className="mb-4 font-semibold text-[#0F172A]">Photos</h2>
            <div className="mb-6 space-y-2">
              <p className="text-sm font-medium text-[#0F172A]">Cover image</p>
              {cover ? (
                <div className="relative w-40 aspect-square overflow-hidden rounded-xl bg-[#F1F5F9]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={cover.url} alt="" className="h-full w-full object-cover" />
                  <span className="absolute left-2 top-2 rounded-md bg-[#0F172A] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    Cover
                  </span>
                  <button
                    type="button"
                    onClick={() => setImages((list) => list.filter((img) => !img.isPrimary))}
                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-sm shadow"
                    aria-label="Remove cover"
                  >
                    ✕
                  </button>
                </div>
              ) : null}
              {cover ? (
                <div className="w-full max-w-xs">
                  <ImageColorPicker
                    label="Colour of the cover photo"
                    colorName={cover.colorName}
                    colorValue={cover.colorValue}
                    onChange={(colorName, colorValue) =>
                      setImages((list) => list.map((img) => (img.isPrimary ? { ...img, colorName, colorValue } : img)))
                    }
                  />
                </div>
              ) : null}
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-sky-800 underline">
                {uploadingCover ? 'Uploading cover…' : cover ? 'Replace cover' : 'Upload cover image'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploadingCover}
                  onChange={(e) => {
                    void uploadCover(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <OtherImagesGallery
              images={otherImages}
              onChange={applyOtherGalleryChange}
              processFiles={processOtherFiles}
              progressVerb="Uploading"
              maxCount={Math.max(0, 12 - (cover ? 1 : 0))}
              inputId="retail-other-images-new"
            />
          </section>

          <section className={card}>
            <ProductInfoSectionsEditor sections={infoSections} onChange={setInfoSections} />
          </section>

          <section className={card}>
            <h2 className="mb-4 font-semibold text-[#0F172A]">Price & stock</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={label}>
                Price (₺)
                <input className={field} inputMode="decimal" value={form.retailPrice} onChange={(e) => set('retailPrice', e.target.value.replace(/[^\d.]/g, ''))} placeholder="0.00" />
              </label>
              <label className={label}>
                Was price (₺) <span className="font-normal text-[#94A3B8]">optional</span>
                <input className={field} inputMode="decimal" value={form.compareAtPrice} onChange={(e) => set('compareAtPrice', e.target.value.replace(/[^\d.]/g, ''))} placeholder="Shows a sale badge" />
              </label>
              <label className={label}>
                In stock
                <input className={field} inputMode="numeric" value={form.stockQuantity} onChange={(e) => set('stockQuantity', e.target.value.replace(/\D/g, ''))} />
              </label>
              <label className={label}>
                Warn me below
                <input className={field} inputMode="numeric" value={form.lowStockThreshold} onChange={(e) => set('lowStockThreshold', e.target.value.replace(/\D/g, ''))} />
              </label>
              <label className={`${label} sm:col-span-2`}>
                SKU <span className="font-normal text-[#94A3B8]">optional</span>
                <input className={field} value={form.sku} onChange={(e) => set('sku', e.target.value)} />
              </label>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className={card}>
            <h2 className="mb-4 font-semibold text-[#0F172A]">Organise</h2>
            <div className="space-y-4">
              <label className={label}>
                Category
                <select
                  className={select}
                  style={chevron}
                  value={form.categoryId}
                  onChange={(e) => {
                    set('categoryId', e.target.value);
                    set('subcategoryId', '');
                    if (!e.target.value) setSubcategories([]);
                  }}
                >
                  <option value="">Choose a category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              {subcategories.length ? (
                <label className={label}>
                  Subcategory
                  <select className={select} style={chevron} value={form.subcategoryId} onChange={(e) => set('subcategoryId', e.target.value)}>
                    <option value="">None</option>
                    {subcategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-[#F8FAFC] p-3">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#0F172A]" checked={form.isExchangeable} onChange={(e) => set('isExchangeable', e.target.checked)} />
                <span className="text-sm">
                  <b className="font-semibold text-[#0F172A]">Open to exchange</b>
                  <span className="block text-xs text-[#64748B]">Other stores can propose swaps for this item.</span>
                </span>
              </label>
            </div>
          </section>

          <section className={`${card} lg:sticky lg:top-6`}>
            <button
              type="button"
              disabled={!!saving || uploadingCover}
              onClick={() => {
                const problem = validate();
                if (problem) setError(problem);
                else setConfirmPublish(true);
              }}
              className="h-11 w-full rounded-xl bg-[#0F172A] text-sm font-semibold text-white hover:bg-black disabled:opacity-50"
            >
              {saving === 'active' ? 'Publishing…' : 'Publish'}
            </button>
            <button
              type="button"
              disabled={!!saving || uploadingCover}
              onClick={() => save('draft')}
              className="mt-2 h-11 w-full rounded-xl border border-[#E2E8F0] text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50"
            >
              {saving === 'draft' ? 'Saving…' : 'Save as draft'}
            </button>
            <p className="mt-3 text-xs leading-relaxed text-[#94A3B8]">Drafts are only visible to you. You can edit a product at any time after publishing.</p>
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmPublish}
        title="Publish this product?"
        text="It goes live in the retail store right away. Our team reviews new listings and may take one down if it breaks the rules."
        confirmLabel="Publish now"
        onCancel={() => setConfirmPublish(false)}
        onConfirm={() => {
          setConfirmPublish(false);
          void save('active');
        }}
      />
    </div>
  );
}

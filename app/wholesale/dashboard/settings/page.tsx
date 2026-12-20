'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import SellerShell from '@/components/dashboard/SellerShell';
import { brandApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';
import CountrySelect from '@/components/ui/CountrySelect';
import CategorySelect from '@/components/ui/CategorySelect';
import PaymentSettingsForm from '@/components/payments/PaymentSettingsForm';

function SectionIcon({ name }: { name: 'brand' | 'contact' | 'location' | 'images' | 'payment' }) {
  const p = {
    className: 'h-4 w-4',
    fill: 'none' as const,
    stroke: 'currentColor',
    viewBox: '0 0 24 24',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };
  switch (name) {
    case 'brand':
      return <svg {...p}><path d="M4 10h16v10H4z" /><path d="M3 10 5 4h14l2 6M9 20v-5h6v5" /></svg>;
    case 'contact':
      return <svg {...p}><path d="M4 6h16v12H4z" /><path d="m4 7 8 6 8-6" /></svg>;
    case 'location':
      return <svg {...p}><path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></svg>;
    case 'images':
      return <svg {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="10" r="1.5" /><path d="m21 15-4.5-4.5L7 20" /></svg>;
    default:
      return <svg {...p}><rect x="3" y="6" width="18" height="13" rx="2.5" /><path d="M3 10h18M16 15h2" /></svg>;
  }
}

function statusTone(status: string) {
  const s = status.toLowerCase();
  if (s === 'approved') return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
  if (s === 'pending') return 'bg-amber-50 text-amber-700 ring-amber-200';
  if (s === 'rejected') return 'bg-rose-50 text-rose-700 ring-rose-200';
  return 'bg-slate-100 text-slate-600 ring-slate-200';
}

export default function SettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [activeTab, setActiveTab] = useState<'brand' | 'payment'>('brand');
  const [brandId, setBrandId] = useState('');

  const [brandData, setBrandData] = useState({
    brandName: '',
    displayName: '',
    description: '',
    country: '',
    contactEmail: '',
    phone: '',
    website: '',
    category: '',
    logoUrl: '',
    coverImageUrl: '',
    status: '',
  });

  useEffect(() => {
    const fetchBrand = async () => {
      try {
        setLoading(true);
        setError('');
        const token = tokenStorage.getAccessToken();
        if (!token) {
          router.push('/auth/login');
          return;
        }

        const response: any = await brandApi.getMyBrand(token);
        if (response === null) {
          setError('No brand found. Please register your brand first.');
          return;
        }

        if (response && typeof response === 'object') {
          if (
            'message' in response &&
            response.message &&
            !('id' in response) &&
            !('displayName' in response) &&
            !('display_name' in response)
          ) {
            setError(response.message || 'No brand found. Please register your brand first.');
            return;
          }

          setBrandData({
            brandName: response.brandName || response.brand_name || '',
            displayName: response.displayName || response.display_name || '',
            description: response.description || '',
            country: response.country || '',
            contactEmail: response.contactEmail || response.contact_email || '',
            phone: response.phone || '',
            website: response.website || '',
            category: response.category || '',
            logoUrl: response.logoUrl || response.logo_url || '',
            coverImageUrl: response.coverImageUrl || response.cover_image_url || '',
            status: response.status || '',
          });
          setBrandId(response.id || response.brand_id || '');
        } else {
          setError('No brand found. Please register your brand first.');
        }
      } catch (err: any) {
        setError(err.response?.data?.message || err.message || 'Failed to fetch brand information');
      } finally {
        setLoading(false);
      }
    };

    fetchBrand();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      setSuccess(false);
      const token = tokenStorage.getAccessToken();
      if (!token) {
        router.push('/auth/login');
        return;
      }

      await brandApi.updateMyBrand(
        {
          displayName: brandData.displayName,
          description: brandData.description || undefined,
          country: brandData.country,
          contactEmail: brandData.contactEmail,
          phone: brandData.phone || undefined,
          website: brandData.website || undefined,
          category: brandData.category || undefined,
          logoUrl: brandData.logoUrl || undefined,
          coverImageUrl: brandData.coverImageUrl || undefined,
        },
        token,
      );
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to update brand information');
    } finally {
      setSaving(false);
    }
  };

  const uploadImage = async (file: File, type: 'logo' | 'cover') => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      setError('Not authenticated');
      return;
    }
    if (type === 'logo') setUploadingLogo(true);
    else setUploadingCover(true);
    setError('');
    try {
      const response: any = await brandApi.uploadBrandImage(file, type, token);
      if (response.url) {
        setBrandData((prev) =>
          type === 'logo' ? { ...prev, logoUrl: response.url } : { ...prev, coverImageUrl: response.url },
        );
      }
    } catch (err: any) {
      setError(err.message || `Failed to upload ${type}`);
    } finally {
      if (type === 'logo') setUploadingLogo(false);
      else setUploadingCover(false);
    }
  };

  if (loading) {
    return (
      <SellerShell section="wholesale">
        <div className="flex min-h-[50vh] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#0F172A]" />
            <p className="mt-3 text-sm text-[#64748B]">Loading store settings…</p>
          </div>
        </div>
      </SellerShell>
    );
  }

  const storeHref = brandData.brandName
    ? `/wholesale/brands/${encodeURIComponent(brandData.brandName)}`
    : '/wholesale';

  return (
    <SellerShell section="wholesale">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0F172A] text-white">
                <SectionIcon name="brand" />
              </span>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">Store settings</h1>
                <p className="mt-1 text-sm text-[#64748B]">
                  Update how buyers see your brand on Gedikpaşa.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {brandData.status ? (
                <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${statusTone(brandData.status)}`}>
                  {brandData.status}
                </span>
              ) : null}
              {brandData.brandName ? (
                <Link
                  href={storeHref}
                  className="inline-flex h-10 items-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  View store
                </Link>
              ) : null}
            </div>
          </div>

          <div className="mb-6 inline-flex flex-wrap gap-1 rounded-2xl border border-[#E2E8F0] bg-white p-1 shadow-sm">
            {([
              { id: 'brand' as const, label: 'Brand profile', icon: 'brand' as const },
              { id: 'payment' as const, label: 'Payments', icon: 'payment' as const },
            ]).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                  activeTab === tab.id ? 'bg-[#0F172A] text-white' : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                <SectionIcon name={tab.icon} />
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'payment' ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
              <PaymentSettingsForm brandScope="wholesale_brand" brandId={brandId} accent="blue" />
            </div>
          ) : (
            <>
              {error ? (
                <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
              ) : null}
              {success ? (
                <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                  Brand information updated successfully.
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
                <aside className="space-y-4">
                  <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
                    <div className="relative h-28 bg-[#E2E8F0]">
                      {brandData.coverImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={brandData.coverImageUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs font-medium text-[#94A3B8]">Cover</div>
                      )}
                      <div className="absolute -bottom-8 left-4 h-16 w-16 overflow-hidden rounded-2xl border-4 border-white bg-white shadow">
                        {brandData.logoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={brandData.logoUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full items-center justify-center text-lg font-bold text-[#94A3B8]">
                            {(brandData.displayName || brandData.brandName || '?').charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="px-4 pb-4 pt-10">
                      <p className="truncate text-base font-semibold text-[#0F172A]">
                        {brandData.displayName || 'Your store'}
                      </p>
                      <p className="truncate text-xs text-[#64748B]">
                        {brandData.brandName ? `gedikpasa.com/${brandData.brandName}` : 'Handle locked after registration'}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">Media</p>
                    <div className="space-y-3">
                      <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-[#0F172A]">Logo</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingLogo}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void uploadImage(file, 'logo');
                          }}
                          className="block w-full text-xs text-[#64748B] file:mr-3 file:rounded-lg file:border-0 file:bg-[#F1F5F9] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#0F172A]"
                        />
                        {uploadingLogo ? <p className="mt-1 text-xs text-[#64748B]">Uploading…</p> : null}
                      </label>
                      <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-[#0F172A]">Cover banner</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingCover}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void uploadImage(file, 'cover');
                          }}
                          className="block w-full text-xs text-[#64748B] file:mr-3 file:rounded-lg file:border-0 file:bg-[#F1F5F9] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#0F172A]"
                        />
                        {uploadingCover ? <p className="mt-1 text-xs text-[#64748B]">Uploading…</p> : null}
                      </label>
                    </div>
                  </div>
                </aside>

                <div className="space-y-4">
                  <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
                    <div className="mb-4 flex items-center gap-2.5">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                        <SectionIcon name="brand" />
                      </span>
                      <h2 className="text-base font-semibold text-[#0F172A]">Brand information</h2>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">Brand handle</label>
                        <input
                          type="text"
                          value={brandData.brandName}
                          disabled
                          className="w-full cursor-not-allowed rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#64748B]"
                        />
                        <p className="mt-1 text-xs text-[#94A3B8]">Handle cannot be changed after registration.</p>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                          Display name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={brandData.displayName}
                          onChange={(e) => setBrandData({ ...brandData, displayName: e.target.value })}
                          className="w-full rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#94A3B8]"
                          placeholder="Shown on your storefront"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">About your business</label>
                        <textarea
                          value={brandData.description}
                          onChange={(e) => setBrandData({ ...brandData, description: e.target.value })}
                          rows={4}
                          maxLength={500}
                          className="w-full resize-none rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#94A3B8]"
                          placeholder="Tell buyers what you sell and who you are"
                        />
                        <p className="mt-1 text-xs text-[#94A3B8]">{brandData.description.length}/500</p>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">Category</label>
                        <CategorySelect
                          value={brandData.category}
                          onChange={(value) => setBrandData({ ...brandData, category: value })}
                          className="w-full"
                          placeholder="Select a category"
                        />
                      </div>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
                    <div className="mb-4 flex items-center gap-2.5">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                        <SectionIcon name="contact" />
                      </span>
                      <h2 className="text-base font-semibold text-[#0F172A]">Contact</h2>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                          Contact email <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="email"
                          required
                          value={brandData.contactEmail}
                          onChange={(e) => setBrandData({ ...brandData, contactEmail: e.target.value })}
                          className="w-full rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#94A3B8]"
                          placeholder="contact@example.com"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">Phone</label>
                        <input
                          type="tel"
                          value={brandData.phone}
                          onChange={(e) => setBrandData({ ...brandData, phone: e.target.value })}
                          className="w-full rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#94A3B8]"
                          placeholder="+90 …"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">Website</label>
                        <input
                          type="url"
                          value={brandData.website}
                          onChange={(e) => setBrandData({ ...brandData, website: e.target.value })}
                          className="w-full rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#94A3B8]"
                          placeholder="https://"
                        />
                      </div>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
                    <div className="mb-4 flex items-center gap-2.5">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                        <SectionIcon name="location" />
                      </span>
                      <h2 className="text-base font-semibold text-[#0F172A]">Location</h2>
                    </div>
                    <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                      Country <span className="text-rose-500">*</span>
                    </label>
                    <CountrySelect
                      value={brandData.country}
                      onChange={(value) => setBrandData({ ...brandData, country: value })}
                      required
                      className="w-full"
                      placeholder="Select a country"
                    />
                  </section>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white hover:bg-black disabled:opacity-50"
                    >
                      {saving ? 'Saving…' : 'Save changes'}
                    </button>
                  </div>
                </div>
              </form>
            </>
          )}
    </SellerShell>
  );
}

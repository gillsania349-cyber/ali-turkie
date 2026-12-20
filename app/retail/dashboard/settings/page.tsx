'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { tokenStorage } from '@/lib/auth';
import { retailBrandApi } from '@/lib/api';
import CountrySelect from '@/components/ui/CountrySelect';
import CategorySelect from '@/components/ui/CategorySelect';
import PaymentSettingsForm from '@/components/payments/PaymentSettingsForm';

export default function RetailSettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [logoUploadSuccess, setLogoUploadSuccess] = useState(false);
  const [coverUploadSuccess, setCoverUploadSuccess] = useState(false);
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

        const response: any = await retailBrandApi.getMyBrand(token);
        
        if (!response || response.status !== 'approved') {
          router.push('/retail/brands/register');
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
      } catch (err: any) {
        setError(err.message || 'Failed to fetch brand information');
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

      await retailBrandApi.updateMyBrand(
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
        token
      );

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to update brand information');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#7A2E4A] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">Brand Settings</h2>
        <p className="text-sm text-gray-600">Manage your retail brand information</p>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-gray-200 p-1 mb-6 inline-flex flex-wrap">
        {([
          { id: 'brand', label: 'Brand Info' },
          { id: 'payment', label: 'Payment Settings' },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-gray-100 text-gray-900'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'payment' ? (
        <PaymentSettingsForm brandScope="retail_brand" brandId={brandId} accent="purple" />
      ) : (
      <>
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl">
          <p className="text-sm text-green-800">Brand information updated successfully!</p>
        </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="space-y-6">
              {/* Brand Information */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Brand Information</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">Brand Name</label>
                    <input
                      type="text"
                      value={brandData.brandName}
                      disabled
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-500 bg-gray-50 cursor-not-allowed"
                    />
                    <p className="mt-1 text-xs text-gray-500">Brand name cannot be changed</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Display Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={brandData.displayName}
                      onChange={(e) => setBrandData({ ...brandData, displayName: e.target.value })}
                      required
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#7A2E4A] focus:border-transparent"
                      placeholder="Enter your brand display name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">Description</label>
                    <textarea
                      value={brandData.description}
                      onChange={(e) => setBrandData({ ...brandData, description: e.target.value })}
                      rows={4}
                      maxLength={500}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#7A2E4A] focus:border-transparent resize-none"
                      placeholder="Describe your brand (max 500 characters)"
                    />
                    <p className="mt-1 text-xs text-gray-500">{brandData.description.length}/500 characters</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">Category</label>
                    <CategorySelect
                      value={brandData.category}
                      onChange={(value) => setBrandData({ ...brandData, category: value })}
                      placeholder="Select a category"
                    />
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Contact Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={brandData.contactEmail}
                      onChange={(e) => setBrandData({ ...brandData, contactEmail: e.target.value })}
                      required
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#7A2E4A] focus:border-transparent"
                      placeholder="contact@example.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">Phone</label>
                    <input
                      type="tel"
                      value={brandData.phone}
                      onChange={(e) => setBrandData({ ...brandData, phone: e.target.value })}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#7A2E4A] focus:border-transparent"
                      placeholder="+1 234 567 8900"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">Website</label>
                    <input
                      type="url"
                      value={brandData.website}
                      onChange={(e) => setBrandData({ ...brandData, website: e.target.value })}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#7A2E4A] focus:border-transparent"
                      placeholder="https://yourbrand.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Country <span className="text-red-500">*</span>
                    </label>
                    <CountrySelect
                      value={brandData.country}
                      onChange={(value) => setBrandData({ ...brandData, country: value })}
                      required
                      placeholder="Select your country"
                    />
                  </div>
                </div>
              </div>

              {/* Brand Images */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Brand Images</h3>
                <div className="space-y-4">
                  {/* Logo */}
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">Logo</label>
                    {brandData.logoUrl && (
                      <div className="mb-3">
                        <img
                          src={brandData.logoUrl}
                          alt="Brand Logo"
                          className="h-24 w-24 object-cover rounded-lg border border-gray-200"
                        />
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        
                        try {
                          setUploadingLogo(true);
                          setError('');
                          const token = tokenStorage.getAccessToken();
                          if (!token) {
                            setError('Not authenticated');
                            return;
                          }
                          
                          const response: any = await retailBrandApi.uploadBrandImage(file, 'logo', token);
                          if (response.url) {
                            setBrandData({ ...brandData, logoUrl: response.url });
                            setLogoUploadSuccess(true);
                            setTimeout(() => setLogoUploadSuccess(false), 5000);
                            // Image is already saved to database by the upload endpoint
                          }
                        } catch (err: any) {
                          setError(err.message || 'Failed to upload logo');
                        } finally {
                          setUploadingLogo(false);
                        }
                      }}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#7A2E4A] focus:border-transparent file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-[#FBF7F8] file:text-[#7A2E4A] hover:file:bg-[#F5ECEF]"
                      disabled={uploadingLogo}
                    />
                    {uploadingLogo && (
                      <p className="mt-1 text-xs text-gray-500">Uploading logo...</p>
                    )}
                    {logoUploadSuccess && (
                      <p className="mt-1 text-xs text-green-600 font-medium">✓ Logo uploaded and saved successfully!</p>
                    )}
                    <p className="mt-1 text-xs text-gray-500">Recommended size: 400x400px (max 5MB)</p>
                  </div>

                  {/* Cover Image */}
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">Cover Image</label>
                    {brandData.coverImageUrl && (
                      <div className="mb-3">
                        <img
                          src={brandData.coverImageUrl}
                          alt="Brand Cover"
                          className="h-32 w-full object-cover rounded-lg border border-gray-200"
                        />
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        
                        try {
                          setUploadingCover(true);
                          setError('');
                          const token = tokenStorage.getAccessToken();
                          if (!token) {
                            setError('Not authenticated');
                            return;
                          }
                          
                          const response: any = await retailBrandApi.uploadBrandImage(file, 'cover', token);
                          if (response.url) {
                            setBrandData({ ...brandData, coverImageUrl: response.url });
                            setCoverUploadSuccess(true);
                            setTimeout(() => setCoverUploadSuccess(false), 5000);
                            // Image is already saved to database by the upload endpoint
                          }
                        } catch (err: any) {
                          setError(err.message || 'Failed to upload cover image');
                        } finally {
                          setUploadingCover(false);
                        }
                      }}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#7A2E4A] focus:border-transparent file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-[#FBF7F8] file:text-[#7A2E4A] hover:file:bg-[#F5ECEF]"
                      disabled={uploadingCover}
                    />
                    {uploadingCover && (
                      <p className="mt-1 text-xs text-gray-500">Uploading cover image...</p>
                    )}
                    {coverUploadSuccess && (
                      <p className="mt-1 text-xs text-green-600 font-medium">✓ Cover image uploaded and saved successfully!</p>
                    )}
                    <p className="mt-1 text-xs text-gray-500">Recommended size: 1920x480px (max 5MB)</p>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-end gap-4">
                <Link
                  href="/retail/dashboard"
                  className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-[#18181B] !text-white rounded-lg text-sm font-medium hover:bg-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {saving ? (
                    <>
                      <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </button>
              </div>
            </div>
          </form>
      </>
      )}
        </div>
  );
}

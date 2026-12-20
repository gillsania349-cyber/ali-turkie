'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { categoriesApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';

export default function AddCategoryPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    imageUrl: '',
    isActive: true,
    displayOrder: 0,
  });

  const handleImageUpload = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Image must be 8 MB or smaller.');
      return;
    }

    const token = tokenStorage.getAccessToken();
    if (!token) {
      setError('Authentication required');
      return;
    }

    setUploading(true);
    setError('');
    try {
      const res = (await categoriesApi.uploadCategoryImage(file, token)) as { url?: string; image_url?: string };
      const url = res?.url || res?.image_url;
      if (!url) throw new Error('Upload failed — no image URL returned.');
      setFormData((prev) => ({ ...prev, imageUrl: url }));
    } catch (err: any) {
      setError(err?.message || 'Failed to upload category image');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    setFormData((prev) => ({
      ...prev,
      name,
      slug: !prev.slug || prev.slug === generateSlug(prev.name) ? generateSlug(name) : prev.slug,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const token = tokenStorage.getAccessToken();
      if (!token) {
        setError('Authentication required');
        return;
      }

      // Validate required fields
      if (!formData.name.trim()) {
        setError('Category name is required');
        return;
      }
      if (!formData.slug.trim()) {
        setError('Category slug is required');
        return;
      }

      await categoriesApi.createCategory({
        name: formData.name.trim(),
        slug: formData.slug.trim(),
        description: formData.description || undefined,
        imageUrl: formData.imageUrl || undefined,
        isActive: formData.isActive,
        displayOrder: formData.displayOrder,
      }, token);
      router.push('/admin/categories');
    } catch (err: any) {
      console.error('Error creating category:', err);
      setError(err.message || 'Failed to create category');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 md:p-8">
      {/* Page Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 text-sm text-[#64748B] mb-2">
          <Link href="/admin/categories" className="hover:text-[#0F172A] transition-colors">
            Categories
          </Link>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
          <span>Add Category</span>
        </div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">Add Category</h1>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-6 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-red-700 hover:text-red-900">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit}>
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
          {/* Name */}
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-[#0F172A] mb-2">
              Category Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="name"
              value={formData.name}
              onChange={handleNameChange}
              placeholder="e.g., Electronics"
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
              required
            />
          </div>

          {/* Slug */}
          <div>
            <label htmlFor="slug" className="block text-sm font-medium text-[#0F172A] mb-2">
              Slug <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="slug"
              value={formData.slug}
              onChange={(e) => setFormData((prev) => ({ ...prev, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') }))}
              placeholder="e.g., electronics"
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent font-mono"
              required
            />
            <p className="mt-1 text-xs text-[#64748B]">
              URL-friendly identifier. Only lowercase letters, numbers, and hyphens allowed.
            </p>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-[#0F172A] mb-2">
              Description
            </label>
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Brief description of the category..."
              rows={3}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent resize-none"
            />
          </div>

          {/* Category image */}
          <div>
            <label className="block text-sm font-medium text-[#0F172A] mb-2">
              Category image
            </label>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-[#FAFAFA]">
                {formData.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={formData.imageUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-[#94A3B8]">
                    No image
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e.target.files?.[0] || null)}
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={uploading || loading}
                    onClick={() => fileInputRef.current?.click()}
                    className="h-10 px-4 bg-[#18181B] text-white rounded-xl text-sm font-medium hover:bg-[#0F172A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {uploading ? 'Uploading…' : formData.imageUrl ? 'Replace image' : 'Upload image'}
                  </button>
                  {formData.imageUrl ? (
                    <button
                      type="button"
                      disabled={uploading || loading}
                      onClick={() => setFormData((prev) => ({ ...prev, imageUrl: '' }))}
                      className="h-10 px-4 border border-gray-200 text-[#64748B] rounded-xl text-sm font-medium hover:bg-[#FAFAFA] hover:text-[#0F172A] transition-colors disabled:opacity-50"
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
                <p className="text-xs text-[#64748B]">JPG, PNG, or WebP · max 8 MB</p>
                <div>
                  <label htmlFor="imageUrl" className="block text-xs font-medium text-[#64748B] mb-1">
                    Or paste an image URL
                  </label>
                  <input
                    type="url"
                    id="imageUrl"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData((prev) => ({ ...prev, imageUrl: e.target.value }))}
                    placeholder="https://example.com/image.jpg"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData((prev) => ({ ...prev, isActive: e.target.checked }))}
                className="w-4 h-4 rounded border-gray-300 text-[#18181B] focus:ring-[#18181B]"
              />
              <span className="text-sm font-medium text-[#0F172A]">Active</span>
            </label>
            <p className="mt-1 text-xs text-[#64748B] ml-7">
              Only active categories are visible to customers and can be assigned to products.
            </p>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex items-center gap-4 mt-6">
          <button
            type="submit"
            disabled={loading}
            className="h-11 px-6 bg-[#18181B] text-white rounded-xl font-medium hover:bg-[#0F172A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {loading ? (
              <>
                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Creating...</span>
              </>
            ) : (
              <span>Create Category</span>
            )}
          </button>
          <Link
            href="/admin/categories"
            className="h-11 px-6 border border-gray-200 text-[#64748B] rounded-xl font-medium hover:bg-[#FAFAFA] hover:text-[#0F172A] transition-colors flex items-center"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

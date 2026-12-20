'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { categoriesApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  isActive: boolean;
  displayOrder: number;
  subcategories?: Subcategory[];
}

interface Subcategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  isActive: boolean;
  displayOrder: number;
}

export default function EditCategoryPage() {
  const router = useRouter();
  const params = useParams();
  const categoryId = params.id as string;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [category, setCategory] = useState<Category | null>(null);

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

  // Subcategory form state
  const [showAddSubcategory, setShowAddSubcategory] = useState(false);
  const [subcategoryForm, setSubcategoryForm] = useState({
    name: '',
    slug: '',
    description: '',
    isActive: true,
    displayOrder: 0,
  });
  const [addingSubcategory, setAddingSubcategory] = useState(false);
  // Inline edit of one subcategory (name + slug).
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [editSub, setEditSub] = useState({ name: '', slug: '' });
  const [savingSub, setSavingSub] = useState(false);

  useEffect(() => {
    const fetchCategory = async () => {
      try {
        setLoading(true);
        const token = tokenStorage.getAccessToken();
        if (!token) {
          setError('Authentication required');
          return;
        }

        const data = await categoriesApi.getCategoryById(categoryId, token) as Category;
        setCategory(data);
        setFormData({
          name: data.name,
          slug: data.slug,
          description: data.description || '',
          imageUrl: data.imageUrl || '',
          isActive: data.isActive,
          displayOrder: data.displayOrder,
        });
      } catch (err: any) {
        console.error('Error fetching category:', err);
        setError(err.message || 'Failed to load category');
      } finally {
        setLoading(false);
      }
    };

    if (categoryId) {
      fetchCategory();
    }
  }, [categoryId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const token = tokenStorage.getAccessToken();
      if (!token) {
        setError('Authentication required');
        return;
      }

      if (!formData.name.trim()) {
        setError('Category name is required');
        return;
      }
      if (!formData.slug.trim()) {
        setError('Category slug is required');
        return;
      }

      await categoriesApi.updateCategory(categoryId, {
        name: formData.name.trim(),
        slug: formData.slug.trim(),
        description: formData.description || undefined,
        imageUrl: formData.imageUrl || undefined,
        isActive: formData.isActive,
        displayOrder: formData.displayOrder,
      }, token);

      router.push('/admin/categories');
    } catch (err: any) {
      console.error('Error updating category:', err);
      setError(err.message || 'Failed to update category');
    } finally {
      setSaving(false);
    }
  };

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleAddSubcategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingSubcategory(true);
    setError('');

    try {
      const token = tokenStorage.getAccessToken();
      if (!token) {
        setError('Authentication required');
        return;
      }

      await categoriesApi.createSubcategory({
        categoryId,
        name: subcategoryForm.name.trim(),
        slug: subcategoryForm.slug.trim() || generateSlug(subcategoryForm.name),
        description: subcategoryForm.description || undefined,
        isActive: subcategoryForm.isActive,
        displayOrder: subcategoryForm.displayOrder,
      }, token);

      // Refresh category data
      const data = await categoriesApi.getCategoryById(categoryId, token) as Category;
      setCategory(data);

      // Reset form
      setSubcategoryForm({
        name: '',
        slug: '',
        description: '',
        isActive: true,
        displayOrder: 0,
      });
      setShowAddSubcategory(false);
    } catch (err: any) {
      console.error('Error adding subcategory:', err);
      setError(err.message || 'Failed to add subcategory');
    } finally {
      setAddingSubcategory(false);
    }
  };

  const handleDeleteSubcategory = async (subcategoryId: string) => {
    if (!confirm('Are you sure you want to delete this subcategory?')) return;

    try {
      const token = tokenStorage.getAccessToken();
      if (!token) return;

      await categoriesApi.deleteSubcategory(subcategoryId, token);

      // Refresh category data
      const data = await categoriesApi.getCategoryById(categoryId, token) as Category;
      setCategory(data);
    } catch (err: any) {
      console.error('Error deleting subcategory:', err);
      setError(err.message || 'Failed to delete subcategory');
    }
  };

  const startEditSubcategory = (sub: Subcategory) => {
    setEditingSubId(sub.id);
    setEditSub({ name: sub.name, slug: sub.slug });
  };

  const handleSaveSubcategory = async (subcategoryId: string) => {
    const name = editSub.name.trim();
    const slug = editSub.slug.trim() || generateSlug(name);
    if (!name) {
      setError('Subcategory name is required');
      return;
    }
    try {
      setSavingSub(true);
      setError('');
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      await categoriesApi.updateSubcategory(subcategoryId, { name, slug }, token);
      const data = await categoriesApi.getCategoryById(categoryId, token) as Category;
      setCategory(data);
      setEditingSubId(null);
    } catch (err: any) {
      console.error('Error updating subcategory:', err);
      setError(err.message || 'Failed to update subcategory');
    } finally {
      setSavingSub(false);
    }
  };

  const handleToggleSubcategoryStatus = async (subcategory: Subcategory) => {
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) return;

      await categoriesApi.updateSubcategory(subcategory.id, { isActive: !subcategory.isActive }, token);

      // Refresh category data
      const data = await categoriesApi.getCategoryById(categoryId, token) as Category;
      setCategory(data);
    } catch (err: any) {
      console.error('Error updating subcategory:', err);
      setError(err.message || 'Failed to update subcategory');
    }
  };

  if (loading) {
    return (
      <div className="p-6 md:p-8">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-32 mb-4" />
          <div className="h-8 bg-gray-200 rounded w-48 mb-8" />
          <div className="bg-white rounded-xl border border-gray-200 p-6 max-w-2xl">
            <div className="space-y-6">
              <div className="h-10 bg-gray-200 rounded" />
              <div className="h-10 bg-gray-200 rounded" />
              <div className="h-24 bg-gray-200 rounded" />
              <div className="h-10 bg-gray-200 rounded w-32" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!category) {
    return (
      <div className="p-6 md:p-8">
        <div className="text-center py-12">
          <p className="text-[#64748B]">Category not found</p>
          <Link href="/admin/categories" className="text-[#18181B] hover:underline mt-2 inline-block">
            Back to Categories
          </Link>
        </div>
      </div>
    );
  }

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
          <span>Edit Category</span>
        </div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">Edit Category</h1>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Form */}
        <form onSubmit={handleSubmit}>
          <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
            <h2 className="text-lg font-medium text-[#0F172A]">Category Details</h2>

            {/* Name */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-[#0F172A] mb-2">
                Category Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="name"
                value={formData.name}
                onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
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
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent font-mono"
                required
              />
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
                rows={3}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent resize-none"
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
                      disabled={uploading || saving}
                      onClick={() => fileInputRef.current?.click()}
                      className="h-10 px-4 bg-[#18181B] text-white rounded-xl text-sm font-medium hover:bg-[#0F172A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {uploading ? 'Uploading…' : formData.imageUrl ? 'Replace image' : 'Upload image'}
                    </button>
                    {formData.imageUrl ? (
                      <button
                        type="button"
                        disabled={uploading || saving}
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
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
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
            </div>

            {/* Form Actions */}
            <div className="flex items-center gap-4 pt-4 border-t border-gray-200">
              <button
                type="submit"
                disabled={saving}
                className="h-11 px-6 bg-[#18181B] text-white rounded-xl font-medium hover:bg-[#0F172A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Changes</span>
                )}
              </button>
              <Link
                href="/admin/categories"
                className="h-11 px-6 border border-gray-200 text-[#64748B] rounded-xl font-medium hover:bg-[#FAFAFA] hover:text-[#0F172A] transition-colors flex items-center"
              >
                Cancel
              </Link>
            </div>
          </div>
        </form>

        {/* Subcategories Section */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-[#0F172A]">Subcategories</h2>
            <button
              onClick={() => setShowAddSubcategory(true)}
              className="text-sm text-[#18181B] hover:text-[#0F172A] font-medium flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              Add Subcategory
            </button>
          </div>

          {/* Add Subcategory Form */}
          {showAddSubcategory && (
            <form onSubmit={handleAddSubcategory} className="border border-gray-200 rounded-lg p-4 mb-4 bg-[#FAFAFA]">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-1">Name</label>
                  <input
                    type="text"
                    value={subcategoryForm.name}
                    onChange={(e) => setSubcategoryForm((prev) => ({
                      ...prev,
                      name: e.target.value,
                      // Keep the slug in step with the name until the admin edits the slug by hand.
                      slug: !prev.slug || prev.slug === generateSlug(prev.name) ? generateSlug(e.target.value) : prev.slug,
                    }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-1">Slug</label>
                  <input
                    type="text"
                    value={subcategoryForm.slug}
                    onChange={(e) => setSubcategoryForm((prev) => ({ ...prev, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm font-mono"
                  />
                </div>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={subcategoryForm.isActive}
                      onChange={(e) => setSubcategoryForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                      className="w-4 h-4 rounded border-gray-300 text-[#18181B]"
                    />
                    <span className="text-sm text-[#0F172A]">Active</span>
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={addingSubcategory}
                    className="px-4 py-2 bg-[#18181B] text-white text-sm rounded-lg hover:bg-[#0F172A] disabled:opacity-50"
                  >
                    {addingSubcategory ? 'Adding...' : 'Add'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddSubcategory(false)}
                    className="px-4 py-2 text-sm text-[#64748B] hover:text-[#0F172A]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Subcategories List */}
          {category.subcategories && category.subcategories.length > 0 ? (
            <div className="space-y-2">
              {category.subcategories.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-[#FAFAFA] transition-colors"
                >
                  {editingSubId === sub.id ? (
                    <div className="flex flex-1 flex-wrap items-center gap-2 mr-3">
                      <input
                        type="text"
                        value={editSub.name}
                        autoFocus
                        aria-label="Subcategory name"
                        onChange={(e) =>
                          setEditSub((prev) => ({
                            name: e.target.value,
                            slug: prev.slug === generateSlug(prev.name) ? generateSlug(e.target.value) : prev.slug,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveSubcategory(sub.id);
                          if (e.key === 'Escape') setEditingSubId(null);
                        }}
                        className="min-w-0 flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-sm"
                      />
                      <input
                        type="text"
                        value={editSub.slug}
                        aria-label="Subcategory slug"
                        onChange={(e) => setEditSub((prev) => ({ ...prev, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') }))}
                        className="min-w-0 w-48 px-3 py-1.5 border border-gray-200 rounded-lg text-sm font-mono"
                      />
                      <button
                        type="button"
                        disabled={savingSub}
                        onClick={() => handleSaveSubcategory(sub.id)}
                        className="px-3 py-1.5 bg-[#18181B] text-white text-xs font-medium rounded-lg hover:bg-[#0F172A] disabled:opacity-50"
                      >
                        {savingSub ? 'Saving…' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingSubId(null)}
                        className="px-2 py-1.5 text-xs text-[#64748B] hover:text-[#0F172A]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-[#0F172A]">{sub.name}</span>
                      <span className="text-xs text-[#64748B] font-mono">{sub.slug}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    {editingSubId !== sub.id ? (
                      <button
                        type="button"
                        onClick={() => startEditSubcategory(sub)}
                        className="px-2 py-1 rounded text-xs font-medium text-[#18181B] border border-gray-200 hover:bg-white"
                      >
                        Edit
                      </button>
                    ) : null}
                    <button
                      onClick={() => handleToggleSubcategoryStatus(sub)}
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        sub.isActive
                          ? 'bg-[#16A34A]/10 text-[#16A34A]'
                          : 'bg-gray-500/10 text-gray-600'
                      }`}
                    >
                      {sub.isActive ? 'Active' : 'Inactive'}
                    </button>
                    <button
                      onClick={() => handleDeleteSubcategory(sub.id)}
                      className="p-1 text-red-600 hover:text-red-700"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#64748B] text-center py-8">
              No subcategories yet. Click "Add Subcategory" to create one.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

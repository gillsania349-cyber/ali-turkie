'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { categoriesApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';
import {
  AdminFilterChips,
  AdminPagination,
  AdminSearchBar,
  useClientPager,
} from '@/components/admin/AdminListControls';

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

function CategoryTableRowSkeleton() {
  return (
    <tr className="animate-pulse">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 flex-shrink-0 rounded-lg bg-gray-200" />
          <div className="flex-1">
            <div className="mb-2 h-4 w-32 rounded bg-gray-200" />
            <div className="h-3 w-24 rounded bg-gray-200" />
          </div>
        </div>
      </td>
      <td className="px-6 py-4">
        <div className="h-4 w-24 rounded bg-gray-200" />
      </td>
      <td className="px-6 py-4">
        <div className="h-6 w-16 rounded-full bg-gray-200" />
      </td>
      <td className="px-6 py-4 text-right">
        <div className="ml-auto h-8 w-20 rounded-lg bg-gray-200" />
      </td>
    </tr>
  );
}

const selectClass =
  'h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm text-[#0F172A] outline-none ring-[#18181B]/20 focus:ring-2';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [imageFilter, setImageFilter] = useState<'all' | 'with' | 'without'>('all');
  const [letterFilter, setLetterFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'newest' | 'oldest'>('name');
  const [pageSize, setPageSize] = useState(10);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError('');
      const token = tokenStorage.getAccessToken();
      if (!token) {
        setError('Authentication required');
        return;
      }
      const data = (await categoriesApi.getAllCategories(token, true)) as Category[];
      setCategories(data || []);
    } catch (err: any) {
      console.error('Error fetching categories:', err);
      setError(err.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = categories.filter((cat) => {
      if (statusFilter === 'active' && !cat.isActive) return false;
      if (statusFilter === 'inactive' && cat.isActive) return false;
      if (imageFilter === 'with' && !cat.imageUrl) return false;
      if (imageFilter === 'without' && cat.imageUrl) return false;
      if (letterFilter !== 'all') {
        const first = (cat.name || '').trim().charAt(0).toUpperCase();
        if (first !== letterFilter) return false;
      }
      if (!q) return true;
      const haystack = [cat.name, cat.slug, cat.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    list = [...list].sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [categories, statusFilter, imageFilter, letterFilter, search, sortBy]);

  const pager = useClientPager(visible, pageSize);

  useEffect(() => {
    pager.resetPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, imageFilter, letterFilter, search, sortBy, pageSize]);

  const counts = {
    all: categories.length,
    active: categories.filter((c) => c.isActive).length,
    inactive: categories.filter((c) => !c.isActive).length,
    withImage: categories.filter((c) => !!c.imageUrl).length,
    withoutImage: categories.filter((c) => !c.imageUrl).length,
  };

  const letters = useMemo(() => {
    const set = new Set<string>();
    categories.forEach((c) => {
      const first = (c.name || '').trim().charAt(0).toUpperCase();
      if (first && /[A-Z]/.test(first)) set.add(first);
    });
    return Array.from(set).sort();
  }, [categories]);

  const hasActiveFilters =
    search.trim() !== '' ||
    statusFilter !== 'all' ||
    imageFilter !== 'all' ||
    letterFilter !== 'all' ||
    sortBy !== 'name';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setImageFilter('all');
    setLetterFilter('all');
    setSortBy('name');
  };

  const handleDelete = async (categoryId: string) => {
    try {
      setDeleting(true);
      const token = tokenStorage.getAccessToken();
      if (!token) return;

      await categoriesApi.deleteCategory(categoryId, token);
      setDeleteConfirm(null);
      fetchCategories();
    } catch (err: any) {
      console.error('Error deleting category:', err);
      setError(err.message || 'Failed to delete category');
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleStatus = async (category: Category) => {
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) return;

      await categoriesApi.updateCategory(category.id, { isActive: !category.isActive }, token);
      fetchCategories();
    } catch (err: any) {
      console.error('Error updating category:', err);
      setError(err.message || 'Failed to update category');
    }
  };

  return (
    <div className="p-6 md:p-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="mb-2 text-2xl font-semibold text-[#0F172A]">Categories</h1>
          <p className="text-sm text-[#64748B]">Manage product categories and subcategories</p>
        </div>
        <Link
          href="/admin/categories/add"
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#18181B] px-6 font-medium text-white transition-colors hover:bg-[#0F172A]"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          <span>Add Category</span>
        </Link>
      </div>

      <div className="mb-6 space-y-4 rounded-xl border border-gray-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <AdminSearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search name, slug, or description…"
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#64748B]">Status</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className={selectClass}
              >
                <option value="all">All ({counts.all})</option>
                <option value="active">Active ({counts.active})</option>
                <option value="inactive">Inactive ({counts.inactive})</option>
              </select>
            </label>
            <label className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#64748B]">Image</span>
              <select
                value={imageFilter}
                onChange={(e) => setImageFilter(e.target.value as typeof imageFilter)}
                className={selectClass}
              >
                <option value="all">All</option>
                <option value="with">With image ({counts.withImage})</option>
                <option value="without">No image ({counts.withoutImage})</option>
              </select>
            </label>
            <label className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#64748B]">Sort</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className={selectClass}
              >
                <option value="name">Name A–Z</option>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </label>
            <label className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#64748B]">Per page</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className={selectClass}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </label>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="h-11 rounded-xl border border-gray-200 px-3 text-sm font-medium text-[#334155] hover:border-gray-300 hover:bg-[#FAFAFA]"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        <AdminFilterChips
          value={statusFilter}
          onChange={(key) => setStatusFilter(key as typeof statusFilter)}
          chips={[
            { key: 'all', label: `All (${counts.all})` },
            { key: 'active', label: `Active (${counts.active})` },
            { key: 'inactive', label: `Inactive (${counts.inactive})` },
          ]}
        />

        {letters.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium uppercase tracking-wide text-[#94A3B8]">
              Letter
            </span>
            <button
              type="button"
              onClick={() => setLetterFilter('all')}
              className={`min-w-8 rounded-lg border px-2 py-1 text-xs font-medium ${
                letterFilter === 'all'
                  ? 'border-[#18181B] bg-[#18181B] text-white'
                  : 'border-gray-200 bg-white text-[#334155] hover:border-gray-300'
              }`}
            >
              All
            </button>
            {letters.map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => setLetterFilter(letter)}
                className={`min-w-8 rounded-lg border px-2 py-1 text-xs font-medium ${
                  letterFilter === letter
                    ? 'border-[#18181B] bg-[#18181B] text-white'
                    : 'border-gray-200 bg-white text-[#334155] hover:border-gray-300'
                }`}
              >
                {letter}
              </button>
            ))}
          </div>
        )}

        <p className="text-sm text-[#64748B]">
          {visible.length === categories.length
            ? `${categories.length} categories`
            : `${visible.length} of ${categories.length} categories`}
        </p>
      </div>

      {error && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="text-red-700 hover:text-red-900">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-md rounded-xl bg-white p-6">
            <h3 className="mb-2 text-lg font-semibold text-[#0F172A]">Delete Category</h3>
            <p className="mb-6 text-sm text-[#64748B]">
              Are you sure you want to delete this category? This action cannot be undone and will
              also delete all subcategories.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                disabled={deleting}
                className="px-4 py-2 text-sm font-medium text-[#64748B] transition-colors hover:text-[#0F172A]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deleteConfirm)}
                disabled={deleting}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-gray-200 bg-[#FAFAFA]">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#64748B]">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#64748B]">
                  Slug
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#64748B]">
                  Status
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-[#64748B]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <CategoryTableRowSkeleton key={`skeleton-${index}`} />
                ))
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center">
                    <p className="text-sm text-[#64748B]">
                      No categories match these filters.
                    </p>
                  </td>
                </tr>
              ) : (
                pager.slice.map((category) => (
                  <tr key={category.id} className="transition-colors hover:bg-[#FAFAFA]">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100">
                          {category.imageUrl ? (
                            <img
                              src={category.imageUrl}
                              alt={category.name}
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                              }}
                            />
                          ) : (
                            <svg
                              className="h-6 w-6 text-gray-400"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                              />
                            </svg>
                          )}
                        </div>
                        <div>
                          <span className="block text-sm font-medium text-[#0F172A]">
                            {category.name}
                          </span>
                          {category.description && (
                            <span className="block max-w-xs truncate text-xs text-[#64748B]">
                              {category.description}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span className="font-mono text-sm text-[#64748B]">{category.slug}</span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(category)}
                        className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                          category.isActive
                            ? 'bg-[#16A34A]/10 text-[#16A34A] hover:bg-[#16A34A]/20'
                            : 'bg-gray-500/10 text-gray-600 hover:bg-gray-500/20'
                        }`}
                      >
                        {category.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/admin/categories/${category.id}/edit`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm text-[#64748B] transition-colors hover:text-[#0F172A]"
                        >
                          <svg
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125"
                            />
                          </svg>
                          <span>Edit</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm(category.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm text-red-600 transition-colors hover:text-red-700"
                        >
                          <svg
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                            />
                          </svg>
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!loading && (
        <AdminPagination
          page={pager.page}
          totalPages={pager.totalPages}
          total={pager.total}
          pageSize={pager.pageSize}
          onPageChange={pager.setPage}
        />
      )}
    </div>
  );
}

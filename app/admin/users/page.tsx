'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { tokenStorage } from '@/lib/auth';
import {
  AdminFilterChips,
  AdminPagination,
  AdminSearchBar,
  useClientPager,
} from '@/components/admin/AdminListControls';

type AdminUser = {
  id: string;
  hasLogin: boolean;
  fullName: string | null;
  email: string;
  phone: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  postalCode: string | null;
  bio: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  isAdmin: boolean;
  isSuperAdmin?: boolean;
  accountStatus: 'pending' | 'approved' | 'rejected' | 'blocked' | string;
  rejectionReason: string | null;
  roles: string[];
  accountType: string;
  wholesaleBrand: string | null;
  wholesaleStatus: string | null;
  retailBrand: string | null;
  retailStatus: string | null;
  createdAt: string | null;
};

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const selectClass =
  'h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm text-[#0F172A] outline-none ring-[#18181B]/20 focus:ring-2';

function authHeaders(): Record<string, string> {
  const token = tokenStorage.getAccessToken();
  return token
    ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    : { 'Content-Type': 'application/json' };
}

function statusClass(status: string) {
  if (status === 'approved') return 'bg-green-100 text-green-700';
  if (status === 'rejected') return 'bg-red-100 text-red-700';
  if (status === 'blocked') return 'bg-rose-100 text-rose-800';
  return 'bg-amber-100 text-amber-800';
}

function roleClass(role: string) {
  if (role === 'Admin') return 'bg-[#18181B] text-white';
  if (role === 'Wholesaler') return 'bg-violet-100 text-violet-800';
  if (role === 'Retailer') return 'bg-sky-100 text-sky-800';
  return 'bg-gray-100 text-[#334155]';
}

function RoleIcon({ role }: { role: string }) {
  const common = 'h-3 w-3 shrink-0';
  if (role === 'Wholesaler') {
    return (
      <svg className={common} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
      </svg>
    );
  }
  if (role === 'Retailer') {
    return (
      <svg className={common} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
      </svg>
    );
  }
  if (role === 'Admin') {
    return (
      <svg className={common} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
      </svg>
    );
  }
  return (
    <svg className={common} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  );
}

function SuperAdminIcon() {
  return (
    <svg className="h-3 w-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
    </svg>
  );
}

function matchesRole(user: AdminUser, role: string) {
  if (role === 'all') return true;
  if (role === 'admin') return user.isAdmin;
  if (role === 'wholesaler') return user.roles.includes('Wholesaler');
  if (role === 'retailer') return user.roles.includes('Retailer');
  if (role === 'customer') {
    return (
      !user.isAdmin &&
      !user.roles.includes('Wholesaler') &&
      !user.roles.includes('Retailer')
    );
  }
  return true;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [viewerIsSuperAdmin, setViewerIsSuperAdmin] = useState(false);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [filter, setFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loginFilter, setLoginFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [deleteConfirm, setDeleteConfirm] = useState<AdminUser | null>(null);

  const closeMenu = () => {
    setMenuId(null);
    setMenuPos(null);
  };

  useEffect(() => {
    if (!menuId) return;
    const close = () => closeMenu();
    window.addEventListener('click', close);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [menuId]);

  const load = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch(`${API}/admin/users`, { headers: authHeaders() });
      if (!response.ok) throw new Error('Failed to load users');
      const data = await response.json();
      setUsers(data.users || []);
      setViewerIsSuperAdmin(Boolean(data.viewer?.isSuperAdmin));
      setViewerId(data.viewer?.id || tokenStorage.getUserId());
    } catch (err: any) {
      setError(err.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('status');
    const role = params.get('role');
    if (status === 'pending' || status === 'approved' || status === 'rejected' || status === 'blocked') {
      setFilter(status);
    }
    if (role === 'admin' || role === 'wholesaler' || role === 'retailer' || role === 'customer') {
      setRoleFilter(role);
    }
    load();
  }, []);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((user) => {
      if (filter !== 'all' && user.accountStatus !== filter) return false;
      if (!matchesRole(user, roleFilter)) return false;
      if (loginFilter === 'login' && !user.hasLogin) return false;
      if (loginFilter === 'profile' && user.hasLogin) return false;
      if (!q) return true;
      const haystack = [
        user.fullName,
        user.email,
        user.phone,
        user.city,
        user.country,
        user.accountType,
        user.wholesaleBrand,
        user.retailBrand,
        ...user.roles,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [users, filter, roleFilter, loginFilter, search]);

  const pager = useClientPager(visible, pageSize);

  useEffect(() => {
    pager.resetPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, roleFilter, loginFilter, search, pageSize]);

  const patchUser = async (id: string, path: string, body: Record<string, unknown>) => {
    setBusyId(id);
    setError('');
    setMessage('');
    try {
      const response = await fetch(`${API}/admin/users/${id}/${path}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const msg = Array.isArray(data.message) ? data.message.join(' ') : data.message;
        throw new Error(msg || 'Update failed');
      }
      setUsers((current) => current.map((u) => (u.id === id ? data : u)));
      setMessage('User updated.');
    } catch (err: any) {
      setError(err.message || 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  const deleteUser = async (user: AdminUser) => {
    setBusyId(user.id);
    setError('');
    setMessage('');
    try {
      const response = await fetch(`${API}/admin/users/${user.id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const msg = Array.isArray(data.message) ? data.message.join(' ') : data.message;
        throw new Error(msg || 'Delete failed');
      }
      setUsers((current) => current.filter((item) => item.id !== user.id));
      setDeleteConfirm(null);
      setMessage(`Deleted ${user.fullName || user.email}.`);
    } catch (err: any) {
      setError(err.message || 'Delete failed');
    } finally {
      setBusyId(null);
    }
  };

  const counts = {
    all: users.length,
    pending: users.filter((user) => user.accountStatus === 'pending').length,
    approved: users.filter((user) => user.accountStatus === 'approved').length,
    rejected: users.filter((user) => user.accountStatus === 'rejected').length,
    blocked: users.filter((user) => user.accountStatus === 'blocked').length,
  };

  const hasActiveFilters =
    search.trim() !== '' || filter !== 'all' || roleFilter !== 'all' || loginFilter !== 'all';

  const clearFilters = () => {
    setSearch('');
    setFilter('all');
    setRoleFilter('all');
    setLoginFilter('all');
  };

  const canManageAdminActions = (user: AdminUser) => {
    if (!user.hasLogin) return false;
    if (user.id === viewerId) return false;
    if (user.isSuperAdmin) return false;
    return viewerIsSuperAdmin;
  };

  const canBlock = (user: AdminUser) => {
    if (!user.hasLogin) return false;
    if (user.id === viewerId) return false;
    if (user.isSuperAdmin) return false;
    if (user.isAdmin) return viewerIsSuperAdmin;
    return true;
  };

  const canDelete = (user: AdminUser) => {
    if (user.id === viewerId) return false;
    if (user.isSuperAdmin) return false;
    if (user.isAdmin) return viewerIsSuperAdmin;
    return true;
  };

  const handleDownloadExcel = () => {
    if (visible.length === 0) {
      setError('Nothing to export for the current filters.');
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    const rows = visible.map((u) => ({
      Name: u.fullName || '',
      Email: u.email,
      Status: u.accountStatus,
      Roles: u.roles.join(', '),
      Phone: u.phone || '',
      Country: u.country || '',
      City: u.city || '',
      IsAdmin: u.isAdmin ? 'Yes' : 'No',
      IsSuperAdmin: u.isSuperAdmin ? 'Yes' : 'No',
      WholesaleBrand: u.wholesaleBrand || '',
      RetailBrand: u.retailBrand || '',
      CreatedAt: u.createdAt || '',
    }));
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Users');
    XLSX.writeFile(workbook, `registered-users-${stamp}.xlsx`);
    setMessage(`Exported ${rows.length} user(s) to Excel.`);
  };

  return (
    <div className="p-6 md:p-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="mb-2 text-2xl font-bold text-[#0F172A] md:text-3xl">Registered users</h1>
          <p className="text-sm text-[#64748B] md:text-base">
            Review every account, approve registrations, and manage admin access.
          </p>
          {viewerIsSuperAdmin && (
            <p className="mt-1 text-xs font-medium text-[#0F172A]">
              Super admin: you can make admins, block admins, and delete accounts.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleDownloadExcel}
          disabled={loading || visible.length === 0}
          className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-[#FAFAFA] disabled:opacity-50"
        >
          Download Excel
        </button>
      </div>

      <div className="mb-6 space-y-4 rounded-xl border border-gray-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <AdminSearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search name, email, phone, brand, country…"
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#64748B]">Role</span>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className={selectClass}
              >
                <option value="all">All roles</option>
                <option value="admin">Admin</option>
                <option value="wholesaler">Wholesaler</option>
                <option value="retailer">Retailer</option>
                <option value="customer">Customer</option>
              </select>
            </label>
            <label className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#64748B]">Account</span>
              <select
                value={loginFilter}
                onChange={(e) => setLoginFilter(e.target.value)}
                className={selectClass}
              >
                <option value="all">All accounts</option>
                <option value="login">Has login</option>
                <option value="profile">Profile only</option>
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
                className="h-11 rounded-xl border border-gray-200 px-3 text-sm font-medium text-[#334155] hover:bg-[#FAFAFA]"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        <AdminFilterChips
          value={filter}
          onChange={setFilter}
          chips={[
            { key: 'all', label: `All (${counts.all})` },
            { key: 'pending', label: `Pending (${counts.pending})` },
            { key: 'approved', label: `Approved (${counts.approved})` },
            { key: 'blocked', label: `Blocked (${counts.blocked})` },
            { key: 'rejected', label: `Rejected (${counts.rejected})` },
          ]}
        />
      </div>

      {message && (
        <div className="mb-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-green-800">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">
          {error}
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6">
            <h3 className="mb-2 text-lg font-semibold text-[#0F172A]">Delete user</h3>
            <p className="mb-6 text-sm text-[#64748B]">
              Delete <span className="font-medium text-[#0F172A]">{deleteConfirm.fullName || deleteConfirm.email}</span>?
              This removes their login and cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                disabled={busyId === deleteConfirm.id}
                className="px-4 py-2 text-sm font-medium text-[#64748B]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => deleteUser(deleteConfirm)}
                disabled={busyId === deleteConfirm.id}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {busyId === deleteConfirm.id ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white">
        {loading ? (
          <div className="px-6 py-8 text-sm text-[#64748B]">Loading users...</div>
        ) : visible.length === 0 ? (
          <div className="px-6 py-8 text-sm text-[#64748B]">No users match these filters.</div>
        ) : (
          <div className="overflow-x-auto rounded-xl">
            <table className="min-w-[760px] w-full border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                <tr>
                  <th className="whitespace-nowrap px-5 py-3.5">User</th>
                  <th className="whitespace-nowrap px-5 py-3.5">Status</th>
                  <th className="whitespace-nowrap px-5 py-3.5">Roles</th>
                  <th className="whitespace-nowrap px-5 py-3.5">Brands</th>
                  <th className="sticky right-0 z-20 whitespace-nowrap border-l border-gray-200 bg-[#F8FAFC] px-5 py-3.5 text-right shadow-[-8px_0_16px_-10px_rgba(15,23,42,0.2)]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {pager.slice.map((user) => {
                  const open = openId === user.id;
                  const menuOpen = menuId === user.id;
                  const busy = busyId === user.id;
                  const blocked = user.accountStatus === 'blocked';
                  const rowBg = open ? 'bg-sky-50' : 'bg-white';
                  const stickyBg = open ? 'bg-sky-50' : 'bg-white';
                  const brands = [
                    user.wholesaleBrand
                      ? `W: ${user.wholesaleBrand}`
                      : null,
                    user.retailBrand ? `R: ${user.retailBrand}` : null,
                  ].filter(Boolean);

                  return (
                    <Fragment key={user.id}>
                      <tr
                        className={`group border-t border-gray-100 align-middle ${rowBg} hover:bg-[#F8FAFC] ${
                          menuOpen ? 'relative z-50' : ''
                        }`}
                      >
                        <td className="max-w-[280px] px-5 py-4">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#0F172A]">
                              {user.fullName || 'Unnamed user'}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-[#64748B]" title={user.email}>
                              {user.email}
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {user.isSuperAdmin ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-900">
                                  <SuperAdminIcon />
                                  Super admin
                                </span>
                              ) : null}
                              {!user.hasLogin ? (
                                <span className="inline-flex rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-[#64748B]">
                                  Profile only
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusClass(user.accountStatus)}`}
                          >
                            {user.accountStatus}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-1">
                            {user.roles.map((role) => (
                              <span
                                key={role}
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${roleClass(role)}`}
                              >
                                <RoleIcon role={role} />
                                {role}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="max-w-[200px] px-5 py-4 text-[#475569]">
                          {brands.length ? (
                            <div className="space-y-0.5">
                              {brands.map((b) => (
                                <p key={b} className="truncate text-xs" title={b || undefined}>
                                  {b}
                                </p>
                              ))}
                            </div>
                          ) : (
                            <span className="text-[#94A3B8]">—</span>
                          )}
                        </td>
                        <td
                          className={`sticky right-0 border-l border-gray-100 px-4 py-3 shadow-[-8px_0_16px_-10px_rgba(15,23,42,0.18)] ${
                            menuOpen ? 'z-50' : 'z-20'
                          } ${stickyBg} group-hover:bg-[#F8FAFC]`}
                        >
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setOpenId(open ? null : user.id)}
                              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#FAFAFA]"
                            >
                              {open ? 'Hide' : 'Details'}
                            </button>
                            <div>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (menuOpen) {
                                    closeMenu();
                                    return;
                                  }
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  setMenuPos({
                                    top: rect.bottom + 6,
                                    right: Math.max(8, window.innerWidth - rect.right),
                                  });
                                  setMenuId(user.id);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#18181B] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                              >
                                Actions
                                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                              </button>
                              {menuOpen && menuPos ? (
                                <div
                                  role="menu"
                                  onClick={(e) => e.stopPropagation()}
                                  style={{ top: menuPos.top, right: menuPos.right }}
                                  className="fixed z-[100] w-44 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-xl"
                                >
                                  {user.hasLogin &&
                                  user.accountStatus !== 'approved' &&
                                  user.accountStatus !== 'blocked' ? (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => {
                                        closeMenu();
                                        patchUser(user.id, 'status', { status: 'approved' });
                                      }}
                                      className="block w-full px-3 py-2 text-left text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                                    >
                                      Approve
                                    </button>
                                  ) : null}
                                  {canManageAdminActions(user) ? (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => {
                                        closeMenu();
                                        patchUser(user.id, 'admin', { isAdmin: !user.isAdmin });
                                      }}
                                      className="block w-full px-3 py-2 text-left text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50"
                                    >
                                      {user.isAdmin ? 'Remove admin' : 'Make admin'}
                                    </button>
                                  ) : null}
                                  {canBlock(user) ? (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => {
                                        closeMenu();
                                        if (blocked) {
                                          patchUser(user.id, 'status', { status: 'approved' });
                                        } else {
                                          patchUser(user.id, 'status', {
                                            status: 'blocked',
                                            rejectionReason: reasons[user.id] || 'Blocked by admin',
                                          });
                                        }
                                      }}
                                      className="block w-full px-3 py-2 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                                    >
                                      {blocked ? 'Unblock' : 'Block'}
                                    </button>
                                  ) : null}
                                  {canDelete(user) ? (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => {
                                        closeMenu();
                                        setDeleteConfirm(user);
                                      }}
                                      className="block w-full px-3 py-2 text-left text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                                    >
                                      Delete
                                    </button>
                                  ) : null}
                                </div>
                              ) : null}
                            </div>
                          </div>
                        </td>
                      </tr>
                      {open ? (
                        <tr className="border-t border-sky-100 bg-sky-50/60">
                          <td colSpan={5} className="px-5 py-5">
                            <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 xl:grid-cols-3">
                              <Detail label="Email" value={user.email} />
                              <Detail label="Phone" value={user.phone} />
                              <Detail label="Account type" value={user.accountType} />
                              <Detail label="Admin" value={user.isAdmin ? 'Yes' : 'No'} />
                              <Detail label="Super admin" value={user.isSuperAdmin ? 'Yes' : 'No'} />
                              <Detail
                                label="Location"
                                value={[user.city, user.state, user.country].filter(Boolean).join(', ')}
                              />
                              <Detail label="Postal code" value={user.postalCode} />
                              <Detail
                                label="Address"
                                value={[user.addressLine1, user.addressLine2]
                                  .filter(Boolean)
                                  .join(', ')}
                              />
                              <Detail label="Gender" value={user.gender} />
                              <Detail label="Date of birth" value={user.dateOfBirth} />
                              <Detail
                                label="Registered"
                                value={
                                  user.createdAt
                                    ? new Date(user.createdAt).toLocaleString()
                                    : null
                                }
                              />
                              <Detail
                                label="Wholesale brand"
                                value={
                                  user.wholesaleBrand
                                    ? `${user.wholesaleBrand} (${user.wholesaleStatus || 'unknown'})`
                                    : 'None'
                                }
                              />
                              <Detail
                                label="Retail brand"
                                value={
                                  user.retailBrand
                                    ? `${user.retailBrand} (${user.retailStatus || 'unknown'})`
                                    : 'None'
                                }
                              />
                              <Detail label="Bio" value={user.bio} />
                              {user.rejectionReason ? (
                                <Detail label="Note / reason" value={user.rejectionReason} />
                              ) : null}
                              <label className="text-[#64748B] sm:col-span-2 xl:col-span-3">
                                Block / reject note
                                <input
                                  value={reasons[user.id] || ''}
                                  onChange={(event) =>
                                    setReasons((current) => ({
                                      ...current,
                                      [user.id]: event.target.value,
                                    }))
                                  }
                                  placeholder="Optional reason shown when blocking or rejecting"
                                  className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-[#0F172A]"
                                />
                              </label>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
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

function Detail({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-[#94A3B8]">{label}</p>
      <p className="mt-0.5 text-[#0F172A]">{value || '—'}</p>
    </div>
  );
}

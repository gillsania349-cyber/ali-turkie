'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  listSellerNotifications,
  markAllSellerNotificationsRead,
  markSellerNotificationRead,
} from '@/lib/api';
import { tokenStorage } from '@/lib/auth';
import { EmptyState, PageHeader } from '@/components/dashboard/DashUi';

type Section = 'wholesale' | 'retail';
type Notification = {
  id: string;
  type: string;
  title: string;
  body: string;
  productId?: string | null;
  readAt?: string | null;
  createdAt?: string;
};

export default function SellerNotifications({ section }: { section: Section }) {
  const [rows, setRows] = useState<Notification[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const productsHref = `/${section}/dashboard/products`;

  const load = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    try {
      const data = (await listSellerNotifications(section, token)) as { notifications?: Notification[] };
      setRows(data.notifications || []);
      setError('');
      window.dispatchEvent(new Event('seller:notifications'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load notifications.');
      setRows([]);
    }
  }, [section]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id: string) => {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    try {
      await markSellerNotificationRead(section, id, token);
      setRows((prev) =>
        prev ? prev.map((n) => (n.id === id ? { ...n, readAt: n.readAt || new Date().toISOString() } : n)) : prev,
      );
      window.dispatchEvent(new Event('seller:notifications'));
    } catch {
      /* ignore */
    }
  };

  const markAll = async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    setBusy(true);
    try {
      await markAllSellerNotificationsRead(section, token);
      setRows((prev) =>
        prev ? prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })) : prev,
      );
      window.dispatchEvent(new Event('seller:notifications'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not mark notifications as read.');
    } finally {
      setBusy(false);
    }
  };

  const unread = (rows || []).filter((n) => !n.readAt).length;
  const typeLabel = (type: string) => {
    if (type === 'product_blocked') return 'Blocked';
    if (type === 'product_rejected') return 'Rejected';
    if (type === 'admin_message') return 'Admin';
    if (type === 'rfq') return 'RFQ';
    if (type === 'import_published') return 'Import';
    if (type === 'import_rejected') return 'Import';
    return type;
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="RFQ requests, admin messages, product blocks, and rejection notices for your store."
        action={
          unread > 0 ? (
            <button
              type="button"
              disabled={busy}
              onClick={markAll}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-[#FAFAFA] disabled:opacity-50"
            >
              Mark all read
            </button>
          ) : null
        }
      />

      {error ? <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        {rows === null ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-[#EEF2F7]" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            title="No notifications yet"
            text="RFQ requests for your categories, admin messages, and product notices show up here."
          />
        ) : (
          <ul className="divide-y divide-[#F1F5F9]">
            {rows.map((n) => (
              <li key={n.id} className={`px-4 py-4 sm:px-5 ${n.readAt ? 'bg-white' : 'bg-[#FFF7FB]'}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                        {typeLabel(n.type)}
                      </span>
                      {!n.readAt ? <span className="text-[10px] font-semibold uppercase tracking-wide text-[#d48aa6]">New</span> : null}
                      {n.createdAt ? (
                        <span className="text-xs text-[#94A3B8]">{new Date(n.createdAt).toLocaleString()}</span>
                      ) : null}
                    </div>
                    <h3 className="text-sm font-semibold text-[#0F172A]">{n.title}</h3>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-[#475569]">{n.body}</p>
                    {n.type === 'rfq' ? (
                      <Link
                        href="/wholesale/dashboard/rfqs"
                        className="mt-2 inline-block text-xs font-medium text-[#7A2E4A] underline"
                      >
                        Open RFQ requests
                      </Link>
                    ) : n.productId ? (
                      <Link href={productsHref} className="mt-2 inline-block text-xs font-medium text-[#0F172A] underline">
                        View products
                      </Link>
                    ) : null}
                  </div>
                  {!n.readAt ? (
                    <button
                      type="button"
                      onClick={() => markRead(n.id)}
                      className="rounded-lg bg-[#18181B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F172A]"
                    >
                      Mark read
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

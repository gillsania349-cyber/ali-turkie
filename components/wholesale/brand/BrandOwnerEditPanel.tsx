'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { brandApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';
import { useUi } from '@/components/i18n/UiText';

type Props = {
  brandId: string;
  brandName: string;
  initial: {
    displayName: string;
    description: string | null;
    contactEmail: string;
    phone: string | null;
    website: string | null;
    country: string;
    status: string;
  };
};

/** Shown only to the approved brand owner on their public store page. */
export default function BrandOwnerEditPanel({ brandId, brandName, initial }: Props) {
  const ui = useUi();
  const [isOwner, setIsOwner] = useState(false);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    displayName: initial.displayName || '',
    description: initial.description || '',
    contactEmail: initial.contactEmail || '',
    phone: initial.phone || '',
    website: initial.website || '',
    country: initial.country || '',
  });

  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!token || initial.status !== 'approved') return;
    let cancelled = false;
    brandApi
      .getMyBrand(token)
      .then((row: any) => {
        if (cancelled) return;
        if (row && row.id === brandId && String(row.status || '').toLowerCase() === 'approved') {
          setIsOwner(true);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [brandId, initial.status]);

  if (!isOwner) return null;

  const onSave = async (e: FormEvent) => {
    e.preventDefault();
    const token = tokenStorage.getAccessToken();
    if (!token) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await brandApi.updateMyBrand(
        {
          displayName: form.displayName.trim(),
          description: form.description.trim() || undefined,
          contactEmail: form.contactEmail.trim(),
          phone: form.phone.trim() || undefined,
          website: form.website.trim() || undefined,
          country: form.country.trim(),
        },
        token,
      );
      setNotice(ui('Saved. Refresh to see updates on the storefront.', 'Kaydedildi. Vitrinde görmek için yenileyin.'));
      setOpen(false);
      window.setTimeout(() => window.location.reload(), 700);
    } catch (err: any) {
      setError(err?.message || ui('Could not save changes', 'Değişiklikler kaydedilemedi'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mb-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-[#64748B]">
          {ui('Your store', 'Mağazanız')}
        </p>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-8 items-center rounded-lg bg-[#0F172A] px-2.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
          >
            {open ? ui('Close', 'Kapat') : ui('Edit profile', 'Profili düzenle')}
          </button>
          <Link
            href="/wholesale/dashboard/settings"
            className="inline-flex h-8 items-center rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-[#0F172A] hover:bg-white"
          >
            {ui('Settings', 'Ayarlar')}
          </Link>
          <Link
            href="/wholesale/dashboard"
            className="inline-flex h-8 items-center rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-[#0F172A] hover:bg-white"
          >
            {ui('Dashboard', 'Panel')}
          </Link>
        </div>
      </div>

      {notice ? <p className="mt-3 text-sm font-medium text-emerald-700">{notice}</p> : null}
      {error ? <p className="mt-3 text-sm font-medium text-rose-700">{error}</p> : null}

      {open ? (
        <form onSubmit={onSave} className="mt-3 grid gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              {ui('Display name', 'Görünen ad')}
            </label>
            <input
              required
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-[#0F172A]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              {ui('About', 'Hakkında')}
            </label>
            <textarea
              rows={3}
              maxLength={500}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full resize-y rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-[#0F172A]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              {ui('Email', 'E-posta')}
            </label>
            <input
              type="email"
              required
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-[#0F172A]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              {ui('Phone', 'Telefon')}
            </label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-[#0F172A]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              {ui('Website', 'Web sitesi')}
            </label>
            <input
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-[#0F172A]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              {ui('Country', 'Ülke')}
            </label>
            <input
              required
              value={form.country}
              onChange={(e) => setForm({ ...form, country: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-[#0F172A]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1 sm:col-span-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#64748B]">
              {ui('Cancel', 'İptal')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? ui('Saving…', 'Kaydediliyor…') : ui('Save profile', 'Profili kaydet')}
            </button>
          </div>
          <p className="text-xs text-[#94A3B8] sm:col-span-2">
            {ui(`Handle “${brandName}” stays fixed.`, `“${brandName}” kullanıcı adı sabit kalır.`)}
          </p>
        </form>
      ) : null}
    </div>
  );
}

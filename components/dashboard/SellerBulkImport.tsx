'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { tokenStorage } from '@/lib/auth';

type Section = 'wholesale' | 'retail';

type ImportJob = {
  id: string;
  source: string;
  status: string;
  originalFilename?: string | null;
  apiBaseUrl?: string | null;
  rowCount: number;
  errorSummary?: string | null;
  createdAt?: string;
  matched?: boolean;
};

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

function authHeaders(json = false): HeadersInit {
  const token = tokenStorage.getAccessToken();
  const h: Record<string, string> = {};
  if (token) h.Authorization = `Bearer ${token}`;
  if (json) h['Content-Type'] = 'application/json';
  return h;
}

export default function SellerBulkImport({ section }: { section: Section }) {
  const backHref = section === 'wholesale' ? '/wholesale/dashboard/products' : '/retail/dashboard/products';
  const [tab, setTab] = useState<'file' | 'api'>('file');
  const [jobs, setJobs] = useState<ImportJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [apiBaseUrl, setApiBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [apiPath, setApiPath] = useState('');

  const loadJobs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/product-imports/my-jobs?scope=${section}`, {
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error('Could not load import jobs');
      const data = await res.json();
      setJobs(Array.isArray(data.jobs) ? data.jobs : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, [section]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const downloadTemplate = async (format: 'csv' | 'xlsx') => {
    const res = await fetch(`${API}/product-imports/template.${format}?scope=${section}`, {
      headers: authHeaders(),
    });
    if (!res.ok) {
      setError('Could not download template');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `product-import-template-${section}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const uploadFile = async () => {
    if (!file) {
      setError('Choose a CSV or Excel file first');
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('scope', section);
      const res = await fetch(`${API}/product-imports/upload`, {
        method: 'POST',
        headers: authHeaders(),
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || data.error || 'Upload failed');
      setMessage(data.message || 'Upload received for admin review.');
      setFile(null);
      await loadJobs();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  };

  const connectApi = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch(`${API}/product-imports/api-connect`, {
        method: 'POST',
        headers: authHeaders(true),
        body: JSON.stringify({
          scope: section,
          apiBaseUrl,
          apiKey,
          path: apiPath || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || data.error || 'API connect failed');
      setMessage(data.message || 'API connection submitted for admin review.');
      setApiKey('');
      await loadJobs();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'API connect failed');
    } finally {
      setBusy(false);
    }
  };

  const statusClass = (s: string) => {
    if (s === 'published') return 'bg-emerald-50 text-emerald-800';
    if (s === 'rejected') return 'bg-rose-50 text-rose-800';
    if (s === 'mapping') return 'bg-amber-50 text-amber-900';
    return 'bg-sky-50 text-sky-900';
  };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href={backHref} className="text-sm font-medium text-[#64748B] hover:text-[#0F172A]">
            ← Products
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-[#0F172A]">Bulk upload &amp; API</h1>
          <p className="mt-1 text-sm text-[#64748B] leading-relaxed">
            Upload a spreadsheet or connect your website API. All imports stay pending until admin reviews them.
          </p>
        </div>
      </div>

      <div className="mb-4 flex gap-2">
        <button
          type="button"
          onClick={() => setTab('file')}
          className={`h-10 rounded-xl px-4 text-sm font-semibold ${
            tab === 'file' ? 'bg-[#0F172A] text-white' : 'border border-gray-200 bg-white text-[#0F172A]'
          }`}
        >
          Bulk file upload
        </button>
        <button
          type="button"
          onClick={() => setTab('api')}
          className={`h-10 rounded-xl px-4 text-sm font-semibold ${
            tab === 'api' ? 'bg-[#0F172A] text-white' : 'border border-gray-200 bg-white text-[#0F172A]'
          }`}
        >
          Connect website API
        </button>
      </div>

      {error ? <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      {message ? <p className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p> : null}

      {tab === 'file' ? (
        <div className="space-y-4 rounded-2xl border border-sky-200 bg-sky-50/50 p-5">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">1. Download example file</h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Templates include a REQUIRED / OPTIONAL row and sample data. Excel also has a Field_guide sheet.
              If headers differ, still upload — admin can remap columns.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => downloadTemplate('csv')}
                className="h-10 rounded-xl border border-sky-300 bg-white px-4 text-sm font-semibold text-sky-900 hover:bg-sky-100"
              >
                Download CSV example
              </button>
              <button
                type="button"
                onClick={() => downloadTemplate('xlsx')}
                className="h-10 rounded-xl border border-sky-300 bg-white px-4 text-sm font-semibold text-sky-900 hover:bg-sky-100"
              >
                Download Excel example
              </button>
            </div>
            <div className="mt-4 grid gap-3 text-sm text-[#475569] sm:grid-cols-2">
              <div className="rounded-xl border border-sky-200 bg-white/80 p-3">
                <p className="font-semibold text-[#0F172A]">Required</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  <li>
                    <code className="rounded bg-sky-50 px-1">name</code>
                  </li>
                  <li>
                    <code className="rounded bg-sky-50 px-1">unit_price</code> (₺ per piece)
                  </li>
                </ul>
              </div>
              <div className="rounded-xl border border-sky-200 bg-white/80 p-3">
                <p className="font-semibold text-[#0F172A]">Optional — leave empty if unused</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  <li>
                    <code className="rounded bg-sky-50 px-1">colors</code> —{' '}
                    <span className="text-[#64748B]">Black#000000|Red#EF4444</span>
                  </li>
                  <li>
                    <code className="rounded bg-sky-50 px-1">other_image_urls</code> — URLs with{' '}
                    <code className="rounded bg-sky-50 px-1">|</code>
                  </li>
                  <li>
                    <code className="rounded bg-sky-50 px-1">image_url</code>,{' '}
                    <code className="rounded bg-sky-50 px-1">sizes</code>, description, category, stock, sku
                    {section === 'wholesale' ? ', pack_quantity, pack_price' : ''}
                  </li>
                  <li className="text-[#64748B]">Shipping, SEO, barcode, VAT, and more — see template</li>
                </ul>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">2. Upload your file</h2>
            <input
              type="file"
              accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="mt-2 block w-full text-sm text-[#0F172A]"
            />
            <button
              type="button"
              disabled={busy || !file}
              onClick={uploadFile}
              className="mt-3 h-11 rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white disabled:opacity-40"
            >
              {busy ? 'Uploading…' : 'Upload for admin review'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">Connect your product API</h2>
            <p className="mt-1 text-sm text-[#64748B] leading-relaxed">
              We will GET your products using your API key. Preferred response: a JSON array, or{' '}
              <code className="rounded bg-white/80 px-1">{`{ "products": [ ... ] }`}</code>.
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#475569]">
              <li>
                <strong>Required:</strong> name, unit_price
              </li>
              <li>
                <strong>Optional:</strong> description, colors (Name#hex|…), other_image_urls, image_url, sizes,
                category_slug, stock, sku
                {section === 'wholesale' ? ', pack_quantity, pack_price' : ''}, shipping, SEO, etc.
              </li>
              <li>Auth: Authorization Bearer &lt;key&gt; (also sends X-Api-Key)</li>
              <li>Max 500 products per pull</li>
            </ul>
          </div>
          <div className="grid gap-3">
            <label className="block text-sm font-medium text-[#0F172A]">
              API base URL
              <input
                value={apiBaseUrl}
                onChange={(e) => setApiBaseUrl(e.target.value)}
                placeholder="https://yourshop.com/api/products"
                className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm"
              />
            </label>
            <label className="block text-sm font-medium text-[#0F172A]">
              Optional path
              <input
                value={apiPath}
                onChange={(e) => setApiPath(e.target.value)}
                placeholder="/v1/products"
                className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm"
              />
            </label>
            <label className="block text-sm font-medium text-[#0F172A]">
              API key
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Your secret key"
                className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm"
              />
            </label>
          </div>
          <button
            type="button"
            disabled={busy || !apiBaseUrl.trim() || !apiKey.trim()}
            onClick={connectApi}
            className="h-11 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white disabled:opacity-40"
          >
            {busy ? 'Connecting…' : 'Submit for admin review'}
          </button>
        </div>
      )}

      <div className="mt-8">
        <h2 className="text-base font-semibold text-[#0F172A]">My import jobs</h2>
        <p className="mt-1 text-sm text-[#64748B]">Status only — admin publishes after review.</p>
        <div className="mt-3 overflow-hidden rounded-2xl border border-gray-200 bg-white">
          {loading ? (
            <p className="p-4 text-sm text-[#64748B]">Loading…</p>
          ) : jobs.length === 0 ? (
            <p className="p-4 text-sm text-[#64748B]">No imports yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {jobs.map((job) => (
                <li key={job.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#0F172A]">
                      {job.originalFilename || job.apiBaseUrl || job.source}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {job.source} · {job.rowCount} rows
                      {job.errorSummary ? ` · ${job.errorSummary}` : ''}
                    </p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClass(job.status)}`}>
                    {job.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

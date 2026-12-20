'use client';

import { useEffect, useState } from 'react';
import { tokenStorage } from '@/lib/auth';

function cellValue(row: any, key: string) {
  const value = row[key] ?? row[key.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`)];
  if (value == null || value === '') return '—';
  if (key === 'imageUrl') return value;
  if (key === 'createdAt' || key === 'updatedAt') {
    try {
      return new Date(value).toLocaleString();
    } catch {
      return String(value);
    }
  }
  if (key === 'totalAmount' || key === 'price' || key === 'subtotal') {
    const n = Number(value);
    if (Number.isFinite(n)) {
      return new Intl.NumberFormat('tr-TR', {
        style: 'currency',
        currency: 'TRY',
        maximumFractionDigits: 2,
      }).format(n);
    }
  }
  return String(value);
}

export default function AdminRecordList({
  title,
  description,
  endpoint,
  columns,
}: {
  title: string;
  description: string;
  endpoint: string;
  columns: Array<{ key: string; label: string }>;
}) {
  const [rows, setRows] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const token = tokenStorage.getAccessToken();
        if (!token) {
          setError('Sign in as an admin to view this list.');
          setRows([]);
          setTotal(0);
          return;
        }
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}${endpoint}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        if (response.status === 401 || response.status === 403) {
          throw new Error('Admin access required. Sign in with an admin account.');
        }
        if (!response.ok) throw new Error(`Failed to load ${title.toLowerCase()} (${response.status})`);
        const data = await response.json();
        const list = data.products || data.orders || data.users || data.posts || data.brands || [];
        setRows(Array.isArray(list) ? list : []);
        setTotal(data.total ?? (Array.isArray(list) ? list.length : 0));
      } catch (err: any) {
        setError(err.message || 'Failed to load');
        setRows([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [endpoint, title]);

  return (
    <div className="p-6 md:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-[#0F172A] mb-2">{title}</h1>
        <p className="text-sm text-[#64748B]">{description}</p>
        <p className="text-sm text-[#64748B] mt-2">{total} total</p>
      </div>
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-6">
          {error}
        </div>
      )}
      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-[#FAFAFA] text-left text-[#64748B]">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className="px-6 py-3 font-medium">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td className="px-6 py-8 text-[#64748B]" colSpan={columns.length}>
                  Loading...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td className="px-6 py-8 text-[#64748B]" colSpan={columns.length}>
                  Nothing to show yet.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id || row.orderNumber || JSON.stringify(row)} className="border-t border-gray-100">
                  {columns.map((column) => (
                    <td key={column.key} className="px-6 py-4 text-[#0F172A]">
                      {column.key === 'imageUrl' && row.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={row.imageUrl}
                          alt=""
                          className="w-12 h-12 object-cover rounded"
                        />
                      ) : column.key === 'imageUrl' ? (
                        <span className="text-[#94A3B8]">—</span>
                      ) : (
                        cellValue(row, column.key)
                      )}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

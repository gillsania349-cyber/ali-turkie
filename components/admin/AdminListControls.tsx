'use client';

import { useState } from 'react';

type Chip = { key: string; label: string };

export function AdminSearchBar({
  value,
  onChange,
  placeholder = 'Search…',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="relative block min-w-[220px] flex-1">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[#94A3B8]">
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.3-4.3M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14Z" />
        </svg>
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-3 text-sm text-[#0F172A] outline-none ring-[#18181B]/20 focus:ring-2"
      />
    </label>
  );
}

export function AdminFilterChips({
  chips,
  value,
  onChange,
}: {
  chips: Chip[];
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={() => onChange(chip.key)}
          className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
            value === chip.key
              ? 'border-[#18181B] bg-[#18181B] text-white'
              : 'border-gray-200 bg-white text-[#334155] hover:border-gray-300'
          }`}
        >
          {chip.label}
        </button>
      ))}
    </div>
  );
}

export function AdminPagination({
  page,
  totalPages,
  total,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter((p) => {
    if (totalPages <= 7) return true;
    if (p === 1 || p === totalPages) return true;
    return Math.abs(p - page) <= 1;
  });

  return (
    <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-[#64748B]">
        Showing <span className="font-medium text-[#0F172A]">{from}</span>–
        <span className="font-medium text-[#0F172A]">{to}</span> of{' '}
        <span className="font-medium text-[#0F172A]">{total}</span>
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-[#0F172A] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Prev
        </button>
        {pages.map((p, idx) => {
          const prev = pages[idx - 1];
          const gap = prev != null && p - prev > 1;
          return (
            <span key={p} className="contents">
              {gap ? <span className="px-1 text-[#94A3B8]">…</span> : null}
              <button
                type="button"
                onClick={() => onPageChange(p)}
                className={`min-w-9 rounded-lg border px-2.5 py-1.5 text-sm font-medium ${
                  p === page
                    ? 'border-[#18181B] bg-[#18181B] text-white'
                    : 'border-gray-200 bg-white text-[#0F172A] hover:border-gray-300'
                }`}
              >
                {p}
              </button>
            </span>
          );
        })}
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-[#0F172A] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function useClientPager<T>(items: T[], pageSize = 10) {
  const [page, setPage] = useState(1);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1);
  const safePage = Math.min(Math.max(1, page), totalPages);
  const slice = items.slice((safePage - 1) * pageSize, safePage * pageSize);

  return {
    page: safePage,
    setPage,
    total,
    totalPages,
    pageSize,
    slice,
    resetPage: () => setPage(1),
  };
}

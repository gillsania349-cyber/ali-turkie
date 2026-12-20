'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { tokenStorage } from '@/lib/auth';

export type AdminSuggestion = {
  label: string;
  value: string;
  hint?: string;
  type?: string;
};

type Props = {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  suggestUrl: string;
  className?: string;
};

/** Debounced search input with suggestion dropdown for admin tables. */
export default function AdminSuggestSearch({ value, onChange, placeholder, suggestUrl, className = '' }: Props) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [draft, setDraft] = useState(value);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<AdminSuggestion[]>([]);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (draft !== value) onChange(draft);
    }, 320);
    return () => clearTimeout(t);
  }, [draft, value, onChange]);

  useEffect(() => {
    const q = draft.trim();
    if (q.length < 1) {
      setSuggestions([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const token = tokenStorage.getAccessToken();
    const timer = window.setTimeout(() => {
      fetch(`${suggestUrl}?q=${encodeURIComponent(q)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      })
        .then(async (res) => {
          if (!res.ok) return { suggestions: [] };
          return res.json();
        })
        .then((data) => {
          if (cancelled) return;
          setSuggestions(Array.isArray(data?.suggestions) ? data.suggestions : []);
        })
        .catch(() => {
          if (!cancelled) setSuggestions([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [draft, suggestUrl]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const pick = (s: AdminSuggestion) => {
    setDraft(s.value);
    onChange(s.value);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={`relative min-w-[16rem] flex-1 sm:max-w-md ${className}`}>
      <label className="flex h-10 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#94A3B8] focus-within:border-[#3B82F6] focus-within:ring-2 focus-within:ring-[#3B82F6]/15">
        <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
          <circle cx="11" cy="11" r="6.5" />
          <path strokeLinecap="round" d="m20 20-4-4" />
        </svg>
        <input
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          className="w-full bg-transparent text-[#0F172A] outline-none placeholder:text-[#94A3B8]"
        />
        {draft ? (
          <button
            type="button"
            onClick={() => {
              setDraft('');
              onChange('');
              setSuggestions([]);
            }}
            className="text-xs font-semibold text-[#64748B] hover:text-[#0F172A]"
          >
            Clear
          </button>
        ) : null}
      </label>

      {open && draft.trim() ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 z-40 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white py-1 shadow-lg"
        >
          {loading && suggestions.length === 0 ? (
            <li className="px-3 py-2.5 text-xs text-[#94A3B8]">Searching…</li>
          ) : suggestions.length === 0 ? (
            <li className="px-3 py-2.5 text-xs text-[#94A3B8]">No suggestions — press Enter to search anyway</li>
          ) : (
            suggestions.map((s, i) => (
              <li key={`${s.type || 's'}-${s.value}-${i}`} role="option">
                <button
                  type="button"
                  onClick={() => pick(s)}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-[#F8FAFC]"
                >
                  <span className="min-w-0 truncate font-medium text-[#0F172A]">{s.label}</span>
                  {s.hint ? (
                    <span className="shrink-0 rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#64748B]">
                      {s.hint}
                    </span>
                  ) : null}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}

export function AdminPagination({
  page,
  totalPages,
  total,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-[#F1F5F9] px-4 py-3 text-sm text-[#64748B]">
      <span>
        Page {page} of {totalPages}
        {total ? ` · ${total} total` : ''}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="h-9 rounded-lg border border-[#E2E8F0] px-3 font-semibold text-[#0F172A] disabled:opacity-40"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="h-9 rounded-lg border border-[#E2E8F0] px-3 font-semibold text-[#0F172A] disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

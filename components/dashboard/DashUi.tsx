'use client';

import { useEffect, useState, type ReactNode } from 'react';

/** Shared building blocks for the admin panel and the seller dashboards. */

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  live: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  hidden: 'bg-slate-100 text-slate-600 ring-slate-200',
  approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  delivered: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  accepted: 'bg-sky-50 text-sky-700 ring-sky-200',
  preparing: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  shipped: 'bg-violet-50 text-violet-700 ring-violet-200',
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  pending_review: 'bg-amber-50 text-amber-700 ring-amber-200',
  pending_payment: 'bg-amber-50 text-amber-700 ring-amber-200',
  draft: 'bg-slate-100 text-slate-600 ring-slate-200',
  inactive: 'bg-slate-100 text-slate-600 ring-slate-200',
  ended: 'bg-slate-100 text-slate-600 ring-slate-200',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  cancelled: 'bg-rose-50 text-rose-700 ring-rose-200',
  returned: 'bg-orange-50 text-orange-700 ring-orange-200',
  failed: 'bg-rose-50 text-rose-700 ring-rose-200',
  open: 'bg-amber-50 text-amber-700 ring-amber-200',
  escalated: 'bg-rose-50 text-rose-700 ring-rose-200',
  resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  disputed: 'bg-rose-50 text-rose-700 ring-rose-200',
  held: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  in_transit: 'bg-violet-50 text-violet-700 ring-violet-200',
  no_show_tutor: 'bg-orange-50 text-orange-700 ring-orange-200',
  no_show_student: 'bg-orange-50 text-orange-700 ring-orange-200',
};

export function StatusChip({ status }: { status?: string | null }) {
  const s = (status || 'pending').toLowerCase();
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${STATUS_STYLES[s] || 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {s.replace(/_/g, ' ')}
    </span>
  );
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] md:text-[1.7rem]">{title}</h1>
        {description ? <p className="mt-1 text-sm text-[#64748B]">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  icon,
  tone = 'blue',
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: 'blue' | 'green' | 'amber' | 'rose' | 'violet' | 'slate';
}) {
  const tones: Record<string, string> = {
    blue: 'bg-sky-50 text-sky-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
    violet: 'bg-violet-50 text-violet-600',
    slate: 'bg-slate-100 text-slate-600',
  };
  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-base font-bold leading-snug text-[#0F172A] sm:text-[1.05rem]">{label}</p>
        {icon ? (
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>{icon}</span>
        ) : null}
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-[#0F172A]">{value}</p>
      {hint ? <p className="mt-1.5 text-sm font-medium text-[#64748B]">{hint}</p> : null}
    </div>
  );
}

export function StatusTabs({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string; count?: number }>;
}) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-xl bg-[#EEF2F7] p-1" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            value === o.value ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'
          }`}
        >
          {o.label}
          {o.count != null ? (
            <span className={`rounded-full px-1.5 text-[11px] font-semibold ${value === o.value ? 'bg-[#0F172A] text-white' : 'bg-white/70 text-[#64748B]'}`}>{o.count}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [draft, setDraft] = useState(value);
  // Keep local draft in sync when parent clears/resets the filter.
  useEffect(() => {
    setDraft(value);
  }, [value]);
  // Debounce so typing doesn't fire a request per keystroke.
  useEffect(() => {
    const t = setTimeout(() => {
      if (draft !== value) onChange(draft);
    }, 300);
    return () => clearTimeout(t);
  }, [draft, value, onChange]);
  return (
    <label className="flex h-10 min-w-[14rem] flex-1 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#94A3B8] focus-within:border-[#3B82F6] focus-within:ring-2 focus-within:ring-[#3B82F6]/15 sm:max-w-md">
      <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
        <circle cx="11" cy="11" r="6.5" />
        <path strokeLinecap="round" d="m20 20-4-4" />
      </svg>
      <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder} className="w-full bg-transparent text-[#0F172A] outline-none placeholder:text-[#94A3B8]" />
    </label>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F1F5F9] text-[#94A3B8]">
        <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="m3.5 8 8.5-4 8.5 4-8.5 4zM3.5 8v8l8.5 4 8.5-4V8M12 12v8" />
        </svg>
      </span>
      <p className="text-base font-semibold text-[#0F172A]">{title}</p>
      {text ? <p className="mt-1 max-w-sm text-sm text-[#64748B]">{text}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function TableShell({ children }: { children: ReactNode }) {
  return <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">{children}</div>;
}

export function SkeletonRows({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-t border-[#F1F5F9]">
          {Array.from({ length: cols }).map((__, c) => (
            <td key={c} className="px-4 py-4">
              <div className="h-4 animate-pulse rounded bg-[#EEF2F7]" style={{ width: `${55 + ((r + c) % 4) * 10}%` }} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** Ask for a short reason before a rejection. */
export function ReasonDialog({
  open,
  title,
  confirmLabel,
  onCancel,
  onConfirm,
  busy,
  hint = 'The seller sees this reason and can fix the listing.',
  placeholder = 'e.g. Photos are missing or the price looks wrong',
}: {
  open: boolean;
  title: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
  busy?: boolean;
  hint?: string;
  placeholder?: string;
}) {
  // Mounted only while open, so the text resets every time the dialog opens.
  if (!open) return null;
  return (
    <ReasonDialogBody
      title={title}
      confirmLabel={confirmLabel}
      onCancel={onCancel}
      onConfirm={onConfirm}
      busy={busy}
      hint={hint}
      placeholder={placeholder}
    />
  );
}

function ReasonDialogBody({
  title,
  confirmLabel,
  onCancel,
  onConfirm,
  busy,
  hint,
  placeholder,
}: {
  title: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
  busy?: boolean;
  hint: string;
  placeholder: string;
}) {
  const [reason, setReason] = useState('');
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button type="button" className="absolute inset-0 bg-[#0F172A]/50" aria-label="Close" onClick={onCancel} />
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <h2 className="text-lg font-bold text-[#0F172A]">{title}</h2>
        <p className="mt-1 text-sm text-[#64748B]">{hint}</p>
        <textarea
          autoFocus
          rows={4}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={500}
          placeholder={placeholder}
          className="mt-4 w-full rounded-xl border border-[#E2E8F0] p-3 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/15"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-xl px-4 py-2 text-sm font-semibold text-[#475569] hover:bg-[#F1F5F9]">
            Cancel
          </button>
          <button
            type="button"
            disabled={!reason.trim() || busy}
            onClick={() => onConfirm(reason.trim())}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Saving…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Simple yes/no confirmation. */
export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  text?: ReactNode;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="absolute inset-0 bg-[#0F172A]/45 backdrop-blur-[2px]" aria-label="Close" onClick={onCancel} />
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <h2 className="text-lg font-bold text-[#0F172A]">{title}</h2>
        {text ? <div className="mt-2 text-sm leading-relaxed text-[#475569]">{text}</div> : null}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="h-10 rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]">
            Cancel
          </button>
          <button type="button" autoFocus onClick={onConfirm} className="h-10 rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-black">
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function formatTry(n: number) {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 2 }).format(Number(n) || 0);
}

export function formatDate(v?: string | null) {
  if (!v) return '—';
  try {
    return new Date(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return String(v);
  }
}

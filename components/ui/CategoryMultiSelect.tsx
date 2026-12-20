'use client';

import { useCategories } from '@/hooks/useCategories';

type Props = {
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  className?: string;
};

export default function CategoryMultiSelect({
  value,
  onChange,
  placeholder = 'Select categories',
  className = '',
}: Props) {
  const { categories, loading, error } = useCategories(false);
  const active = categories.filter((c) => c.isActive);

  const toggle = (id: string) => {
    if (value.includes(id)) onChange(value.filter((v) => v !== id));
    else onChange([...value, id]);
  };

  if (loading) {
    return (
      <div className={`rounded-xl border border-[#E2E8F0] px-4 py-3 text-sm text-[#64748B] ${className}`}>
        Loading categories...
      </div>
    );
  }

  if (error) {
    return (
      <div className={`rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 ${className}`}>
        Failed to load categories
      </div>
    );
  }

  if (active.length === 0) {
    return (
      <div className={`rounded-xl border border-[#E2E8F0] px-4 py-3 text-sm text-[#64748B] ${className}`}>
        No categories available
      </div>
    );
  }

  return (
    <div className={className}>
      <div
        className="grid grid-cols-1 gap-2 rounded-xl border border-[#E2E8F0] bg-[#FAFBFC] p-3 sm:grid-cols-2"
        role="group"
        aria-label={placeholder}
      >
        {active.map((cat) => {
          const on = value.includes(cat.id);
          const inputId = `cat-multi-${cat.id}`;
          return (
            <label
              key={cat.id}
              htmlFor={inputId}
              className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                on
                  ? 'border-[var(--gp-acc,#7A2E4A)]/40 bg-white text-[#3F1A28] shadow-sm'
                  : 'border-transparent bg-white/70 text-[#334155] hover:border-[#E2E8F0] hover:bg-white'
              }`}
            >
              <input
                id={inputId}
                type="checkbox"
                checked={on}
                onChange={() => toggle(cat.id)}
                className="h-4 w-4 shrink-0 rounded border-[#CBD5E1] text-[var(--gp-acc,#7A2E4A)] accent-[var(--gp-acc,#7A2E4A)] focus:ring-[var(--gp-acc,#7A2E4A)]/30"
              />
              <span className={`leading-snug ${on ? 'font-semibold' : 'font-medium'}`}>{cat.name}</span>
            </label>
          );
        })}
      </div>
      <p className="mt-1.5 text-xs text-[#94A3B8]">
        {value.length === 0 ? placeholder : `${value.length} selected`}
      </p>
    </div>
  );
}

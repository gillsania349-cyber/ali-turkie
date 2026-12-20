'use client';

import type { ReactNode } from 'react';

type Props = {
  label: string;
  children: ReactNode;
};

/** Small “?” control with a simple hover/focus tooltip. */
export default function FieldHelpTip({ label, children }: Props) {
  return (
    <span className="relative group inline-flex">
      <button
        type="button"
        className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-gray-300 text-[10px] font-semibold text-[#64748B] hover:border-[#18181B] hover:text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#18181B]/focus:ring-offset-1"
        aria-label={label}
      >
        ?
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 w-64 -translate-x-1/2 rounded-lg bg-[#0F172A] px-3 py-2 text-xs font-normal leading-relaxed text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {children}
      </span>
    </span>
  );
}

'use client';

import type { InfoSection } from '@/lib/retail/info-sections';
import { emptyInfoSection } from '@/lib/retail/info-sections';

const field =
  'mt-1.5 w-full h-11 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm text-[#0F172A] outline-none transition focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10';
const label = 'block text-sm font-medium text-[#0F172A]';

type Props = {
  sections: InfoSection[];
  onChange: (next: InfoSection[]) => void;
};

export default function ProductInfoSectionsEditor({ sections, onChange }: Props) {
  const update = (index: number, patch: Partial<InfoSection>) => {
    onChange(sections.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  };

  const setItem = (sectionIndex: number, itemIndex: number, value: string) => {
    onChange(
      sections.map((s, i) =>
        i === sectionIndex
          ? { ...s, items: s.items.map((item, j) => (j === itemIndex ? value : item)) }
          : s,
      ),
    );
  };

  const addItem = (sectionIndex: number) => {
    onChange(
      sections.map((s, i) => (i === sectionIndex ? { ...s, items: [...s.items, ''] } : s)),
    );
  };

  const removeItem = (sectionIndex: number, itemIndex: number) => {
    onChange(
      sections.map((s, i) => {
        if (i !== sectionIndex) return s;
        const items = s.items.filter((_, j) => j !== itemIndex);
        return { ...s, items: items.length ? items : [''] };
      }),
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-semibold text-[#0F172A]">Topics & lists</h2>
        <p className="mt-1 text-sm text-[#64748B]">
          Add headings like “What&apos;s included” and put bullet points under each. You can add as many topics as you need.
        </p>
      </div>

      {sections.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-6 text-center text-sm text-[#94A3B8]">
          No topics yet. Add one to start a list.
        </p>
      ) : null}

      {sections.map((section, sectionIndex) => (
        <div key={sectionIndex} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <div className="flex items-start gap-2">
            <label className={`${label} min-w-0 flex-1`}>
              Topic title
              <input
                className={field}
                value={section.title}
                onChange={(e) => update(sectionIndex, { title: e.target.value })}
                placeholder="e.g. What's included"
                maxLength={120}
              />
            </label>
            <button
              type="button"
              onClick={() => onChange(sections.filter((_, i) => i !== sectionIndex))}
              className="mt-8 h-11 shrink-0 rounded-xl px-3 text-sm font-medium text-rose-700 hover:bg-rose-50"
              aria-label="Remove topic"
            >
              Remove
            </button>
          </div>

          <div className="mt-4 space-y-2">
            <p className="text-sm font-medium text-[#0F172A]">List items</p>
            {section.items.map((item, itemIndex) => (
              <div key={itemIndex} className="flex gap-2">
                <input
                  className={`${field} mt-0`}
                  value={item}
                  onChange={(e) => setItem(sectionIndex, itemIndex, e.target.value)}
                  placeholder={`Item ${itemIndex + 1}`}
                  maxLength={200}
                />
                <button
                  type="button"
                  onClick={() => removeItem(sectionIndex, itemIndex)}
                  className="h-11 shrink-0 rounded-xl px-3 text-sm text-[#64748B] hover:bg-white hover:text-[#0F172A]"
                  aria-label="Remove item"
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addItem(sectionIndex)}
              className="text-sm font-medium text-sky-800 hover:underline"
            >
              + Add list item
            </button>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={() => onChange([...sections, emptyInfoSection()])}
        className="h-11 w-full rounded-xl border border-dashed border-[#CBD5E1] text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
      >
        + Add topic
      </button>
    </div>
  );
}

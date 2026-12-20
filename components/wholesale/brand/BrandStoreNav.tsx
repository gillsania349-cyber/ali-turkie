'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

type Tab = 'shop' | 'sale' | 'about' | 'feedback';

type Category = { id: string; name: string; slug: string };

type Props = {
  brandName: string;
  activeTab: Tab;
  allCount: number;
  saleCount: number;
  feedbackCount: number;
  search: string;
  categories: Category[];
  currentCategory?: string;
};

export default function BrandStoreNav({
  brandName,
  activeTab,
  allCount,
  saleCount,
  feedbackCount,
  search,
  categories,
  currentCategory = 'all',
}: Props) {
  const router = useRouter();
  const [q, setQ] = useState(search);
  const [openCats, setOpenCats] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);
  const base = `/wholesale/brands/${encodeURIComponent(brandName)}`;

  useEffect(() => {
    setQ(search);
  }, [search]);

  useEffect(() => {
    if (!openCats) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !catRef.current?.contains(e.target as Node)) {
        setOpenCats(false);
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [openCats]);

  const tabHref = (t: Tab) => `${base}${t === 'shop' ? '' : `?tab=${t}`}#store-tabs`;

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (activeTab === 'sale') params.set('tab', 'sale');
    const trimmed = q.trim();
    if (trimmed) params.set('search', trimmed);
    if (currentCategory && currentCategory !== 'all') params.set('category', currentCategory);
    const qs = params.toString();
    router.push(`${base}${qs ? `?${qs}` : ''}#store-tabs`);
  };

  const tabs: [Tab, string, number | null][] = [
    ['shop', 'Shop', allCount],
    ['sale', 'Sale', saleCount],
    ['about', 'About', null],
    ['feedback', 'Feedback', feedbackCount],
  ];

  return (
    <nav
      id="store-tabs"
      aria-label="Store sections"
      className="sticky top-0 z-20 border-b border-gray-200 bg-white/95 backdrop-blur"
    >
      <div className="flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        <div className="scrollbar-hide flex min-w-0 items-center gap-1 overflow-x-auto overflow-y-hidden">
          <div ref={catRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setOpenCats((v) => !v)}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-gray-300 bg-white px-3.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              aria-expanded={openCats}
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              Categories
            </button>
            {openCats ? (
              <div className="absolute left-0 top-11 z-40 max-h-72 w-64 overflow-y-auto rounded-xl border border-gray-200 bg-white py-1.5 shadow-xl">
                <Link
                  href={`${base}#store-tabs`}
                  onClick={() => setOpenCats(false)}
                  className={`block px-3.5 py-2 text-sm hover:bg-gray-50 ${
                    currentCategory === 'all' ? 'font-semibold text-[#0F172A]' : 'text-[#475569]'
                  }`}
                >
                  All categories
                </Link>
                {categories.length === 0 ? (
                  <p className="px-3.5 py-2 text-xs text-[#94A3B8]">No categories yet</p>
                ) : (
                  categories.map((c) => (
                    <Link
                      key={c.id}
                      href={`${base}?category=${encodeURIComponent(c.slug || c.id)}#store-tabs`}
                      onClick={() => setOpenCats(false)}
                      className={`block truncate px-3.5 py-2 text-sm hover:bg-gray-50 ${
                        currentCategory === c.slug || currentCategory === c.id
                          ? 'font-semibold text-[#0F172A]'
                          : 'text-[#475569]'
                      }`}
                    >
                      {c.name}
                    </Link>
                  ))
                )}
              </div>
            ) : null}
          </div>

          {tabs.map(([key, label, count]) => {
            const active = activeTab === key;
            return (
              <Link
                key={key}
                href={tabHref(key)}
                scroll={false}
                aria-current={active ? 'page' : undefined}
                className={`relative flex shrink-0 items-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  active ? 'text-[#0F172A]' : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {label}
                {count != null ? (
                  <span className="text-xs font-medium text-[#94A3B8]">({count})</span>
                ) : null}
                {active ? (
                  <span className="absolute inset-x-2 -bottom-0.5 h-0.5 rounded-full bg-[#0F172A]" />
                ) : null}
              </Link>
            );
          })}
        </div>

        <form onSubmit={onSearch} className="relative w-full shrink-0 lg:max-w-sm xl:max-w-md">
          <svg
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14z" />
          </svg>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search all ${allCount} items`}
            className="h-10 w-full rounded-full border border-gray-300 bg-white pl-10 pr-4 text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8] focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10"
          />
        </form>
      </div>
    </nav>
  );
}

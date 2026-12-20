'use client';

import { useState } from 'react';

interface FilterableProductLayoutProps {
  sidebar: React.ReactNode;
  mobileSidebar: React.ReactNode;
  children: React.ReactNode;
  categoryName: string;
  subtitle?: string;
  stickyTop?: string;
}

export default function FilterableProductLayout({
  sidebar,
  mobileSidebar,
  children,
  categoryName,
  subtitle,
  stickyTop = '9rem',
}: FilterableProductLayoutProps) {
  const [filtersVisible, setFiltersVisible] = useState(true);

  return (
    <>
      {/* Header with toggle */}
      <div className="mb-6 md:mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-[#0F172A] mb-2">
            {categoryName}
          </h1>
          {subtitle && (
            <p className="text-sm md:text-base text-[#64748B]">{subtitle}</p>
          )}
        </div>

        {/* Desktop toggle button */}
        <button
          onClick={() => setFiltersVisible(!filtersVisible)}
          className="hidden lg:flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl border border-gray-200 bg-white hover:bg-gray-50 transition-all duration-200 text-[#0F172A] shadow-sm flex-shrink-0"
        >
          <svg
            className="w-[18px] h-[18px] text-[#64748B]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z"
            />
          </svg>
          <span>{filtersVisible ? 'Hide Filters' : 'Show Filters'}</span>
          <svg
            className={`w-4 h-4 transition-transform duration-300 ease-in-out ${
              filtersVisible ? 'rotate-0' : '-rotate-90'
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
          </svg>
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
        {/* Desktop sidebar — animated width collapse using clip-path (preserves sticky) */}
        <div
          className="hidden lg:block flex-shrink-0 transition-all duration-300 ease-in-out"
          style={{
            width: filtersVisible ? '288px' : '0px',
            opacity: filtersVisible ? 1 : 0,
            clipPath: filtersVisible ? 'none' : 'inset(0 100% 0 0)',
          }}
        >
          <div className="sticky w-[288px]" style={{ top: stickyTop }}>
            <div>{sidebar}</div>
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 min-w-0">
          {/* Mobile filters */}
          <div className="lg:hidden mb-4">{mobileSidebar}</div>

          {children}
        </div>
      </div>
    </>
  );
}

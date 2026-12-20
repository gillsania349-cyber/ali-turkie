'use client';

import { useRouter, useSearchParams } from 'next/navigation';

interface TabNavigationProps {
  brandName: string;
  currentFilter: string;
}

export default function TabNavigation({ brandName, currentFilter }: TabNavigationProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentSearch = searchParams.get('search') || '';

  const tabs = [
    { id: 'all', label: 'All' },
    { id: 'sale', label: 'Sale' },
    { id: 'best-products', label: 'Best Products' },
    { id: 'recent', label: 'Recent' },
  ];

  const handleTabClick = (tabId: string) => {
    // Preserve search parameter when switching tabs
    const params = new URLSearchParams();
    params.set('filter', tabId);
    if (currentSearch) {
      params.set('search', currentSearch);
    }
    // Use Next.js router for smooth client-side navigation
    router.push(`/retail/brands/${brandName}?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="border-b border-gray-200 mb-6">
      <div className="flex items-center gap-0 sm:gap-6 lg:gap-8 overflow-x-auto scrollbar-hide pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTabClick(tab.id)}
            className={`pb-3 px-3 sm:px-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex-1 sm:flex-none cursor-pointer ${
              currentFilter === tab.id
                ? 'border-[var(--gp-acc,#7A2E4A)] text-[var(--gp-acc,#7A2E4A)]'
                : 'border-transparent text-[#64748B] hover:text-[var(--gp-acc,#7A2E4A)] hover:border-[var(--gp-acc,#7A2E4A)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
}

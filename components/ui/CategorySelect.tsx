'use client';

import Select, { SelectOption } from './Select';
import { useCategories } from '@/hooks/useCategories';

interface CategorySelectProps {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
  placeholder?: string;
}

export default function CategorySelect({
  value,
  onChange,
  required = false,
  className = '',
  placeholder = 'Select a category',
}: CategorySelectProps) {
  // Fetch only active categories (includeInactive = false)
  const { categories, loading, error } = useCategories(false);

  // Filter only active categories and convert to SelectOption format
  const activeCategories = categories
    .filter(cat => cat.isActive)
    .map(cat => ({
      value: cat.id,
      label: cat.name,
    }));

  if (loading) {
    return (
      <div className={`h-11 px-4 border border-gray-200 rounded-lg flex items-center ${className}`}>
        <span className="text-sm text-[#64748B]">Loading categories...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`h-11 px-4 border border-red-200 rounded-lg flex items-center bg-red-50 ${className}`}>
        <span className="text-sm text-red-800">Failed to load categories</span>
      </div>
    );
  }

  return (
    <Select
      value={value}
      onChange={onChange}
      options={activeCategories}
      required={required}
      className={className}
      placeholder={activeCategories.length === 0 ? 'No categories available' : placeholder}
      searchable={true}
    />
  );
}

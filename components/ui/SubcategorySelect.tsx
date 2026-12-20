'use client';

import { useEffect, useRef } from 'react';
import Select from './Select';
import { useCategories } from '@/hooks/useCategories';

interface SubcategorySelectProps {
  categoryId: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
}

export default function SubcategorySelect({
  categoryId,
  value,
  onChange,
  className = '',
  placeholder = 'Select a subcategory',
}: SubcategorySelectProps) {
  const { categories, loading, error } = useCategories(false);
  const prevCategoryIdRef = useRef<string | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (prevCategoryIdRef.current && prevCategoryIdRef.current !== categoryId) {
      onChangeRef.current('');
    }
    prevCategoryIdRef.current = categoryId || null;
  }, [categoryId]);

  if (!categoryId) {
    return (
      <div className={`h-11 px-4 border border-gray-200 rounded-lg flex items-center bg-gray-50 ${className}`}>
        <span className="text-sm text-[#64748B]">Select a category first</span>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={`h-11 px-4 border border-gray-200 rounded-lg flex items-center ${className}`}>
        <span className="text-sm text-[#64748B]">Loading subcategories...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`h-11 px-4 border border-red-200 rounded-lg flex items-center bg-red-50 ${className}`}>
        <span className="text-sm text-red-600">Failed to load subcategories</span>
      </div>
    );
  }

  const match = categories.find((c) => c.id === categoryId);
  const options = (match?.subcategories || [])
    .filter((sub) => sub.isActive !== false)
    .map((sub) => ({ value: sub.id, label: sub.name }));

  if (options.length === 0) {
    return (
      <div className={`h-11 px-4 border border-gray-200 rounded-lg flex items-center bg-gray-50 ${className}`}>
        <span className="text-sm text-[#64748B]">No subcategories available</span>
      </div>
    );
  }

  return (
    <Select
      value={value}
      onChange={onChange}
      options={options}
      className={className}
      placeholder={placeholder}
      searchable={true}
    />
  );
}

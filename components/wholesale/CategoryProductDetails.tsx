'use client';

import { useState, useEffect, useMemo } from 'react';
import { categoryFilterConfigs, FilterConfig, CATEGORY_IDS } from '@/config/categoryFilters';
import CustomDropdown from '@/components/CustomDropdown';

interface CategoryProductDetailsProps {
  categoryId: string;
  subcategoryId?: string;
  productDetails: Record<string, string | string[]>;
  onChange: (details: Record<string, string | string[]>) => void;
}

export default function CategoryProductDetails({
  categoryId,
  subcategoryId,
  productDetails,
  onChange,
}: CategoryProductDetailsProps) {
  // Get category-specific filters
  const categoryFilters = useMemo(() => {
    if (categoryId && categoryFilterConfigs[categoryId]) {
      return categoryFilterConfigs[categoryId].filters;
    }
    return [];
  }, [categoryId]);

  // Get category name
  const categoryName = useMemo(() => {
    if (categoryId && categoryFilterConfigs[categoryId]) {
      return categoryFilterConfigs[categoryId].categoryName;
    }
    return 'Product';
  }, [categoryId]);

  // Handle single value change
  const handleSingleValueChange = (key: string, value: string) => {
    const newDetails = { ...productDetails };
    if (value) {
      newDetails[key] = value;
    } else {
      delete newDetails[key];
    }
    onChange(newDetails);
  };

  // Handle multi-value change (toggle)
  const handleMultiValueToggle = (key: string, value: string) => {
    const newDetails = { ...productDetails };
    const currentValues = Array.isArray(newDetails[key]) ? newDetails[key] : [];
    
    if (currentValues.includes(value)) {
      const filtered = currentValues.filter(v => v !== value);
      if (filtered.length === 0) {
        delete newDetails[key];
      } else {
        newDetails[key] = filtered;
      }
    } else {
      newDetails[key] = [...currentValues, value];
    }
    
    onChange(newDetails);
  };

  // Check if a value is selected in multi-select
  const isValueSelected = (key: string, value: string): boolean => {
    const currentValues = productDetails[key];
    if (Array.isArray(currentValues)) {
      return currentValues.includes(value);
    }
    return currentValues === value;
  };

  // Render a filter field based on its type
  const renderFilterField = (filter: FilterConfig) => {
    const { key, label, type, options, dataPath } = filter;
    const storageKey = dataPath || key;
    const currentValue = productDetails[storageKey];

    if (type === 'single-select' && options) {
      const dropdownOptions = [
        { value: '', label: `Select ${label}` },
        ...options.map(opt => ({ value: opt, label: opt })),
      ];
      
      return (
        <div key={key} className="space-y-2">
          <label className="block text-sm font-medium text-[#0F172A]">
            {label}
          </label>
          <CustomDropdown
            options={dropdownOptions}
            value={typeof currentValue === 'string' ? currentValue : ''}
            onChange={(value) => handleSingleValueChange(storageKey, value)}
          />
        </div>
      );
    }

    if (type === 'multi-select' && options) {
      return (
        <div key={key} className="space-y-2">
          <label className="block text-sm font-medium text-[#0F172A]">
            {label}
          </label>
          <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-2 border border-gray-200 rounded-xl bg-gray-50">
            {options.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => handleMultiValueToggle(storageKey, option)}
                className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${
                  isValueSelected(storageKey, option)
                    ? 'bg-[#18181B] text-white border-[#18181B]'
                    : 'bg-white text-[#64748B] border-gray-200 hover:border-gray-300'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
          {Array.isArray(currentValue) && currentValue.length > 0 && (
            <p className="text-xs text-[#64748B]">
              Selected: {currentValue.join(', ')}
            </p>
          )}
        </div>
      );
    }

    if (type === 'checkbox' && options) {
      return (
        <div key={key} className="space-y-2">
          <label className="block text-sm font-medium text-[#0F172A]">
            {label}
          </label>
          <div className="space-y-2">
            {options.map((option) => (
              <label key={option} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isValueSelected(storageKey, option)}
                  onChange={() => handleMultiValueToggle(storageKey, option)}
                  className="w-4 h-4 rounded border-gray-300 text-[#18181B] focus:ring-[#18181B]"
                />
                <span className="text-sm text-[#0F172A]">{option}</span>
              </label>
            ))}
          </div>
        </div>
      );
    }

    if (type === 'text') {
      return (
        <div key={key} className="space-y-2">
          <label className="block text-sm font-medium text-[#0F172A]">
            {label}
          </label>
          <input
            type="text"
            value={typeof currentValue === 'string' ? currentValue : ''}
            onChange={(e) => handleSingleValueChange(storageKey, e.target.value)}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
            placeholder={`Enter ${label.toLowerCase()}`}
          />
        </div>
      );
    }

    if (type === 'range') {
      return (
        <div key={key} className="space-y-2">
          <label className="block text-sm font-medium text-[#0F172A]">
            {label}
          </label>
          <input
            type="number"
            value={typeof currentValue === 'string' ? currentValue : ''}
            onChange={(e) => handleSingleValueChange(storageKey, e.target.value)}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
            placeholder={`Enter ${label.toLowerCase()}`}
          />
        </div>
      );
    }

    return null;
  };

  if (categoryFilters.length === 0) {
    return (
      <div className="text-center py-8 bg-gray-50 rounded-xl border border-gray-200">
        <p className="text-sm text-[#64748B]">
          Select a category to see category-specific product details
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A]">
            {categoryName} Details
          </h3>
          <p className="text-xs text-[#64748B] mt-1">
            Fill in the relevant product details for better filtering and discovery
          </p>
        </div>
        {Object.keys(productDetails).length > 0 && (
          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
            {Object.keys(productDetails).length} fields filled
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {categoryFilters.map(filter => renderFilterField(filter))}
      </div>

      {/* Show summary of filled values */}
      {Object.keys(productDetails).length > 0 && (
        <div className="mt-6 p-4 bg-gray-50 rounded-xl">
          <h4 className="text-xs font-semibold text-[#0F172A] mb-2">Filled Details Summary</h4>
          <div className="flex flex-wrap gap-2">
            {Object.entries(productDetails).map(([key, value]) => (
              <span
                key={key}
                className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
              >
                {key}: {Array.isArray(value) ? value.join(', ') : value}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


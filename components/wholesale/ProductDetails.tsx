'use client';

import { useState } from 'react';

interface ProductDetailsProps {
  colors: { id: string; name: string; value: string }[];
  variants: { id: string; label: string; available: boolean }[];
  selectedColor: string;
  selectedVariant: string;
  onColorChange: (color: string) => void;
  onVariantChange: (variant: string) => void;
}

export default function ProductDetails({ 
  colors, 
  variants, 
  selectedColor, 
  selectedVariant,
  onColorChange,
  onVariantChange
}: ProductDetailsProps) {
  const [quantity, setQuantity] = useState(1);

  return (
    <div className="space-y-6">
      {/* Color Selector */}
      <div>
        <label className="block text-sm font-medium text-[#0F172A] mb-3">
          Color: <span className="font-normal text-[#64748B] capitalize">{colors.find(c => c.id === selectedColor)?.name || selectedColor}</span>
        </label>
        <div className="flex items-center gap-3">
          {colors.map((color) => (
            <button
              key={color.id}
              onClick={() => onColorChange(color.id)}
              className={`w-10 h-10 rounded-full border-2 transition-all ${
                selectedColor === color.id
                  ? 'border-[#18181B] scale-110'
                  : 'border-gray-300 hover:border-gray-400'
              }`}
              style={{ backgroundColor: color.value }}
              aria-label={color.name}
            />
          ))}
        </div>
      </div>

      {/* Size Selector */}
      <div>
        <label className="block text-sm font-medium text-[#0F172A] mb-3">
          Size: <span className="font-normal text-[#64748B]">{variants.find(v => v.id === selectedVariant)?.label}</span>
        </label>
        <div className="flex items-center gap-3">
          {variants.map((variant) => (
            <button
              key={variant.id}
              onClick={() => onVariantChange(variant.id)}
              className={`w-12 h-12 rounded-lg border-2 transition-all font-medium text-sm ${
                selectedVariant === variant.id
                  ? 'border-[#18181B] bg-[#18181B] text-white'
                  : 'border-gray-200 bg-white text-[#0F172A] hover:border-gray-300'
              }`}
            >
              {variant.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quantity + Add to Cart */}
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              className="w-10 h-10 rounded-lg border border-gray-200 bg-white text-[#0F172A] font-medium hover:bg-[#FAFAFA] transition-colors"
            >
              −
            </button>
            <input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
              min={1}
              className="w-16 h-10 px-2 rounded-lg border border-gray-200 bg-white text-[#0F172A] font-medium text-center focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
            />
            <button
              onClick={() => setQuantity(quantity + 1)}
              className="w-10 h-10 rounded-lg border border-gray-200 bg-white text-[#0F172A] font-medium hover:bg-[#FAFAFA] transition-colors"
            >
              +
            </button>
          </div>
          <button className="flex-1 h-11 bg-[#18181B] text-white rounded-xl font-medium hover:bg-[#0F172A] transition-colors">
            ADD TO CART
          </button>
        </div>

        {/* Additional Actions */}
        <div className="flex items-center gap-4">
          <button className="flex items-center gap-2 text-sm font-medium text-[#0F172A] hover:text-[#64748B] transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            ADD TO COMPARE
          </button>
          <button className="flex items-center gap-2 text-sm font-medium text-[#0F172A] hover:text-[#64748B] transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
            ADD TO WISHLIST
          </button>
        </div>
      </div>
    </div>
  );
}


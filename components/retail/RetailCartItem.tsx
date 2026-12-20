'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '@/store/store';
import {
  updateRetailCartItem,
  removeFromRetailCart,
  updateGuestRetailCartItem,
  removeFromGuestRetailCart,
} from '@/store/slices/retailCartSlice';
import { TranslatedText } from '@/components/i18n/TranslatedText';

interface RetailCartItemProps {
  item: any;
  isGuest: boolean;
}

export default function RetailCartItem({ item, isGuest }: RetailCartItemProps) {
  const dispatch = useDispatch<AppDispatch>();
  const [updating, setUpdating] = useState(false);
  const [removing, setRemoving] = useState(false);

  // Extract addedAt for guest cart unique identification
  const addedAt = isGuest ? item.addedAt : undefined;

  const handleUpdateQuantity = async (newQuantity: number) => {
    if (newQuantity < 1) return;

    setUpdating(true);
    try {
      if (isGuest) {
        dispatch(updateGuestRetailCartItem({
          productId: item.productId,
          combinationKey: item.combinationKey,
          addedAt,
          quantity: newQuantity,
        }));
      } else {
        await dispatch(updateRetailCartItem({
          cartItemId: item.id,
          quantity: newQuantity,
        })).unwrap();
        // No refetch needed — optimistic update already applied in slice
      }
    } catch (error) {
      console.error('Failed to update quantity:', error);
    } finally {
      setUpdating(false);
    }
  };

  const handleRemove = async () => {
    setRemoving(true);
    try {
      if (isGuest) {
        dispatch(removeFromGuestRetailCart({
          productId: item.productId,
          combinationKey: item.combinationKey,
          addedAt,
        }));
      } else {
        await dispatch(removeFromRetailCart(item.id)).unwrap();
        // No refetch needed — optimistic removal already applied in slice
      }
    } catch (error) {
      console.error('Failed to remove item:', error);
      setRemoving(false);
    }
  };

  const formatPrice = (price: number) => {
    return `₺${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const productName = isGuest ? item.productName : item.product?.name || 'Unknown Product';
  const productSlug = isGuest ? item.productSlug : item.product?.slug;
  const brandName = isGuest ? item.brandName : item.product?.brand?.name || 'Unknown Brand';
  const productImage = isGuest
    ? item.productImage
    : item.product?.image || null;
  const unitPrice = item.unit_price || item.unitPrice || 0;
  const quantity = item.quantity;
  const availableStock = isGuest ? null : item.availableStock;

  const total = unitPrice * quantity;

  // Extract primary variation for display (e.g., color)
  const variationSelections = isGuest ? item.variationSelections : item.variationSelections;
  const hasVariations = variationSelections && Object.keys(variationSelections).length > 0;

  return (
    <div className={`bg-white rounded-xl border border-gray-200 p-4 md:p-6 transition-opacity ${removing ? 'opacity-50' : ''}`}>
      <div className="flex gap-3 sm:gap-4">
        {/* Product Image — Fixed compact size on all screens */}
        <Link
          href={productSlug ? `/retail-product/${productSlug}` : '#'}
          className="relative w-20 h-20 sm:w-24 sm:h-24 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0 group"
        >
          {productImage ? (
            <Image
              src={productImage}
              alt={productName}
              fill
              className="object-cover group-hover:scale-105 transition-transform"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}
        </Link>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Top row: Product info + Remove button */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              {/* Brand */}
              <p className="text-xs text-[#64748B] mb-0.5">{brandName}</p>

              {/* Product Name */}
              <Link
                href={productSlug ? `/retail-product/${productSlug}` : '#'}
                className="text-sm sm:text-base font-semibold text-[#0F172A] hover:text-[#64748B] transition-colors line-clamp-2 mb-1"
              >
                <TranslatedText text={productName} />
              </Link>

              {/* Variations display */}
              {hasVariations && (
                <div className="flex flex-wrap gap-1.5 mb-1.5">
                  {Object.entries(variationSelections).map(([type, value]) => (
                    <span key={type} className="text-xs px-2 py-0.5 bg-gray-100 text-gray-700 rounded">
                      {type === 'color' && value ? (
                        <span className="flex items-center gap-1">
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-gray-300 inline-block"
                            style={{ backgroundColor: value as string }}
                          />
                          {String(value)}
                        </span>
                      ) : (
                        `${type}: ${value}`
                      )}
                    </span>
                  ))}
                </div>
              )}

              {/* Price per unit */}
              <p className="text-xs sm:text-sm text-[#64748B]">
                {formatPrice(unitPrice)} each
              </p>

              {/* Stock availability */}
              {!isGuest && availableStock !== null && (
                <p className={`text-xs mt-0.5 ${availableStock < 5 ? 'text-red-600' : 'text-green-600'}`}>
                  {availableStock === 0 ? 'Out of stock' : `${availableStock} in stock`}
                </p>
              )}
            </div>

            {/* Remove Button — top-right on mobile */}
            <button
              onClick={handleRemove}
              disabled={removing}
              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 flex-shrink-0"
              title="Remove from cart"
            >
              {removing ? (
                <svg className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : (
                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              )}
            </button>
          </div>

          {/* Bottom row: Quantity controls + Total — stacked on mobile */}
          <div className="flex items-center justify-between mt-3 gap-3">
            {/* Quantity Controls */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                onClick={() => handleUpdateQuantity(quantity - 1)}
                disabled={updating || removing || quantity <= 1}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg border border-gray-200 bg-white text-[#0F172A] font-medium text-sm hover:bg-[#FAFAFA] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                -
              </button>
              <span className="w-8 sm:w-12 text-center font-medium text-sm text-[#0F172A]">
                {updating ? '...' : quantity}
              </span>
              <button
                onClick={() => handleUpdateQuantity(quantity + 1)}
                disabled={updating || removing || (!isGuest && availableStock !== null && quantity >= availableStock)}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg border border-gray-200 bg-white text-[#0F172A] font-medium text-sm hover:bg-[#FAFAFA] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                +
              </button>
            </div>

            {/* Total Price */}
            <div className="text-right">
              <span className="text-base sm:text-lg font-bold text-[#0F172A]">
                {formatPrice(total)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

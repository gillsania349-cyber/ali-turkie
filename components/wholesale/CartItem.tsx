'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '@/store/store';
import { TranslatedText } from '@/components/i18n/TranslatedText';
import { useUi } from '@/components/i18n/UiText';
import {
  updateCartItem,
  removeCartItem,
  updateGuestCartItem,
  removeGuestCartItem,
  CartItem as CartItemType,
  GuestCartItem,
} from '@/store/slices/cartSlice';
import { tokenStorage } from '@/lib/auth';

interface CartItemProps {
  item: CartItemType | GuestCartItem;
  isGuest?: boolean;
}

// Type guard to check if item is a CartItem (logged-in user)
function isCartItem(item: CartItemType | GuestCartItem): item is CartItemType {
  return 'id' in item && 'product' in item;
}

export default function CartItem({ item, isGuest = false }: CartItemProps) {
  const ui = useUi();
  const dispatch = useDispatch<AppDispatch>();
  const [isUpdating, setIsUpdating] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [showVariationsModal, setShowVariationsModal] = useState(false);

  // Extract data based on item type
  const productId = isCartItem(item) ? item.productId : item.productId;
  const packSizeId = isCartItem(item) ? item.packSizeId : item.packSizeId;
  const quantity = item.quantity;

  // Get display data
  const productName = isCartItem(item) ? item.product?.name : item.productName;
  const productSlug = isCartItem(item) ? item.product?.slug : item.productSlug;
  const productImage = isCartItem(item) ? item.product?.image : item.productImage;
  const packLabel = isCartItem(item) ? item.packSize?.label : item.packLabel;
  const packQuantity = isCartItem(item) ? item.packSize?.quantity : item.packQuantity;
  const packPrice = isCartItem(item) ? item.currentPackPrice : (item.packPrice || 0);
  const itemTotal = isCartItem(item) ? item.itemTotal : (packPrice * quantity);
  const minOrderQuantity = isCartItem(item)
    ? item.product?.minOrderQuantity
    : item.minOrderQuantity;
  const piecesPerPack = Math.max(1, Number(packQuantity) || 1);
  const moqPieces = Math.max(1, Number(minOrderQuantity) || 1);
  const minPacks = Math.max(1, Math.ceil(moqPieces / piecesPerPack));
  const moqApplies = moqPieces > 1;

  // Get VAT rate
  const vatRate = isCartItem(item) ? item.product?.vatRate : item.vatRate;
  const vatAmount = vatRate ? (itemTotal * vatRate / 100) : 0;

  // Get selected variations
  const selectedVariations = isCartItem(item) ? item.selectedVariations : item.selectedVariations;
  const hasVariations = selectedVariations && Object.keys(selectedVariations).length > 0;

  // Get addedAt for guest cart unique identification
  const addedAt = !isCartItem(item) ? item.addedAt : undefined;

  // Extract primary selectable variation (e.g. color) from variation keys
  const getPrimaryVariation = (): { type: string; value: string } | null => {
    if (!selectedVariations) return null;
    const firstKey = Object.keys(selectedVariations)[0];
    if (!firstKey) return null;
    const parts = firstKey.split('|');
    // Find color if it exists, otherwise use first type
    for (const part of parts) {
      const [type, value] = part.split(':');
      if (type === 'color' && value) return { type, value };
    }
    const [type, value] = parts[0].split(':');
    if (type && value) return { type, value };
    return null;
  };
  const primaryVariation = getPrimaryVariation();

  // Format currency
  const formatPrice = (price: number) => {
    return `₺${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Parse variation key to get labels
  const parseVariationKey = (key: string): Record<string, string> => {
    const labels: Record<string, string> = {};
    const parts = key.split('|');
    parts.forEach(part => {
      const [type, value] = part.split(':');
      if (type && value) {
        labels[type] = value;
      }
    });
    return labels;
  };

  // Get total pieces from variations
  const getTotalPiecesFromVariations = (): number => {
    if (!selectedVariations) return 0;
    return Object.values(selectedVariations).reduce((sum, qty) => sum + qty, 0);
  };

  // Scale variations proportionally when pack quantity changes
  const scaleVariations = (
    variations: Record<string, number>,
    oldQuantity: number,
    newQuantity: number,
    piecesPerPack: number
  ): Record<string, number> => {
    const oldTotalPieces = oldQuantity * piecesPerPack;
    const newTotalPieces = newQuantity * piecesPerPack;

    // Get current total from variations
    const currentVariationTotal = Object.values(variations).reduce((sum, qty) => sum + qty, 0);

    // If no variations or they don't match pack pieces, just scale proportionally
    const scaledVariations: Record<string, number> = {};
    const entries = Object.entries(variations);

    if (entries.length === 0) return {};

    // Calculate scale factor
    const scaleFactor = newTotalPieces / oldTotalPieces;

    // Scale each variation proportionally
    let runningTotal = 0;
    entries.forEach(([key, qty], index) => {
      if (index === entries.length - 1) {
        // Last item gets the remainder to ensure exact total
        scaledVariations[key] = Math.max(0, newTotalPieces - runningTotal);
      } else {
        const scaledQty = Math.round(qty * scaleFactor);
        scaledVariations[key] = scaledQty;
        runningTotal += scaledQty;
      }
    });

    return scaledVariations;
  };

  const handleQuantityChange = async (newQuantity: number) => {
    // Pack qty changes belong on the product page; here only allow increase above MOQ floor
    if (newQuantity < minPacks || isUpdating) return;

    setIsUpdating(true);
    try {
      // Scale variations if they exist
      let scaledVariations: Record<string, number> | undefined;
      if (hasVariations && selectedVariations && packQuantity) {
        scaledVariations = scaleVariations(
          selectedVariations,
          quantity,
          newQuantity,
          packQuantity
        );
      }

      if (isGuest || !tokenStorage.getAccessToken()) {
        await dispatch(updateGuestCartItem({
          productId,
          packSizeId: packSizeId || undefined,
          quantity: newQuantity,
          selectedVariations: scaledVariations,
          addedAt,
        })).unwrap();
      } else if (isCartItem(item)) {
        await dispatch(updateCartItem({
          cartItemId: item.id,
          quantity: newQuantity,
          selectedVariations: scaledVariations,
        })).unwrap();
      }
    } catch (error) {
      console.error('Failed to update quantity:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRemove = async () => {
    if (isRemoving) return;

    setIsRemoving(true);
    try {
      if (isGuest || !tokenStorage.getAccessToken()) {
        await dispatch(removeGuestCartItem({
          productId,
          packSizeId: packSizeId || undefined,
          addedAt,
        })).unwrap();
      } else if (isCartItem(item)) {
        await dispatch(removeCartItem(item.id)).unwrap();
      }
    } catch (error) {
      console.error('Failed to remove item:', error);
      setIsRemoving(false);
    }
  };

  const productHref = productSlug ? `/wholesale/products/${productSlug}` : '#';

  return (
    <>
      <div className={`bg-white rounded-xl border border-gray-200 p-4 md:p-6 transition-opacity ${isRemoving ? 'opacity-50' : ''}`}>
        {/* Mobile: image + name side by side, then details below */}
        {/* Desktop: image | details | controls in a row */}
        <div className="flex flex-col gap-4">
          {/* Top row: Image + Product Info (always horizontal) */}
          <div className="flex gap-3 md:gap-6">
            {/* Product Image */}
            <Link href={productHref} className="flex-shrink-0">
              <div className="w-20 h-20 md:w-32 md:h-32 bg-gray-100 rounded-lg overflow-hidden relative">
                {productImage ? (
                  <Image
                    src={productImage}
                    alt={productName || 'Product'}
                    fill
                    className="object-contain bg-white"
                    sizes="(max-width: 768px) 80px, 128px"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                    <svg className="w-8 h-8 md:w-12 md:h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
              </div>
            </Link>

            {/* Product Info */}
            <div className="flex-1 min-w-0">
              <Link href={productHref} className="block mb-1 md:mb-2">
                <h3 className="text-sm md:text-base font-medium text-[#0F172A] hover:text-[#64748B] transition-colors line-clamp-2">
                  <TranslatedText text={productName || 'Unknown Product'} />
                </h3>
              </Link>

              {/* Pack Info */}
              <div className="flex flex-wrap items-center gap-2 md:gap-3 text-xs md:text-sm text-[#64748B] mb-1 md:mb-3">
                {packLabel && (
                  <span>Pack: <span className="text-[#0F172A] font-medium">{packLabel}</span></span>
                )}
              </div>

              {/* Pack Price */}
              <p className="text-xs md:text-sm text-[#64748B]">
                Pack Price: <span className="font-medium text-[#0F172A]">{formatPrice(packPrice)}/pack</span>
              </p>

              {/* Primary Variation Inline */}
              {primaryVariation && (
                <div className="flex items-center gap-2 text-xs md:text-sm text-[#64748B] mt-1">
                  <span className="capitalize">{primaryVariation.type}:</span>
                  <span className="font-medium text-[#0F172A]">
                    <TranslatedText text={primaryVariation.value} />
                  </span>
                </div>
              )}

              {/* See Variations Link — hidden on mobile, shown inline on desktop */}
              {hasVariations && (
                <button
                  onClick={() => setShowVariationsModal(true)}
                  className="hidden md:inline-block text-sm text-[#0F172A] hover:underline mt-1 cursor-pointer"
                >
                  See Details ({getTotalPiecesFromVariations()} pieces)
                </button>
              )}
            </div>

            {/* Remove button — top-right on mobile */}
            <button
              onClick={handleRemove}
              disabled={isRemoving}
              className="flex-shrink-0 p-1.5 md:hidden text-[#64748B] hover:text-[#DC2626] transition-colors disabled:opacity-50"
              aria-label="Remove item"
            >
              {isRemoving ? (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
            </button>
          </div>

          {/* Mobile: See Variations link */}
          {hasVariations && (
            <button
              onClick={() => setShowVariationsModal(true)}
              className="md:hidden text-xs text-[#0F172A] hover:underline cursor-pointer text-left"
            >
              See Details ({getTotalPiecesFromVariations()} pieces)
            </button>
          )}

          {moqApplies ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              {ui(
                `This quantity was selected because the seller’s minimum order is ${moqPieces} pcs (${minPacks} pack${minPacks > 1 ? 's' : ''}). To buy more, open the product page and increase the package count.`,
                `Bu adet, satıcının minimum siparişi ${moqPieces} adet olduğu için seçildi (${minPacks} koli). Daha fazla almak için ürün sayfasından koli sayısını artırın.`,
              )}{' '}
              <Link href={productHref} className="font-semibold underline underline-offset-2">
                {ui('Open product', 'Ürüne git')}
              </Link>
            </div>
          ) : null}

          {/* Bottom row: Quantity + Price + Remove (desktop) */}
          <div className="flex items-center justify-between gap-3 md:gap-6 border-t border-gray-100 pt-3 md:border-0 md:pt-0">
            {/* Quantity — MOQ floor; prefer changing packs on the product page */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1.5 md:gap-2">
                <label className="text-xs text-[#64748B] font-medium mr-1 hidden md:inline">Qty:</label>
                <button
                  onClick={() => handleQuantityChange(quantity - 1)}
                  disabled={quantity <= minPacks || isUpdating}
                  className="w-7 h-7 md:w-8 md:h-8 rounded-lg border border-gray-200 bg-white text-[#0F172A] font-medium hover:bg-[#FAFAFA] transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  −
                </button>
                <input
                  type="number"
                  value={quantity}
                  onChange={(e) => {
                    const newQty = parseInt(e.target.value, 10) || minPacks;
                    if (newQty >= minPacks) {
                      handleQuantityChange(newQty);
                    }
                  }}
                  min={minPacks}
                  disabled={isUpdating}
                  className="w-12 md:w-16 h-7 md:h-8 px-1 md:px-2 rounded-lg border border-gray-200 bg-white text-[#0F172A] font-medium text-center text-sm focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent disabled:opacity-50"
                />
                <button
                  onClick={() => handleQuantityChange(quantity + 1)}
                  disabled={isUpdating}
                  className="w-7 h-7 md:w-8 md:h-8 rounded-lg border border-gray-200 bg-white text-[#0F172A] font-medium hover:bg-[#FAFAFA] transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  +
                </button>
              </div>
              {moqApplies ? (
                <p className="text-[10px] text-[#64748B] max-w-[11rem] md:max-w-none">
                  {ui(`Min. ${minPacks} packs (MOQ)`, `Min. ${minPacks} koli (MOQ)`)}
                </p>
              ) : null}
            </div>

            {/* Total Price */}
            <div className="flex flex-col items-end gap-0.5">
              <p className="text-base md:text-lg font-bold text-[#0F172A]">
                {formatPrice(itemTotal)}
              </p>
              {vatRate ? (
                <p className="text-xs text-[#64748B]">
                  +VAT {formatPrice(vatAmount)}
                </p>
              ) : null}
            </div>

            {/* Remove Button — desktop only */}
            <button
              onClick={handleRemove}
              disabled={isRemoving}
              className="hidden md:block p-2 text-[#64748B] hover:text-[#DC2626] transition-colors disabled:opacity-50"
              aria-label="Remove item"
            >
              {isRemoving ? (
                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Variations Modal */}
      {showVariationsModal && hasVariations && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setShowVariationsModal(false)}
          />

          {/* Modal Content */}
          <div className="relative bg-white rounded-t-2xl md:rounded-2xl shadow-xl max-w-lg w-full max-h-[85vh] md:max-h-[80vh] overflow-hidden self-end md:self-center">
            {/* Header */}
            <div className="px-4 py-3 md:px-6 md:py-4 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-[#0F172A]">Selected Variations</h3>
                <p className="text-sm text-[#64748B]">
                  <TranslatedText text={productName} />
                </p>
              </div>
              <button
                onClick={() => setShowVariationsModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <svg className="w-5 h-5 text-[#64748B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Variations List */}
            <div className="px-6 py-4 max-h-[50vh] overflow-y-auto">
              <div className="space-y-3">
                {selectedVariations && Object.entries(selectedVariations).map(([key, qty]) => {
                  if (qty <= 0) return null;
                  const labels = parseVariationKey(key);
                  const types = Object.keys(labels).sort((a, b) => a.localeCompare(b, 'en'));

                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-xl"
                    >
                      <div className="flex items-center gap-3">
                        {/* Color swatch if color variation exists */}
                        {labels['color'] && (
                          <div
                            className="w-6 h-6 rounded-full border border-gray-300 flex-shrink-0"
                            style={{ backgroundColor: labels['color'].toLowerCase() }}
                            title={labels['color']}
                          />
                        )}
                        <div className="flex items-center gap-2 flex-wrap">
                          {types.map((type, idx) => (
                            <span key={type} className="text-sm text-[#0F172A]">
                              {idx > 0 && <span className="text-[#64748B] mx-1">/</span>}
                              <span className="capitalize text-[#64748B]">{type}:</span>{' '}
                              <span className="font-medium">{labels[type]}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#0F172A] bg-white px-3 py-1 rounded-lg border border-gray-200">
                          {qty} pcs
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer Summary */}
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#64748B]">Total Pieces</span>
                <span className="text-lg font-bold text-[#0F172A]">
                  {getTotalPiecesFromVariations()} pieces
                </span>
              </div>
              {packQuantity && (
                <p className="text-xs text-[#64748B] mt-1">
                  Pack contains {packQuantity} pieces × {quantity} pack{quantity > 1 ? 's' : ''} = {packQuantity * quantity} pieces required
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

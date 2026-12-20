'use client';

import Ways from '@/components/site/Ways';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { AppDispatch } from '@/store/store';
import { addToCart, selectAddingToCart } from '@/store/slices/cartSlice';
import { toggleFavourite, selectFavouritedIds } from '@/store/slices/favouritesSlice';
import { useCheckFavourites } from '@/hooks/useFavourites';
import { useAuth } from '@/contexts/AuthContext';
import { useUi } from '@/components/i18n/UiText';
import { startBuyNow } from '@/lib/wholesale/buy-now';
import ProductPackSelector from './ProductPackSelector';

interface PackVariation {
  id: string;
  variation_type: string;
  name: string;
  value?: string;
  image_index?: number;
  image_indices?: number[];
  is_available: boolean;
}

interface Pack {
  id: string;
  label: string;
  price: string;
  originalPrice?: string; // Original price before sale
  unitPrice: string;
  originalUnitPrice?: string; // Original unit price before sale
  salePercentage?: number;
  quantity?: number; // Pack quantity (e.g., 12 pieces)
  popular?: boolean;
  best?: boolean;
  variations?: PackVariation[];
  stockMatrix?: Record<string, number>;
  hasFixedQuantities?: boolean;
  /** Seller also allows a custom mixed pack (purchase mode = both). */
  allowBuyerMix?: boolean;
  fixedQuantities?: Record<string, number>;
  /** When hasFixedQuantities: types the buyer can select (e.g. ['color']). Others are fixed. */
  selectableVariationTypes?: string[] | null;
  /** Extra ₺ per piece for luxury colors, keyed by color name. */
  colorExtraPrices?: Record<string, number>;
}

interface SelectedCombination {
  key: string;
  labels: Record<string, string>;
  qty: number;
  stock: number;
}

interface Brand {
  id: string;
  brandName: string;
  displayName: string;
  logoUrl?: string;
  description?: string;
  followersCount?: number;
  rating?: number;
}

interface ProductInteractiveSectionProps {
  productId: string;
  productName: string;
  productSlug: string;
  productImage?: string;
  productImages?: string[];  // Full array of product image URLs for variation-specific thumbnails
  productImageColors?: Array<{ colorName?: string | null; colorValue?: string | null }>;
  brandName?: string;
  brand?: Brand;
  colors: { id: string; name: string; value: string }[];
  variants: { id: string; label: string; available: boolean }[];
  packs?: Pack[];
  moq?: number;
  vatRate?: number | null;
  /** Shown after colors, before packs */
  unitPrice?: number | null;
  originalUnitPrice?: number | null;
  salePercentage?: number | null;
  retailPrice?: number | null;
  onImageIndexChange?: (index: number | null) => void;
  onImageIndicesChange?: (indices: number[] | null) => void;
  /** Drive gallery OOS overlay + per-thumb badges */
  onGalleryStockChange?: (payload: { outOfStock: boolean; imageOutOfStock?: boolean[] }) => void;
}

export default function ProductInteractiveSection({
  productId,
  productName,
  productSlug,
  productImage,
  productImages,
  productImageColors,
  brandName,
  brand,
  colors,
  variants,
  packs,
  moq,
  vatRate,
  unitPrice,
  originalUnitPrice,
  salePercentage,
  retailPrice,
  onImageIndexChange,
  onImageIndicesChange,
  onGalleryStockChange,
}: ProductInteractiveSectionProps) {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const ui = useUi();
  const cartLoading = useSelector(selectAddingToCart);
  const { isAuthenticated } = useAuth();
  const favouritedIds = useSelector(selectFavouritedIds);
  const [checkingOut, setCheckingOut] = useState(false);

  // Check favourite status for this product
  useCheckFavourites([productId]);

  // Check if this product is favourited
  const isFavourited = favouritedIds.has(productId);

  const [selectedPack, setSelectedPack] = useState(packs?.[0]?.id || '');
  // Multi-select: store selected variation IDs per type (allows multiple)
  const [selectedVariations, setSelectedVariations] = useState<Record<string, Set<string>>>({});
  // Store quantities for each combination
  const [combinationQuantities, setCombinationQuantities] = useState<Record<string, number>>({});
  const [packQuantity, setPackQuantity] = useState(1);
  // When pack offers both fixed + mixed, buyer picks which way to buy
  const [buyerPackMode, setBuyerPackMode] = useState<'fixed' | 'mixed'>('fixed');
  // For image preview on hover
  const [hoveredVariation, setHoveredVariation] = useState<PackVariation | null>(null);
  // Track selected variation that should control image display
  const [selectedVariationForImage, setSelectedVariationForImage] = useState<PackVariation | null>(null);
  // Success message
  const [addedToCart, setAddedToCart] = useState(false);
  // Flexible pack: which colour's sizes are being edited.
  const [mixTab, setMixTab] = useState('');

  // Get the currently selected pack
  const currentPack = useMemo(() => {
    return packs?.find(p => p.id === selectedPack);
  }, [packs, selectedPack]);

  const packOffersBoth = Boolean(currentPack?.hasFixedQuantities && currentPack?.allowBuyerMix);
  // Effective mode used by quantity / variation UI
  const usingFixedPack = Boolean(currentPack?.hasFixedQuantities) && (!packOffersBoth || buyerPackMode === 'fixed');

  useEffect(() => {
    setBuyerPackMode(currentPack?.hasFixedQuantities ? 'fixed' : 'mixed');
  }, [currentPack?.id, currentPack?.hasFixedQuantities]);

  // Get pack quantity (pieces per pack)
  const packPieceCount = currentPack?.quantity || 12;

  // Minimum packs so total pieces meet seller MOQ (e.g. MOQ 50, pack of 9 → 6 packs)
  const moqPieces = Math.max(1, Number(moq) || 1);
  const minPacks = Math.max(1, Math.ceil(moqPieces / packPieceCount));
  const moqApplies = moqPieces > 1;

  // Auto-select the minimum pack count when pack or MOQ changes
  useEffect(() => {
    setPackQuantity((prev) => Math.max(minPacks, prev));
  }, [minPacks, currentPack?.id]);

  // Group variations by type for the selected pack
  const groupedVariations = useMemo(() => {
    if (!currentPack?.variations) return {};

    const grouped: Record<string, PackVariation[]> = {};
    currentPack.variations.forEach(v => {
      if (!grouped[v.variation_type]) {
        grouped[v.variation_type] = [];
      }
      grouped[v.variation_type].push(v);
    });
    return grouped;
  }, [currentPack]);

  // Get variation types that are FIXED (buyer cannot select - predetermined mix)
  // When selectableVariationTypes is set: fixed = all types NOT in that array
  // When null/empty (legacy): fixed = all types that appear in fixedQuantities keys
  const getFixedVariationTypes = useCallback((): Set<string> => {
    const allTypes = new Set<string>();
    Object.keys(currentPack?.fixedQuantities || {}).forEach(combinationKey => {
      const parts = combinationKey.split('|');
      parts.forEach(part => {
        const [type] = part.split(':');
        if (type) allTypes.add(type);
      });
    });
    Object.keys(groupedVariations).forEach(type => allTypes.add(type));

    const selectable = currentPack?.selectableVariationTypes;
    if (selectable && selectable.length > 0) {
      return new Set([...allTypes].filter(t => !selectable.includes(t)));
    }
    return allTypes;
  }, [currentPack?.fixedQuantities, currentPack?.selectableVariationTypes, groupedVariations]);

  // Reset selections when pack changes
  useEffect(() => {
    if (usingFixedPack && currentPack?.fixedQuantities) {
      const fixedVariationTypes = getFixedVariationTypes();
      const autoSelectedVariations = getAutoSelectedVariations(currentPack.fixedQuantities, groupedVariations, fixedVariationTypes);

      // For non-fixed variation types, auto-select based on whether there are fixed variations
      const hasAnyFixedVariations = fixedVariationTypes.size > 0;

      Object.keys(groupedVariations).forEach(type => {
        if (!fixedVariationTypes.has(type)) {
          const variations = groupedVariations[type];
          if (variations && variations.length > 0) {
            if (!autoSelectedVariations[type]) {
              autoSelectedVariations[type] = new Set();
            }

            if (hasAnyFixedVariations) {
              // When some variations are fixed: single select (only first option)
              autoSelectedVariations[type].add(variations[0].id);
            } else {
              // When no variations are fixed: multi-select (all options by default)
              variations.forEach(variation => {
                autoSelectedVariations[type].add(variation.id);
              });
            }
          }
        }
      });

      setSelectedVariations(autoSelectedVariations);
      setCombinationQuantities({}); // Will be calculated dynamically in selectedCombinations
    } else {
      // Flexible packs: every colour and size is on offer; the buyer sets quantities.
      const defaultSelections: Record<string, Set<string>> = {};
      Object.keys(groupedVariations).forEach(type => {
        const variations = groupedVariations[type];
        if (variations && variations.length > 0) {
          defaultSelections[type] = new Set(variations.map((v) => v.id));
        }
      });
      setSelectedVariations(defaultSelections);
      setCombinationQuantities({});
    }
  }, [selectedPack, currentPack, groupedVariations, getFixedVariationTypes]);

  // Get variations that should be auto-selected based on fixed quantities
  // Fixed types: select ALL from fixedQuantities (pack contains full mix, e.g. 4M+4L+4XL)
  // Selectable types: select FIRST only (default, user will change to pick color etc.)
  const getAutoSelectedVariations = (
    fixedQuantities: Record<string, number>,
    groupedVariations: Record<string, PackVariation[]>,
    fixedVariationTypes: Set<string>
  ): Record<string, Set<string>> => {
    const autoSelected: Record<string, Set<string>> = {};

    Object.entries(fixedQuantities).forEach(([combinationKey, qty]) => {
      if (!qty || qty <= 0) return; // skip empty leftover lines
      const parts = combinationKey.split('|');
      parts.forEach(part => {
        const [type, name] = part.split(':');
        if (type && name) {
          if (!fixedVariationTypes.has(type)) return; // Only add fixed types from fixedQuantities
          const variations = groupedVariations[type];
          if (variations) {
            const variation = variations.find(v => v.name === name);
            if (variation) {
              if (!autoSelected[type]) autoSelected[type] = new Set();
              autoSelected[type].add(variation.id);
            }
          }
        }
      });
    });

    // For selectable types: add first option as default
    Object.keys(groupedVariations).forEach(type => {
      if (!fixedVariationTypes.has(type) && groupedVariations[type]?.length > 0) {
        autoSelected[type] = new Set([groupedVariations[type][0].id]);
      }
    });

    return autoSelected;
  };

  // Calculate quantity for a combination based on fixed quantities distribution
  const calculateDistributedQuantity = (
    combinationKey: string,
    fixedQuantities: Record<string, number>,
    allCombinations: Array<{ key: string; labels: Record<string, string> }>
  ): number => {
    // Parse the current combination
    const combinationParts = combinationKey.split('|');
    const combinationMap: Record<string, string> = {};
    combinationParts.forEach(part => {
      const [type, name] = part.split(':');
      if (type && name) {
        combinationMap[type] = name;
      }
    });

    // Find all fixed quantity constraints that apply to this combination
    const applicableConstraints: Array<{ key: string; quantity: number; combinations: string[] }> = [];

    Object.entries(fixedQuantities).forEach(([constraintKey, totalQuantity]) => {
      const constraintParts = constraintKey.split('|');
      const constraintMap: Record<string, string> = {};
      constraintParts.forEach(part => {
        const [type, name] = part.split(':');
        if (type && name) {
          constraintMap[type] = name;
        }
      });

      // Check if this constraint applies (all constraint parts match the combination)
      const applies = Object.entries(constraintMap).every(([type, name]) => {
        return combinationMap[type] === name;
      });

      if (applies) {
        // Find all combinations that share this constraint
        const matchingCombinations = allCombinations.filter(combo => {
          return Object.entries(constraintMap).every(([type, name]) => {
            return combo.labels[type] === name;
          });
        }).map(combo => combo.key);

        applicableConstraints.push({
          key: constraintKey,
          quantity: totalQuantity,
          combinations: matchingCombinations
        });
      }
    });

    // If no constraints apply, return 0
    if (applicableConstraints.length === 0) {
      return 0;
    }

    // For now, take the first applicable constraint
    // In practice, we might want more sophisticated logic if multiple constraints apply
    const constraint = applicableConstraints[0];
    const quantityPerCombination = Math.floor(constraint.quantity / constraint.combinations.length);

    return constraint.combinations.includes(combinationKey) ? quantityPerCombination : 0;
  };

  // Generate all possible combinations from selected variations
  const selectedCombinations = useMemo((): SelectedCombination[] => {
    const types = Object.keys(groupedVariations).sort((a, b) => a.localeCompare(b, 'en'));
    if (types.length === 0) return [];

    // Check if any type has selections
    const hasAnySelection = types.some(type =>
      selectedVariations[type] && selectedVariations[type].size > 0
    );
    if (!hasAnySelection) return [];

    const combinations: SelectedCombination[] = [];

    // Generate all combinations recursively
    const generateCombinations = (index: number, current: Record<string, string>, keyParts: string[]) => {
      if (index === types.length) {
        const key = keyParts.join('|');
        const stock = currentPack?.stockMatrix?.[key] ?? 0;

        combinations.push({
          key,
          labels: { ...current },
          qty: 0, // Will be calculated after all combinations are generated
          stock
        });
        return;
      }

      const type = types[index];
      const selected = selectedVariations[type];

      if (!selected || selected.size === 0) {
        // This shouldn't happen in normal operation, but handle gracefully
        return;
      }

      // Use only selected variations
      selected.forEach(variationId => {
        const variation = groupedVariations[type]?.find(v => v.id === variationId);
        if (variation) {
          generateCombinations(
            index + 1,
            { ...current, [type]: variation.name },
            [...keyParts, `${type}:${variation.name}`]
          );
        }
      });
    };

    generateCombinations(0, {}, []);

    // Calculate quantities for fixed scenarios
    if (usingFixedPack && currentPack?.fixedQuantities) {
      combinations.forEach(combo => {
        combo.qty = calculateDistributedQuantity(combo.key, currentPack.fixedQuantities!, combinations);
      });
    } else {
      // For non-fixed scenarios, use stored quantities
      combinations.forEach(combo => {
        combo.qty = combinationQuantities[combo.key] || 0;
      });
    }

    return combinations;
  }, [groupedVariations, selectedVariations, combinationQuantities, currentPack, usingFixedPack]);

  /** Fixed pack: only lines that actually contribute pieces */
  const packContentsLines = useMemo(
    () => (usingFixedPack ? selectedCombinations.filter((c) => c.qty > 0) : selectedCombinations),
    [selectedCombinations, usingFixedPack],
  );

  // Fixed pack: packages left = the scarcest line (seller stock counts packages per line).
  const fixedPackagesLeft = useMemo(() => {
    if (!usingFixedPack || packContentsLines.length === 0) return null;
    return Math.max(0, Math.min(...packContentsLines.map((c) => c.stock)));
  }, [usingFixedPack, packContentsLines]);

  // Calculate total selected quantity
  const totalSelectedQty = useMemo(() => {
    // For fixed quantities, use the dynamically calculated quantities from selectedCombinations
    // and multiply by pack quantity since each pack has the same distribution
    if (usingFixedPack && selectedCombinations.length > 0) {
      const singlePackTotal = selectedCombinations.reduce((sum, combo) => sum + combo.qty, 0);
      return singlePackTotal * packQuantity;
    }
    // For regular quantities, use the stored combinationQuantities
    return Object.values(combinationQuantities).reduce((sum, qty) => sum + qty, 0);
  }, [combinationQuantities, selectedCombinations, currentPack, packQuantity]);

  // Required quantity per pack
  const requiredQty = packPieceCount * packQuantity;

  const getColorExtra = useCallback((colorName: string) => {
    const extras = currentPack?.colorExtraPrices || {};
    if (!colorName || !extras || typeof extras !== 'object') return 0;
    if (typeof extras[colorName] === 'number') return extras[colorName] || 0;
    const match = Object.entries(extras).find(
      ([k]) => k.trim().toLowerCase() === colorName.trim().toLowerCase(),
    );
    return match ? Number(match[1]) || 0 : 0;
  }, [currentPack?.colorExtraPrices]);

  /** Extra ₺ from luxury colors for the current piece mix. */
  const luxuryExtraTotal = useMemo(() => {
    if (!currentPack?.colorExtraPrices || Object.keys(currentPack.colorExtraPrices).length === 0) {
      return 0;
    }
    if (usingFixedPack && selectedCombinations.length > 0) {
      const perPack = selectedCombinations.reduce((sum, combo) => {
        const colorName = combo.labels.color || '';
        return sum + combo.qty * getColorExtra(colorName);
      }, 0);
      return perPack * packQuantity;
    }
    return Object.entries(combinationQuantities).reduce((sum, [key, qty]) => {
      const colorPart = key.split('|').find((p) => p.startsWith('color:'));
      const colorName = colorPart ? colorPart.slice('color:'.length) : '';
      return sum + (qty || 0) * getColorExtra(colorName);
    }, 0);
  }, [
    currentPack?.colorExtraPrices,
    usingFixedPack,
    selectedCombinations,
    packQuantity,
    combinationQuantities,
    getColorExtra,
  ]);

  // Toggle variation selection (multi-select)
  const handleVariationToggle = (type: string, variationId: string) => {
    setSelectedVariations(prev => {
      const current = prev[type] || new Set();
      const newSet = new Set(current);

      if (newSet.has(variationId)) {
        newSet.delete(variationId);
      } else {
        newSet.add(variationId);
      }

      return { ...prev, [type]: newSet };
    });
  };

  // Update quantity for a combination
  const updateCombinationQty = (key: string, qty: number) => {
    setCombinationQuantities(prev => ({
      ...prev,
      [key]: Math.max(0, qty)
    }));
  };

  // Get variation by ID
  const getVariationById = (type: string, id: string): PackVariation | undefined => {
    return groupedVariations[type]?.find(v => v.id === id);
  };

  // Find the first selected variation that has image_index or image_indices
  const findSelectedVariationWithImage = useCallback((): PackVariation | null => {
    const hasImages = (v: PackVariation) => {
      const indices = v.image_indices ?? (v.image_index != null ? [v.image_index] : []);
      if (indices.length > 0) return true;
      if (String(v.variation_type || '').toLowerCase() === 'color' && productImageColors?.length) {
        const key = String(v.name || v.value || '').trim().toLowerCase();
        return Boolean(
          key &&
            productImageColors.some(
              (meta) => String(meta.colorName || '').trim().toLowerCase() === key,
            ),
        );
      }
      return false;
    };
    // Priority order: color > size > other types
    const priorityTypes = ['color', 'size'];
    for (const type of priorityTypes) {
      const selectedIds = selectedVariations[type];
      if (selectedIds && selectedIds.size > 0) {
        const firstSelectedId = Array.from(selectedIds)[0];
        const variation = groupedVariations[type]?.find(v => v.id === firstSelectedId);
        if (variation && hasImages(variation)) return variation;
      }
    }
    for (const type in groupedVariations) {
      if (!priorityTypes.includes(type)) {
        const selectedIds = selectedVariations[type];
        if (selectedIds && selectedIds.size > 0) {
          const firstSelectedId = Array.from(selectedIds)[0];
          const variation = groupedVariations[type]?.find(v => v.id === firstSelectedId);
          if (variation && hasImages(variation)) return variation;
        }
      }
    }
    return null;
  }, [selectedVariations, groupedVariations, productImageColors]);

  // Update the selected variation for image display whenever selections change
  useEffect(() => {
    const variationWithImage = findSelectedVariationWithImage();
    setSelectedVariationForImage(variationWithImage);
  }, [findSelectedVariationWithImage]);

  // Resolve image indices for a variation (array or single), falling back to color-tagged images
  const getVariationImageIndices = (v: PackVariation | null): number[] | null => {
    if (!v) return null;
    const indices = v.image_indices ?? (v.image_index != null ? [v.image_index] : []);
    if (indices.length > 0) return indices;
    if (String(v.variation_type || '').toLowerCase() === 'color' && productImageColors?.length) {
      const key = String(v.name || v.value || '').trim().toLowerCase();
      if (!key) return null;
      const matched = productImageColors
        .map((meta, i) => ({ meta, i }))
        .filter(({ meta }) => String(meta.colorName || '').trim().toLowerCase() === key)
        .map(({ i }) => i);
      return matched.length > 0 ? matched : null;
    }
    return null;
  };

  // Jump gallery to color photos (hover preview, else selected color)
  useEffect(() => {
    const indices = getVariationImageIndices(hoveredVariation) ?? getVariationImageIndices(selectedVariationForImage);
    if (onImageIndicesChange) {
      onImageIndicesChange(indices);
    } else if (onImageIndexChange) {
      onImageIndexChange(indices != null && indices.length > 0 ? indices[0] : null);
    }
  }, [hoveredVariation, selectedVariationForImage, onImageIndexChange, onImageIndicesChange, productImageColors]);

  // Gallery OOS: selected / hovered color stock + per-image color tags
  useEffect(() => {
    if (!onGalleryStockChange) return;
    const focus = hoveredVariation || selectedVariationForImage;
    let outOfStock = false;
    if (focus && String(focus.variation_type || '').toLowerCase() === 'color') {
      outOfStock = getVariationStock('color', focus.id) <= 0;
    }
    const imageOutOfStock = (productImages || []).map((_, i) => {
      const meta = productImageColors?.[i];
      const name = String(meta?.colorName || '').trim().toLowerCase();
      if (!name || !groupedVariations.color) return false;
      const colorVar = groupedVariations.color.find(
        (v) => String(v.name || '').trim().toLowerCase() === name,
      );
      if (!colorVar) return false;
      return getVariationStock('color', colorVar.id) <= 0;
    });
    onGalleryStockChange({ outOfStock, imageOutOfStock });
  }, [
    hoveredVariation,
    selectedVariationForImage,
    onGalleryStockChange,
    productImages,
    productImageColors,
    groupedVariations,
    currentPack?.stockMatrix,
  ]);

  // Render variation type label nicely
  const formatVariationType = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1);
  };

  // Check if a variation has any stock
  const getVariationStock = (type: string, variationId: string): number => {
    if (!currentPack?.stockMatrix) return 0;

    const variation = groupedVariations[type]?.find(v => v.id === variationId);
    if (!variation) return 0;

    // Sum all stock for combinations including this variation
    const types = Object.keys(groupedVariations).sort((a, b) => a.localeCompare(b, 'en'));
    let totalStock = 0;

    Object.entries(currentPack.stockMatrix).forEach(([key, stock]) => {
      if (key.includes(`${type}:${variation.name}`)) {
        totalStock += stock;
      }
    });

    return totalStock;
  };

  // Flexible packs: the buyer picks any sizes/colours, at least `flexMin` pieces (not multiples).
  const isFlexible = !usingFixedPack && Object.keys(groupedVariations).length > 0;
  const flexMin = Math.max(moqPieces, packPieceCount);

  // Check if can add to cart
  const canAddToCart = useMemo(() => {
    if (isFlexible) return totalSelectedQty > 0 && totalSelectedQty >= flexMin;
    if (totalSelectedQty !== requiredQty || totalSelectedQty === 0) {
      return false;
    }

    // For fixed quantities, ensure all non-fixed variation types have selections
    if (usingFixedPack && currentPack?.fixedQuantities) {
      const fixedTypes = getFixedVariationTypes();
      const allTypes = new Set(Object.keys(groupedVariations));

      // Check that all non-fixed types have at least one selection
      for (const type of allTypes) {
        if (!fixedTypes.has(type)) {
          const selected = selectedVariations[type];
          if (!selected || selected.size === 0) {
            return false;
          }
        }
      }
    }

    return true;
  }, [totalSelectedQty, requiredQty, currentPack, groupedVariations, selectedVariations, isFlexible, flexMin]);

  // Distribute quantity equally across all combinations
  const distributeEqually = () => {
    if (selectedCombinations.length === 0) return;

    const perCombo = Math.floor(requiredQty / selectedCombinations.length);
    const remainder = requiredQty % selectedCombinations.length;

    const newQuantities: Record<string, number> = {};
    selectedCombinations.forEach((combo, index) => {
      // Limit by stock
      const qty = index < remainder ? perCombo + 1 : perCombo;
      newQuantities[combo.key] = Math.min(qty, combo.stock);
    });

    setCombinationQuantities(newQuantities);
  };

  // Clear all quantities
  const clearQuantities = () => {
    setCombinationQuantities({});
  };

  // Flexible: one order line holding all the picked pieces.
  useEffect(() => {
    if (isFlexible) setPackQuantity(1);
  }, [isFlexible, totalSelectedQty]);

  /** Flexible: fill the minimum order evenly across sizes that are in stock. */
  const fillStandardMix = () => {
    const target = isFlexible ? flexMin : packPieceCount * minPacks;
    const open = selectedCombinations.filter((c) => c.stock > 0);
    if (!open.length) return;
    const next: Record<string, number> = {};
    let left = target;
    let progress = true;
    while (left > 0 && progress) {
      progress = false;
      for (const c of open) {
        if (left <= 0) break;
        if ((next[c.key] || 0) < c.stock) {
          next[c.key] = (next[c.key] || 0) + 1;
          left -= 1;
          progress = true;
        }
      }
    }
    setCombinationQuantities(next);
  };

  // Handle add to cart
  /** The cart line for the current selection, or null when it can't be bought yet. */
  const buildCartPayload = () => {
    if (!currentPack) return null;
    const hasVariations = Object.keys(groupedVariations).length > 0;
    if (hasVariations && !canAddToCart) return null;

    const packPriceNum = parseFloat(currentPack.price.replace(/[^\d.]/g, '')) || 0;
    const unitPriceNum = parseFloat(currentPack.unitPrice.replace(/[^\d.]/g, '')) || 0;
    const luxuryPerPack = packQuantity > 0 ? luxuryExtraTotal / packQuantity : 0;
    const perPiece = packPieceCount > 0 ? packPriceNum / packPieceCount : unitPriceNum;
    // Flexible: one line of all picked pieces, priced per piece.
    const effectivePackPrice = isFlexible ? perPiece * totalSelectedQty + luxuryExtraTotal : packPriceNum + luxuryPerPack;
    const effectiveUnitPrice = isFlexible
      ? effectivePackPrice / Math.max(1, totalSelectedQty)
      : packPieceCount > 0
        ? effectivePackPrice / packPieceCount
        : unitPriceNum;

    // Resolve the image for the selected color variation
    let cartImage = productImage;
    if (productImages && productImages.length > 0) {
      const colorSelections = selectedVariations['color'];
      if (colorSelections && colorSelections.size > 0) {
        const firstColorId = Array.from(colorSelections)[0];
        const colorVariation = groupedVariations['color']?.find(v => v.id === firstColorId);
        if (colorVariation) {
          const indices = colorVariation.image_indices ?? (colorVariation.image_index != null ? [colorVariation.image_index] : []);
          if (indices.length > 0 && productImages[indices[0]]) {
            cartImage = productImages[indices[0]];
          }
        }
      }
    }

    return {
      productId,
      packSizeId: currentPack.id,
      quantity: isFlexible ? 1 : packQuantity,
      selectedVariations: hasVariations ? (usingFixedPack ?
        // For fixed products, create variation data from selectedCombinations
        selectedCombinations.reduce((acc, combo) => {
          acc[combo.key] = combo.qty;
          return acc;
        }, {} as Record<string, number>) :
        combinationQuantities) : undefined,
      unitPrice: effectiveUnitPrice,
      packPrice: effectivePackPrice,
      // For guest cart display
      productName,
      productSlug,
      productImage: cartImage,
      brandName,
      packLabel: isFlexible ? `${totalSelectedQty} pieces (mixed)` : currentPack.label,
      packQuantity: isFlexible ? totalSelectedQty : packPieceCount,
      vatRate: vatRate || undefined,
      minOrderQuantity: moqPieces,
    };
  };

  const handleAddToCart = async () => {
    const payload = buildCartPayload();
    if (!payload) return;
    try {
      await dispatch(addToCart(payload)).unwrap();
      setAddedToCart(true);
      setTimeout(() => setAddedToCart(false), 3000);
    } catch (error) {
      console.error('Failed to add to cart:', error);
    }
  };

  const handleGoToCheckout = () => {
    const payload = buildCartPayload();
    if (!payload || checkingOut) return;
    setCheckingOut(true);
    try {
      const href = startBuyNow(payload);
      router.push(href);
    } catch (error) {
      console.error('Failed to start checkout:', error);
      setCheckingOut(false);
    }
  };

  const selectionBlocked = Object.keys(groupedVariations).length > 0 && !canAddToCart;
  const actionsDisabled = selectionBlocked || cartLoading || checkingOut;

  const ctaLabel = () => {
    if (Object.keys(groupedVariations).length > 0 && selectedCombinations.length === 0) {
      return usingFixedPack
        ? ui('Complete selection', 'Seçimi tamamlayın')
        : ui('Select variations', 'Varyasyon seçin');
    }
    if (selectionBlocked) {
      return usingFixedPack
        ? ui('Select required options', 'Gerekli seçenekleri seçin')
        : isFlexible
          ? ui(`Choose at least ${flexMin} pieces`, `En az ${flexMin} adet seçin`)
          : ui(`Select ${requiredQty} pieces`, `${requiredQty} adet seçin`);
    }
    return null;
  };

  // ---------- Layout helpers (wholesale HTML mock) ----------
  const hasPackVariations = Object.keys(groupedVariations).length > 0;
  const money = (n: number) => `₺${n.toLocaleString('tr-TR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
  const packPriceNum = currentPack ? parseFloat(currentPack.price.replace(/[^\d.]/g, '')) || 0 : 0;
  const totalPrice = packPriceNum * packQuantity + luxuryExtraTotal;
  const piecesWord = (n: number) => (n === 1 ? ui('piece', 'adet') : ui('pieces', 'adet'));
  const sizeSort = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true });

  // Flexible: which type makes the grid (sizes), and which picks the tab (colours).
  const gridType = groupedVariations.size ? 'size' : Object.keys(groupedVariations).find((t) => t !== 'color') || 'color';
  const tabType = gridType !== 'color' && groupedVariations.color ? 'color' : null;
  const tabOptions = tabType ? groupedVariations[tabType] : [];
  const activeTab = tabOptions.find((v) => v.name === mixTab)?.name || tabOptions[0]?.name || '';
  const gridOptions = [...(groupedVariations[gridType] || [])].sort((a, b) => sizeSort(a.name, b.name));
  const comboFor = (gridName: string) =>
    selectedCombinations.find((c) => c.labels[gridType] === gridName && (!tabType || c.labels[tabType] === activeTab));
  const piecesInTab = (tabName: string) =>
    selectedCombinations.filter((c) => !tabType || c.labels[tabType] === tabName).reduce((s, c) => s + (combinationQuantities[c.key] || 0), 0);

  const missingPieces = isFlexible ? Math.max(0, flexMin - totalSelectedQty) : Math.max(0, requiredQty - totalSelectedQty);
  const soldOut = usingFixedPack ? fixedPackagesLeft === 0 : hasPackVariations && selectedCombinations.every((c) => c.stock <= 0);

  return (
    <div className="space-y-5">
      {/* Mode + price */}
      {unitPrice != null && unitPrice > 0 ? (
        <div className="space-y-2.5">
          <span className={`wsp-mode wsp-mode--${usingFixedPack ? 'fixed' : 'flex'}`}>
            {usingFixedPack ? ui('Fixed pack', 'Sabit koli') : ui('Flexible choice', 'Esnek seçim')}
          </span>
          <div className="wsp-price">
            {/* What the cart charges per piece: the selected pack's price ÷ its pieces. */}
            <span className="wsp-price-now">{money(packPriceNum > 0 ? packPriceNum / Math.max(1, packPieceCount) : unitPrice)}</span>
            <span className="wsp-price-unit">
              /{ui('piece', 'adet')}
              {vatRate ? ` + ${ui('VAT', 'KDV')}` : ''}
            </span>
            {originalUnitPrice && salePercentage ? (
              <>
                <span className="wsp-price-old">{money(originalUnitPrice)}</span>
                <span className="wsp-price-off">−{salePercentage}%</span>
              </>
            ) : null}
          </div>
          <p className="wsp-moq">
            MOQ:{' '}
            <b>
              {usingFixedPack
                ? `${minPacks} ${minPacks === 1 ? ui('package', 'koli') : ui('packages', 'koli')}`
                : `${Math.max(moqPieces, packPieceCount)} ${ui('pieces (mixed sizes)', 'adet (karışık beden)')}`}
            </b>
            {packs && packs.length > 0 && !isFlexible ? (
              <span className="text-[var(--ws-muted)]"> · {ui(`1 package = ${packPieceCount} pcs`, `1 koli = ${packPieceCount} adet`)}</span>
            ) : null}
          </p>
          {retailPrice != null && retailPrice > 0 ? (
            <p className="text-sm text-[var(--ws-muted)]">
              {ui('Suggested retail price', 'Önerilen perakende fiyat')}: <b className="text-[var(--ws-ink)]">{money(retailPrice)}</b>
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Seller offers both ways */}
      {packOffersBoth ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {(['fixed', 'mixed'] as const).map((m) => {
            const on = buyerPackMode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setBuyerPackMode(m)}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  on ? 'border-[var(--ws-acc)] bg-[var(--ws-acc-soft)]' : 'border-[var(--ws-bdr2)] bg-white hover:border-[var(--ws-acc-lite)]'
                }`}
              >
                <span className={`wsp-mode wsp-mode--${m === 'fixed' ? 'fixed' : 'flex'}`}>
                  {m === 'fixed' ? ui('Fixed pack', 'Sabit koli') : ui('Flexible choice', 'Esnek seçim')}
                </span>
                <span className="mt-1.5 block text-sm font-semibold text-[var(--ws-ink)]">
                  {m === 'fixed' ? ui('Seller-defined pack', 'Satıcı kolisi') : ui('Choose my own sizes', 'Bedenleri kendim seçeyim')}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* ---------- FIXED PACK ---------- */}
      {/* Colours in the pack: hover to preview the photo, click to keep it. */}
      {usingFixedPack && hasPackVariations
        ? (() => {
            // One package per colour: the buyer picks the colour (seller set "buyer picks colour").
            const colourIsChoice = Boolean(currentPack?.selectableVariationTypes?.includes('color'));
            const packColours = (groupedVariations.color || []).filter((v) =>
              colourIsChoice
                ? Object.keys(currentPack?.fixedQuantities || {}).some(
                    (k) => k.includes(`color:${v.name}`) && (currentPack?.fixedQuantities?.[k] || 0) > 0,
                  )
                : packContentsLines.some((c) => c.labels.color === v.name),
            );
            if (!packColours.length) return null;
            const chosenId = colourIsChoice ? Array.from(selectedVariations.color || [])[0] : selectedVariationForImage?.id;
            const shown = hoveredVariation?.variation_type === 'color' ? hoveredVariation : packColours.find((v) => v.id === chosenId) || selectedVariationForImage;
            return (
              <div>
                <p className="wsp-label mb-2">
                  {colourIsChoice
                    ? ui('Choose a colour', 'Renk seçin')
                    : packColours.length > 1
                      ? ui('Colours in this pack', 'Kolideki renkler')
                      : ui('Colour', 'Renk')}
                  {shown?.name ? <span className="normal-case tracking-normal text-[var(--ws-ink)]">: {shown.name}</span> : null}
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {packColours.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={`wsp-swatch${chosenId === v.id ? ' on' : ''}`}
                      style={{ backgroundColor: v.value || '#ccc' }}
                      title={v.name}
                      aria-label={v.name}
                      aria-pressed={chosenId === v.id}
                      onMouseEnter={() => setHoveredVariation(v)}
                      onMouseLeave={() => setHoveredVariation(null)}
                      onFocus={() => setHoveredVariation(v)}
                      onBlur={() => setHoveredVariation(null)}
                      onClick={() => {
                        setHoveredVariation(null);
                        setSelectedVariationForImage(v);
                        // Picking a colour switches the package to that colour's contents.
                        if (colourIsChoice) setSelectedVariations((prev) => ({ ...prev, color: new Set([v.id]) }));
                      }}
                    />
                  ))}
                </div>
              </div>
            );
          })()
        : null}
      {usingFixedPack && hasPackVariations ? (
        <div className="wsp-box">
          <p className="wsp-box-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            {ui('Package contents (fixed size split — cannot be changed)', 'Koli İçeriği (Sabit Beden Dağılımı — değiştirilemez)')}
          </p>
          <div className="wsp-chips">
            {packContentsLines.map((combo) => {
              const colorVar = groupedVariations.color?.find((v) => v.name === combo.labels.color);
              const multiColour = (groupedVariations.color?.length || 0) > 1;
              return (
                <button
                  key={combo.key}
                  type="button"
                  className={`wsp-chip${combo.stock <= 0 ? ' is-out' : ''}`}
                  onClick={() => colorVar && setSelectedVariationForImage(colorVar)}
                  onMouseEnter={() => colorVar && setHoveredVariation(colorVar)}
                  onMouseLeave={() => setHoveredVariation(null)}
                  title={combo.stock <= 0 ? ui('Out of stock', 'Stokta yok') : undefined}
                >
                  <b>{combo.labels.size || combo.labels.color || '—'}</b>
                  {multiColour && combo.labels.size ? (
                    <span className="wsp-chip-colour">
                      <i style={{ background: colorVar?.value || '#ccc' }} />
                      {combo.labels.color}
                    </span>
                  ) : null}
                  <span>
                    {combo.qty} {ui('pcs', 'adet')}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="wsp-box-total">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M3 7h18v13H3zM3 7l2-4h14l2 4M9 11h6" />
            </svg>
            {ui(`1 package = ${packPieceCount} pieces`, `1 koli = ${packPieceCount} adet`)}
            {fixedPackagesLeft !== null ? (
              <span className={fixedPackagesLeft > 0 ? 'wsp-left' : 'wsp-left is-out'}>
                {fixedPackagesLeft > 0
                  ? ui(`${fixedPackagesLeft} packages left`, `${fixedPackagesLeft} koli kaldı`)
                  : ui('Sold out', 'Tükendi')}
              </span>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* ---------- FLEXIBLE PACK ---------- */}
      {!usingFixedPack && hasPackVariations ? (
        <div className="space-y-3">
          {tabType && tabOptions.length > 0 ? (
            <div>
              <p className="wsp-label mb-2">
                {ui('Colour', 'Renk')}: <span className="normal-case tracking-normal text-[var(--ws-ink)]">{activeTab}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {tabOptions.map((v) => {
                  const n = piecesInTab(v.name);
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setMixTab(v.name);
                        setSelectedVariationForImage(v);
                      }}
                      onMouseEnter={() => setHoveredVariation(v)}
                      onMouseLeave={() => setHoveredVariation(null)}
                      className={`wsp-swatch${activeTab === v.name ? ' on' : ''}`}
                      style={{ backgroundColor: v.value || '#ccc' }}
                      title={v.name}
                      aria-label={v.name}
                      aria-pressed={activeTab === v.name}
                    >
                      {n > 0 ? <span className="wsp-swatch-n">{n}</span> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="wsp-label">{gridType === 'size' ? ui('Choose your sizes', 'Bedenlerinizi seçin') : ui('Choose quantities', 'Adetleri seçin')}</p>
            <div className="flex gap-2">
              <button type="button" className="wsp-mini" onClick={fillStandardMix}>
                {ui('Standard mix (MOQ)', 'Standart karışım (MOQ)')}
              </button>
              <button type="button" className="wsp-mini" onClick={clearQuantities}>
                {ui('Clear', 'Temizle')}
              </button>
            </div>
          </div>

          <div className="wsp-size-grid">
            {gridOptions.map((opt) => {
              const combo = comboFor(opt.name);
              const qty = combo ? combinationQuantities[combo.key] || 0 : 0;
              const stock = combo?.stock ?? 0;
              const out = !combo || stock <= 0;
              return (
                <div key={opt.id} className={`wsp-size${qty > 0 ? ' has' : ''}${out ? ' is-out' : ''}`}>
                  <b>{opt.name}</b>
                  {out ? (
                    <span className="wsp-size-out">{ui('Sold out', 'Tükendi')}</span>
                  ) : (
                    <div className="wsp-step">
                      <button type="button" aria-label={ui(`Fewer ${opt.name}`, `${opt.name} azalt`)} disabled={qty <= 0} onClick={() => combo && updateCombinationQty(combo.key, qty - 1)}>
                        −
                      </button>
                      <span>{qty}</span>
                      <button
                        type="button"
                        aria-label={ui(`More ${opt.name}`, `${opt.name} artır`)}
                        disabled={qty >= stock}
                        onClick={() => combo && updateCombinationQty(combo.key, Math.min(stock, qty + 1))}
                      >
                        +
                      </button>
                    </div>
                  )}
                  {!out && stock <= 5 ? <span className="wsp-size-low">{ui(`${stock} left`, `${stock} kaldı`)}</span> : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Fallback: colours without pack variations */}
      {!hasPackVariations && colors.length > 0 ? (
        <div>
          <p className="wsp-label mb-2">{ui('Colours', 'Renkler')}</p>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <span key={c.id} className="wsp-swatch" style={{ backgroundColor: c.value }} title={c.name} />
            ))}
          </div>
        </div>
      ) : null}

      {/* Pack sizes / price table */}
      {packs && packs.length > 0 && (usingFixedPack || packs.length > 1) ? (
        <ProductPackSelector packs={packs} selectedPack={selectedPack} onPackChange={setSelectedPack} />
      ) : null}

      {/* Fixed: how many packages */}
      {usingFixedPack || !hasPackVariations ? (
        <div>
          <p className="wsp-label mb-2">{ui('Quantity (packages)', 'Miktar (koli)')}</p>
          <div className="flex flex-wrap items-center gap-3">
            <div className="wsp-step wsp-step--lg">
              <button type="button" aria-label={ui('Fewer packages', 'Daha az koli')} disabled={packQuantity <= minPacks} onClick={() => setPackQuantity(Math.max(minPacks, packQuantity - 1))}>
                −
              </button>
              <span>{packQuantity}</span>
              <button
                type="button"
                aria-label={ui('More packages', 'Daha fazla koli')}
                disabled={fixedPackagesLeft !== null && packQuantity >= fixedPackagesLeft}
                onClick={() => setPackQuantity(packQuantity + 1)}
              >
                +
              </button>
            </div>
            <p className="max-w-xs text-xs leading-relaxed text-[var(--ws-muted)]">
              {moqApplies
                ? ui(`Minimum ${minPacks} package${minPacks > 1 ? 's' : ''} (seller MOQ ${moqPieces} pcs).`, `En az ${minPacks} koli (satıcı MOQ ${moqPieces} adet).`)
                : ui('Start with 1 package and add more as you need.', '1 koliyle başlayın, ihtiyacınıza göre artırın.')}{' '}
              = {requiredQty} {piecesWord(requiredQty)}
            </p>
          </div>
        </div>
      ) : null}

      {/* Status */}
      {currentPack ? (
        soldOut ? (
          <div className="wsp-status is-bad">{ui('Sold out — this pack has no stock right now.', 'Tükendi — bu kolide şu an stok yok.')}</div>
        ) : !usingFixedPack && hasPackVariations ? (
          missingPieces > 0 ? (
            <div className="wsp-status is-todo">
              ⓘ{' '}
              {totalSelectedQty === 0
                ? ui(
                    `Choose at least ${flexMin} pieces in any sizes and colours.`,
                    `İstediğiniz beden ve renklerden en az ${flexMin} adet seçin.`,
                  )
                : ui(
                    `Select ${missingPieces} more ${missingPieces === 1 ? 'piece' : 'pieces'} to reach the minimum (${flexMin} pieces).`,
                    `Minimuma (${flexMin} adet) ulaşmak için ${missingPieces} adet daha seçin.`,
                  )}
            </div>
          ) : (
            <div className="wsp-status is-ok">
              ✓ {ui(`Minimum met — ${totalSelectedQty} pieces. Can be added to cart.`, `Minimum karşılandı — ${totalSelectedQty} adet. Sepete eklenebilir.`)}
            </div>
          )
        ) : (
          <div className="wsp-status is-ok">✓ {ui('MOQ met — can be added to cart', 'MOQ karşılandı — sepete eklenebilir')}</div>
        )
      ) : null}

      {/* Total */}
      {currentPack ? (
        <div className="wsp-total">
          <span>
            {ui('Total', 'Toplam')} ({isFlexible ? totalSelectedQty : totalSelectedQty || requiredQty} {piecesWord(isFlexible ? totalSelectedQty : totalSelectedQty || requiredQty)})
          </span>
          <b>
            {money(
              isFlexible
                ? (totalSelectedQty * packPriceNum) / Math.max(1, packPieceCount) + luxuryExtraTotal
                : totalPrice,
            )}
            {vatRate ? <small> + {ui('VAT', 'KDV')}</small> : null}
          </b>
        </div>
      ) : null}
      {luxuryExtraTotal > 0 ? (
        <p className="-mt-3 text-xs text-[var(--ws-muted)]">
          {ui('Includes luxury colour extra', 'Lüks renk farkı dahil')}: {money(luxuryExtraTotal)}
        </p>
      ) : null}

      {addedToCart ? <div className="wsp-status is-ok">✓ {ui('Added to your cart.', 'Sepetinize eklendi.')}</div> : null}

      {/* Actions */}
      <div className="space-y-2.5">
        <button type="button" className="wsp-cta" onClick={handleAddToCart} disabled={actionsDisabled || soldOut}>
          {cartLoading ? ui('Adding…', 'Ekleniyor…') : ctaLabel() || ui('Add to cart', 'Sepete ekle')}
        </button>
        <button type="button" className="wsp-cta wsp-cta--line" onClick={handleGoToCheckout} disabled={actionsDisabled || soldOut}>
          {checkingOut ? ui('Going to checkout…', 'Ödemeye gidiliyor…') : ui('Buy now — go to checkout', 'Hemen al — ödemeye git')}
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          if (!isAuthenticated) {
            alert(ui('Please log in to add to favourites', 'Favorilere eklemek için giriş yapın'));
            return;
          }
          dispatch(toggleFavourite(productId));
        }}
        className={`flex items-center gap-2 text-sm font-medium transition-colors ${isFavourited ? 'text-red-500 hover:text-red-600' : 'text-[var(--ws-ink)] hover:text-[var(--ws-acc)]'}`}
      >
        <svg className="h-5 w-5" fill={isFavourited ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
        {isFavourited ? ui('Saved to favourites', 'Favorilere kaydedildi') : ui('Add to favourites', 'Favorilere ekle')}
      </button>

      {/* the same product in the other two worlds (shared with the retail page) */}
      {currentPack ? (
        <Ways
          world="t"
          price={money(parseFloat(String(currentPack.price).replace(/[^\d.]/g, '')) || 0)}
          note={ui(`${packPieceCount}-piece pack`, `${packPieceCount} adetlik koli`)}
        />
      ) : null}

      {/* Short store box with a link to the store page */}
      {brand && (brand.displayName || brand.brandName) ? (
        <Link href={`/wholesale/brands/${brand.brandName || brand.displayName}`} className="wsp-store">
          <span className="wsp-store-logo" aria-hidden="true">
            {brand.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brand.logoUrl} alt="" />
            ) : (
              (brand.displayName || brand.brandName || '?').charAt(0).toUpperCase()
            )}
          </span>
          <span className="wsp-store-body">
            <span className="wsp-store-name">
              {brand.displayName || brand.brandName}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="m8.5 12 2.5 2.5 4.5-5" />
              </svg>
            </span>
            <span className="wsp-store-meta">
              {ui('Verified wholesale supplier', 'Doğrulanmış toptan tedarikçi')}
              {brand.followersCount ? ` · ${brand.followersCount} ${ui('followers', 'takipçi')}` : ''}
            </span>
          </span>
          <span className="wsp-store-link">{ui('Visit store', 'Mağazaya git')} →</span>
        </Link>
      ) : null}

      <ul className="wsp-trust">
        <li>
          <b>{ui('Verified supplier', 'Doğrulanmış tedarikçi')}</b> — {ui('identity and tax checked', 'kimlik ve vergi kontrolünden geçti')}
        </li>
        <li>
          <b>{ui('Secure payment', 'Güvenli ödeme')}</b> — {ui('card payment via PayTR', 'PayTR ile kartla ödeme')}
        </li>
      </ul>
    </div>
  );
}

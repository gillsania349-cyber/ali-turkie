'use client';

import { useState, useCallback, useMemo, ReactNode } from 'react';
import ProductImageGallery from './ProductImageGallery';
import ProductInteractiveSection from './ProductInteractiveSection';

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
  quantity?: number;
  popular?: boolean;
  best?: boolean;
  variations?: PackVariation[];
  stockMatrix?: Record<string, number>;
  hasFixedQuantities?: boolean;
  allowBuyerMix?: boolean;
  fixedQuantities?: Record<string, number>;
  selectableVariationTypes?: string[] | null;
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

interface ProductClientWrapperProps {
  productId: string;
  productName: string;
  productSlug: string;
  productImages: string[];
  productImageColors?: Array<{ colorName?: string | null; colorValue?: string | null }>;
  brandName?: string;
  brand?: Brand;
  colors: { id: string; name: string; value: string }[];
  variants: { id: string; label: string; available: boolean }[];
  packs?: Pack[];
  moq?: number;
  vatRate?: number | null;
  unitPrice?: number | null;
  originalUnitPrice?: number | null;
  salePercentage?: number | null;
  retailPrice?: number | null;
  children: ReactNode; // Static SSR content for right column (title, meta, description)
  categoryName?: string | null;
}

export default function ProductClientWrapper({
  productId,
  productName,
  productSlug,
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
  children,
  categoryName,
}: ProductClientWrapperProps) {
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [galleryOutOfStock, setGalleryOutOfStock] = useState(false);
  const [imageOutOfStock, setImageOutOfStock] = useState<boolean[] | undefined>(undefined);

  const allImages = useMemo(
    () => (productImages.length > 0 ? productImages : ['/placeholder-product.png']),
    [productImages],
  );

  /** Keep full gallery; jump main image to the first linked color photo. */
  const handleImageIndicesChange = useCallback((indices: number[] | null) => {
    if (indices && indices.length > 0) {
      setActiveImageIndex(indices[0]);
    }
  }, []);

  const handleGalleryStockChange = useCallback(
    (payload: { outOfStock: boolean; imageOutOfStock?: boolean[] }) => {
      setGalleryOutOfStock(payload.outOfStock);
      setImageOutOfStock(payload.imageOutOfStock);
    },
    [],
  );

  return (
    <div className="wsp-layout">
      <ProductImageGallery
        images={allImages}
        activeImageIndex={activeImageIndex}
        onActiveIndexChange={setActiveImageIndex}
        outOfStock={galleryOutOfStock}
        imageOutOfStock={imageOutOfStock}
      />

      <div className="space-y-6">
        {children}

        <ProductInteractiveSection
          productId={productId}
          productName={productName}
          productSlug={productSlug}
          productImage={productImages[0] || undefined}
          productImages={productImages}
          productImageColors={productImageColors}
          brandName={brandName}
          brand={brand}
          colors={colors}
          variants={variants}
          packs={packs}
          moq={moq}
          vatRate={vatRate}
          unitPrice={unitPrice}
          originalUnitPrice={originalUnitPrice}
          salePercentage={salePercentage}
          retailPrice={retailPrice}
          onImageIndicesChange={handleImageIndicesChange}
          onGalleryStockChange={handleGalleryStockChange}
        />
      </div>
    </div>
  );
}

'use client';

import { useCallback, useMemo, useState, ComponentProps } from 'react';
import ImageGallery from './ImageGallery';
import ProductDetails from './ProductDetails';
import ProductInfoTabs from './ProductInfoTabs';
import { filterImagesByIndices, readImageIndices } from '@/lib/retail/variation-images';

type ProductDetailsProduct = ComponentProps<typeof ProductDetails>['product'];
type GalleryImage = ComponentProps<typeof ImageGallery>['images'][number];

interface ProductDetailClientProps {
  product: ProductDetailsProduct;
  images: GalleryImage[];
  productName: string;
}

/**
 * Owns the state the gallery and the details panel share.
 *
 * They are siblings in the page layout, so neither could react to the other.
 * The details panel reports which images the selected variation links to, and
 * the gallery narrows to those — this is what makes the photo follow the colour
 * the shopper picks. Mirrors ProductClientWrapper on the wholesale side.
 */
export default function ProductDetailClient({
  product,
  images,
  productName,
}: ProductDetailClientProps) {
  const [variationImageIndices, setVariationImageIndices] = useState<
    number[] | null
  >(null);

  const handleImageIndicesChange = useCallback((indices: number[] | null) => {
    // Same array contents shouldn't retrigger the gallery reset effect.
    setVariationImageIndices((prev) => {
      if (prev === indices) return prev;
      if (
        prev &&
        indices &&
        prev.length === indices.length &&
        prev.every((v, i) => v === indices[i])
      ) {
        return prev;
      }
      return indices;
    });
  }, []);

  const displayedImages = useMemo(
    () => filterImagesByIndices(images, variationImageIndices),
    [images, variationImageIndices],
  );

  // Which photos belong to each colour, from the links the seller set on the colour options.
  // A combined "Black - 42" row counts for "Black". Only used while no colour is picked:
  // once one is, the gallery already shows that colour's photos alone.
  const colourGroups = useMemo(() => {
    if (variationImageIndices) return [];
    const byColour = new Map<string, Set<number>>();
    for (const v of product.variations ?? []) {
      if (!/colou?r/i.test(v.variation_type)) continue;
      const idx = readImageIndices(v);
      if (!idx) continue;
      const colour = v.variation_type.includes('_') ? v.name.split(' - ')[0].trim() : v.name.trim();
      const set = byColour.get(colour) ?? new Set<number>();
      idx.filter((i) => i < images.length).forEach((i) => set.add(i));
      byColour.set(colour, set);
    }
    return [...byColour.values()].map((set) => [...set].sort((a, b) => a - b)).filter((g) => g.length > 0);
  }, [product.variations, variationImageIndices, images.length]);

  return (
    <>
      <div className="gp-pdp-grid">
        <div>
          <ImageGallery images={displayedImages} productName={productName} colourGroups={colourGroups} />
        </div>
        <ProductDetails
          product={product}
          onVariationImageIndicesChange={handleImageIndicesChange}
        />
      </div>
      <ProductInfoTabs product={product} />
    </>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { tokenStorage } from '@/lib/auth';
import { retailProductsApi } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/api-error';
import CategorySelect from '@/components/ui/CategorySelect';
import VariationImageEditor, { EditVariation } from '@/components/retail/VariationImageEditor';
import OtherImagesGallery, { type OtherGalleryImage } from '@/components/dashboard/OtherImagesGallery';
import ImageColorPicker from '@/components/ui/ImageColorPicker';
import ProductInfoSectionsEditor from '@/components/dashboard/ProductInfoSectionsEditor';
import { parseInfoSections, sanitizeInfoSections, type InfoSection } from '@/lib/retail/info-sections';
import { remapIndicesAfterImageRemoval } from '@/lib/retail/variation-images';

interface EditImage {
  id?: string;
  imageUrl: string;
  isPrimary: boolean;
  colorName: string;
  colorValue: string;
}

interface SubcategoryOption {
  id: string;
  name: string;
}

export default function EditRetailProductPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [productData, setProductData] = useState({
    name: '',
    slug: '',
    sku: '',
    description: '',
    shortDescription: '',
    costPrice: 0,
    retailPrice: null as number | null,
    compareAtPrice: null as number | null,
    salePercentage: 0,
    status: 'draft' as 'draft' | 'active' | 'inactive',
    categoryId: '',
    subcategoryId: '',
    metaTitle: '',
    metaDescription: '',
    metaKeywords: '',
    lowStockThreshold: 5,
    stockQuantity: 0,
    isExchangeable: false,
  });

  const [images, setImages] = useState<EditImage[]>([]);
  const [infoSections, setInfoSections] = useState<InfoSection[]>([]);
  const [variations, setVariations] = useState<EditVariation[]>([]);
  const [subcategoryOptions, setSubcategoryOptions] = useState<SubcategoryOption[]>([]);

  const [inventory, setInventory] = useState<{
    combination_key: string;
    stock_quantity: number;
    preserved_quantity: number;
    row_count: number;
  }[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(true);
  const [inventoryError, setInventoryError] = useState('');
  const [inventorySaving, setInventorySaving] = useState(false);
  const [recommendedRetailPrice, setRecommendedRetailPrice] = useState<number | null>(null);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const token = tokenStorage.getAccessToken();
        if (!token) {
          router.push('/auth/login');
          return;
        }

        const product = (await retailProductsApi.getMyProduct(productId, token)) as any;
        setProductData({
          name: product.name || '',
          slug: product.slug || '',
          sku: product.sku || '',
          description: product.description || '',
          shortDescription: product.short_description || '',
          costPrice: product.cost_price || 0,
          retailPrice: product.retail_price,
          compareAtPrice: product.compare_at_price ?? null,
          salePercentage: product.sale_percentage || 0,
          status: product.status || 'draft',
          categoryId: product.category_id || '',
          subcategoryId: product.subcategory_id || '',
          metaTitle: product.meta_title || '',
          metaDescription: product.meta_description || '',
          metaKeywords: product.meta_keywords || '',
          lowStockThreshold: product.low_stock_threshold || 5,
          stockQuantity: product.stock_quantity || 0,
          isExchangeable: product.is_exchangeable || false,
        });
        setInfoSections(parseInfoSections(product.info_sections));
        setImages(
          (product.images || []).map((img: any) => ({
            id: img.id,
            imageUrl: img.image_url,
            isPrimary: !!img.is_primary,
            colorName: img.color_name || img.colorName || '',
            colorValue: img.color_value || img.colorValue || '',
          })),
        );
        setVariations(
          (product.variations || []).map((v: any) => ({
            id: v.id,
            variationType: v.variation_type || '',
            name: v.name || '',
            value: v.value || '',
            isAvailable: v.is_available ?? true,
            imageIndices: Array.isArray(v.image_indices) ? v.image_indices : [],
          })),
        );
        if (product.recommended_retail_price) {
          setRecommendedRetailPrice(product.recommended_retail_price);
        }
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load product. Please try again.'));
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [productId, router]);

  useEffect(() => {
    const fetchInventory = async () => {
      try {
        setInventoryLoading(true);
        setInventoryError('');
        const token = tokenStorage.getAccessToken();
        if (!token) return;
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/retail-products/my-products/${productId}/inventory`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to fetch inventory');
        const data = await res.json();
        setInventory(data);
      } catch (err: any) {
        setInventoryError(err.message);
      } finally {
        setInventoryLoading(false);
      }
    };
    fetchInventory();
  }, [productId]);

  // Load subcategories (public endpoint) whenever the category changes.
  useEffect(() => {
    const categoryId = productData.categoryId;
    if (!categoryId) {
      setSubcategoryOptions([]);
      return;
    }
    let cancelled = false;
    const fetchSubcategories = async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/wholesale-products/subcategories?categoryId=${categoryId}`,
        );
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          setSubcategoryOptions(
            (Array.isArray(data) ? data : []).map((s: any) => ({ id: s.id, name: s.name })),
          );
        }
      } catch {
        if (!cancelled) setSubcategoryOptions([]);
      }
    };
    fetchSubcategories();
    return () => {
      cancelled = true;
    };
  }, [productData.categoryId]);

  // ---- Image manager (cover + other gallery) ----
  const coverImage = images.find((img) => img.isPrimary) || images[0] || null;
  const otherGalleryImages: OtherGalleryImage[] = images
    .filter((img) => !img.isPrimary && img !== coverImage)
    .map((img, i) => ({
      key: img.id || img.imageUrl || `other-${i}`,
      id: img.id,
      url: img.imageUrl,
      colorName: img.colorName || '',
      colorValue: img.colorValue || '',
    }));

  const imageKey = (img: EditImage) => img.id || img.imageUrl;

  const remapVariationsByKeys = (oldList: EditImage[], newList: EditImage[]) => {
    const oldKeys = oldList.map(imageKey);
    const newIndexByKey = new Map(newList.map((img, i) => [imageKey(img), i]));
    setVariations((prev) =>
      prev.map((v) => ({
        ...v,
        imageIndices: (v.imageIndices || [])
          .map((i) => {
            const key = oldKeys[i];
            if (!key) return -1;
            return newIndexByKey.has(key) ? (newIndexByKey.get(key) as number) : -1;
          })
          .filter((i) => i >= 0),
      })),
    );
  };

  const uploadCover = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const token = tokenStorage.getAccessToken();
    if (!token) {
      router.push('/auth/login');
      return;
    }
    try {
      setUploadingImage(true);
      setError('');
      const res = (await retailProductsApi.uploadProductImage(file, token)) as { url?: string };
      if (!res?.url) throw new Error('Upload failed');
      setImages((prev) => {
        const others = prev.filter((img) => !img.isPrimary);
        return [
          {
            imageUrl: res.url as string,
            isPrimary: true,
            colorName: '',
            colorValue: '',
          },
          ...others.map((img) => ({ ...img, isPrimary: false })),
        ];
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to upload cover image.'));
    } finally {
      setUploadingImage(false);
    }
  };

  const processOtherFiles = async (
    files: File[],
    report: (done: number, total: number) => void,
  ): Promise<OtherGalleryImage[]> => {
    const token = tokenStorage.getAccessToken();
    if (!token) throw new Error('Please sign in again.');
    const out: OtherGalleryImage[] = [];
    for (let i = 0; i < files.length; i++) {
      const res = (await retailProductsApi.uploadProductImage(files[i], token)) as { url?: string };
      if (!res?.url) throw new Error(`Could not upload image ${i + 1}`);
      out.push({ key: res.url, url: res.url, colorName: '', colorValue: '' });
      report(i + 1, files.length);
    }
    return out;
  };

  const applyOtherGalleryChange = (nextOthers: OtherGalleryImage[]) => {
    const prev = images;
    const main = prev.find((img) => img.isPrimary) || prev[0] || null;
    const mapped: EditImage[] = nextOthers.map((o) => ({
      id: o.id,
      imageUrl: o.url,
      isPrimary: false,
      colorName: o.colorName || '',
      colorValue: o.colorValue || '',
    }));
    const next = main
      ? [{ ...main, isPrimary: true }, ...mapped]
      : mapped.map((img, i) => ({ ...img, isPrimary: i === 0 }));
    remapVariationsByKeys(prev, next);
    setImages(next);
  };

  const removeCover = () => {
    if (!coverImage) return;
    const index = images.findIndex((img) => img === coverImage || imageKey(img) === imageKey(coverImage));
    setImages((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length > 0 && !next.some((img) => img.isPrimary)) next[0].isPrimary = true;
      return [...next];
    });
    if (index >= 0) {
      setVariations((prev) =>
        prev.map((v) => ({
          ...v,
          imageIndices: remapIndicesAfterImageRemoval(v.imageIndices, index),
        })),
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!productData.name || productData.name.trim() === '') {
      setError('Product name is required');
      return;
    }
    if (!productData.slug || productData.slug.trim() === '') {
      setError('Slug is required');
      return;
    }
    if (!productData.retailPrice || productData.retailPrice <= 0) {
      setError('Please set a valid retail price');
      return;
    }
    if (productData.retailPrice < productData.costPrice) {
      setError('Retail price cannot be less than cost price');
      return;
    }
    if (
      productData.compareAtPrice !== null &&
      productData.compareAtPrice !== undefined &&
      productData.compareAtPrice < 0
    ) {
      setError('Compare-at price cannot be negative');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setSuccess(false);

      const token = tokenStorage.getAccessToken();
      if (!token) {
        router.push('/auth/login');
        return;
      }

      const hasPrimary = images.some((img) => img.isPrimary);

      const payload = {
        name: productData.name,
        slug: productData.slug.trim(),
        sku: productData.sku.trim() || undefined,
        description: productData.description,
        shortDescription: productData.shortDescription,
        retailPrice: productData.retailPrice,
        compareAtPrice: productData.compareAtPrice,
        salePercentage: productData.salePercentage,
        status: productData.status,
        categoryId: productData.categoryId || null,
        subcategoryId: productData.subcategoryId || null,
        metaTitle: productData.metaTitle,
        metaDescription: productData.metaDescription,
        metaKeywords: productData.metaKeywords,
        lowStockThreshold: productData.lowStockThreshold,
        infoSections: sanitizeInfoSections(infoSections),
        images: images.map((img, index) => ({
          imageUrl: img.imageUrl,
          displayOrder: index,
          isPrimary: hasPrimary ? img.isPrimary : index === 0,
          colorName: img.colorName || undefined,
          colorValue: img.colorValue || undefined,
        })),
        // Variations come from the wholesale purchase; only their image links
        // and availability are editable here.
        variations: variations
          .filter((v) => v.id)
          .map((v) => ({
            id: v.id,
            isAvailable: v.isAvailable,
            imageIndices: v.imageIndices.length > 0 ? v.imageIndices : null,
          })),
      };

      await retailProductsApi.updateMyProduct(productId, payload, token);

      setSuccess(true);
      setTimeout(() => {
        router.push('/retail/dashboard/products');
      }, 1500);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update product. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const calculateProfit = () => {
    if (!productData.retailPrice) return null;
    const profit = productData.retailPrice - productData.costPrice;
    const margin = ((profit / productData.retailPrice) * 100).toFixed(1);
    return { profit, margin };
  };

  const calculateSalePrice = () => {
    if (!productData.retailPrice || productData.salePercentage === 0) return null;
    return (productData.retailPrice * (1 - productData.salePercentage / 100)).toFixed(2);
  };

  const inventoryTotalStock = inventory.reduce((sum, row) => sum + row.stock_quantity + row.preserved_quantity, 0);
  const inventoryAvailableStock = inventory.reduce((sum, row) => sum + row.stock_quantity, 0);
  const inventoryPreservedStock = inventory.reduce((sum, row) => sum + row.preserved_quantity, 0);

  const formatCombinationKey = (key: string): string => {
    if (!key || key === 'default') return 'Default';
    return key
      .split('|')
      .map(part => {
        const colonIndex = part.indexOf(':');
        return colonIndex >= 0 ? part.substring(colonIndex + 1) : part;
      })
      .join(' / ');
  };

  const handleInventoryPreservedChange = (combinationKey: string, value: number) => {
    setInventory((prev) => prev.map(row => row.combination_key === combinationKey ? { ...row, preserved_quantity: value } : row));
  };

  const handleSaveInventoryPreserved = async () => {
    try {
      setInventorySaving(true);
      setInventoryError('');
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      for (const row of inventory) {
        const totalStock = row.stock_quantity + row.preserved_quantity;
        if (row.preserved_quantity < 0 || row.preserved_quantity > totalStock) {
          setInventoryError('Preserved quantity must be between 0 and total stock for each variation.');
          setInventorySaving(false);
          return;
        }
      }
      const updates = inventory.map(row => ({
        combinationKey: row.combination_key,
        preservedQuantity: row.preserved_quantity,
      }));
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/retail-products/my-products/${productId}/inventory`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates }),
      });
      if (!res.ok) throw new Error('Failed to update preserved stock');
      setInventoryError('');
      const refreshRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/retail-products/my-products/${productId}/inventory`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (refreshRes.ok) {
        const refreshedData = await refreshRes.json();
        setInventory(refreshedData);
      }
    } catch (err: any) {
      setInventoryError(err.message);
    } finally {
      setInventorySaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#7A2E4A] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm text-gray-600">Loading product...</p>
        </div>
      </div>
    );
  }

  const profitInfo = calculateProfit();
  const salePrice = calculateSalePrice();
  const inputClass = 'w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#7A2E4A] focus:border-transparent';

  return (
    <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">Edit Product</h2>
        <p className="text-sm text-gray-600">{productData.name}</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl">
          <p className="text-sm text-green-800">Product updated successfully! Redirecting...</p>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="space-y-6">
          {/* Product Information */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Product Information</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Product Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={productData.name}
                    onChange={(e) => setProductData({ ...productData, name: e.target.value })}
                    required
                    className={inputClass}
                    placeholder="Enter product name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Slug <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={productData.slug}
                    onChange={(e) => setProductData({ ...productData, slug: e.target.value })}
                    required
                    className={inputClass}
                    placeholder="product-url-slug"
                  />
                  <p className="mt-1 text-xs text-gray-500">Used in the product page URL. Must be unique in your store.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">SKU</label>
                  <input
                    type="text"
                    value={productData.sku}
                    onChange={(e) => setProductData({ ...productData, sku: e.target.value })}
                    className={inputClass}
                    placeholder="Stock keeping unit"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Low Stock Alert</label>
                  <input
                    type="number"
                    min="0"
                    value={productData.lowStockThreshold}
                    onChange={(e) => setProductData({ ...productData, lowStockThreshold: parseInt(e.target.value) || 0 })}
                    className={inputClass}
                    placeholder="5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Category</label>
                  <CategorySelect
                    value={productData.categoryId}
                    onChange={(value) => setProductData({ ...productData, categoryId: value, subcategoryId: '' })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Subcategory</label>
                  <select
                    value={productData.subcategoryId}
                    onChange={(e) => setProductData({ ...productData, subcategoryId: e.target.value })}
                    disabled={!productData.categoryId}
                    className={`${inputClass} disabled:bg-gray-50 disabled:opacity-60`}
                  >
                    <option value="">
                      {productData.categoryId ? 'Select a subcategory' : 'Select a category first'}
                    </option>
                    {subcategoryOptions.map((sub) => (
                      <option key={sub.id} value={sub.id}>{sub.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Short Description</label>
                <textarea
                  value={productData.shortDescription}
                  onChange={(e) => setProductData({ ...productData, shortDescription: e.target.value })}
                  rows={2}
                  maxLength={500}
                  className={inputClass}
                  placeholder="Brief product description (max 500 characters)"
                />
                <p className="mt-1 text-xs text-gray-500">{productData.shortDescription.length}/500 characters</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Full Description</label>
                <textarea
                  value={productData.description}
                  onChange={(e) => setProductData({ ...productData, description: e.target.value })}
                  rows={6}
                  className={inputClass}
                  placeholder="Detailed product description, features, specifications..."
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <ProductInfoSectionsEditor sections={infoSections} onChange={setInfoSections} />
          </div>

          {/* Images */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Cover image</h3>
              {coverImage ? (
                <div className="relative w-40 aspect-square overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={coverImage.imageUrl} alt="" className="h-full w-full object-cover" />
                  <span className="absolute left-2 top-2 rounded-md bg-[#0F172A] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    Cover
                  </span>
                  <button
                    type="button"
                    onClick={removeCover}
                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-sm shadow"
                    title="Remove cover"
                  >
                    ×
                  </button>
                </div>
              ) : (
                <p className="text-sm text-gray-500">No cover yet.</p>
              )}
              {coverImage ? (
                <div className="mt-3 w-full max-w-xs">
                  <ImageColorPicker
                    label="Colour of the cover photo"
                    colorName={coverImage.colorName}
                    colorValue={coverImage.colorValue}
                    onChange={(colorName, colorValue) =>
                      setImages((list) => list.map((img) => (img === coverImage ? { ...img, colorName, colorValue } : img)))
                    }
                  />
                </div>
              ) : null}
              <label className="mt-2 inline-flex cursor-pointer text-sm font-medium text-sky-800 underline">
                {uploadingImage ? 'Uploading…' : coverImage ? 'Replace cover' : 'Upload cover'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploadingImage}
                  onChange={(e) => {
                    void uploadCover(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            <OtherImagesGallery
              images={otherGalleryImages}
              onChange={applyOtherGalleryChange}
              processFiles={processOtherFiles}
              progressVerb="Uploading"
              inputId="retail-other-images-edit"
            />
          </div>

          {/* Variations + colour-to-image links */}
          <VariationImageEditor
            variations={variations}
            onChange={setVariations}
            images={images}
          />

          {/* Cost (read-only) */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Cost Information</h3>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">Cost Price (What you paid)</label>
              <div className="px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-gray-700">
                {productData.costPrice.toFixed(2)}
              </div>
              <p className="mt-1 text-xs text-gray-500">This is the wholesale unit price and cannot be edited.</p>
            </div>
          </div>

          {/* Pricing */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Retail Pricing</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Retail Price <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={productData.costPrice}
                  value={productData.retailPrice ?? ''}
                  onChange={(e) => setProductData({ ...productData, retailPrice: parseFloat(e.target.value) })}
                  required
                  className={inputClass}
                  placeholder="0.00"
                />
                {profitInfo && (
                  <div className="mt-2 text-sm">
                    <span className="text-green-600 font-medium">
                      Profit: {profitInfo.profit.toFixed(2)} ({profitInfo.margin}% margin)
                    </span>
                  </div>
                )}
                {recommendedRetailPrice && (
                  <div className="mt-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-xs text-blue-700">
                      <span className="font-semibold">Recommended:</span>{' '}
                      <span className="text-sm font-bold text-blue-800">₺{recommendedRetailPrice.toFixed(2)}</span>
                    </p>
                    <p className="text-[11px] text-blue-500 mt-0.5">Suggested by the wholesaler</p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Compare-at Price</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={productData.compareAtPrice ?? ''}
                  onChange={(e) => setProductData({ ...productData, compareAtPrice: e.target.value === '' ? null : parseFloat(e.target.value) })}
                  className={inputClass}
                  placeholder="Original price (optional)"
                />
                <p className="mt-1 text-xs text-gray-500">Shown struck-through to highlight a discount.</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Sale Discount (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={productData.salePercentage}
                  onChange={(e) => setProductData({ ...productData, salePercentage: parseInt(e.target.value) || 0 })}
                  className={inputClass}
                  placeholder="0"
                />
                {salePrice && (
                  <p className="mt-2 text-sm text-gray-600">
                    Sale price: <span className="font-medium text-[#7A2E4A]">{salePrice}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Stock summary */}
          {!inventoryLoading && inventory.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Stock Summary</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                  <p className="text-xs text-blue-600 font-medium uppercase">Total Stock</p>
                  <p className="text-2xl font-bold text-blue-900">{inventoryTotalStock}</p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg border border-green-100">
                  <p className="text-xs text-green-600 font-medium uppercase">Available for Sale</p>
                  <p className="text-2xl font-bold text-green-900">{inventoryAvailableStock}</p>
                </div>
                <div className="p-4 bg-amber-50 rounded-lg border border-amber-100">
                  <p className="text-xs text-amber-600 font-medium uppercase">Preserved</p>
                  <p className="text-2xl font-bold text-amber-900">{inventoryPreservedStock}</p>
                </div>
              </div>
            </div>
          )}

          {/* SEO + Status */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">SEO & Status</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Meta Title</label>
                <input
                  type="text"
                  value={productData.metaTitle}
                  onChange={(e) => setProductData({ ...productData, metaTitle: e.target.value })}
                  maxLength={255}
                  className={inputClass}
                  placeholder="SEO title"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Status</label>
                <select
                  value={productData.status}
                  onChange={(e) => setProductData({ ...productData, status: e.target.value as 'draft' | 'active' | 'inactive' })}
                  className={inputClass}
                >
                  <option value="draft">Draft (Not visible to customers)</option>
                  <option value="active">Active (Visible and purchasable)</option>
                  <option value="inactive">Inactive (Hidden from customers)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Meta Keywords</label>
                <input
                  type="text"
                  value={productData.metaKeywords}
                  onChange={(e) => setProductData({ ...productData, metaKeywords: e.target.value })}
                  className={inputClass}
                  placeholder="comma, separated, keywords"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-900 mb-2">Meta Description</label>
                <textarea
                  value={productData.metaDescription}
                  onChange={(e) => setProductData({ ...productData, metaDescription: e.target.value })}
                  rows={3}
                  className={inputClass}
                  placeholder="SEO description (recommended 150-160 characters)"
                />
              </div>
            </div>
          </div>

          {/* Exchange toggle */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Exchange Availability</h3>
                <p className="text-sm text-gray-500 mt-1">When enabled, other retailers can request to exchange this product.</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const newValue = !productData.isExchangeable;
                  setProductData(prev => ({ ...prev, isExchangeable: newValue }));
                  try {
                    const token = tokenStorage.getAccessToken();
                    if (!token) return;
                    const res = await fetch(
                      `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/retail-products/my-products/${productId}/exchangeable`,
                      {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                        body: JSON.stringify({ isExchangeable: newValue }),
                      }
                    );
                    if (!res.ok) throw new Error('Failed to update');
                  } catch {
                    setProductData(prev => ({ ...prev, isExchangeable: !newValue }));
                  }
                }}
                className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#7A2E4A] focus:ring-offset-2 ${
                  productData.isExchangeable ? 'bg-[#18181B]' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    productData.isExchangeable ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-4 mb-8">
            <Link
              href="/retail/dashboard/products"
              className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving || !productData.retailPrice}
              className="px-6 py-2.5 bg-[#18181B] !text-white rounded-lg text-sm font-medium hover:bg-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </form>

      {/* Preserved stock by variation */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 mb-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Preserve Stock by Variation</h3>
        {inventoryLoading ? (
          <div className="text-gray-500">Loading inventory...</div>
        ) : inventoryError ? (
          <div className="text-red-600">{inventoryError}</div>
        ) : inventory.length === 0 ? (
          <div className="text-gray-500">No inventory variations found.</div>
        ) : (
          <form
            onSubmit={e => {
              e.preventDefault();
              handleSaveInventoryPreserved();
            }}
          >
            <div className="overflow-x-auto">
              <table className="min-w-full border text-sm bg-white rounded-lg">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-4 py-3 border-b text-left font-semibold text-gray-700">Variation Combination</th>
                    <th className="px-4 py-3 border-b text-center font-semibold text-gray-700">Total Stock</th>
                    <th className="px-4 py-3 border-b text-center font-semibold text-gray-700">Preserved</th>
                    <th className="px-4 py-3 border-b text-center font-semibold text-gray-700">Available</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.map(row => {
                    const totalStock = row.stock_quantity + row.preserved_quantity;
                    return (
                      <tr key={row.combination_key} className="hover:bg-gray-50">
                        <td className="px-4 py-2 border-b text-gray-900">
                          <span className="font-medium">{formatCombinationKey(row.combination_key)}</span>
                          <span className="block text-xs text-gray-400 font-mono">{row.combination_key}</span>
                        </td>
                        <td className="px-4 py-2 border-b text-center text-gray-700 font-medium">{totalStock}</td>
                        <td className="px-4 py-2 border-b text-center">
                          <input
                            type="number"
                            min={0}
                            max={totalStock}
                            value={row.preserved_quantity}
                            onChange={e => handleInventoryPreservedChange(row.combination_key, Math.max(0, Math.min(totalStock, parseInt(e.target.value) || 0)))}
                            className="w-20 px-2 py-1 border border-gray-300 rounded text-center focus:ring-2 focus:ring-[#7A2E4A]"
                          />
                        </td>
                        <td className="px-4 py-2 border-b text-center font-semibold">
                          <span className={totalStock - row.preserved_quantity > 0 ? 'text-green-700' : 'text-red-600'}>
                            {totalStock - row.preserved_quantity}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50 font-semibold">
                    <td className="px-4 py-3 border-t text-gray-900">Totals</td>
                    <td className="px-4 py-3 border-t text-center text-gray-900">{inventoryTotalStock}</td>
                    <td className="px-4 py-3 border-t text-center text-amber-700">{inventoryPreservedStock}</td>
                    <td className="px-4 py-3 border-t text-center text-green-700">{inventoryAvailableStock}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <div className="flex items-center gap-4 mt-4">
              <button
                type="submit"
                disabled={inventorySaving}
                className="px-6 py-2.5 bg-[#18181B] !text-white rounded-lg text-sm font-medium hover:bg-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {inventorySaving ? 'Saving...' : 'Save Preserved Stock'}
              </button>
              {inventoryError && <span className="text-red-600">{inventoryError}</span>}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { ConfirmDialog } from '@/components/dashboard/DashUi';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useDispatch } from 'react-redux';
import DashboardSidebar from '@/components/DashboardSidebar';
import { brandApi, productsApi } from '@/lib/api';
import type { AppDispatch } from '@/store/store';
import { updateProduct } from '@/store/slices/wholesaleProductsSlice';
import { tokenStorage } from '@/lib/auth';
import { getApiErrorMessage } from '@/lib/api-error';
import CategorySelect from '@/components/ui/CategorySelect';
import SubcategorySelect from '@/components/ui/SubcategorySelect';
import NumberStepper from '@/components/ui/NumberStepper';
import { useUnsavedChangesGuard } from '@/components/dashboard/useUnsavedChangesGuard';
import FieldHelpTip from '@/components/ui/FieldHelpTip';
import ImageColorPicker from '@/components/ui/ImageColorPicker';
import CategoryProductDetails from '@/components/wholesale/CategoryProductDetails';
import PackContentsBuilder from '@/components/wholesale/PackContentsBuilder';
import PhotoThumb from '@/components/wholesale/PhotoThumb';
import { applyPackInventory } from '@/lib/wholesale/pack-inventory';
import { vatForCategory } from '@/lib/wholesale/vat';
import { useCategories } from '@/hooks/useCategories';

/** A product needs a real description before it can be published. */
const MIN_SHORT_DESC = 20;
const MIN_FULL_DESC = 60;

export default function EditProductPage() {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const params = useParams();
  const productId = params?.id as string;

  const [activeTab, setActiveTab] = useState('basic');
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const publishConfirmed = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const loadedStatus = useRef('draft');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [hasBrand, setHasBrand] = useState(false);

  // Form data state
  const [formData, setFormData] = useState({
    // Basic Information
    name: '',
    slug: '',
    sku: '',
    description: '',
    shortDescription: '',
    categoryId: '',
    subcategoryId: '',

    // Pricing & Inventory
    wholesalePrice: '',
    salePercentage: '',
    retailPrice: '',
    barcode: '',
    vatRate: '',
    modelCode: '',
    minOrderQuantity: '1',
    minOrderAmount: '',
    stockQuantity: '0',
    trackInventory: true,
    lowStockThreshold: '10',

    // Shipping & Details
    shippingInfo: '',
    isShippingFree: false,
    shippingCost: '',
    estimatedDeliveryDays: '',

    // SEO & Settings
    metaTitle: '',
    metaDescription: '',
    metaKeywords: '',
    status: 'draft',
    isFeatured: false,
    condition: 'new',
  });

  // Images state (main = isPrimary; color tags drive variant Color Preset)
  const [images, setImages] = useState<Array<{
    id?: string;
    file?: File;
    url: string;
    isPrimary: boolean;
    displayOrder: number;
    colorName: string;
    colorValue: string;
  }>>([]);

  // Pack sizes state with Trendyol-style variants (Color × Size × Custom combinations)
  const [packSizes, setPackSizes] = useState<Array<{
    id: string;
    label: string;
    quantity: string;
    packPrice: string;
    isPopular: boolean;
    isBestValue: boolean;
    isAvailable: boolean;
    hasFixedQuantities: boolean;
    allowBuyerMix: boolean;
    selectableVariationTypes: string[];
    /** Extra ₺ per piece for luxury colors (by color name). Applies to fixed + mixed. */
    colorExtraPrices: Record<string, string>;
    // Color input state
    colors: Array<{
      id: string;
      name: string;
      value: string; // hex code
      imageIndices: number[];
    }>;
    // Size input state
    sizes: string[];
    // Custom variations (e.g., Material, Style, etc.)
    customVariations: Array<{
      id: string;
      type: string; // e.g., "Material", "Style"
      values: string[]; // e.g., ["Cotton", "Polyester"]
    }>;
    // Auto-generated variants (Color × Size × Custom combinations)
    variants: Array<{
      id: string;
      color: string;
      colorValue: string;
      size: string;
      customValues: Record<string, string>; // e.g., { "Material": "Cotton" }
      barcode: string;
      stock: number;
      fixedQuantity: number; // Fixed quantity for this variant (used when hasFixedQuantities is true)
      inventory?: number | null; // Loose pieces the seller has; packages are worked out from this
      vatRate: string;
      otvRate: string;
      stockCode: string;
      lotInfo: string;
      imageIndices: number[];
    }>;
  }>>([]);

  // Image selection modal state (multi-select)
  const [imageSelectModal, setImageSelectModal] = useState<{
    isOpen: boolean;
    packId: string;
    targetType: 'variant' | 'color';
    targetId: string;
  }>({ isOpen: false, packId: '', targetType: 'variant', targetId: '' });
  const [modalSelectedIndices, setModalSelectedIndices] = useState<number[]>([]);

  // Product details state (flexible key-value pairs for manual entry)
  const [productDetails, setProductDetails] = useState<Array<{
    id: string;
    key: string;
    value: string;
  }>>([]);

  // Category-specific product details (structured data based on category filters)
  const [categoryProductDetails, setCategoryProductDetails] = useState<Record<string, string | string[]>>({});

  useEffect(() => {
    const loadProduct = async () => {
      try {
        setLoading(true);
        setError('');

        const token = tokenStorage.getAccessToken();
        if (!token) {
          router.push('/auth/login');
          return;
        }

        // Check if user has an approved brand
        const brand = await brandApi.getMyBrand(token) as { status?: string } | null;
        if (!brand || brand.status !== 'approved') {
          setError('You must have an approved brand to edit products.');
          setLoading(false);
          return;
        }

        setHasBrand(true);

        // Load product data
        const product = await productsApi.getProduct(productId, token) as any;

        // Pre-fill form data
        loadedStatus.current = product.status || 'draft';
        setFormData({
          name: product.name || '',
          slug: product.slug || '',
          sku: product.sku || '',
          description: product.description || '',
          shortDescription: product.short_description || '',
          categoryId: product.category_id || '',
          subcategoryId: product.subcategory_id || '',
          wholesalePrice: product.wholesale_price?.toString() || '0',
          salePercentage: product.sale_percentage?.toString() || '0',
          retailPrice: product.retail_price?.toString() || '',
          barcode: product.barcode || '',
          vatRate: product.vat_rate?.toString() || '',
          modelCode: product.model_code || '',
          minOrderQuantity: product.min_order_quantity?.toString() || '1',
          minOrderAmount: product.min_order_amount?.toString() || '',
          stockQuantity: product.stock_quantity?.toString() || '0',
          trackInventory: product.track_inventory ?? true,
          lowStockThreshold: product.low_stock_threshold?.toString() || '10',
          shippingInfo: product.shipping_info || '',
          isShippingFree: product.is_shipping_free ?? false,
          shippingCost: product.shipping_cost?.toString() || '',
          estimatedDeliveryDays: product.estimated_delivery_days?.toString() || '',
          metaTitle: product.meta_title || '',
          metaDescription: product.meta_description || '',
          metaKeywords: product.meta_keywords || '',
          status: product.status || 'draft',
          isFeatured: product.is_featured ?? false,
          condition: product.condition || 'new',
        });

        // Load existing images
        if (product.images && product.images.length > 0) {
          const mapped = product.images.map((img: any, idx: number) => ({
            id: img.id,
            url: img.image_url,
            isPrimary: Boolean(img.is_primary) || idx === 0,
            displayOrder: img.display_order ?? idx,
            colorName: img.color_name || img.colorName || '',
            colorValue: img.color_value || img.colorValue || '',
          }));
          // Ensure exactly one primary (first flagged, else first image)
          const primaryIdx = mapped.findIndex((img: { isPrimary: boolean }) => img.isPrimary);
          setImages(
            mapped.map((img: typeof mapped[number], idx: number) => ({
              ...img,
              isPrimary: primaryIdx >= 0 ? idx === primaryIdx : idx === 0,
              displayOrder: idx,
            })),
          );
        }

        // Load existing pack sizes with Trendyol-style variants
        if (product.packSizes && product.packSizes.length > 0) {
          // Packs saved with a price other than unit × pieces open on "Set my own price".
          const loadedUnit = Number(product.wholesale_price) || 0;
          setEditingPackPriceIds(
            Object.fromEntries(
              product.packSizes.map((p: any) => [
                p.id,
                loadedUnit > 0 && Math.abs((Number(p.pack_price) || 0) - loadedUnit * (Number(p.quantity) || 0)) >= 0.01,
              ]),
            ),
          );
          setPackSizes(product.packSizes.map((p: any) => ({
            id: p.id,
            label: p.label || '',
            quantity: p.quantity?.toString() || '',
            packPrice: p.pack_price?.toString() || '',
            isPopular: p.is_popular ?? false,
            isBestValue: p.is_best_value ?? false,
            isAvailable: p.is_available ?? true,
            hasFixedQuantities: p.has_fixed_quantities ?? false,
            allowBuyerMix: p.allowBuyerMix ?? p.allow_buyer_mix ?? !(p.has_fixed_quantities ?? false),
            selectableVariationTypes: p.selectable_variation_types || p.selectableVariationTypes || [],
            colorExtraPrices: Object.fromEntries(
              Object.entries(p.colorExtraPrices || p.color_extra_prices || {}).map(([k, v]) => [
                k,
                String(v ?? ''),
              ]),
            ),
            // Load colors from backend (already extracted by service)
            colors: (p.colors || []).map((c: any) => ({
              id: c.id || Date.now().toString() + Math.random(),
              name: c.name || '',
              value: c.value || '#000000',
              imageIndices: c.imageIndices ?? (c.imageIndex != null || c.image_index != null ? [c.imageIndex ?? c.image_index] : []),
            })),
            // Load sizes from backend (already extracted by service)
            sizes: p.sizes || [],
            // Load custom variations from backend
            customVariations: p.customVariations || [],
            // Load variants from backend
            variants: (p.variants || []).map((v: any) => ({
              id: v.id || Date.now().toString() + Math.random(),
              color: v.color || '',
              colorValue: v.colorValue || '#000000',
              size: v.size || '',
              customValues: v.customValues || {},
              barcode: v.barcode || '',
              stock: v.stock || 0,
              fixedQuantity: v.fixedQuantity || 0,
              inventory: v.inventory ?? null,
              vatRate: v.vatRate?.toString() || '',
              otvRate: v.otvRate?.toString() || '',
              stockCode: v.stockCode || '',
              lotInfo: v.lotInfo || '',
              imageIndices: v.imageIndices ?? (v.imageIndex != null ? [v.imageIndex] : []),
            })),
          })));
        }

        // Load product details (JSON object)
        // Separate category-specific details from manual details
        if (product.product_details && typeof product.product_details === 'object') {
          // Import category filter config to determine which keys are category-specific
          const { categoryFilterConfigs } = await import('@/config/categoryFilters');
          const categoryConfig = product.category_id ? categoryFilterConfigs[product.category_id] : null;
          const categoryFilterKeys = new Set(
            categoryConfig?.filters.map(f => f.dataPath || f.key) || []
          );

          const categoryDetails: Record<string, string | string[]> = {};
          const manualDetails: Array<{ id: string; key: string; value: string }> = [];

          Object.entries(product.product_details).forEach(([key, value], idx) => {
            if (categoryFilterKeys.has(key)) {
              // This is a category-specific detail
              categoryDetails[key] = value as string | string[];
            } else {
              // This is a manual detail
              manualDetails.push({
            id: `existing-${idx}`,
            key: key,
                value: Array.isArray(value) ? value.join(', ') : String(value),
              });
            }
          });

          setCategoryProductDetails(categoryDetails);
          setProductDetails(manualDetails);
        }

      } catch (err: any) {
        console.error('Error loading product:', err);
        setError(getApiErrorMessage(err, 'Failed to load product. Please try again.'));
      } finally {
        setLoading(false);
      }
    };

    if (productId) {
      loadProduct();
    }
  }, [productId, router]);

  // Defer pack-sizes tab render until after mount to avoid hydration/reconciliation issues
  useEffect(() => {
    setMounted(true);
  }, []);

  // Auto-dismiss success message after 3 seconds
  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(false), 3000);
    return () => clearTimeout(timer);
  }, [success]);

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleBasicChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (field === 'name') {
      setFormData(prev => ({ ...prev, slug: generateSlug(value) }));
    }
    
    // Recalculate all pack prices when wholesale unit price changes
    if (field === 'wholesalePrice') {
      const unitPrice = parseFloat(value) || 0;
      setPackSizes(prev => prev.map(pack =>
        customPackPrice.current[pack.id]
          ? pack
          : { ...pack, packPrice: (unitPrice * (parseFloat(pack.quantity) || 0)).toFixed(2) }
      ));
    }
  };

  const normalizeImageOrder = (
    list: Array<{
      id?: string;
      file?: File;
      url: string;
      isPrimary: boolean;
      displayOrder: number;
      colorName: string;
      colorValue: string;
    }>,
  ) => {
    // The main photo goes first. With no main photo (e.g. it was deleted), the first one becomes main.
    const main = list.find((img) => img.isPrimary) || list[0] || null;
    const others = list.filter((img) => img !== main);
    const ordered = main ? [main, ...others] : others;
    return ordered.map((img, i) => ({
      ...img,
      displayOrder: i,
      isPrimary: Boolean(main && i === 0),
    }));
  };

  const removeImage = (index: number) => {
    setImages((prev) => normalizeImageOrder(prev.filter((_, i) => i !== index)));
  };

  const makeMainImage = (index: number) => {
    setImages((prev) => normalizeImageOrder(prev.map((img, i) => ({ ...img, isPrimary: i === index }))));
  };

  const { categories } = useCategories(false);

  // VAT follows the category (Turkish KDV); a value the seller typed themselves is kept.
  const autoVat = useMemo(
    () => vatForCategory(categories, formData.categoryId, formData.subcategoryId),
    [categories, formData.categoryId, formData.subcategoryId],
  );
  const autoVatRef = useRef('');
  useEffect(() => {
    if (!autoVat) return;
    const next = String(autoVat.rate);
    const previousAuto = autoVatRef.current;
    setFormData((prev) =>
      prev.vatRate === '' || prev.vatRate === previousAuto ? { ...prev, vatRate: next } : prev,
    );
    autoVatRef.current = next;
  }, [autoVat]);
  const categoryLuxuryNames = useMemo(() => {
    const cat = categories.find((c) => c.id === formData.categoryId);
    return (cat?.luxuryColors || [])
      .map((c) => c.name.trim())
      .filter(Boolean);
  }, [categories, formData.categoryId]);
  const isLuxuryColorName = (name: string) =>
    categoryLuxuryNames.some((n) => n.toLowerCase() === name.trim().toLowerCase());

  const addPackSize = () => {
    const qty = 12;
    const unitPrice = parseFloat(formData.wholesalePrice) || 0;
    setPackSizes(prev => [...prev, {
      id: Date.now().toString(),
      label: `${qty} pieces`,
      quantity: String(qty),
      packPrice: unitPrice > 0 ? (unitPrice * qty).toFixed(2) : '',
      isPopular: false,
      isBestValue: false,
      isAvailable: true,
      // New packs start as fixed: one package per colour (switch to flexible in step 1).
      hasFixedQuantities: true,
      allowBuyerMix: false,
      selectableVariationTypes: [],
      colorExtraPrices: {},
      colors: [],
      sizes: [],
      customVariations: [],
      variants: [],
    }]);
  };

  const removePackSize = (id: string) => {
    setPackSizes(prev => prev.filter(p => p.id !== id));
  };

  const [editingPackPriceIds, setEditingPackPriceIds] = useState<Record<string, boolean>>({});
  // Packs with their own price (not unit price × pieces).
  const customPackPrice = useRef<Record<string, boolean>>({});
  customPackPrice.current = editingPackPriceIds;

  const updatePackSize = (id: string, field: string, value: any) => {
    // Seller edits pack total → derive unit price and sync Pricing & Inventory + other packs
    // A pack price only changes that pack (custom pack price); the unit price stays.
    if (field === 'packPrice') {
      setPackSizes((prev) => prev.map((p) => (p.id === id ? { ...p, packPrice: String(value) } : p)));
      return;
    }

    setPackSizes((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        let finalValue = value;
        if (field === 'quantity') {
          const qty = parseInt(String(value), 10);
          finalValue = String(isNaN(qty) || qty < 1 ? 1 : qty);
        }
        const updatedPack = { ...p, [field]: finalValue };
        if (field === 'quantity') {
          const qty = parseInt(String(finalValue), 10) || 1;
          updatedPack.label = `${qty} pieces`;
          const unitPrice = parseFloat(formData.wholesalePrice) || 0;
          if (!editingPackPriceIds[p.id]) updatedPack.packPrice = (unitPrice * qty).toFixed(2);
        }
        return updatedPack;
      }),
    );
  };

  /** Plain sum of In-pack pieces — never use grouped selectable-color math for this UI. */
  const sumLinePieces = (pack: { variants: Array<{ fixedQuantity?: number }> }) =>
    pack.variants.reduce((sum, v) => sum + (v.fixedQuantity || 0), 0);

  /** Drop empty rows and sync color/size chips to lines that still have pieces/stock. */
  const prunePackContentLines = <
    T extends {
      hasFixedQuantities: boolean;
      colors: Array<{ id: string; name: string; value: string; imageIndices: number[] }>;
      sizes: string[];
      variants: Array<{
        color: string;
        colorValue: string;
        size: string;
        fixedQuantity: number;
        stock: number;
        inventory?: number | null;
        imageIndices: number[];
      }>;
    },
  >(
    pack: T,
  ): T => {
    const variants = pack.variants.filter(
      (v) => (v.fixedQuantity || 0) > 0 || (v.stock || 0) > 0 || v.inventory != null,
    );
    const colors: typeof pack.colors = [];
    const sizes: string[] = [];
    for (const v of variants) {
      if (!colors.some((c) => c.name.toLowerCase() === v.color.toLowerCase())) {
        const prev = pack.colors.find((c) => c.name.toLowerCase() === v.color.toLowerCase());
        colors.push(
          prev || {
            id: `c-${v.color}-${colors.length}`,
            name: v.color,
            value: v.colorValue || '#000000',
            imageIndices: v.imageIndices ? [...v.imageIndices] : [],
          },
        );
      }
      if (!sizes.some((s) => s.toLowerCase() === v.size.toLowerCase())) {
        sizes.push(v.size);
      }
    }
    return applyPackInventory({ ...pack, variants, colors, sizes });
  };

  /**
   * Upsert one inventory line (size × color) with the pieces the seller has.
   * Same color+size again → adds to that line's inventory.
   * Pieces per package are set on the line afterwards.
   */
  // Flexible packs only: the minimum order (pieces) follows their "Minimum pieces per order".
  useEffect(() => {
    if (!packSizes.length || packSizes.some((p) => p.hasFixedQuantities)) return;
    const min = String(Math.min(...packSizes.map((p) => Math.max(1, parseInt(p.quantity || '1', 10) || 1))));
    setFormData((prev) => (prev.minOrderQuantity === min ? prev : { ...prev, minOrderQuantity: min }));
  }, [packSizes]);

  /** Photos added for one colour in the Packs table: tagged with that colour. */
  const addColorPhotos = (colorName: string, colorValue: string, files: File[]) => {
    setImages((prev) => {
      const added = files.map((file) => ({
        file,
        url: URL.createObjectURL(file),
        isPrimary: false,
        displayOrder: 0,
        colorName,
        colorValue,
      }));
      const next = [...prev, ...added];
      // No main photo yet: the first colour photo becomes the main one.
      if (!next.some((img) => img.isPrimary) && next.length) next[0] = { ...next[0], isPrimary: true };
      return normalizeImageOrder(next);
    });
  };

  /**
   * Grid cell: set stock ("inventory") or pieces per package ("perPack") for one colour × size,
   * creating the line (and the colour / size) when it doesn't exist yet.
   */
  const setPackCell = (
    packId: string,
    colorName: string,
    colorValue: string,
    size: string,
    field: 'inventory' | 'perPack',
    value: number,
  ) => {
    const ck = colorName.trim().toLowerCase();
    const sk = size.trim().toLowerCase();
    const match = (v: { color: string; size: string }) => v.color.trim().toLowerCase() === ck && v.size.trim().toLowerCase() === sk;
    const existed = Boolean(packSizes.find((p) => p.id === packId)?.variants.some(match));
    if (!existed) addPackContentLine(packId, colorName, colorValue, size, 1, 0);
    setPackSizes((prev) =>
      prev.map((p) => {
        if (p.id !== packId) return p;
        const target = parseInt(p.quantity, 10) || 0;
        // Each colour is its own package: only that colour counts towards the limit.
        const used = p.variants.filter((v) => v.color.trim().toLowerCase() === ck).reduce((sum, v) => sum + (v.fixedQuantity || 0), 0);
        return {
          ...p,
          variants: p.variants.map((v) => {
            if (!match(v)) return v;
            if (field === 'inventory') return { ...v, inventory: Math.max(0, Math.floor(value) || 0) };
            const room = Math.max(0, target - (used - (v.fixedQuantity || 0)));
            return {
              ...v,
              ...(existed ? {} : { inventory: 0 }),
              fixedQuantity: Math.min(Math.max(0, Math.floor(value) || 0), room),
            };
          }),
        };
      }),
    );
    calculateTotalStockFromVariants();
  };

  /** Copy a pack into a new pack for another colour: same sizes, pieces per package, stock numbers and price. */
  const duplicatePackForColor = (packId: string, colorName: string, colorValue: string) => {
    const source = packSizes.find((p) => p.id === packId);
    if (!source) return;
    const newId = `${Date.now()}`;
    const colorId = `${newId}-c`;
    const key = colorName.trim().toLowerCase();
    const imageIndices = images
      .map((img, i) => ({ img, i }))
      .filter(({ img }) => (img.colorName || '').trim().toLowerCase() === key)
      .map(({ i }) => i);
    // One line per size (lines of several colours for the same size are merged).
    const bySize = new Map<string, (typeof source.variants)[number]>();
    for (const v of source.variants) {
      if ((v.fixedQuantity || 0) <= 0 && (v.inventory || 0) <= 0 && (v.stock || 0) <= 0) continue;
      const prev = bySize.get(v.size);
      bySize.set(
        v.size,
        prev
          ? { ...prev, fixedQuantity: (prev.fixedQuantity || 0) + (v.fixedQuantity || 0), inventory: (prev.inventory || 0) + (v.inventory || 0), stock: (prev.stock || 0) + (v.stock || 0) }
          : { ...v },
      );
    }
    const variants = [...bySize.values()].map((v, i) => ({
      ...v,
      id: `${colorId}-${v.size}-${i}`,
      color: colorName,
      colorValue,
      imageIndices: [...imageIndices],
    }));
    const copy = {
      ...source,
      id: newId,
      colors: [{ id: colorId, name: colorName, value: colorValue, imageIndices }],
      sizes: [...source.sizes],
      variants,
      colorExtraPrices: {},
    };
    setPackSizes((prev) => {
      const at = prev.findIndex((p) => p.id === packId);
      const next = [...prev];
      next.splice(at + 1, 0, copy);
      return next;
    });
    setEditingPackPriceIds((prev) => ({ ...prev, [newId]: Boolean(prev[packId]) }));
    setError('');
    window.alert(`A ${colorName} pack was added below. Check its stock numbers ("In stock") — they were copied from the original pack.`);
  };

  const addPackContentLine = (
    packId: string,
    colorName: string,
    colorValue: string,
    size: string,
    qty: number,
    perPack = 0,
  ): 'added' | 'incremented' | 'pack-full' => {
    const colorKey = colorName.trim().toLowerCase();
    const sizeTrim = size.trim();
    if (!colorKey || !sizeTrim) return 'added';

    const addBy = Math.max(1, qty || 1);
    let result: 'added' | 'incremented' | 'pack-full' = 'added';

    setPackSizes((prev) =>
      prev.map((p) => {
        if (p.id !== packId) return p;

        const existing = p.variants.find(
          (v) => v.color.toLowerCase() === colorKey && v.size.toLowerCase() === sizeTrim.toLowerCase(),
        );

        let colorMeta = p.colors.find((c) => c.name.toLowerCase() === colorKey);
        if (!colorMeta) {
          const linkedImages = images
            .map((img, imgIdx) => ({ img, imgIdx }))
            .filter(({ img }) => (img.colorName || '').trim().toLowerCase() === colorKey)
            .map(({ imgIdx }) => imgIdx);
          colorMeta = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: colorName.trim(),
            value: colorValue || '#000000',
            imageIndices: linkedImages,
          };
        }

        if (existing) {
          result = 'incremented';
          const variants = p.variants.map((v) =>
            v.id === existing.id ? { ...v, inventory: (v.inventory || 0) + addBy } : v,
          );
          return prunePackContentLines({ ...p, variants });
        }

        result = 'added';
        const newVariant = {
          id: `${colorMeta.id}-${sizeTrim}-${Date.now()}`,
          color: colorMeta.name,
          colorValue: colorMeta.value,
          size: sizeTrim,
          customValues: {} as Record<string, string>,
          barcode: '',
          stock: 0,
          // Pieces per package from the add row, never more than the package has room for.
          fixedQuantity: Math.min(
            Math.max(0, perPack || 0),
            Math.max(0, (parseInt(p.quantity, 10) || 0) - p.variants.reduce((sum, v) => sum + (v.fixedQuantity || 0), 0)),
          ),
          inventory: addBy,
          vatRate: '',
          otvRate: '',
          stockCode: '',
          lotInfo: '',
          imageIndices: colorMeta.imageIndices ? [...colorMeta.imageIndices] : [],
        };

        return prunePackContentLines({
          ...p,
          colors: p.colors.some((c) => c.name.toLowerCase() === colorKey)
            ? p.colors
            : [...p.colors, colorMeta],
          sizes: p.sizes.some((s) => s.toLowerCase() === sizeTrim.toLowerCase())
            ? p.sizes
            : [...p.sizes, sizeTrim],
          variants: [...p.variants, newVariant],
        });
      }),
    );
    calculateTotalStockFromVariants();
    return result;
  };

  /** Change fixed qty on a line; returns false if it would exceed pack piece limit. */
  const tryUpdatePackLineQty = (packId: string, variantId: string, nextQty: number): boolean => {
    const pack = packSizes.find((p) => p.id === packId);
    if (!pack) return false;
    const qty = Math.max(0, nextQty);
    if (pack.hasFixedQuantities) {
      const packLimit = Math.max(0, parseInt(pack.quantity || '0', 10) || 0);
      const others = pack.variants.reduce((sum, v) => {
        if (v.id === variantId) return sum;
        return sum + (v.fixedQuantity || 0);
      }, 0);
      if (packLimit > 0 && others + qty > packLimit) {
        return false;
      }
    }
    setPackSizes((prev) =>
      prev.map((p) => {
        if (p.id !== packId) return p;
        const variants = p.variants.map((v) =>
          v.id === variantId ? { ...v, fixedQuantity: qty } : v,
        );
        return prunePackContentLines({ ...p, variants });
      }),
    );
    return true;
  };

  // Add a color to a pack and regenerate variants
  const addPackColor = (packId: string, colorName: string, colorValue: string) => {
    if (!colorName.trim()) return;
    const colorKey = colorName.trim().toLowerCase();
    const linkedImages = images
      .map((img, imgIdx) => ({ img, imgIdx }))
      .filter(({ img }) => (img.colorName || '').trim().toLowerCase() === colorKey)
      .map(({ imgIdx }) => imgIdx);
    
    setPackSizes(prev => prev.map(p => {
      if (p.id === packId) {
        // Check if color already exists
        if (p.colors.some(c => c.name.toLowerCase() === colorKey)) {
          return p;
        }
        
        const newColors = [...p.colors, {
          id: Date.now().toString(),
          name: colorName.trim(),
          value: colorValue || '#000000',
          imageIndices: linkedImages,
        }];
        
        // Regenerate variants with new colors
        const newVariants = generateVariantsForPack(newColors, p.sizes, p.customVariations, p.variants);
        
        return { ...p, colors: newColors, variants: newVariants };
      }
      return p;
    }));
    
    // Update total stock
    calculateTotalStockFromVariants();
  };

  // Remove a color from a pack and regenerate variants
  const removePackColor = (packId: string, colorId: string) => {
    setPackSizes(prev => prev.map(p => {
      if (p.id === packId) {
        const newColors = p.colors.filter(c => c.id !== colorId);
        const removedColor = p.colors.find(c => c.id === colorId);
        
        // Remove variants with this color
        const newVariants = removedColor 
          ? p.variants.filter(v => v.color !== removedColor.name)
          : p.variants;
        
        return { ...p, colors: newColors, variants: newVariants };
      }
      return p;
    }));
    
    calculateTotalStockFromVariants();
  };

  const updatePackColorImages = (packId: string, colorId: string, imageIndices: number[]) => {
    setPackSizes(prev => prev.map(p => {
      if (p.id !== packId) return p;
      const targetColor = p.colors.find(c => c.id === colorId);
      if (!targetColor) return p;
      const updatedColors = p.colors.map(c =>
        c.id === colorId ? { ...c, imageIndices: [...imageIndices] } : c
      );
      const updatedVariants = p.variants.map(v =>
        v.color === targetColor.name ? { ...v, imageIndices: [...imageIndices] } : v
      );
      return { ...p, colors: updatedColors, variants: updatedVariants };
    }));
  };

  // Update sizes for a pack (from comma-separated input)
  const updatePackSizes = (packId: string, sizesInput: string) => {
    setPackSizes(prev => prev.map(p => {
      if (p.id === packId) {
        // Parse sizes from comma-separated input (handle various separators for locale compatibility)
        const newSizes = sizesInput
          .split(/[,،;；\n]+/)
          .map(s => s.trim())
          .filter(s => s !== '');
        
        // Regenerate variants with new sizes
        const newVariants = generateVariantsForPack(p.colors, newSizes, p.customVariations, p.variants);
        
        return { ...p, sizes: newSizes, variants: newVariants };
      }
      return p;
    }));
    
    calculateTotalStockFromVariants();
  };

  // Add a single size to a pack and regenerate variants
  const addPackSize_single = (packId: string, size: string) => {
    if (!size.trim()) return;
    
    setPackSizes(prev => prev.map(p => {
      if (p.id === packId) {
        // Check if size already exists
        if (p.sizes.some(s => s.toLowerCase() === size.toLowerCase())) {
          return p;
        }
        
        const newSizes = [...p.sizes, size.trim()];
        
        // Regenerate variants with new sizes
        const newVariants = generateVariantsForPack(p.colors, newSizes, p.customVariations, p.variants);
        
        return { ...p, sizes: newSizes, variants: newVariants };
      }
      return p;
    }));
    
    calculateTotalStockFromVariants();
  };

  // Remove a single size from a pack and regenerate variants
  const removePackSize_single = (packId: string, sizeToRemove: string) => {
    setPackSizes(prev => prev.map(p => {
      if (p.id === packId) {
        const newSizes = p.sizes.filter(s => s !== sizeToRemove);
        
        // Remove variants with this size
        const newVariants = p.variants.filter(v => v.size !== sizeToRemove);
        
        return { ...p, sizes: newSizes, variants: newVariants };
      }
      return p;
    }));
    
    calculateTotalStockFromVariants();
  };

  // Add a custom variation type to a pack
  const addCustomVariationType = (packId: string, typeName: string) => {
    if (!typeName.trim()) return;
    
    setPackSizes(prev => prev.map(p => {
      if (p.id === packId) {
        // Check if type already exists
        if (p.customVariations.some(cv => cv.type.toLowerCase() === typeName.toLowerCase())) {
          return p;
        }
        
        const newCustomVariations = [...p.customVariations, {
          id: Date.now().toString(),
          type: typeName.trim(),
          values: [],
        }];
        
        return { ...p, customVariations: newCustomVariations };
      }
      return p;
    }));
  };

  // Remove a custom variation type from a pack
  const removeCustomVariationType = (packId: string, variationId: string) => {
    setPackSizes(prev => prev.map(p => {
      if (p.id === packId) {
        const newCustomVariations = p.customVariations.filter(cv => cv.id !== variationId);
        const removedVariation = p.customVariations.find(cv => cv.id === variationId);
        
        // Regenerate variants without this custom variation
        const newVariants = generateVariantsForPack(p.colors, p.sizes, newCustomVariations, []);
        
        return { ...p, customVariations: newCustomVariations, variants: newVariants };
      }
      return p;
    }));
    
    calculateTotalStockFromVariants();
  };

  // Add a value to a custom variation type
  const addCustomVariationValue = (packId: string, variationId: string, value: string) => {
    if (!value.trim()) return;
    
    setPackSizes(prev => prev.map(p => {
      if (p.id === packId) {
        const newCustomVariations = p.customVariations.map(cv => {
          if (cv.id === variationId) {
            // Check if value already exists
            if (cv.values.some(v => v.toLowerCase() === value.toLowerCase())) {
              return cv;
            }
            return { ...cv, values: [...cv.values, value.trim()] };
          }
          return cv;
        });
        
        // Regenerate variants with new custom variation value
        const newVariants = generateVariantsForPack(p.colors, p.sizes, newCustomVariations, p.variants);
        
        return { ...p, customVariations: newCustomVariations, variants: newVariants };
      }
      return p;
    }));
    
    calculateTotalStockFromVariants();
  };

  // Remove a value from a custom variation type
  const removeCustomVariationValue = (packId: string, variationId: string, valueToRemove: string) => {
    setPackSizes(prev => prev.map(p => {
      if (p.id === packId) {
        const newCustomVariations = p.customVariations.map(cv => {
          if (cv.id === variationId) {
            return { ...cv, values: cv.values.filter(v => v !== valueToRemove) };
          }
          return cv;
        });
        
        // Regenerate variants without this value
        const newVariants = generateVariantsForPack(p.colors, p.sizes, newCustomVariations, p.variants);
        
        return { ...p, customVariations: newCustomVariations, variants: newVariants };
      }
      return p;
    }));
    
    calculateTotalStockFromVariants();
  };

  const openImageSelectModal = (packId: string, targetType: 'variant' | 'color', targetId: string) => {
    const pack = packSizes.find(p => p.id === packId);
    let initial: number[] = [];
    if (pack) {
      if (targetType === 'color') {
        const color = pack.colors.find(c => c.id === targetId);
        if (color) initial = color.imageIndices ? [...color.imageIndices] : [];
      } else {
        const variant = pack.variants.find(v => v.id === targetId);
        if (variant) initial = variant.imageIndices ? [...variant.imageIndices] : [];
      }
    }
    setModalSelectedIndices(initial);
    setImageSelectModal({ isOpen: true, packId, targetType, targetId });
  };

  const closeImageSelectModal = () => {
    setImageSelectModal({ isOpen: false, packId: '', targetType: 'variant', targetId: '' });
    setModalSelectedIndices([]);
  };

  const toggleModalImageIndex = (idx: number) => {
    setModalSelectedIndices(prev =>
      prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx].sort((a, b) => a - b)
    );
  };

  const applyImageSelectionFromModal = (imageIndices: number[]) => {
    const { packId, targetType, targetId } = imageSelectModal;
    if (!packId || !targetId) {
      closeImageSelectModal();
      return;
    }
    if (targetType === 'variant') {
      updatePackVariant(packId, targetId, 'imageIndices', imageIndices);
    } else {
      updatePackColorImages(packId, targetId, imageIndices);
    }
    closeImageSelectModal();
  };

  type PackPurchaseMode = 'fixed' | 'mixed';

  const getPackPurchaseMode = (pack: { hasFixedQuantities: boolean }): PackPurchaseMode =>
    pack.hasFixedQuantities ? 'fixed' : 'mixed';

  const setPackPurchaseMode = (packId: string, mode: PackPurchaseMode) => {
    setPackSizes((prev) =>
      prev.map((p) => {
        if (p.id !== packId) return p;
        if (mode === 'fixed') {
          return prunePackContentLines({
            ...p,
            hasFixedQuantities: true,
            allowBuyerMix: false,
            selectableVariationTypes: [],
          });
        }
        return prunePackContentLines({
          ...p,
          hasFixedQuantities: false,
          allowBuyerMix: true,
          selectableVariationTypes: [],
        });
      }),
    );
  };

  // Toggle a variation type as selectable (buyer can choose) vs fixed (predetermined)
  const togglePackSelectableType = (packId: string, type: string) => {
    setPackSizes(prev => prev.map(p => {
      if (p.id === packId) {
        const current = p.selectableVariationTypes || [];
        const next = current.includes(type)
          ? current.filter(t => t !== type)
          : [...current, type];
        return { ...p, selectableVariationTypes: next };
      }
      return p;
    }));
  };

  // Distribute fixed quantities equally among variants (or groups when selectable types exist)
  const distributeFixedQuantitiesEqually = (packId: string) => {
    setPackSizes(prev => prev.map(p => {
      if (p.id === packId && p.variants.length > 0) {
        const packQty = parseInt(p.quantity) || 12;
        const groupData = getFixedDimensionGroups(p);
        
        if (groupData && groupData.selectableTypes.length > 0) {
          // Grouped mode: distribute among fixed dimension groups
          const numGroups = groupData.groups.length;
          const perGroup = Math.floor(packQty / numGroups);
          const remainder = packQty % numGroups;
          
          const groupQtys = new Map<string, number>();
          groupData.groups.forEach((group, idx) => {
            groupQtys.set(group.key, idx < remainder ? perGroup + 1 : perGroup);
          });
          
          const newVariants = p.variants.map(v => {
            const fixedTypes = groupData.fixedTypes;
            const keyParts = fixedTypes.map(type => {
              let value = '';
              if (type === 'color') value = v.color;
              else if (type === 'size') value = v.size;
              else value = v.customValues?.[type] || '';
              return `${type}:${value}`;
            });
            const key = keyParts.join('|');
            return { ...v, fixedQuantity: groupQtys.get(key) || 0 };
          });
          
          return { ...p, variants: newVariants };
        } else {
          // Non-grouped mode
          const perVariant = Math.floor(packQty / p.variants.length);
          const remainder = packQty % p.variants.length;
          
          const newVariants = p.variants.map((v, idx) => ({
            ...v,
            fixedQuantity: idx < remainder ? perVariant + 1 : perVariant,
          }));
          
          return { ...p, variants: newVariants };
        }
      }
      return p;
    }));
  };

  // Clear all fixed quantities for a pack
  const clearFixedQuantities = (packId: string) => {
    setPackSizes(prev => prev.map(p => {
      if (p.id === packId) {
        const newVariants = p.variants.map(v => ({ ...v, fixedQuantity: 0 }));
        return { ...p, variants: newVariants };
      }
      return p;
    }));
  };

  // Pack contents UI: always a plain sum of line pieces (no grouped selectable undercount).
  const getTotalFixedQuantity = (pack: typeof packSizes[0]) => sumLinePieces(pack);

  // Get fixed dimension groups for simplified fixed quantities UI
  const getFixedDimensionGroups = (pack: typeof packSizes[0]) => {
    const selectable = pack.selectableVariationTypes || [];
    if (selectable.length === 0 || !pack.hasFixedQuantities) return null;

    const allTypes = ['color', 'size', ...pack.customVariations.map(cv => cv.type)];
    const fixedTypes = allTypes.filter(t => !selectable.includes(t));
    
    if (fixedTypes.length === 0) return null;

    const groups: Map<string, { key: string; labels: Record<string, string>; variants: typeof pack.variants }> = new Map();
    
    pack.variants.forEach(variant => {
      const keyParts: string[] = [];
      const labels: Record<string, string> = {};
      
      fixedTypes.forEach(type => {
        let value = '';
        if (type === 'color') value = variant.color;
        else if (type === 'size') value = variant.size;
        else value = variant.customValues?.[type] || '';
        
        keyParts.push(`${type}:${value}`);
        labels[type] = value;
      });
      
      const key = keyParts.join('|');
      if (!groups.has(key)) {
        groups.set(key, { key, labels, variants: [] });
      }
      groups.get(key)!.variants.push(variant);
    });

    return {
      fixedTypes: [...fixedTypes].sort((a, b) => a.localeCompare(b, 'en')),
      selectableTypes: selectable,
      groups: Array.from(groups.values()).sort((a, b) => a.key.localeCompare(b.key, 'en')),
    };
  };

  // Update fixed quantity for all variants in a group
  const updateGroupFixedQuantity = (packId: string, groupKey: string, qty: number) => {
    setPackSizes(prev => prev.map(p => {
      if (p.id === packId) {
        const groupData = getFixedDimensionGroups(p);
        if (!groupData) return p;
        
        const group = groupData.groups.find(g => g.key === groupKey);
        if (!group) return p;
        
        const variantIds = new Set(group.variants.map(v => v.id));
        const newVariants = p.variants.map(v => 
          variantIds.has(v.id) ? { ...v, fixedQuantity: qty } : v
        );
        return { ...p, variants: newVariants };
      }
      return p;
    }));
  };

  // Get the fixed quantity for a group
  const getGroupFixedQuantity = (group: { variants: typeof packSizes[0]['variants'] }) => {
    return group.variants[0]?.fixedQuantity || 0;
  };

  // Update a field for all variants in a group (Barcode, Stock, VAT, etc.)
  const updateGroupVariants = (packId: string, groupKey: string, field: string, value: unknown) => {
    setPackSizes(prev => prev.map(p => {
      if (p.id === packId) {
        const groupData = getFixedDimensionGroups(p);
        if (!groupData) return p;
        const group = groupData.groups.find(g => g.key === groupKey);
        if (!group) return p;
        const variantIds = new Set(group.variants.map(v => v.id));
        const newVariants = p.variants.map(v =>
          variantIds.has(v.id) ? { ...v, [field]: value } : v
        );
        return { ...p, variants: newVariants };
      }
      return p;
    }));
  };

  // Generate variants for a pack (Color × Size × Custom combinations)
  const generateVariantsForPack = (
    colors: Array<{ id: string; name: string; value: string; imageIndices: number[] }>,
    sizes: string[],
    customVariations: Array<{ id: string; type: string; values: string[] }>,
    existingVariants: typeof packSizes[0]['variants']
  ) => {
    if (colors.length === 0 || sizes.length === 0) {
      return [];
    }

    const newVariants: typeof packSizes[0]['variants'] = [];

    // Generate all custom variation combinations
    const generateCustomCombinations = (
      variations: Array<{ type: string; values: string[] }>,
      index: number = 0,
      current: Record<string, string> = {}
    ): Record<string, string>[] => {
      if (variations.length === 0) return [{}];
      if (index >= variations.length) return [current];
      
      const variation = variations[index];
      if (variation.values.length === 0) {
        return generateCustomCombinations(variations, index + 1, current);
      }
      
      const results: Record<string, string>[] = [];
      for (const value of variation.values) {
        const newCurrent = { ...current, [variation.type]: value };
        results.push(...generateCustomCombinations(variations, index + 1, newCurrent));
      }
      return results;
    };

    const customCombinations = generateCustomCombinations(customVariations);

    for (const color of colors) {
      for (const size of sizes) {
        for (const customCombo of customCombinations) {
          // Check if variant already exists to preserve its data
          const existing = existingVariants.find(
            v => v.color === color.name && 
                 v.size === size && 
                 JSON.stringify(v.customValues) === JSON.stringify(customCombo)
          );

          if (existing) {
            newVariants.push(existing);
          } else {
            newVariants.push({
              id: `${color.id}-${size}-${JSON.stringify(customCombo)}-${Date.now()}-${Math.random()}`,
              color: color.name,
              colorValue: color.value,
              size: size,
              customValues: customCombo,
              barcode: '',
              stock: 0,
              fixedQuantity: 0,
              vatRate: '',
              otvRate: '',
              stockCode: '',
              lotInfo: '',
              imageIndices: color.imageIndices ? [...color.imageIndices] : [],
            });
          }
        }
      }
    }

    return newVariants;
  };

  // Update a specific variant field
  const updatePackVariant = (packId: string, variantId: string, field: string, value: any) => {
    setPackSizes(prev => prev.map(p => {
      if (p.id === packId) {
        return {
          ...p,
          variants: p.variants.map(v => 
            v.id === variantId ? { ...v, [field]: value } : v
          )
        };
      }
      return p;
    }));
    
    if (field === 'stock') {
      calculateTotalStockFromVariants();
    }
  };

  // Remove a specific variant
  const removePackVariant = (packId: string, variantId: string) => {
    setPackSizes(prev => prev.map(p => {
      if (p.id === packId) {
        return {
          ...p,
          variants: p.variants.filter(v => v.id !== variantId)
        };
      }
      return p;
    }));
    
    calculateTotalStockFromVariants();
  };

  // Calculate total stock from all pack variants
  const inventoryTotal = useMemo(() => {
    let any = false;
    let total = 0;
    for (const p of packSizes) for (const v of p.variants) if (v.inventory != null) { any = true; total += v.inventory || 0; }
    return any ? String(total) : null;
  }, [packSizes]);
  useEffect(() => {
    if (inventoryTotal != null) setFormData((prev) => (prev.stockQuantity === inventoryTotal ? prev : { ...prev, stockQuantity: inventoryTotal }));
  }, [inventoryTotal]);

  const calculateTotalStockFromVariants = () => {
    setTimeout(() => {
      setPackSizes(currentPacks => {
        const hasVariants = currentPacks.some(p => p.variants.length > 0);
        if (!hasVariants) {
          return currentPacks;
        }

        let totalStock = 0;
        currentPacks.forEach(pack => {
          pack.variants.forEach(variant => {
            totalStock += variant.stock || 0;
          });
        });

        // Only override manual stock when variants exist
        setFormData(prev => ({ ...prev, stockQuantity: totalStock.toString() }));

        return currentPacks;
      });
    }, 0);
  };

  // Variant Color Preset: only colors tagged on product images
  const imageColors = (() => {
    const seen = new Set<string>();
    const list: { name: string; value: string }[] = [];
    for (const img of images) {
      const name = (img.colorName || '').trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({ name, value: img.colorValue || '#000000' });
    }
    return list;
  })();

  const addProductDetail = () => {
    setProductDetails(prev => [...prev, {
      id: Date.now().toString(),
      key: '',
      value: '',
    }]);
  };

  const removeProductDetail = (id: string) => {
    setProductDetails(prev => prev.filter(d => d.id !== id));
  };

  const updateProductDetail = (id: string, field: 'key' | 'value', value: string) => {
    setProductDetails(prev => prev.map(d => d.id === id ? { ...d, [field]: value } : d));
  };

  // Validates the required fields before calling the API. Returns the tab to
  // focus and a clear, field-specific message, or null when the form is valid.
  const validateProductForm = (): { tab: string; message: string } | null => {
    if (!formData.name.trim()) {
      return { tab: 'basic', message: 'Product name is required.' };
    }
    if (!formData.categoryId) {
      return { tab: 'basic', message: 'Please select a category for this product.' };
    }
    // A draft saves whatever has been typed so far. The completeness rules
    // (descriptions, prices, stock, full packages) apply when the product goes live.
    const live = formData.status === 'active';
    if (live && formData.shortDescription.trim().length < MIN_SHORT_DESC) {
      return { tab: 'basic', message: `Add a short description (at least ${MIN_SHORT_DESC} characters) so buyers know what the product is.` };
    }
    if (live && formData.description.trim().length < MIN_FULL_DESC) {
      return { tab: 'basic', message: `Add a full description (at least ${MIN_FULL_DESC} characters): material, sizes, colours, what is in a pack.` };
    }

    const wholesalePrice = parseFloat(formData.wholesalePrice);
    if (live && (!formData.wholesalePrice.trim() || isNaN(wholesalePrice) || wholesalePrice <= 0)) {
      return { tab: 'pricing', message: 'Wholesale price is required and must be greater than 0.' };
    }

    const minOrderQty = parseInt(formData.minOrderQuantity, 10);
    if (live && (isNaN(minOrderQty) || minOrderQty < 1)) {
      return { tab: 'pricing', message: 'Minimum order quantity is required and must be at least 1.' };
    }

    // Mixed packs track inventory on variant.stock; fixed-only packs use product stockQuantity.
    const hasStockDrivenVariants = packSizes.some(
      (p) => p.variants.length > 0 && (!p.hasFixedQuantities || p.allowBuyerMix),
    );
    const variantStockTotal = packSizes.reduce(
      (sum, pack) => sum + pack.variants.reduce((s, v) => s + (Number(v.stock) || 0), 0),
      0,
    );
    const totalStock = hasStockDrivenVariants
      ? variantStockTotal
      : parseInt(formData.stockQuantity, 10) || 0;

    if (!hasStockDrivenVariants && formData.stockQuantity.trim()) {
      const stock = parseInt(formData.stockQuantity, 10);
      if (isNaN(stock) || stock < 0) {
        return { tab: 'pricing', message: 'Stock quantity must be 0 or a positive number.' };
      }
    }

    // When MOQ is set above the default, total stock must cover at least 4 orders
    if (live && minOrderQty > 1) {
      const minStockRequired = minOrderQty * 4;
      if (totalStock < minStockRequired) {
        return {
          tab: hasStockDrivenVariants ? 'pack-sizes' : 'pricing',
          message: `Total stock must be at least 4× your MOQ (${minStockRequired} pcs for MOQ ${minOrderQty}). Current stock: ${totalStock}.`,
        };
      }
    }

    if (formData.salePercentage.trim()) {
      const sale = parseFloat(formData.salePercentage);
      if (isNaN(sale) || sale < 0 || sale > 100) {
        return { tab: 'pricing', message: 'Sale percentage must be between 0 and 100.' };
      }
    }

    if (formData.retailPrice.trim()) {
      const retail = parseFloat(formData.retailPrice);
      if (isNaN(retail) || retail < 0) {
        return { tab: 'pricing', message: 'Retail price must be 0 or a positive number.' };
      }
    }

    if (formData.vatRate.trim()) {
      const vat = parseFloat(formData.vatRate);
      if (isNaN(vat) || vat < 0 || vat > 100) {
        return { tab: 'pricing', message: 'VAT rate must be between 0 and 100.' };
      }
    }

    for (let i = 0; i < packSizes.length; i++) {
      const pack = packSizes[i];
      const packName = pack.label?.trim() ? `"${pack.label.trim()}"` : `#${i + 1}`;

      const qty = parseInt(pack.quantity, 10);
      if (live && (isNaN(qty) || qty < 1)) {
        return { tab: 'pack-sizes', message: `Pack ${packName} needs pieces in 1 package of at least 1.` };
      }

      const packPrice = parseFloat(pack.packPrice);
      if (live && (!pack.packPrice?.trim() || isNaN(packPrice) || packPrice <= 0)) {
        return { tab: 'pack-sizes', message: `Pack ${packName} needs a pack price greater than 0.` };
      }

      if (live && pack.hasFixedQuantities) {
        const byColour = new Map<string, number>();
        for (const line of pack.variants) {
          if ((line.fixedQuantity || 0) <= 0 && (line.inventory || 0) <= 0) continue;
          byColour.set(line.color, (byColour.get(line.color) || 0) + (line.fixedQuantity || 0));
        }
        for (const [colour, sum] of byColour) {
          if (sum !== qty) {
            return {
              tab: 'pack-sizes',
              message: `Pack ${packName}: the ${colour} package has ${sum} of ${qty} pieces. Each colour's “In 1 package” must add up to ${qty}.`,
            };
          }
        }
      }

      for (let v = 0; v < pack.variants.length; v++) {
        const variant = pack.variants[v];
        if (variant.stock < 0 || isNaN(variant.stock)) {
          return {
            tab: 'pack-sizes',
            message: `A variant in pack ${packName} has an invalid stock value.`,
          };
        }
      }
    }

    return null;
  };

  const handleSubmit = async (e?: React.FormEvent): Promise<boolean> => {
    e?.preventDefault();

    const validationError = validateProductForm();
    if (validationError) {
      setActiveTab(validationError.tab);
      setError(validationError.message);
      return false;
    }

    // Going live is a one-click public change, so ask first.
    if (formData.status === 'active' && loadedStatus.current !== 'active' && !publishConfirmed.current) {
      setConfirmPublish(true);
      return false;
    }
    publishConfirmed.current = false;

    try {
      setSubmitting(true);
      setError('');

      const token = tokenStorage.getAccessToken();
      if (!token) {
        router.push('/auth/login');
        return false;
      }

      // Convert manual product details array to JSON object
      const manualProductDetails = productDetails.reduce((acc, detail) => {
        if (detail.key && detail.value) {
          acc[detail.key] = detail.value;
        }
        return acc;
      }, {} as Record<string, string>);

      // Merge category-specific product details with manual product details
      // Category-specific details (from filters) are already structured in categoryProductDetails
      const productDetailsJson: Record<string, string | string[]> = {
        ...manualProductDetails,
        ...categoryProductDetails,
      };

      // First, upload any new images and get their URLs
      const newImagesToUpload = images.filter(img => img.file);
      const uploadedImageUrls: { url: string; displayOrder: number; colorName: string; colorValue: string }[] = [];

      for (let i = 0; i < newImagesToUpload.length; i++) {
        const image = newImagesToUpload[i];
        if (image.file) {
          try {
            const result = await productsApi.uploadProductImage(
              productId,
              image.file,
              image.displayOrder,
              token
            ) as { url?: string };
            if (result && result.url) {
              uploadedImageUrls.push({
                url: result.url,
                displayOrder: image.displayOrder,
                colorName: image.colorName || '',
                colorValue: image.colorValue || '',
              });
            }
          } catch (uploadError: any) {
            console.error(`Failed to upload image ${i + 1}:`, uploadError);
          }
        }
      }

      // Build the final images array combining existing and newly uploaded images
      const existingImages = images.filter(img => !img.file && img.url);
      const allImages = [
        ...existingImages.map((img) => ({
          imageUrl: img.url,
          altText: '',
          displayOrder: img.displayOrder,
          isPrimary: img.isPrimary,
          colorName: img.colorName || undefined,
          colorValue: img.colorValue || undefined,
        })),
        ...uploadedImageUrls.map((img) => ({
          imageUrl: img.url,
          altText: '',
          displayOrder: img.displayOrder,
          isPrimary: img.displayOrder === 0,
          colorName: img.colorName || undefined,
          colorValue: img.colorValue || undefined,
        })),
      ]
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((img, idx) => ({ ...img, isPrimary: idx === 0 }));

      // Prepare product data for API
      const productData: any = {
        name: formData.name,
        slug: formData.slug || generateSlug(formData.name),
        sku: formData.sku || undefined,
        description: formData.description || undefined,
        shortDescription: formData.shortDescription || undefined,
        categoryId: formData.categoryId,
        subcategoryId: formData.subcategoryId || undefined,
        wholesalePrice: parseFloat(formData.wholesalePrice) || 0,
        salePercentage: formData.salePercentage ? parseInt(formData.salePercentage) : undefined,
        retailPrice: formData.retailPrice ? parseFloat(formData.retailPrice) : undefined,
        barcode: formData.barcode || undefined,
        vatRate: formData.vatRate ? parseFloat(formData.vatRate) : undefined,
        modelCode: formData.modelCode || undefined,
        minOrderQuantity: parseInt(formData.minOrderQuantity) || 1,
        minOrderAmount: null,
        stockQuantity: parseInt(formData.stockQuantity, 10) >= 0 ? parseInt(formData.stockQuantity, 10) : 0,
        trackInventory: formData.trackInventory,
        lowStockThreshold: formData.lowStockThreshold ? parseInt(formData.lowStockThreshold) : undefined,
        shippingInfo: formData.shippingInfo || undefined,
        isShippingFree: formData.isShippingFree,
        shippingCost: formData.shippingCost ? parseFloat(formData.shippingCost) : undefined,
        estimatedDeliveryDays: formData.estimatedDeliveryDays ? parseInt(formData.estimatedDeliveryDays) : undefined,
        productDetails: Object.keys(productDetailsJson).length > 0 ? productDetailsJson : undefined,
        metaTitle: formData.metaTitle || undefined,
        metaDescription: formData.metaDescription || undefined,
        metaKeywords: formData.metaKeywords || undefined,
        status: formData.status || 'draft',
        isFeatured: false,
        condition: 'new',
        // Include images in update payload
        images: allImages.length > 0 ? allImages : undefined,
        // Include pack sizes with Trendyol-style variants
        packSizes: packSizes.map((p, idx) => ({
          label: (p.label || '').trim() || `${parseInt(p.quantity, 10) || 1} pieces`,
          quantity: parseInt(p.quantity) || 1,
          packPrice: parseFloat(p.packPrice) || 0,
          unitPrice: (parseFloat(p.packPrice) || 0) / (parseInt(p.quantity) || 1),
          isPopular: p.isPopular,
          isBestValue: p.isBestValue,
          isAvailable: p.isAvailable,
          hasFixedQuantities: p.hasFixedQuantities,
          allowBuyerMix: Boolean(p.allowBuyerMix),
          // Fixed packs: one package per colour — buyers pick the colour, the size mix is fixed.
          selectableVariationTypes: p.hasFixedQuantities ? ['color'] : undefined,
          colorExtraPrices: Object.fromEntries(
            Object.entries(p.colorExtraPrices || {})
              .filter(
                ([name, val]) =>
                  p.colors.some((c) => c.name === name) &&
                  isLuxuryColorName(name) &&
                  parseFloat(val) > 0,
              )
              .map(([name, val]) => [name, parseFloat(val)]),
          ),
          displayOrder: idx,
          // New Trendyol-style variants (Color × Size combinations)
          variants: p.variants.length > 0 ? p.variants.map((v, vIdx) => ({
            color: v.color,
            colorValue: v.colorValue || undefined,
            size: v.size,
            customValues: v.customValues && Object.keys(v.customValues).length > 0 ? v.customValues : undefined,
            barcode: v.barcode || undefined,
            stock: v.stock || 0,
            fixedQuantity: p.hasFixedQuantities ? (v.fixedQuantity || 0) : undefined,
            inventory: v.inventory ?? null,
            vatRate: v.vatRate ? parseFloat(v.vatRate) : undefined,
            otvRate: v.otvRate ? parseFloat(v.otvRate) : undefined,
            stockCode: v.stockCode || undefined,
            lotInfo: v.lotInfo || undefined,
            // The photos tagged with this colour (positions change when the main photo moves or a photo is deleted).
            imageIndices: (() => {
              const colorKey = (v.color || '').trim().toLowerCase();
              const tagged = colorKey
                ? images
                    .map((img, imgIdx) => ({ img, imgIdx }))
                    .filter(({ img }) => (img.colorName || '').trim().toLowerCase() === colorKey)
                    .map(({ imgIdx }) => imgIdx)
                : [];
              return tagged.length ? tagged : v.imageIndices ?? [];
            })(),
            displayOrder: vIdx,
          })) : undefined,
        })),
      };

      // Remove undefined values
      Object.keys(productData).forEach(key => {
        if (productData[key] === undefined) {
          delete productData[key];
        }
      });

      // Debug: Log stock value being sent to API
      console.log('[EditProduct] Submitting stockQuantity:', productData.stockQuantity, 'from formData:', formData.stockQuantity);
      console.log('[EditProduct] packSizes count:', productData.packSizes?.length, 'hasVariants:', productData.packSizes?.some((p: any) => p.variants && p.variants.length > 0));

      // Update product via Redux thunk
      await dispatch(updateProduct({ productId, data: productData, accessToken: token })).unwrap();

      setSuccess(true);
      setError('');
      markSaved();
      // Saved from the 'unsaved changes' dialog: it navigates for us.
      if (saveOnly.current) return true;
      // Published, or saved on the last tab: back to the products list.
      const at = tabs.findIndex((t) => t.id === activeTab);
      const justPublished = formData.status === 'active' && loadedStatus.current !== 'active';
      loadedStatus.current = formData.status;
      if (justPublished || at === tabs.length - 1) {
        router.push('/wholesale/dashboard/products');
        return true;
      }
      // Otherwise move on to the next tab.
      if (at >= 0 && at < tabs.length - 1) {
        setActiveTab(tabs[at + 1].id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return true;
    } catch (err: any) {
      console.error('Error updating product:', err);
      // The update thunk rejects via `rejectWithValue(message)`, so `.unwrap()`
      // throws the raw message string here — `getApiErrorMessage` surfaces the
      // real reason instead of a generic fallback.
      setError(getApiErrorMessage(err, 'Failed to update product. Please try again.'));
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const saveOnly = useRef(false);
  const { markSaved, dialog: unsavedDialog } = useUnsavedChangesGuard({
    ready: mounted && !loading,
    snapshot: JSON.stringify({
      formData,
      packSizes,
      productDetails,
      categoryProductDetails,
      images: images.map((img: any) => img.url || img.preview || img.name || ''),
    }),
    onSave: async () => {
      saveOnly.current = true;
      try {
        return await handleSubmit();
      } finally {
        saveOnly.current = false;
      }
    },
  });

  const tabs = [
    { id: 'basic', label: 'Basic Information', icon: 'basic' as const },
    { id: 'pricing', label: 'Pricing & Inventory', icon: 'pricing' as const },
    { id: 'pack-sizes', label: 'Packs', icon: 'packs' as const },
    { id: 'shipping', label: 'Shipping & Details', icon: 'shipping' as const },
    { id: 'seo', label: 'SEO & Settings', icon: 'seo' as const },
  ];

  const TabIcon = ({ name }: { name: (typeof tabs)[number]['icon'] }) => {
    const p = {
      className: 'h-4 w-4 shrink-0',
      fill: 'none' as const,
      stroke: 'currentColor',
      viewBox: '0 0 24 24',
      strokeWidth: 1.8,
      strokeLinecap: 'round' as const,
      strokeLinejoin: 'round' as const,
      'aria-hidden': true as const,
    };
    switch (name) {
      case 'basic':
        return <svg {...p}><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></svg>;
      case 'pricing':
        return <svg {...p}><path d="M12 3v18M8 8.5c0-1.7 1.8-3 4-3s4 1.3 4 3-1.8 3-4 3-4 1.3-4 3 1.8 3 4 3 4-1.3 4-3" /></svg>;
      case 'packs':
        return <svg {...p}><path d="m3.5 8 8.5-4 8.5 4-8.5 4z" /><path d="M3.5 8v8l8.5 4 8.5-4V8M12 12v8" /></svg>;
      case 'shipping':
        return <svg {...p}><path d="M3 7h11v10H3zM14 10h4l3 3v4h-7V10z" /><circle cx="7" cy="18.5" r="1.5" /><circle cx="17" cy="18.5" r="1.5" /></svg>;
      default:
        return <svg {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></svg>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex">
        <DashboardSidebar />
        <main className="flex-1 lg:ml-64 overflow-y-auto">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#18181B]"></div>
              <p className="mt-4 text-sm text-[#64748B]">Loading product...</p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!hasBrand) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex">
        <DashboardSidebar />
        <main className="flex-1 lg:ml-64 overflow-y-auto">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="bg-white rounded-xl border border-red-200 p-6">
              <div className="flex items-center gap-3 mb-4">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h3 className="text-lg font-semibold text-[#0F172A]">Access Denied</h3>
              </div>
              <p className="text-sm text-[#64748B] mb-4">{error || 'You must have an approved brand to edit products.'}</p>
              <Link href="/wholesale/dashboard/settings" className="inline-flex items-center px-4 py-2 bg-[#18181B] text-white rounded-lg hover:bg-[#0F172A] transition-colors">
                Register Brand
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      <DashboardSidebar />

      <main className="flex-1 lg:ml-64 overflow-y-auto">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Page Header */}
          <div className="mb-6">
            <div className="flex items-center gap-4 mb-4">
              <Link href="/wholesale/dashboard/products" className="text-[#64748B] hover:text-[#0F172A] transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </Link>
              <div>
                <h2 className="text-2xl font-semibold text-[#0F172A] mb-1">Edit Product</h2>
                <p className="text-sm text-[#64748B]">Update product information</p>
              </div>
            </div>
          </div>

          {/* Error/Success Messages */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
              <svg className="w-5 h-5 text-red-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-6 bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
              <svg className="w-5 h-5 text-green-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <p className="text-sm text-green-700">Product updated successfully!</p>
            </div>
          )}

          {unsavedDialog}
          <ConfirmDialog
            open={confirmPublish}
            title="Publish this product?"
            text={'Your listing goes live in the wholesale catalogue right away. Our team reviews new listings and may take one down if it breaks the rules.'}
            confirmLabel="Publish now"
            onCancel={() => setConfirmPublish(false)}
            onConfirm={() => {
              publishConfirmed.current = true;
              setConfirmPublish(false);
              formRef.current?.requestSubmit();
            }}
          />
          <form ref={formRef} onSubmit={handleSubmit}>
            {/* Tabs */}
            <div className="mb-6 rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
              <div className="overflow-hidden rounded-t-2xl border-b border-[#EEF2F7] bg-[#F8FAFC]">
                <div className="flex overflow-x-auto">
                  {tabs.map((tab, index) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-2 px-4 py-3.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap sm:px-5 ${
                        activeTab === tab.id
                          ? 'border-[#0F172A] bg-white text-[#0F172A]'
                          : 'border-transparent text-[#64748B] hover:text-[#0F172A] hover:border-gray-300'
                      }`}
                    >
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${
                          activeTab === tab.id ? 'bg-[#0F172A] text-white' : 'bg-white text-[#64748B] ring-1 ring-[#E2E8F0]'
                        }`}
                      >
                        <TabIcon name={tab.icon} />
                      </span>
                      <span className="hidden sm:inline">{tab.label}</span>
                      <span className="sm:hidden">{index + 1}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Tab Content */}
              <div className="p-6">
                {/* Basic Information Tab */}
                {activeTab === 'basic' && (
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-[#0F172A] mb-2">
                        Product Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => handleBasicChange('name', e.target.value)}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                        placeholder="e.g., Premium Cotton T-Shirt"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#0F172A] mb-2">
                        Slug
                      </label>
                      <input
                        type="text"
                        value={formData.slug}
                        onChange={(e) => handleBasicChange('slug', e.target.value)}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                        placeholder="premium-cotton-t-shirt"
                      />
                      <p className="mt-1 text-xs text-[#64748B]">Auto-generated from product name. Can be customized.</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#0F172A] mb-2">
                        SKU (Stock Keeping Unit)
                      </label>
                      <input
                        type="text"
                        value={formData.sku}
                        onChange={(e) => handleBasicChange('sku', e.target.value)}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                        placeholder="e.g., FSH-1234"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-[#0F172A] mb-2">
                          Category <span className="text-red-500">*</span>
                        </label>
                        <CategorySelect
                          value={formData.categoryId}
                          onChange={(value) => handleBasicChange('categoryId', value)}
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-[#0F172A] mb-2">
                          Subcategory
                          <span className="text-[#64748B] font-normal ml-1">(optional)</span>
                        </label>
                        <SubcategorySelect
                          categoryId={formData.categoryId}
                          value={formData.subcategoryId}
                          onChange={(value) => handleBasicChange('subcategoryId', value)}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                        Short description <span className="text-red-500">*</span>
                      </label>
                      <p className="mb-2 text-xs text-[#64748B]">One or two sentences buyers see first, at the top of the product page.</p>
                      <textarea
                        value={formData.shortDescription}
                        onChange={(e) => handleBasicChange('shortDescription', e.target.value)}
                        rows={2}
                        maxLength={500}
                        className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-[#0F172A] focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#18181B]"
                        placeholder="e.g. Men's suede sneakers with a rubber sole. Sold in packs of 8 pairs, sizes 40–44."
                      />
                      <p className={`mt-1 text-xs ${formData.shortDescription.trim().length >= MIN_SHORT_DESC ? 'text-emerald-600' : 'text-[#64748B]'}`}>
                        {formData.shortDescription.trim().length}/500 · at least {MIN_SHORT_DESC} characters
                      </p>
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-[#0F172A]">
                        Full description <span className="text-red-500">*</span>
                      </label>
                      <p className="mb-2 text-xs text-[#64748B]">
                        Write a short paragraph about the product: material, sizes and fit, colours, what is in a pack, care, and where it is made.
                      </p>
                      <textarea
                        value={formData.description}
                        onChange={(e) => handleBasicChange('description', e.target.value)}
                        rows={6}
                        className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm leading-relaxed text-[#0F172A] focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#18181B]"
                        placeholder="e.g. These men's sneakers have a genuine suede upper and a soft rubber sole for all-day comfort. They fit true to size and come in sizes 40–44, in Stone and Black. Each pack holds 8 pairs (1×40, 2×41, 2×42, 2×43, 1×44). Brush clean only — do not machine wash. Made in Türkiye."
                      />
                      <p className={`mt-1 text-xs ${formData.description.trim().length >= MIN_FULL_DESC ? 'text-emerald-600' : 'text-[#64748B]'}`}>
                        {formData.description.trim().length} characters · at least {MIN_FULL_DESC}
                      </p>
                    </div>
                  </div>
                )}

                {/* Pricing & Inventory Tab */}
                {activeTab === 'pricing' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="flex items-center gap-1.5 text-sm font-medium text-[#0F172A] mb-2">
                          Wholesale Single Unit Price <span className="text-red-500">*</span>
                          <FieldHelpTip label="What is Wholesale Single Unit Price?">
                            The price you sell one item to a shop. This is what wholesale buyers pay you.
                          </FieldHelpTip>
                        </label>
                        <NumberStepper
                          required
                          min={0}
                          step={0.01}
                          prefix="₺"
                          value={formData.wholesalePrice}
                          onChange={(v) => handleBasicChange('wholesalePrice', v)}
                          placeholder="0.00"
                        />
                        <p className="mt-1 text-xs text-[#64748B]">Base price per single unit</p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-[#0F172A] mb-2">
                          Sale Percentage (%)
                        </label>
                        <NumberStepper
                          min={0}
                          max={100}
                          step={1}
                          suffix="%"
                          value={formData.salePercentage}
                          onChange={(v) => handleBasicChange('salePercentage', v)}
                          placeholder="0"
                        />
                        <p className="mt-1 text-xs text-[#64748B]">Enter discount percentage (e.g., 10 for 10% off)</p>
                      </div>
                    </div>

                    {/* New Retail Pricing Fields */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="flex items-center gap-1.5 text-sm font-medium text-[#0F172A] mb-2">
                          Retail Price
                          <FieldHelpTip label="What is Retail Price?">
                            Suggested price for shops to sell to normal customers. Optional — wholesale buyers do not pay this.
                          </FieldHelpTip>
                        </label>
                        <NumberStepper
                          min={0}
                          step={0.01}
                          prefix="₺"
                          value={formData.retailPrice}
                          onChange={(v) => handleBasicChange('retailPrice', v)}
                          placeholder="0.00"
                        />
                        <p className="mt-1 text-xs text-[#64748B]">Suggested retail price for end customers</p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-[#0F172A] mb-2">
                          VAT Rate (%)
                        </label>
                        <NumberStepper
                          min={0}
                          max={100}
                          step={0.01}
                          suffix="%"
                          value={formData.vatRate}
                          onChange={(v) => handleBasicChange('vatRate', v)}
                          placeholder="0"
                        />
                        <p className="mt-1 text-xs text-[#64748B]">
                          {autoVat
                            ? String(autoVat.rate) === formData.vatRate
                              ? `Set automatically: ${autoVat.reason} (${autoVat.rate}%).`
                              : `Suggested for this category: ${autoVat.rate}% (${autoVat.reason}).`
                            : 'Pick a category and the Turkish KDV rate is filled in for you.'}
                        </p>
                      </div>
                    </div>

                    {/* Barcode and Model Code */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-[#0F172A] mb-2">
                          Barcode
                        </label>
                        <input
                          type="text"
                          value={formData.barcode}
                          onChange={(e) => handleBasicChange('barcode', e.target.value)}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                          placeholder="e.g., 1234567890123"
                        />
                        <p className="mt-1 text-xs text-[#64748B]">Product barcode (EAN, UPC, etc.)</p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-[#0F172A] mb-2">
                          Model Code
                        </label>
                        <input
                          type="text"
                          value={formData.modelCode}
                          onChange={(e) => handleBasicChange('modelCode', e.target.value)}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                          placeholder="e.g., MDL-2024-001"
                        />
                        <p className="mt-1 text-xs text-[#64748B]">Manufacturer model or style code</p>
                      </div>
                    </div>

                    {packSizes.length > 0 ? null : (
                      <div className="max-w-md">
                        <label className="flex items-center gap-1.5 text-sm font-medium text-[#0F172A] mb-2">
                          Minimum Order Quantity (MOQ)
                          <FieldHelpTip label="What is Minimum Order Quantity?">
                            Smallest number of pieces a buyer can order. They can buy more, but not less. Leave at 1 if you do not need a special minimum.
                          </FieldHelpTip>
                        </label>
                        <NumberStepper
                          min={1}
                          step={1}
                          value={formData.minOrderQuantity}
                          onChange={(v) => handleBasicChange('minOrderQuantity', v)}
                          placeholder="1"
                        />
                        {parseInt(formData.minOrderQuantity, 10) > 1 ? (
                          <p className="mt-2 text-xs text-[#475569]">
                            Your total product stock must be at least{' '}
                            <span className="font-semibold text-[#0F172A]">
                              4× this MOQ ({(parseInt(formData.minOrderQuantity, 10) || 0) * 4} pcs)
                            </span>
                            .
                          </p>
                        ) : (
                          <p className="mt-1 text-xs text-[#64748B]">
                            Leave at 1 if you do not need a special minimum. If you set a higher MOQ, stock must be at least 4× that amount.
                          </p>
                        )}
                      </div>
                    )}

                  </div>
                )}

                {/* Photos are added per colour in the colours table (Packs). Only photos without a colour are shown here (e.g. from older products). */}
                {activeTab === 'pack-sizes' && images.some((img) => !img.colorName) && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                    <p className="text-sm font-semibold text-[#0F172A]">Photos without a colour</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#64748B]">
                      These photos are not linked to a colour. Keep them as extra photos or delete them. New photos are added with “Add photos” next to each colour in the table below.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-3 pt-1.5">
                      {images.map((img, index) =>
                        img.colorName ? null : (
                          <PhotoThumb
                            key={img.url}
                            url={img.url}
                            isMain={img.isPrimary}
                            size="h-16 w-16"
                            onRemove={() => removeImage(index)}
                            onMakeMain={() => makeMainImage(index)}
                          />
                        ),
                      )}
                    </div>
                  </div>
                )}

                {/* Pack Sizes Tab */}
                {activeTab === 'pack-sizes' && (
                  <div className="space-y-6">
                    {!mounted ? (
                      <div className="py-16 text-center text-[#64748B] text-sm">
                        Loading variations…
                      </div>
                    ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-[#0F172A] mb-1">Product Packs</h3>
                        <p className="text-xs text-[#64748B]">Set pack price, then add color + size + pieces for what is inside each pack</p>
                      </div>
                      <button
                        type="button"
                        onClick={addPackSize}
                        className="px-4 py-2 bg-[#18181B] text-white text-sm font-medium rounded-xl hover:bg-[#0F172A] transition-colors"
                      >
                        Add Pack
                      </button>
                    </div>

                    {packSizes.length === 0 ? (
                      <div className="text-center py-12 bg-gray-50 rounded-xl border border-gray-200">
                        <p className="text-sm text-[#64748B]">No packs added yet</p>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {packSizes.map((pack, packIndex) => (
                          <div key={`${pack.id}-${pack.hasFixedQuantities}`} className="border border-gray-200 rounded-xl overflow-hidden">
                            <div className="bg-gray-50 px-4 py-3 flex items-center justify-between border-b border-gray-200">
                              <h4 className="text-sm font-semibold text-[#0F172A]">Pack {packIndex + 1}</h4>
                              <button
                                type="button"
                                onClick={() => removePackSize(pack.id)}
                                className="text-red-600 hover:text-red-700 text-sm font-medium"
                              >
                                Remove Pack
                              </button>
                            </div>

                            <div className="p-4 space-y-4">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5">
                                  <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
                                    {pack.hasFixedQuantities ? 'Pieces in 1 package' : 'Minimum products per order'}
                                  </label>
                                  <NumberStepper
                                    min={1}
                                    step={1}
                                    value={pack.quantity}
                                    onChange={(v) => {
                                      updatePackSize(pack.id, 'quantity', v);
                                      // Flexible: this is the minimum order, in pieces.
                                      if (!pack.hasFixedQuantities) handleBasicChange('minOrderQuantity', String(Math.max(1, parseInt(v, 10) || 1)));
                                    }}
                                    placeholder="12"
                                  />
                                  <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
                                    {pack.hasFixedQuantities
                                      ? 'How many pieces are inside one package (per colour).'
                                      : 'The least number of products a buyer must choose in total, in any sizes and colours.'}
                                  </p>
                                </div>
                                {(() => {
                                  const qty = Math.max(1, parseInt(pack.quantity || '1', 10) || 1);
                                  const unit = parseFloat(formData.wholesalePrice) || 0;
                                  const regular = unit * qty;
                                  const custom = Boolean(editingPackPriceIds[pack.id]);
                                  const price = parseFloat(pack.packPrice || '0') || 0;
                                  const diff = price - regular;
                                  const pct = regular > 0 ? Math.round((diff / regular) * 100) : 0;
                                  const tl = (n: number) =>
                                    `₺${n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                                  return (
                                    <div className={`rounded-xl border p-3.5 ${custom ? 'border-amber-300 bg-amber-50/70' : 'border-emerald-200 bg-emerald-50/70'}`}>
                                      <label className="mb-2 block text-sm font-semibold text-[#0F172A]">Pack price (₺)</label>
                                      <div className="mb-2 grid grid-cols-2 gap-1 rounded-lg bg-white p-1 ring-1 ring-black/5">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingPackPriceIds((prev) => ({ ...prev, [pack.id]: false }));
                                            updatePackSize(pack.id, 'packPrice', regular.toFixed(2));
                                          }}
                                          className={`rounded-md px-2 py-1.5 text-xs font-semibold ${!custom ? 'bg-[#0F172A] text-white' : 'text-[#475569] hover:bg-[#F1F5F9]'}`}
                                        >
                                          Regular price
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setEditingPackPriceIds((prev) => ({ ...prev, [pack.id]: true }))}
                                          className={`rounded-md px-2 py-1.5 text-xs font-semibold ${custom ? 'bg-[#0F172A] text-white' : 'text-[#475569] hover:bg-[#F1F5F9]'}`}
                                        >
                                          Set my own price
                                        </button>
                                      </div>
                                      <NumberStepper
                                        min={0}
                                        step={1}
                                        prefix="₺"
                                        value={pack.packPrice}
                                        onChange={(v) => updatePackSize(pack.id, 'packPrice', v)}
                                        disabled={!custom}
                                        readOnly={!custom}
                                        placeholder="0.00"
                                      />
                                      <div className="mt-2 rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-black/5">
                                        <div className="flex items-center justify-between">
                                          <span className="text-[#475569]">Price per piece</span>
                                          <span className="font-bold text-[#0F172A]">
                                            {tl(price > 0 ? price / qty : unit)} <span className="text-xs font-medium text-[#64748B]">/ piece</span>
                                          </span>
                                        </div>
                                        {custom && regular > 0 && price > 0 && Math.abs(diff) >= 0.01 ? (
                                          <p className={`mt-1 text-xs font-semibold ${diff > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                                            {tl(price)} instead of {tl(regular)} · {diff > 0 ? '+' : '−'}
                                            {tl(Math.abs(diff))} ({diff > 0 ? '+' : '−'}
                                            {Math.abs(pct)}%)
                                          </p>
                                        ) : null}
                                      </div>
                                      <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                                        {custom
                                          ? `Only this pack uses your price. Regular would be ${qty} × ${tl(unit)} = ${tl(regular)}. Your unit price and other packs don't change.`
                                          : `${qty} pieces × ${tl(unit)} unit price. Choose “Set my own price” to charge more (or less) for this pack.`}
                                      </p>
                                    </div>
                                  );
                                })()}
                              </div>
                              {pack.hasFixedQuantities ? (
                                (() => {
                                  const qty = Math.max(1, parseInt(pack.quantity || '1', 10) || 1);
                                  const moqPieces = Math.max(1, parseInt(formData.minOrderQuantity || '1', 10) || 1);
                                  const minPacks = Math.max(1, Math.ceil(moqPieces / qty));
                                  return (
                                    <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-3.5 md:max-w-md">
                                      <label className="mb-1.5 block text-sm font-semibold text-[#0F172A]">Minimum packages per order</label>
                                      <NumberStepper
                                        min={1}
                                        step={1}
                                        value={minPacks}
                                        onChange={(v) => handleBasicChange('minOrderQuantity', String(Math.max(1, parseInt(v, 10) || 1) * qty))}
                                        placeholder="1"
                                      />
                                      <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                                        {minPacks === 1
                                          ? 'Buyers can order from 1 package. Raise it if they must buy more.'
                                          : `Buyers must order at least ${minPacks} packages (${minPacks * qty} pieces).`}
                                      </p>
                                    </div>
                                  );
                                })()
                              ) : null}
                              <div className="flex items-center gap-4">
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={pack.isPopular}
                                    onChange={(e) => updatePackSize(pack.id, 'isPopular', e.target.checked)}
                                    className="w-4 h-4"
                                  />
                                  <span className="text-xs text-[#0F172A]">Popular</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={pack.isBestValue}
                                    onChange={(e) => updatePackSize(pack.id, 'isBestValue', e.target.checked)}
                                    className="w-4 h-4"
                                  />
                                  <span className="text-xs text-[#0F172A]">Best Value</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={pack.isAvailable}
                                    onChange={(e) => updatePackSize(pack.id, 'isAvailable', e.target.checked)}
                                    className="w-4 h-4"
                                  />
                                  <span className="text-xs text-[#0F172A]">Available</span>
                                </label>
                              </div>

                              <PackContentsBuilder
                                pack={pack}
                                imageColors={imageColors}
                                images={images}
                                isLuxuryColorName={isLuxuryColorName}
                                getPurchaseMode={() => getPackPurchaseMode(pack)}
                                getTotalFixedQty={() => getTotalFixedQuantity(pack)}
                                onAddLine={(colorName, colorValue, size, pieces, perPack) =>
                                  addPackContentLine(pack.id, colorName, colorValue, size, pieces, perPack)
                                }
                                onDuplicateForColor={(colorName, colorValue) => duplicatePackForColor(pack.id, colorName, colorValue)}
                                onSetCell={(colorName, colorValue, size, field, value) => setPackCell(pack.id, colorName, colorValue, size, field, value)}
                                onUploadColorPhotos={addColorPhotos}
                                onRemovePhoto={removeImage}
                                onMakeMainPhoto={makeMainImage}
                                onUpdateLineQty={(variantId, qty) =>
                                  tryUpdatePackLineQty(pack.id, variantId, qty)
                                }
                                onUpdateInventory={(variantId, pieces) => {
                                  setPackSizes((prev) =>
                                    prev.map((p) => {
                                      if (p.id !== pack.id) return p;
                                      const variants = p.variants.map((v) =>
                                        v.id === variantId ? { ...v, inventory: Math.max(0, pieces) } : v,
                                      );
                                      return prunePackContentLines({ ...p, variants });
                                    }),
                                  );
                                  calculateTotalStockFromVariants();
                                }}
                                onRemoveLine={(variantId) => {
                                  setPackSizes((prev) =>
                                    prev.map((p) => {
                                      if (p.id !== pack.id) return p;
                                      const variants = p.variants.map((v) =>
                                        v.id === variantId ? { ...v, fixedQuantity: 0, stock: 0, inventory: null } : v,
                                      );
                                      return prunePackContentLines({ ...p, variants });
                                    }),
                                  );
                                }}
                                onRemoveColor={(colorId) => removePackColor(pack.id, colorId)}
                                onRemoveSize={(size) => removePackSize_single(pack.id, size)}
                                onOpenColorImages={(colorId) => openImageSelectModal(pack.id, 'color', colorId)}
                                onSetPurchaseMode={(mode) => setPackPurchaseMode(pack.id, mode)}
                                onSetMinimum={(v) => {
                                  updatePackSize(pack.id, 'quantity', v);
                                  handleBasicChange('minOrderQuantity', String(Math.max(1, parseInt(v, 10) || 1)));
                                }}
                                onLuxuryExtraChange={(colorName, value) => {
                                  setPackSizes((prev) =>
                                    prev.map((p) => {
                                      if (p.id !== pack.id) return p;
                                      return {
                                        ...p,
                                        colorExtraPrices: { ...(p.colorExtraPrices || {}), [colorName]: value },
                                      };
                                    }),
                                  );
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
                    <div className="mt-8 rounded-xl border border-gray-200 bg-white p-5">
                      <h3 className="text-sm font-semibold text-[#0F172A] mb-4">Inventory Management</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-[#0F172A] mb-2">
                            Stock Quantity
                          </label>
                          <NumberStepper
                            min={0}
                            step={1}
                            value={inventoryTotal ?? formData.stockQuantity}
                            onChange={(v) => handleBasicChange('stockQuantity', v)}
                            readOnly={inventoryTotal != null}
                            placeholder="0"
                          />
                          {inventoryTotal != null ? (
                            <p className="mt-1 text-xs text-[#64748B]">Total of all “Pieces in stock” above (fills in automatically).</p>
                          ) : parseInt(formData.minOrderQuantity, 10) > 1 ? (
                            <p className="mt-1 text-xs text-[#475569]">
                              Must be at least {(parseInt(formData.minOrderQuantity, 10) || 0) * 4} pcs (4× MOQ).
                            </p>
                          ) : null}
                        </div>

                        <div>
                          <label className="flex items-center gap-1.5 text-sm font-medium text-[#0F172A] mb-2">
                            Low Stock Threshold
                            <FieldHelpTip label="What is Low Stock Threshold?">
                              When stock falls to this number or below, you get a low-stock warning so you can restock in time.
                            </FieldHelpTip>
                          </label>
                          <NumberStepper
                            min={0}
                            step={1}
                            value={formData.lowStockThreshold}
                            onChange={(v) => handleBasicChange('lowStockThreshold', v)}
                            placeholder="10"
                          />
                        </div>
                      </div>

                      <div className="mt-4">
                        <label className="flex items-center gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.trackInventory}
                            onChange={(e) => handleBasicChange('trackInventory', e.target.checked)}
                            className="w-4 h-4 text-[#18181B] border-gray-300 rounded focus:ring-[#18181B]"
                          />
                          <span className="text-sm text-[#0F172A]">Track inventory for this product</span>
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {/* Shipping & Details Tab */}
                {activeTab === 'shipping' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-sm font-semibold text-[#0F172A] mb-4">Shipping Information</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-[#0F172A] mb-2">
                            Shipping Information
                          </label>
                          <textarea
                            value={formData.shippingInfo}
                            onChange={(e) => handleBasicChange('shippingInfo', e.target.value)}
                            rows={3}
                            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                            placeholder="e.g., Delivered within 2-3 days"
                          />
                        </div>

                        <div className="flex items-center gap-4">
                          <label className="flex items-center gap-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formData.isShippingFree}
                              onChange={(e) => handleBasicChange('isShippingFree', e.target.checked)}
                              className="w-4 h-4 text-[#18181B] border-gray-300 rounded focus:ring-[#18181B]"
                            />
                            <span className="text-sm text-[#0F172A]">Free Shipping</span>
                          </label>
                        </div>

                        {!formData.isShippingFree && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-[#0F172A] mb-2">
                                Shipping Cost (&#8378;)
                              </label>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={formData.shippingCost}
                                onChange={(e) => handleBasicChange('shippingCost', e.target.value)}
                                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                                placeholder="0.00"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-[#0F172A] mb-2">
                                Estimated Delivery (days)
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={formData.estimatedDeliveryDays}
                                onChange={(e) => handleBasicChange('estimatedDeliveryDays', e.target.value)}
                                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                                placeholder="2-3"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Category-Specific Product Details Section */}
                    {formData.categoryId && (
                      <div className="border-t border-gray-200 pt-6">
                        <CategoryProductDetails
                          categoryId={formData.categoryId}
                          subcategoryId={formData.subcategoryId}
                          productDetails={categoryProductDetails}
                          onChange={setCategoryProductDetails}
                        />
                      </div>
                    )}

                    {/* Manual Product Details Section */}
                    <div className="border-t border-gray-200 pt-6">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="text-sm font-semibold text-[#0F172A] mb-1">Product Details</h3>
                          <p className="text-xs text-[#64748B]">Add custom product details as key-value pairs (e.g., Material, Care Instructions, Origin, etc.)</p>
                        </div>
                        <button
                          type="button"
                          onClick={addProductDetail}
                          className="px-4 py-2 bg-[#18181B] text-white text-sm font-medium rounded-xl hover:bg-[#0F172A] transition-colors"
                        >
                          Add Detail
                        </button>
                      </div>

                      {productDetails.length === 0 ? (
                        <div className="text-center py-12 bg-gray-50 rounded-xl border border-gray-200">
                          <p className="text-sm text-[#64748B] mb-2">No product details added yet</p>
                          <p className="text-xs text-[#64748B]">Click "Add Detail" to add custom product information</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {productDetails.map((detail) => (
                            <div key={detail.id} className="grid grid-cols-1 md:grid-cols-[1fr_2fr_auto] gap-4 items-start">
                              <div>
                                <label className="block text-xs font-medium text-[#0F172A] mb-1">Key</label>
                                <input
                                  type="text"
                                  value={detail.key}
                                  onChange={(e) => updateProductDetail(detail.id, 'key', e.target.value)}
                                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                                  placeholder="e.g., Material, Origin, Weight"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-[#0F172A] mb-1">Value</label>
                                <input
                                  type="text"
                                  value={detail.value}
                                  onChange={(e) => updateProductDetail(detail.id, 'value', e.target.value)}
                                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                                  placeholder="e.g., 100% Organic Cotton"
                                />
                              </div>
                              <div className="pt-6">
                                <button
                                  type="button"
                                  onClick={() => removeProductDetail(detail.id)}
                                  className="px-3 py-2 text-red-600 hover:text-red-700 text-sm font-medium"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* SEO & Settings Tab */}
                {activeTab === 'seo' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-sm font-semibold text-[#0F172A] mb-4">SEO Settings</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-[#0F172A] mb-2">
                            Meta Title
                          </label>
                          <input
                            type="text"
                            value={formData.metaTitle}
                            onChange={(e) => handleBasicChange('metaTitle', e.target.value)}
                            maxLength={255}
                            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                            placeholder="SEO meta title"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-[#0F172A] mb-2">
                            Meta Description
                          </label>
                          <textarea
                            value={formData.metaDescription}
                            onChange={(e) => handleBasicChange('metaDescription', e.target.value)}
                            rows={3}
                            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                            placeholder="SEO meta description"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-[#0F172A] mb-2">
                            Meta Keywords
                          </label>
                          <input
                            type="text"
                            value={formData.metaKeywords}
                            onChange={(e) => handleBasicChange('metaKeywords', e.target.value)}
                            maxLength={500}
                            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                            placeholder="keyword1, keyword2, keyword3"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-gray-200 pt-6">
                      <h3 className="text-sm font-semibold text-[#0F172A] mb-4">Product Settings</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-[#0F172A] mb-2">
                            Status
                          </label>
                          <select
                            value={formData.status}
                            onChange={(e) => handleBasicChange('status', e.target.value)}
                            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                          >
                            <option value="draft">Draft (Not visible to public)</option>
                            <option value="active">Active (Visible to public)</option>
                            <option value="inactive">Inactive (Hidden from public)</option>
                          </select>
                          <p className="mt-1 text-xs text-[#64748B]">Draft products are only visible to you for editing</p>
                        </div>

                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex items-center justify-between mt-6">
              <Link
                href="/wholesale/dashboard/products"
                className="px-6 py-3 border border-gray-200 text-[#0F172A] font-medium rounded-xl hover:bg-[#FAFAFA] transition-colors"
              >
                Cancel
              </Link>
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 bg-[#18181B] text-white font-medium rounded-xl hover:bg-[#0F172A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {submitting && (
                    <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  )}
                  {submitting ? 'Updating...' : activeTab === 'seo' ? 'Update Product' : 'Update & Next →'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </main>

      {/* Image Selection Modal */}
      {imageSelectModal.isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            {/* Backdrop */}
            <div 
              className="fixed inset-0 bg-black/50 transition-opacity" 
              onClick={closeImageSelectModal}
            />
            
            {/* Modal */}
            <div className="relative bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 z-10">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-[#0F172A]">Select Image</h3>
                <button
                  type="button"
                  onClick={closeImageSelectModal}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {images.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-xl">
                  <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="text-sm text-[#64748B]">No images uploaded yet.</p>
                  <p className="text-xs text-[#64748B] mt-1">Add photos with “Add photos” next to a colour in the Packs table first.</p>
                </div>
              ) : (
                <>
                  <p className="text-sm text-[#64748B] mb-4">Select one or more images to link to this variation. Buyers will see these when they select it.</p>
                  <div className="grid grid-cols-4 gap-3 max-h-[400px] overflow-y-auto">
                    <button
                      type="button"
                      onClick={() => setModalSelectedIndices([])}
                      className={`aspect-square rounded-lg border-2 flex flex-col items-center justify-center gap-2 transition-colors ${
                        modalSelectedIndices.length === 0 ? 'border-[#18181B] bg-gray-50' : 'border-dashed border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      <span className="text-xs text-gray-500">No Image</span>
                    </button>
                    {images.map((img, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleModalImageIndex(idx)}
                        className={`aspect-square rounded-lg border-2 overflow-hidden transition-colors relative group ${
                          modalSelectedIndices.includes(idx) ? 'border-[#18181B] ring-2 ring-[#18181B] ring-offset-1' : 'border-gray-200 hover:border-[#18181B]'
                        }`}
                      >
                        <img src={img.url} alt={`Product ${idx + 1}`} className="w-full h-full object-cover" />
                        {modalSelectedIndices.includes(idx) && (
                          <div className="absolute top-1 left-1 w-5 h-5 bg-[#18181B] rounded flex items-center justify-center">
                            <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          </div>
                        )}
                        {img.isPrimary && (
                          <span className="absolute top-1 right-1 bg-[#18181B] text-white text-[10px] px-1.5 py-0.5 rounded">Primary</span>
                        )}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
                    <span className="text-sm text-[#64748B]">
                      {modalSelectedIndices.length} image{modalSelectedIndices.length !== 1 ? 's' : ''} selected
                    </span>
                    <div className="flex gap-2">
                      <button type="button" onClick={closeImageSelectModal} className="px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-gray-100 rounded-lg transition-colors">
                        Cancel
                      </button>
                      <button type="button" onClick={() => applyImageSelectionFromModal(modalSelectedIndices)} className="px-4 py-2 text-sm font-medium bg-[#18181B] text-white rounded-lg hover:bg-[#0F172A] transition-colors">
                        Apply
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

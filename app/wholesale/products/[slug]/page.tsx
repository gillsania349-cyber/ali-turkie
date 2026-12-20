import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import ProductClientWrapper from '@/components/wholesale/ProductClientWrapper';
import ProductTabs from '@/components/wholesale/ProductTabs';
import ProductReviews from '@/components/wholesale/ProductReviews';
import PopularProducts from '@/components/wholesale/PopularProducts';
import Footer from '@/components/Footer';
import { TranslatedText } from '@/components/i18n/TranslatedText';
import { UiText } from '@/components/i18n/UiText';
import WsIcon from '@/components/wholesale/WsIcon';
import { sampleReviewStats } from '@/lib/wholesale/sample-reviews';

export const dynamic = 'force-dynamic';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ token?: string }>;
}

// Fetch product data
async function getProduct(slug: string, token?: string) {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/wholesale-products/slug/${slug}`, {
      cache: 'no-store',
      headers,
    });

    if (!response.ok) {
      return null;
    }

    return response.json();
  } catch (error) {
    console.error('Error fetching product:', error);
    return null;
  }
}

// Generate metadata for SEO
export async function generateMetadata({ params, searchParams }: PageProps & { searchParams?: { token?: string } }): Promise<Metadata> {
  const { slug } = await params;
  const searchParamsData = await searchParams;
  const product = await getProduct(slug, searchParamsData?.token);

  if (!product) {
    return {
      title: 'Product Not Found',
      description: 'The requested product could not be found.',
    };
  }

  const primaryImage = product.images?.find((img: any) => img.is_primary) || product.images?.[0];
  const imageUrl = primaryImage?.image_url;

  // Calculate final price
  const basePrice = parseFloat(product.wholesale_price || 0);
  const salePercentage = product.sale_percentage || 0;
  const finalPrice = salePercentage > 0 ? basePrice * (1 - salePercentage / 100) : basePrice;

  // Get brand name from wholesale_brands or fallback to brand_name
  const brandName = product.wholesale_brands?.display_name || product.wholesale_brands?.brand_name || product.brand_name || 'Wholesale';

  return {
    title: `${product.name} | ${brandName} - Marketplace`,
    description: product.short_description || product.description || `Buy ${product.name} wholesale at ₺${finalPrice.toFixed(2)}. ${brandName !== 'Wholesale' ? `Brand: ${brandName}.` : ''} Quality wholesale products with fast shipping.`,
    keywords: [
      product.name,
      brandName,
      product.category_name,
      'wholesale',
      'bulk order',
      product.sku,
      product.barcode,
      product.model_code,
    ].filter(Boolean).join(', '),
    openGraph: {
      title: product.name,
      description: product.short_description || product.description || `${product.name} - Wholesale price: ₺${finalPrice.toFixed(2)}`,
      type: 'website',
      images: imageUrl ? [
        {
          url: imageUrl,
          width: 800,
          height: 800,
          alt: product.name,
        },
      ] : [],
      siteName: 'Marketplace',
    },
    twitter: {
      card: 'summary_large_image',
      title: product.name,
      description: product.short_description || product.description || `${product.name} - Wholesale price: ₺${finalPrice.toFixed(2)}`,
      images: imageUrl ? [imageUrl] : [],
    },
    other: {
      'product:price:amount': finalPrice.toFixed(2),
      'product:price:currency': 'TRY',
      'product:availability': product.is_available ? 'in stock' : 'out of stock',
      'product:condition': product.condition || 'new',
      'product:brand': brandName !== 'Wholesale' ? brandName : '',
      'product:sku': product.sku || '',
    },
  };
}

// Render stars component (server-side)
function RenderStars({ rating, productId }: { rating: number; productId: string }) {
  const stars = [];
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;

  for (let i = 0; i < fullStars; i++) {
    stars.push(
      <svg
        key={i}
        className="w-5 h-5 text-yellow-400 fill-yellow-400"
        fill="currentColor"
        viewBox="0 0 24 24"
      >
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>
    );
  }

  if (hasHalfStar) {
    stars.push(
      <svg
        key="half"
        className="w-5 h-5 text-yellow-400"
        viewBox="0 0 24 24"
      >
        <defs>
          <linearGradient id={`half-${productId}`}>
            <stop offset="50%" stopColor="#FCD34D" />
            <stop offset="50%" stopColor="#FCD34D" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          fill={`url(#half-${productId})`}
          d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        />
      </svg>
    );
  }

  const remainingStars = 5 - Math.ceil(rating);
  for (let i = 0; i < remainingStars; i++) {
    stars.push(
      <svg
        key={`empty-${i}`}
        className="w-5 h-5 text-gray-300"
        fill="currentColor"
        viewBox="0 0 24 24"
      >
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>
    );
  }

  return <>{stars}</>;
}

export default async function ProductDetailPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const searchParamsData = await searchParams;
  const token = searchParamsData?.token;
  const product = await getProduct(slug, token);

  if (!product) {
    notFound();
  }

  // Fetch categories to get category slug
  let categories: Array<{ id: string; name: string; slug: string }> = [];
  try {
    const categoriesResponse = await fetch(`${API_BASE_URL}/wholesale-products/categories`, {
      cache: 'no-store',
    });
    if (categoriesResponse.ok) {
      categories = await categoriesResponse.json();
    }
  } catch (error) {
    console.error('Error fetching categories:', error);
  }

  // Get category slug from category_id
  const categorySlug = product.category_id ? categories.find((c) => c.id === product.category_id)?.slug : undefined;

  // Transform product data for components (preserve color tags for gallery filtering)
  const sortedProductImages = (product.images || [])
    .slice()
    .sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0));

  const productImages = sortedProductImages.map((img: any) => {
    if (token && img.image_url) {
      const separator = img.image_url.includes('?') ? '&' : '?';
      return `${img.image_url}${separator}token=${encodeURIComponent(token)}`;
    }
    return img.image_url;
  });

  const imageIndicesForColor = (colorName: string): number[] => {
    const key = String(colorName || '').trim().toLowerCase();
    if (!key) return [];
    return sortedProductImages
      .map((img: any, i: number) => ({ img, i }))
      .filter(({ img }: { img: any }) => String(img.color_name || img.colorName || '').trim().toLowerCase() === key)
      .map(({ i }: { i: number }) => i);
  };

  // Transform variations for colors and sizes
  const colorVariations = (product.variations || [])
    .filter((v: any) => v.variation_type === 'color')
    .map((v: any) => ({
      id: v.id,
      name: v.name,
      value: v.value || v.name,
    }));

  const sizeVariations = (product.variations || [])
    .filter((v: any) => v.variation_type === 'size')
    .map((v: any) => ({
      id: v.id,
      label: v.value || v.name || '',
      available: v.is_available !== false,
    }));

  // Calculate price with sale (moved before packs to apply sale to pack prices)
  const basePrice = parseFloat(product.wholesale_price || 0);
  const salePercentage = product.sale_percentage || 0;
  const finalPrice = salePercentage > 0 ? basePrice * (1 - salePercentage / 100) : basePrice;
  const originalPrice = salePercentage > 0 ? basePrice : null;

  // Transform pack sizes with their variations
  const packs = ((product.packSizes || product.pack_sizes) || [])
    .filter((p: any) => p.is_available !== false)
    .map((p: any) => {
      // Check if using new Trendyol-style variants (has color and size fields)
      const newVariants = p.variants || [];
      const isNewVariantFormat = newVariants.length > 0 && newVariants.some((v: any) => v.color && v.size);
      
      // Build variations array for ProductInteractiveSection (legacy format)
      let variations: any[] = [];
      let stockMatrix: Record<string, number> = {};
      let fixedQuantities: Record<string, number> = {};
      
      if (isNewVariantFormat) {
        // Extract unique colors and sizes from new variants
        const colors = [...new Map(newVariants.map((v: any) => [v.color, v])).values()];
        const sizes: string[] = Array.from(new Set(newVariants.map((v: any) => String(v.size))));
        
        // Build variations for color type
        colors.forEach((v: any, idx: number) => {
          let imgIndices = v.imageIndices ?? v.image_indices ?? (v.imageIndex != null || v.image_index != null ? [v.imageIndex ?? v.image_index] : []);
          if (!Array.isArray(imgIndices)) imgIndices = imgIndices != null ? [imgIndices] : [];
          // Photos tagged with this colour win over a manual link (which can point at the wrong photo).
          const tagged = imageIndicesForColor(v.color);
          if (tagged.length > 0) imgIndices = tagged;
          variations.push({
            id: `color-${v.color}-${idx}`,
            variation_type: 'color',
            name: v.color,
            value: v.colorValue || v.color_value || '#000000',
            image_index: imgIndices.length > 0 ? imgIndices[0] : (v.imageIndex ?? v.image_index),
            image_indices: imgIndices,
            is_available: true,
          });
        });
        
        // Build variations for size type
        sizes.forEach((size: string, idx: number) => {
          variations.push({
            id: `size-${size}-${idx}`,
            variation_type: 'size',
            name: size,
            value: size,
            is_available: true,
          });
        });
        
        // Build stockMatrix and fixedQuantities from variants
        newVariants.forEach((v: any) => {
          const key = `color:${v.color}|size:${v.size}`;
          stockMatrix[key] = v.stock || 0;
          const fq = Number(v.fixedQuantity ?? v.fixed_qty ?? 0);
          if (fq > 0) {
            fixedQuantities[key] = fq;
          }
        });
      } else {
        // Use legacy format
        variations = (p.variations || []).map((v: any) => {
          let imgIndices = v.image_indices ?? (v.image_index != null ? [v.image_index] : []);
          if (!Array.isArray(imgIndices)) imgIndices = imgIndices != null ? [imgIndices] : [];
          if (
            imgIndices.length === 0 &&
            String(v.variation_type || '').toLowerCase() === 'color'
          ) {
            imgIndices = imageIndicesForColor(v.name || v.value);
          }
          return {
            id: v.id,
            variation_type: v.variation_type,
            name: v.name,
            value: v.value,
            image_index: imgIndices.length > 0 ? imgIndices[0] : v.image_index,
            image_indices: imgIndices,
            is_available: v.is_available !== false,
          };
        });
        stockMatrix = p.stockMatrix || {};
        fixedQuantities = p.fixedQuantities || {};
      }
      
      // Calculate pack prices with sale applied
      const packBasePrice = parseFloat(p.pack_price || 0);
      const packQuantity = parseInt(p.quantity || 1);
      const packFinalPrice = salePercentage > 0 ? packBasePrice * (1 - salePercentage / 100) : packBasePrice;
      const packUnitPrice = packFinalPrice / packQuantity;
      
      return {
        id: p.id,
        label: p.label,
        quantity: packQuantity,
        price: `₺${packFinalPrice.toFixed(2)}`,
        originalPrice: salePercentage > 0 ? `₺${packBasePrice.toFixed(2)}` : undefined,
        unitPrice: `₺${packUnitPrice.toFixed(2)}/piece`,
        originalUnitPrice: salePercentage > 0 ? `₺${(packBasePrice / packQuantity).toFixed(2)}/piece` : undefined,
        salePercentage: salePercentage > 0 ? salePercentage : undefined,
        popular: p.is_popular || false,
        best: p.is_best_value || false,
        variations,
        stockMatrix,
        hasFixedQuantities: p.has_fixed_quantities || false,
        allowBuyerMix: Boolean(p.allow_buyer_mix ?? p.allowBuyerMix),
        fixedQuantities,
        selectableVariationTypes: p.selectable_variation_types || p.selectableVariationTypes || null,
        colorExtraPrices:
          p.colorExtraPrices ||
          p.color_extra_prices ||
          {},
      };
    });

  // Transform product details for tabs
  const productDetails = product.product_details || {};
  const detailsArray = Object.entries(productDetails).map(([key, value]) => ({
    key,
    value: String(value),
  }));

  // Transform brand info for seller profile card
  const brand = product.wholesale_brands ? {
    id: product.wholesale_brands.id,
    brandName: product.wholesale_brands.brand_name,
    displayName: product.wholesale_brands.display_name,
    logoUrl: product.wholesale_brands.logo_url,
    description: product.wholesale_brands.description,
    followersCount: product.wholesale_brands.followers_count || 0,
  } : undefined;

  const sampleReviews = sampleReviewStats(product.id);
  const displayRating = Number(product.rating) > 0 ? Number(product.rating) : sampleReviews.rating;
  const displayReviewCount = Number(product.review_count) > 0 ? Number(product.review_count) : sampleReviews.reviewCount;

  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <Navbar />

      {/* Breadcrumbs */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-2">
          <nav className="text-sm text-[#64748B]" aria-label="Breadcrumb">
            <ol className="flex items-center flex-wrap">
              <li>
                <Link href="/" className="hover:text-[#0F172A] transition-colors">Home</Link>
              </li>
              <li className="mx-1.5">›</li>
              <li>
                <Link href="/wholesale" className="hover:text-[#0F172A] transition-colors">Wholesale</Link>
              </li>
              {product.category_name && (
                <>
                  <li className="mx-1.5">›</li>
                  <li>
                    <Link
                      href={`/wholesale/products?category=${categorySlug || product.category_id}`}
                      className="hover:text-[#0F172A] transition-colors"
                    >
                      <TranslatedText text={product.category_name} />
                    </Link>
                  </li>
                </>
              )}
              <li className="mx-1.5">›</li>
              <li>
                <span className="text-[#0F172A] font-medium">
                  <TranslatedText text={product.name} />
                </span>
              </li>
            </ol>
          </nav>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        {/* Product Grid with Image Gallery and Info */}
        <ProductClientWrapper
          productId={product.id}
          productName={product.name}
          productSlug={product.slug}
          productImages={productImages}
          productImageColors={sortedProductImages.map((img: any) => ({
            colorName: img.color_name || img.colorName || null,
            colorValue: img.color_value || img.colorValue || null,
          }))}
          brandName={product.wholesale_brands?.display_name || product.brand_name}
          brand={brand}
          colors={colorVariations}
          variants={sizeVariations}
          packs={packs}
          moq={product.min_order_quantity}
          vatRate={product.vat_rate || null}
          unitPrice={finalPrice}
          originalUnitPrice={originalPrice}
          salePercentage={salePercentage > 0 ? salePercentage : null}
          retailPrice={product.retail_price ? parseFloat(product.retail_price) : null}
          categoryName={product.category_name || null}
        >
          {/* SSR: title → meta → description (colors + price render next in interactive section) */}
          <>
            <div>
              {product.is_featured ? (
                <span className="mb-3 inline-flex items-center rounded-md bg-[var(--ws-acc,#7A2E4A)] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
                  Featured product
                </span>
              ) : null}
              <div className="wsp-supplier">
                {product.wholesale_brands?.brand_name ? (
                  <Link href={`/wholesale/brands/${product.wholesale_brands.brand_name}`}>
                    {product.wholesale_brands.display_name || product.wholesale_brands.brand_name}
                  </Link>
                ) : (
                  <span>{product.wholesale_brands?.display_name || product.brand_name || 'Wholesale'}</span>
                )}
                {product.wholesale_brands ? (
                  <span className="wsp-verified">
                    <WsIcon name="verified" />
                    <UiText en="Verified" tr="Doğrulanmış" />
                  </span>
                ) : null}
              </div>
              <h1 className="wsp-title">
                <TranslatedText text={product.name} />
              </h1>
              <div className="wsp-rating">
                <span className="flex items-center gap-0.5">
                  <RenderStars rating={displayRating} productId={product.id} />
                </span>
                <span>{displayRating.toFixed(1)}</span>
                <a href="#reviews">
                  ({displayReviewCount} <UiText en="reviews" tr="yorum" />)
                </a>
              </div>
            </div>

            <div className="wsp-meta">
              {product.category_name && (
                <span>
                  <UiText en="Category:" tr="Kategori:" /> <b><TranslatedText text={product.category_name} /></b>
                </span>
              )}
              {product.sku && (
                <span>
                  SKU: <b>{product.sku}</b>
                </span>
              )}
              {product.model_code && (
                <span>
                  <UiText en="Model code:" tr="Model kodu:" /> <b>{product.model_code}</b>
                </span>
              )}
              {product.barcode && (
                <span>
                  <UiText en="Barcode:" tr="Barkod:" /> <b>{product.barcode}</b>
                </span>
              )}
            </div>

            {product.short_description && (
              <p className="text-sm leading-relaxed text-[#475569]">
                <TranslatedText text={product.short_description} />
              </p>
            )}
          </>
        </ProductClientWrapper>

        {/* Product Information Tabs - Client side for tab switching */}
        <ProductTabs
          productDescription={product.description}
          shortDescription={product.short_description}
          productDetails={detailsArray}
          facts={[
            { key: 'Brand', value: product.wholesale_brands?.display_name || product.wholesale_brands?.brand_name || product.brand_name },
            { key: 'Category', value: product.category_name },
            { key: 'SKU', value: product.sku },
            { key: 'Model code', value: product.model_code },
            { key: 'Barcode', value: product.barcode },
            { key: 'Minimum order', value: product.min_order_quantity ? `${product.min_order_quantity} pcs` : null },
          ]}
          shippingInfo={product.shipping_info}
          estimatedDeliveryDays={product.estimated_delivery_days}
          sizeChart={product.size_chart}
          reviewCount={displayReviewCount}
          reviews={<ProductReviews productId={product.id} productName={product.name} />}
        />
      </div>

      {/* Popular Products Section */}
      <PopularProducts />

      {/* Footer */}
      <Footer />
    </div>
  );
}

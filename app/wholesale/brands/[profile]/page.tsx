import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import BrandProductsGrid from '@/components/wholesale/BrandProductsGrid';
import FilterableProductLayout from '@/components/retail/FilterableProductLayout';
import WholesaleBrandProductFilters from '@/components/wholesale/WholesaleBrandProductFilters';
import Link from 'next/link';
import { FavouriteStoreButton, ShareStoreButton } from '@/components/wholesale/brand/BrandActions';
import BrandOwnerEditPanel from '@/components/wholesale/brand/BrandOwnerEditPanel';
import BrandStoreNav from '@/components/wholesale/brand/BrandStoreNav';
import { serverApi } from '@/lib/api-server';
import { TranslatedText } from '@/components/i18n/TranslatedText';

interface Brand {
  id: string;
  brandName: string;
  displayName: string;
  description: string | null;
  country: string;
  contactEmail: string;
  phone: string | null;
  website: string | null;
  logoUrl: string | null;
  coverImageUrl: string | null;
  cover_image_url?: string | null;
  category: string | null;
  status: string;
  totalFollowers: number;
  totalProducts: number;
  createdAt: string;
  updatedAt: string;
  // Additional eBay-style properties
  foundedYear?: number;
  specialties?: string[];
  businessHours?: string;
  shippingPolicy?: string;
  returnPolicy?: string;
  rating?: number;
  totalReviews?: number;
  totalSales?: number;
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    twitter?: string;
    linkedin?: string;
  };
}

interface ProductImage {
  id: string;
  url: string;
  altText: string | null;
  displayOrder: number;
  isPrimary: boolean;
}

interface PackSize {
  id: string;
  label: string;
  quantity: number;
  price: number;
  displayOrder: number;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sku: string;
  basePrice: number;
  minOrderQuantity: number;
  status: string;
  images: ProductImage[];
  packSizes: PackSize[];
  createdAt: string;
}

interface ProductsResponse {
  products: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

type BrandTab = 'shop' | 'sale' | 'about' | 'feedback';

interface BrandReview {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  author_name: string | null;
  created_at: string;
  product_name: string;
  product_slug: string;
  product_image: string | null;
}

interface BrandReviews {
  reviews: BrandReview[];
  rating: number;
  count: number;
  distribution: Record<string, number>;
}

const STAR_PATH =
  'M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z';

function Stars({ value, size = 'w-4 h-4' }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg key={star} className={`${size} ${star <= Math.round(value) ? 'text-amber-400' : 'text-gray-200'}`} fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
          <path d={STAR_PATH} />
        </svg>
      ))}
    </span>
  );
}

interface BrandProfilePageProps {
  params: Promise<{
    profile: string;
  }>;
  searchParams: Promise<{
    filter?: string;
    page?: string;
    search?: string;
    sortBy?: string;
    priceRange?: string;
    minOrder?: string;
    category?: string;
    colors?: string;
    sizes?: string;
    inStock?: string;
    packMode?: string;
    rating?: string;
    tab?: string;
  }>;
}

// Generate metadata for SEO
export async function generateMetadata({ params }: BrandProfilePageProps): Promise<Metadata> {
  const { profile: brandName } = await params;

  try {
    const brand = await serverApi.getBrandByName(brandName) as Brand;

    return {
      title: `${brand.displayName} | Wholesale Brand | Gedikpascha`,
      description: brand.description || `Shop wholesale products from ${brand.displayName}. ${brand.totalProducts} products available. Based in ${brand.country}.`,
      openGraph: {
        title: `${brand.displayName} - Wholesale Brand`,
        description: brand.description || `Shop wholesale products from ${brand.displayName}`,
        images: brand.logoUrl ? [{ url: brand.logoUrl, alt: brand.displayName }] : [],
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title: `${brand.displayName} - Wholesale Brand`,
        description: brand.description || `Shop wholesale products from ${brand.displayName}`,
        images: brand.logoUrl ? [brand.logoUrl] : [],
      },
    };
  } catch {
    return {
      title: 'Brand Not Found | Gedikpascha',
      description: 'The brand you are looking for does not exist or has been removed.',
    };
  }
}

function formatFollowers(count: number) {
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M`;
  }
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}K`;
  }
  return count.toString();
}

function formatWebsiteUrl(url: string): string {
  try {
    // Remove protocol and www
    let domain = url.replace(/^https?:\/\//, '').replace(/^www\./, '');

    // If it's a very long URL, truncate it
    if (domain.length > 25) {
      domain = domain.substring(0, 22) + '...';
    }

    return domain;
  } catch {
    // Fallback if URL parsing fails
    return url.length > 25 ? url.substring(0, 22) + '...' : url;
  }
}

function buildPaginationParams(
  page: number,
  searchParamsData: Record<string, string | string[] | undefined>
): Record<string, string> {
  const get = (k: string) => {
    const v = searchParamsData?.[k];
    return typeof v === 'string' ? v : Array.isArray(v) ? v[0] : undefined;
  };
  const p: Record<string, string> = { page: page.toString() };
  const t = get('tab');
  if (t === 'sale') p.tab = t;
  const f = get('filter');
  if (f && f !== 'all') p.filter = f;
  const s = get('search');
  if (s?.trim()) p.search = s.trim();
  const sort = get('sortBy');
  if (sort) p.sortBy = sort;
  const pr = get('priceRange');
  if (pr && pr !== 'all') p.priceRange = pr;
  const mo = get('minOrder');
  if (mo && mo !== 'all') p.minOrder = mo;
  const cat = get('category');
  if (cat && cat !== 'all') p.category = cat;
  const c = get('colors');
  if (c?.trim()) p.colors = c.trim();
  const sz = get('sizes');
  if (sz?.trim()) p.sizes = sz.trim();
  return p;
}

export default async function BrandProfilePage({ params, searchParams }: BrandProfilePageProps) {
  const { profile: brandName } = await params;
  const searchParamsData = await searchParams;
  const filter = searchParamsData?.filter || 'all';
  const page = parseInt(searchParamsData?.page || '1', 10);
  const search = searchParamsData?.search || '';
  const sortBy = searchParamsData?.sortBy || '';
  const priceRange = searchParamsData?.priceRange || 'all';
  const minOrder = searchParamsData?.minOrder || 'all';
  const category = searchParamsData?.category || 'all';
  const colors = searchParamsData?.colors || '';
  const sizes = searchParamsData?.sizes || '';
  const colorsArray = colors ? colors.split(',').filter(Boolean) : [];
  const sizesArray = sizes ? sizes.split(',').filter(Boolean) : [];
  const TABS: BrandTab[] = ['shop', 'sale', 'about', 'feedback'];
  const tab: BrandTab = TABS.includes(searchParamsData?.tab as BrandTab)
    ? (searchParamsData!.tab as BrandTab)
    : filter === 'sale'
      ? 'sale'
      : 'shop';
  const productFilter = tab === 'sale' ? 'sale' : filter;

  let brand: Brand;
  let productsData: ProductsResponse;
  let brandCategories: { id: string; name: string; slug: string }[] = [];

  try {
    [brand, productsData, brandCategories] = await Promise.all([
      serverApi.getBrandByName(brandName) as Promise<Brand>,
      serverApi.getBrandProductsByName(brandName, page, 40, {
        filter: productFilter,
        search,
        sortBy: sortBy || undefined,
        priceRange: priceRange !== 'all' ? priceRange : undefined,
        minOrder: minOrder !== 'all' ? minOrder : undefined,
        category: category !== 'all' ? category : undefined,
        colors: colors || undefined,
        sizes: sizes || undefined,
        inStock: searchParamsData?.inStock === 'true' ? 'true' : undefined,
        packMode: searchParamsData?.packMode || undefined,
        rating: searchParamsData?.rating || undefined,
      }) as Promise<ProductsResponse>,
      serverApi.getBrandCategoriesByName(brandName).catch(() => []) as Promise<{ id: string; name: string; slug: string }[]>,
    ]);
  } catch {
    notFound();
  }

  const products = productsData.products;

  // Counts for the tab bar, plus the store's reviews.
  const unfiltered = tab === 'shop' && productFilter === 'all' && !search && category === 'all' && priceRange === 'all' && minOrder === 'all' && !colors && !sizes;
  const [saleData, reviewsData, allData] = await Promise.all([
    tab === 'sale'
      ? Promise.resolve(productsData)
      : (serverApi.getBrandProductsByName(brandName, 1, 1, { filter: 'sale' }).catch(() => null) as Promise<ProductsResponse | null>),
    serverApi.getBrandReviews(brand.id, 1, 20).catch(() => null) as Promise<BrandReviews | null>,
    unfiltered
      ? Promise.resolve(productsData)
      : (serverApi.getBrandProductsByName(brandName, 1, 1, {}).catch(() => null) as Promise<ProductsResponse | null>),
  ]);
  const allCount = allData?.pagination?.total ?? brand.totalProducts ?? 0;
  const saleCount = saleData?.pagination?.total ?? 0;
  const reviews: BrandReviews = reviewsData || { reviews: [], rating: 0, count: 0, distribution: {} };
  const tabHref = (t: BrandTab) => `/wholesale/brands/${encodeURIComponent(brandName)}${t === 'shop' ? '' : `?tab=${t}`}#store-tabs`;
  const memberSince = brand.createdAt ? new Date(brand.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : null;

  const positiveFeedbackPct =
    reviews.count > 0 ? Math.min(100, Math.round((reviews.rating / 5) * 1000) / 10) : null;
  const itemsSold = brand.totalSales && brand.totalSales > 0 ? brand.totalSales : allCount;
  const coverUrl =
    (brand.coverImageUrl && brand.coverImageUrl.trim()) ||
    (brand.cover_image_url && brand.cover_image_url.trim()) ||
    '';

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Cover only — store info sits cleanly below (no overlay on the banner) */}
      <div className="relative h-44 overflow-hidden bg-[#E8EEF5] sm:h-56 lg:h-64">
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt={`${brand.displayName} cover`}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-r from-[#CBD5E1] via-[#E2E8F0] to-[#CBD5E1]" />
        )}
      </div>

      <div className="wholesale-shell pb-10">
        {/* Brand identity — below banner */}
        <div className="flex flex-col gap-4 border-b border-[#E2E8F0] bg-white py-5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="flex min-w-0 items-start gap-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-[#E2E8F0] bg-[#F1F5F9] sm:h-20 sm:w-20">
              {brand.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={brand.logoUrl} alt={brand.displayName} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xl font-semibold text-[#64748B]">
                  {brand.displayName.charAt(0)}
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="truncate text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                {brand.displayName || brand.brandName}
              </h1>
              {brand.description ? (
                <p className="mt-1 line-clamp-2 max-w-2xl text-sm leading-relaxed text-[#64748B]">
                  <TranslatedText text={brand.description} />
                </p>
              ) : null}
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#64748B]">
                {positiveFeedbackPct != null ? (
                  <Link href={tabHref('feedback')} className="hover:text-[#0F172A]">
                    <span className="font-semibold text-[#0F172A]">{positiveFeedbackPct}%</span> positive
                    feedback
                  </Link>
                ) : (
                  <span>
                    <span className="font-semibold text-[#0F172A]">—</span> positive feedback
                  </span>
                )}
                <span>
                  <span className="font-semibold text-[#0F172A]">{formatFollowers(itemsSold)}</span>{' '}
                  items sold
                </span>
                <span>
                  <span className="font-semibold text-[#0F172A]">
                    {formatFollowers(brand.totalFollowers)}
                  </span>{' '}
                  followers
                </span>
              </div>
              {(brand.country || brand.website) && (
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#94A3B8]">
                  {brand.country ? <span>{brand.country}</span> : null}
                  {brand.website ? (
                    <a
                      href={
                        brand.website.startsWith('http') ? brand.website : `https://${brand.website}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-700 hover:underline"
                      title={brand.website}
                    >
                      {formatWebsiteUrl(brand.website)}
                    </a>
                  ) : null}
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-1">
            <ShareStoreButton title={`${brand.displayName} on Gedikpaşa`} />
            <FavouriteStoreButton brandId={brand.id} brandName={brand.displayName} />
          </div>
        </div>

        <BrandOwnerEditPanel
          brandId={brand.id}
          brandName={brand.brandName}
          initial={{
            displayName: brand.displayName,
            description: brand.description,
            contactEmail: brand.contactEmail,
            phone: brand.phone,
            website: brand.website,
            country: brand.country,
            status: brand.status,
          }}
        />

        <BrandStoreNav
          brandName={brandName}
          activeTab={tab}
          allCount={allCount}
          saleCount={saleCount}
          feedbackCount={reviews.count}
          search={search}
          categories={brandCategories}
          currentCategory={category}
        />

        {(tab === 'shop' || tab === 'sale') && (
        <div className="pt-6">
          <FilterableProductLayout
            categoryName={tab === 'sale' ? 'Sale items' : 'All items'}
            subtitle={
              tab === 'sale'
                ? `${productsData.pagination.total} discounted listings`
                : `${productsData.pagination.total} listings`
            }
            stickyTop="9rem"
            sidebar={
              <WholesaleBrandProductFilters
                brandName={brandName}
                currentSortBy={sortBy}
                currentFilter={productFilter}
                currentPriceRange={priceRange}
                currentMinOrder={minOrder}
                currentCategory={category}
                currentColors={colorsArray}
                currentSizes={sizesArray}
                brandCategories={brandCategories}
              />
            }
            mobileSidebar={
              <WholesaleBrandProductFilters
                brandName={brandName}
                currentSortBy={sortBy}
                currentFilter={productFilter}
                currentPriceRange={priceRange}
                currentMinOrder={minOrder}
                currentCategory={category}
                currentColors={colorsArray}
                currentSizes={sizesArray}
                brandCategories={brandCategories}
                isMobile
              />
            }
          >

          {/* Products Grid */}
          {products.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-[#64748B]">
                {productFilter === 'all' ? 'No products available from this brand yet.' :
                 productFilter === 'sale' ? `${brand.displayName} has no discounted products right now.` :
                 filter === 'best-products' ? 'No best products available at this time.' :
                 'No recent products available at this time.'}
              </p>
            </div>
          ) : (
            <BrandProductsGrid products={products} />
          )}

          {/* Pagination */}
          {productsData.pagination.totalPages > 1 && (
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <p className="text-sm text-[#64748B]">
                Showing {products.length} of {productsData.pagination.total} products
              </p>
              <div className="flex gap-2">
                {page > 1 && (
                  <a
                    href={`/wholesale/brands/${brandName}?${new URLSearchParams(
                      buildPaginationParams(page - 1, searchParamsData)
                    ).toString()}`}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-[#0F172A] hover:bg-gray-50 transition-colors text-sm"
                  >
                    Previous
                  </a>
                )}
                <span className="px-4 py-2 text-[#64748B] text-sm">
                  Page {page} of {productsData.pagination.totalPages}
                </span>
                {page < productsData.pagination.totalPages && (
                  <a
                    href={`/wholesale/brands/${brandName}?${new URLSearchParams(
                      buildPaginationParams(page + 1, searchParamsData)
                    ).toString()}`}
                    className="px-4 py-2 bg-[#18181B] text-white rounded-lg hover:bg-[#0F172A] transition-colors text-sm"
                  >
                    Next
                  </a>
                )}
              </div>
            </div>
          )}
          </FilterableProductLayout>
        </div>
        )}

        {tab === 'about' && (
          <div className="grid gap-6 pt-8 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-6 min-w-0">
              <section className="rounded-2xl border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-[#0F172A] mb-3">About {brand.displayName}</h2>
                {brand.description ? (
                  <p className="text-sm leading-relaxed text-[#334155] whitespace-pre-line">
                    <TranslatedText text={brand.description} />
                  </p>
                ) : (
                  <p className="text-sm text-[#64748B]">This supplier hasn&apos;t added a description yet.</p>
                )}
              {/* Business Information */}
              <div className="space-y-2 mb-3">
                {brand.foundedYear && (
                  <div className="flex items-center gap-2 text-sm">
                    <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3a2 2 0 012-2h4a2 2 0 012 2v4m-6 4v10m0 0l-2-2m2 2l2-2m6-6v2a2 2 0 01-2 2H8a2 2 0 01-2-2v-2a2 2 0 012-2h8a2 2 0 012 2z" />
                    </svg>
                    <span className="text-[#64748B]">Founded {brand.foundedYear}</span>
                  </div>
                )}
                {brand.specialties && brand.specialties.length > 0 && (
                  <div className="flex items-start gap-2 text-sm">
                    <svg className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                    <div>
                      <span className="text-[#64748B] block">Specializes in:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {brand.specialties.map((specialty, index) => (
                          <span key={index} className="inline-flex items-center px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full">
                            {specialty}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                {brand.businessHours && (
                  <div className="flex items-center gap-2 text-sm">
                    <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-[#64748B]">{brand.businessHours}</span>
                  </div>
                )}
              </div>

              {/* Social Media Links */}
              {brand.socialLinks && Object.keys(brand.socialLinks).length > 0 && (
                <div className="flex items-center gap-2">
                  {brand.socialLinks.facebook && (
                    <a
                      href={brand.socialLinks.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center hover:bg-blue-700 transition-colors"
                      aria-label="Facebook"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                      </svg>
                    </a>
                  )}
                  {brand.socialLinks.instagram && (
                    <a
                      href={brand.socialLinks.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full flex items-center justify-center hover:opacity-80 transition-opacity"
                      aria-label="Instagram"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12.017 0C8.396 0 7.994.014 6.76.064c-1.233.05-2.072.265-2.81.567a5.55 5.55 0 00-2.005.974 5.55 5.55 0 00-.974 2.005c-.302.738-.517 1.577-.567 2.81C.014 7.994 0 8.396 0 12.017s.014 4.023.064 5.257c.05 1.233.265 2.072.567 2.81.256.62.6 1.14.974 2.005a5.55 5.55 0 002.005.974c.738.302 1.577.517 2.81.567 1.233.05 1.635.064 5.257.064s4.023-.014 5.257-.064c1.233-.05 2.072-.265 2.81-.567a5.55 5.55 0 002.005-.974 5.55 5.55 0 00.974-2.005c.302-.738.517-1.577.567-2.81.05-1.233.064-1.635.064-5.257s-.014-4.023-.064-5.257c-.05-1.233-.265-2.072-.567-2.81a5.55 5.55 0 00-.974-2.005 5.55 5.55 0 00-2.005-.974c-.738-.302-1.577-.517-2.81-.567C16.236.014 15.834 0 12.017 0zm0 2.281c4.075 0 4.554.015 6.162.09 1.497.069 2.297.318 2.822.53.59.24 1.012.527 1.456.971.444.444.731.866.971 1.456.212.525.461 1.325.53 2.822.075 1.608.09 2.087.09 6.162s-.015 4.554-.09 6.162c-.069 1.497-.318 2.297-.53 2.822-.24.59-.527 1.012-.971 1.456-.444.444-.866.731-1.456.971-.525.212-1.325.461-2.822.53-1.608.075-2.087.09-6.162.09s-4.554-.015-6.162-.09c-1.497-.069-2.297-.318-2.822-.53-.59-.24-1.012-.527-1.456-.971-.444-.444-.731-.866-.971-1.456-.212-.525-.461-1.325-.53-2.822C2.296 15.571 2.281 15.092 2.281 12.017s.015-4.554.09-6.162c.069-1.497.318-2.297.53-2.822.24-.59.527-1.012.971-1.456.444-.444.866-.731 1.456-.971.525-.212 1.325-.461 2.822-.53 1.608-.075 2.087-.09 6.162-.09zm0 2.781c-4.212 0-7.618 3.406-7.618 7.618s3.406 7.618 7.618 7.618 7.618-3.406 7.618-7.618-3.406-7.618-7.618-7.618zm0 12.476c-2.716 0-4.918-2.202-4.918-4.918s2.202-4.918 4.918-4.918 4.918 2.202 4.918 4.918-2.202 4.918-4.918 4.918zm6.406-11.005c-.996 0-1.8-.804-1.8-1.8s.804-1.8 1.8-1.8 1.8.804 1.8 1.8-.804 1.8-1.8 1.8z"/>
                      </svg>
                    </a>
                  )}
                  {brand.socialLinks.twitter && (
                    <a
                      href={brand.socialLinks.twitter}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 bg-black text-white rounded-full flex items-center justify-center hover:bg-gray-800 transition-colors"
                      aria-label="Twitter"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                      </svg>
                    </a>
                  )}
                  {brand.socialLinks.linkedin && (
                    <a
                      href={brand.socialLinks.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 bg-blue-700 text-white rounded-full flex items-center justify-center hover:bg-blue-800 transition-colors"
                      aria-label="LinkedIn"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                      </svg>
                    </a>
                  )}
                </div>
              )}
              </section>

              {(brand.shippingPolicy || brand.returnPolicy) && (
                <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {brand.shippingPolicy && (
                    <div className="rounded-2xl border border-gray-200 p-5">
                      <h3 className="font-semibold text-[#0F172A] mb-1.5">Shipping policy</h3>
                      <p className="text-sm text-[#64748B] leading-relaxed">{brand.shippingPolicy}</p>
                    </div>
                  )}
                  {brand.returnPolicy && (
                    <div className="rounded-2xl border border-gray-200 p-5">
                      <h3 className="font-semibold text-[#0F172A] mb-1.5">Return policy</h3>
                      <p className="text-sm text-[#64748B] leading-relaxed">{brand.returnPolicy}</p>
                    </div>
                  )}
                </section>
              )}
            </div>

            <aside className="space-y-4">
              <dl className="rounded-2xl border border-gray-200 divide-y divide-gray-100 text-sm">
                {([
                  ['Location', brand.country],
                  ['Member since', memberSince],
                  ['Live products', String(allCount)],
                  ['On sale', String(saleCount)],
                  ['Followers', formatFollowers(brand.totalFollowers || 0)],
                  ['Rating', reviews.count ? `${reviews.rating.toFixed(1)} / 5 (${reviews.count})` : 'No reviews yet'],
                ] as [string, string | null][])
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-4 px-5 py-3">
                      <dt className="text-[#64748B]">{k}</dt>
                      <dd className="font-medium text-[#0F172A] text-right">{v}</dd>
                    </div>
                  ))}
              </dl>
              <div className="rounded-2xl bg-[#0F172A] p-5 text-white">
                <p className="font-semibold">Need a custom quantity?</p>
                <p className="mt-1 text-sm text-white/70">Send a request and suppliers like {brand.displayName} will quote you.</p>
                <Link href="/wholesale/rfq" className="mt-4 inline-flex h-9 items-center rounded-lg bg-white px-4 text-sm font-semibold text-[#0F172A]">
                  Request a quote
                </Link>
              </div>
            </aside>
          </div>
        )}

        {tab === 'feedback' && (
          <div className="grid gap-6 pt-8 lg:grid-cols-[300px_minmax(0,1fr)]">
            <aside className="rounded-2xl border border-gray-200 p-6 h-fit">
              <p className="text-sm font-medium text-[#64748B]">Store rating</p>
              <div className="mt-1 flex items-end gap-2">
                <span className="text-4xl font-bold text-[#0F172A]">{reviews.count ? reviews.rating.toFixed(1) : '—'}</span>
                <span className="pb-1.5 text-sm text-[#64748B]">/ 5</span>
              </div>
              <div className="mt-1">
                <Stars value={reviews.rating} size="w-5 h-5" />
              </div>
              <p className="mt-1 text-sm text-[#64748B]">
                {reviews.count ? `Based on ${formatFollowers(reviews.count)} verified review${reviews.count === 1 ? '' : 's'}` : 'No reviews yet'}
              </p>
              <div className="mt-5 space-y-2">
                {[5, 4, 3, 2, 1].map((star) => {
                  const n = reviews.distribution?.[star] || 0;
                  const pct = reviews.count ? Math.round((n / reviews.count) * 100) : 0;
                  return (
                    <div key={star} className="flex items-center gap-2 text-xs">
                      <span className="w-3 text-[#64748B]">{star}</span>
                      <svg className="w-3.5 h-3.5 text-amber-400" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                        <path d={STAR_PATH} />
                      </svg>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                        <span className="block h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="w-8 text-right text-[#64748B]">{n}</span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-5 text-xs leading-relaxed text-[#94A3B8]">Only buyers who ordered from this store can leave a review.</p>
            </aside>

            <div className="min-w-0">
              {reviews.reviews.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-300 px-6 py-14 text-center">
                  <p className="font-semibold text-[#0F172A]">No feedback yet</p>
                  <p className="mt-1 text-sm text-[#64748B]">Reviews from buyers of {brand.displayName}&apos;s products will appear here.</p>
                  <Link href={tabHref('shop')} className="mt-4 inline-flex h-9 items-center rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white">
                    Browse products
                  </Link>
                </div>
              ) : (
                <ul className="space-y-4">
                  {reviews.reviews.map((r) => (
                    <li key={r.id} className="rounded-2xl border border-gray-200 p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-[#475569]">
                            {(r.author_name || 'B').charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#0F172A]">{(r.author_name || 'Verified buyer').split('@')[0]}</p>
                            <p className="text-xs text-emerald-600">Verified purchase</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <Stars value={r.rating} />
                          <p className="text-xs text-[#94A3B8]">{new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                        </div>
                      </div>
                      {r.title ? <p className="mt-3 font-semibold text-[#0F172A]">{r.title}</p> : null}
                      {r.comment ? <p className="mt-1 text-sm leading-relaxed text-[#334155]">{r.comment}</p> : null}
                      <Link href={`/wholesale/products/${r.product_slug}`} className="mt-4 flex items-center gap-3 rounded-xl bg-gray-50 p-2.5 hover:bg-gray-100">
                        <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-white">
                          {r.product_image ? <img src={r.product_image} alt="" className="h-full w-full object-cover" /> : null}
                        </span>
                        <span className="truncate text-sm text-[#0F172A]">{r.product_name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}

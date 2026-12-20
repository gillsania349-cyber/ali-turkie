import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import RetailNavbar from '@/components/retail/RetailNavbar';
import RetailFooter from '@/components/retail/RetailFooter';
import FilterableProductLayout from '@/components/retail/FilterableProductLayout';
import RetailBrandProductFilters from '@/components/retail/RetailBrandProductFilters';
import Link from 'next/link';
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
  category: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface ProductImage {
  id: string;
  image_url: string;
  display_order: number;
  is_primary: boolean;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  retail_price: number;
  sale_percentage: number | null;
  status: string;
  retail_product_images?: ProductImage[];
  created_at: string;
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

interface BrandProfilePageProps {
  params: Promise<{
    profile: string;
  }>;
  searchParams: Promise<{
    page?: string;
    filter?: string;
    search?: string;
    sortBy?: string;
    priceRange?: string;
    inStock?: string;
    category?: string;
    colors?: string;
    sizes?: string;
    dynamicFilters?: string;
  }>;
}

async function getBrandByName(brandName: string): Promise<Brand | null> {
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/retail-brands/approved`,
      { cache: 'no-store' }
    );

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const brands = Array.isArray(data) ? data : (data.brands || data.data || []);

    // Find brand by brandName (case-insensitive)
    const brand = brands.find((b: Brand) =>
      b.brandName.toLowerCase() === brandName.toLowerCase()
    );

    return brand || null;
  } catch (error) {
    console.error('Failed to fetch brand:', error);
    return null;
  }
}

async function getBrandProducts(
  brandId: string,
  page = 1,
  limit = 40,
  opts: {
    filter?: string;
    search?: string;
    sortBy?: string;
    priceRange?: string;
    inStock?: string;
    category?: string;
    colors?: string;
    sizes?: string;
    dynamicFilters?: string;
  } = {}
): Promise<ProductsResponse> {
  try {
    const { filter = 'all', search, sortBy, priceRange, inStock, category, colors, sizes, dynamicFilters } = opts;
    const params = new URLSearchParams({
      brandId,
      page: page.toString(),
      limit: limit.toString(),
      filter,
    });
    if (search?.trim()) params.set('search', search.trim());
    if (sortBy) params.set('sortBy', sortBy);
    if (priceRange && priceRange !== 'all') params.set('priceRange', priceRange);
    if (inStock && inStock !== 'all') params.set('inStock', inStock);
    if (category && category !== 'all') params.set('category', category);
    if (colors?.trim()) params.set('colors', colors.trim());
    if (sizes?.trim()) params.set('sizes', sizes.trim());
    if (dynamicFilters) params.set('dynamicFilters', dynamicFilters);

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/retail-products?${params.toString()}`,
      { cache: 'no-store' }
    );

    if (!response.ok) {
      return {
        products: [],
        pagination: { page: 1, limit, total: 0, totalPages: 0 },
      };
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Failed to fetch brand products:', error);
    return {
      products: [],
      pagination: { page: 1, limit, total: 0, totalPages: 0 },
    };
  }
}

async function getBrandCategories(brandId: string): Promise<{ id: string; name: string; slug: string }[]> {
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/retail-products/brand-categories?brandId=${brandId}`,
      { cache: 'no-store' }
    );
    if (!response.ok) return [];
    return response.json();
  } catch {
    return [];
  }
}

// Generate metadata for SEO
export async function generateMetadata({ params }: BrandProfilePageProps): Promise<Metadata> {
  const { profile: brandName } = await params;

  try {
    const brand = await getBrandByName(brandName);

    if (!brand) {
      return {
        title: 'Brand Not Found | Gedikpascha',
        description: 'The brand you are looking for does not exist or has been removed.',
      };
    }

    return {
      title: `${brand.displayName} | Retail Brand | Gedikpascha`,
      description: brand.description || `Shop products from ${brand.displayName}. Based in ${brand.country}.`,
      openGraph: {
        title: `${brand.displayName} - Retail Brand`,
        description: brand.description || `Shop products from ${brand.displayName}`,
        images: brand.logoUrl ? [{ url: brand.logoUrl, alt: brand.displayName }] : [],
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title: `${brand.displayName} - Retail Brand`,
        description: brand.description || `Shop products from ${brand.displayName}`,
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

function formatWebsiteUrl(url: string): string {
  try {
    let domain = url.replace(/^https?:\/\//, '').replace(/^www\./, '');
    if (domain.length > 25) {
      domain = domain.substring(0, 22) + '...';
    }
    return domain;
  } catch {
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
  const f = get('filter');
  if (f && f !== 'all') p.filter = f;
  const s = get('search');
  if (s?.trim()) p.search = s.trim();
  const sort = get('sortBy');
  if (sort) p.sortBy = sort;
  const pr = get('priceRange');
  if (pr && pr !== 'all') p.priceRange = pr;
  const stock = get('inStock');
  if (stock && stock !== 'all') p.inStock = stock;
  const cat = get('category');
  if (cat && cat !== 'all') p.category = cat;
  const c = get('colors');
  if (c?.trim()) p.colors = c.trim();
  const sz = get('sizes');
  if (sz?.trim()) p.sizes = sz.trim();
  return p;
}

export default async function RetailBrandProfilePage({ params, searchParams }: BrandProfilePageProps) {
  const { profile: brandName } = await params;
  const searchParamsData = await searchParams;
  const page = parseInt(searchParamsData?.page || '1', 10);
  const filter = searchParamsData?.filter || 'all';
  const search = searchParamsData?.search || '';
  const sortBy = searchParamsData?.sortBy || '';
  const priceRange = searchParamsData?.priceRange || 'all';
  const inStock = searchParamsData?.inStock || 'all';
  const category = searchParamsData?.category || 'all';
  const colors = searchParamsData?.colors || '';
  const sizes = searchParamsData?.sizes || '';
  const dynamicFiltersRaw = searchParamsData?.dynamicFilters || '';

  const colorsArray = colors ? colors.split(',').filter(Boolean) : [];
  const sizesArray = sizes ? sizes.split(',').filter(Boolean) : [];

  let dynamicFilters = {};
  if (dynamicFiltersRaw) {
    try {
      dynamicFilters = JSON.parse(dynamicFiltersRaw);
    } catch {
      // ignore parse error
    }
  }

  const brand = await getBrandByName(brandName);

  if (!brand) {
    notFound();
  }

  // Fetch products and brand categories in parallel
  const [productsData, brandCategories] = await Promise.all([
    getBrandProducts(brand.id, page, 40, {
      filter,
      search,
      sortBy: sortBy || undefined,
      priceRange: priceRange !== 'all' ? priceRange : undefined,
      inStock: inStock !== 'all' ? inStock : undefined,
      category: category !== 'all' ? category : undefined,
      colors: colors || undefined,
      sizes: sizes || undefined,
      dynamicFilters: dynamicFiltersRaw || undefined,
    }),
    getBrandCategories(brand.id),
  ]);
  const products = productsData.products;

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <RetailNavbar />

      {/* Cover Banner Section */}
      <div className="relative h-48 sm:h-64 lg:h-80 bg-gradient-to-br from-[#18181B] via-[#18181B] to-[#18181B] overflow-hidden lg:ml-16">
        {brand.coverImageUrl ? (
          <img
            src={brand.coverImageUrl}
            alt={`${brand.displayName} cover`}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : null}
        <div className="absolute inset-0 bg-black/30"></div>
        <div className="absolute bottom-4 left-4 sm:left-6 lg:left-8 text-white z-10">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold mb-1">{brand.displayName}</h1>
          <p className="text-sm sm:text-base opacity-90">📍 {brand.country}</p>
        </div>
      </div>

      <div className="flex-1 lg:ml-16 pb-20 lg:pb-8 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="max-w-7xl mx-auto">
          {/* Profile Header */}
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-12 mb-8">
            {/* Profile Picture */}
            <div className="flex items-start gap-4 sm:flex-col sm:gap-0">
              <div className="flex-shrink-0">
                <div className="relative w-20 h-20 sm:w-32 sm:h-32">
                  <div className="absolute inset-0 rounded-full p-0.5 bg-gradient-to-tr from-[#18181B] via-[#18181B] to-[#18181B]">
                    <div className="w-full h-full rounded-full bg-white p-0.5">
                      <div className="w-full h-full rounded-full bg-gray-200 overflow-hidden">
                        {brand.logoUrl ? (
                          <img
                            src={brand.logoUrl}
                            alt={brand.displayName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-2xl font-semibold text-gray-500">
                            {brand.displayName.charAt(0)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile: Username and Action Buttons */}
              <div className="flex-1 flex flex-col sm:hidden">
                <div className="flex items-center gap-1.5 mb-3">
                  <h1 className="text-lg font-normal text-[#0F172A]">{brand.displayName}</h1>
                  <svg className="w-[18px] h-[18px] text-[var(--gp-acc,#7A2E4A)] flex-shrink-0 translate-y-[1px]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23 12l-2.44-2.79.34-3.69-3.61-.82-1.89-3.2L12 3 8.6 1.5 6.71 4.69 3.1 5.5l.34 3.7L1 12l2.44 2.79-.34 3.7 3.61.82L8.6 22.5 12 21l3.4 1.5 1.89-3.19 3.61-.82-.34-3.7L23 12zm-10 5l-3-3 1.41-1.41L12 14.17l4.59-4.58L18 11l-6 6z" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Profile Info */}
            <div className="flex-1 min-w-0">
              {/* Username - Desktop Only */}
              <div className="hidden sm:flex items-center gap-1.5 mb-4">
                <h1 className="text-2xl font-normal text-[#0F172A]">{brand.displayName}</h1>
                <svg className="w-[22px] h-[22px] text-[var(--gp-acc,#7A2E4A)] flex-shrink-0 translate-y-[1px]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23 12l-2.44-2.79.34-3.69-3.61-.82-1.89-3.2L12 3 8.6 1.5 6.71 4.69 3.1 5.5l.34 3.7L1 12l2.44 2.79-.34 3.7 3.61.82L8.6 22.5 12 21l3.4 1.5 1.89-3.19 3.61-.82-.34-3.7L23 12zm-10 5l-3-3 1.41-1.41L12 14.17l4.59-4.58L18 11l-6 6z" />
                </svg>
              </div>

              {/* Stats */}
              <div className="flex flex-wrap items-center gap-4 sm:gap-6 mb-4">
                <div className="flex items-center gap-1">
                  <span className="font-semibold text-[#0F172A]">{productsData.pagination.total}</span>
                  <span className="text-[#64748B]">products</span>
                </div>
                {brand.category && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(brand.category) && (
                  <div className="flex items-center gap-1">
                    <span className="text-[#64748B]">Category:</span>
                    <span className="font-semibold text-[#0F172A]">{brand.category}</span>
                  </div>
                )}
              </div>

              {/* Description */}
              {brand.description && (
                <p className="text-[#0F172A] mb-4 whitespace-pre-wrap">
                  <TranslatedText text={brand.description} />
                </p>
              )}

              {/* Contact Information */}
              <div className="flex flex-wrap gap-3 items-center text-sm">
                {brand.website && (
                  <a
                    href={brand.website.startsWith('http') ? brand.website : `https://${brand.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#0F172A] hover:text-transparent hover:bg-clip-text hover:bg-gradient-to-r hover:from-[#18181B] hover:via-[#18181B] hover:to-[#18181B] transition-all"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                    </svg>
                    <span className="font-medium">{formatWebsiteUrl(brand.website)}</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Products Section */}
          <div className="mt-8">
            <FilterableProductLayout
              categoryName="Products"
              subtitle={`${productsData.pagination.total} products from ${brand.displayName}`}
              stickyTop="1.5rem"
              sidebar={
                <RetailBrandProductFilters
                  brandName={brandName}
                  currentSortBy={sortBy}
                  currentFilter={filter}
                  currentPriceRange={priceRange}
                  currentInStock={inStock}
                  currentCategory={category}
                  currentColors={colorsArray}
                  currentSizes={sizesArray}
                  currentDynamicFilters={dynamicFilters}
                  brandCategories={brandCategories}
                />
              }
              mobileSidebar={
                <RetailBrandProductFilters
                  brandName={brandName}
                  currentSortBy={sortBy}
                  currentFilter={filter}
                  currentPriceRange={priceRange}
                  currentInStock={inStock}
                  currentCategory={category}
                  currentColors={colorsArray}
                  currentSizes={sizesArray}
                  currentDynamicFilters={dynamicFilters}
                  brandCategories={brandCategories}
                  isMobile
                />
              }
            >

              {products.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-xl">
                  <div className="text-5xl mb-4">📦</div>
                  <p className="text-lg text-[#64748B] mb-2">No products available</p>
                  <p className="text-sm text-[#64748B]">
                    {filter === 'all' ? 'This brand hasn\'t added any products yet' :
                      filter === 'sale' ? 'No sale products available at this time' :
                        filter === 'best-products' ? 'No best products available at this time' :
                          'No recent products available at this time'}
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                    {products.map((product) => {
                      const displayImage = product.retail_product_images?.find(img => img.is_primary)?.image_url ||
                        product.retail_product_images?.[0]?.image_url ||
                        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80';

                      return (
                        <Link
                          key={product.id}
                          href={`/retail/products/${product.slug}`}
                          className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
                        >
                          {/* Product Image */}
                          <div className="relative aspect-square bg-gray-100 overflow-hidden">
                            <img
                              src={displayImage}
                              alt={product.name}
                              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            {(product.sale_percentage ?? 0) > 0 && (
                              <div className="absolute top-2 right-2 bg-[#18181B] !text-white text-xs font-bold px-2 py-1 rounded-lg">
                                -{product.sale_percentage}%
                              </div>
                            )}
                          </div>

                          {/* Product Info */}
                          <div className="p-3 md:p-4">
                            <h3 className="text-sm md:text-base font-medium text-[#0F172A] mb-2 line-clamp-2 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-[#18181B] group-hover:via-[#18181B] group-hover:to-[#18181B] transition-all">
                              <TranslatedText text={product.name} />
                            </h3>

                            {/* Price */}
                            <div className="flex items-center gap-2">
                              <span className="text-base md:text-lg font-bold text-[#0F172A]">
                                ₺{product.retail_price?.toFixed(2) || '0.00'}
                              </span>
                              {(product.sale_percentage ?? 0) > 0 && (
                                <span className="text-xs md:text-sm text-[#64748B] line-through">
                                  ₺{(product.retail_price / (1 - (product.sale_percentage ?? 0) / 100)).toFixed(2)}
                                </span>
                              )}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>

                  {/* Pagination */}
                  {productsData.pagination.totalPages > 1 && (
                    <div className="mt-8 flex justify-center gap-2">
                      {page > 1 && (
                        <Link
                          href={`/retail/brands/${brandName}?${new URLSearchParams(
                            buildPaginationParams(page - 1, searchParamsData)
                          ).toString()}`}
                          className="px-4 py-2 border border-gray-300 rounded-lg text-[#0F172A] hover:bg-gray-50 transition-colors"
                        >
                          Previous
                        </Link>
                      )}
                      <span className="px-4 py-2 text-[#64748B]">
                        Page {page} of {productsData.pagination.totalPages}
                      </span>
                      {page < productsData.pagination.totalPages && (
                        <Link
                          href={`/retail/brands/${brandName}?${new URLSearchParams(
                            buildPaginationParams(page + 1, searchParamsData)
                          ).toString()}`}
                          className="px-4 py-2 bg-[#18181B] !text-white rounded-lg hover:bg-black transition-all"
                        >
                          Next
                        </Link>
                      )}
                    </div>
                  )}
                </>
              )}
            </FilterableProductLayout>
          </div>
        </div>
      </div>

      <RetailFooter />
    </div>
  );
}

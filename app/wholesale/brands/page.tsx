import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import BrandCard from '@/components/wholesale/BrandCard';
import BrandCardSkeleton from '@/components/wholesale/skeletons/BrandCardSkeleton';
import LoadMoreButton from '@/components/wholesale/LoadMoreButton';
import { serverApi } from '@/lib/api-server';
import { UiText } from '@/components/i18n/UiText';

interface Brand {
  id: string;
  brandName: string;
  displayName: string;
  country: string;
  logoUrl?: string;
  coverImageUrl?: string;
  followersCount?: number;
  totalFollowers?: number;
}

interface BrandsPageProps {
  searchParams: Promise<{
    page?: string;
    search?: string;
  }>;
}

async function getAllBrands(page = 1, search?: string) {
  try {
    // Fetch all pages up to the current page to accumulate brands
    const allBrands: Brand[] = [];
    let currentPage = 1;
    let total = 0;
    let hasMore = true;

    while (currentPage <= page && hasMore) {
      const response = await serverApi.getApprovedBrands(currentPage, 20, search);
      
      // Handle different response formats
      let brandsArray: Brand[] = [];
      if (Array.isArray(response)) {
        brandsArray = response as Brand[];
      } else if (response.brands && Array.isArray(response.brands)) {
        brandsArray = response.brands as Brand[];
      } else if (response.data && Array.isArray(response.data)) {
        brandsArray = response.data as Brand[];
      }

      allBrands.push(...brandsArray);
      total = response.total || allBrands.length || 0;
      hasMore = brandsArray.length === 20 && allBrands.length < total;
      currentPage++;
    }
    
    return {
      brands: allBrands,
      total,
      page,
      hasMore: allBrands.length < total,
    };
  } catch (error) {
    console.error('Failed to fetch brands:', error);
    return {
      brands: [] as Brand[],
      total: 0,
      page: 1,
      hasMore: false,
    };
  }
}

// Format followers count
function formatFollowers(count?: number): string {
  if (!count) return '0';
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}K`;
  }
  return count.toString();
}

// Get brand image
function getBrandImage(brand: Brand): string {
  return brand.coverImageUrl || brand.logoUrl || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80';
}

// Get brand logo
function getBrandLogo(brand: Brand): string {
  return brand.logoUrl || brand.coverImageUrl || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80';
}

export default async function BrandsPage({ searchParams }: BrandsPageProps) {
  const params = await searchParams;
  const page = parseInt(params.page || '1', 10);
  const search = params.search;
  
  const { brands, total, hasMore } = await getAllBrands(page, search);
  
  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="wholesale-shell py-8 md:py-12">
        <div className="rounded-lg bg-gradient-to-r from-[var(--ws-navy)] via-[var(--ws-ink2)] to-[#26262c] text-white px-6 py-8 mb-8">
          <h1 className="text-2xl md:text-3xl font-black mb-2"><UiText en="Brands" tr="Markalar" /></h1>
          <p className="text-sm text-white/75">
            <UiText en="Discover and follow verified wholesale suppliers" tr="Doğrulanmış toptan tedarikçileri keşfedin ve takip edin" />
          </p>
        </div>

        <div className="mb-4 md:mb-6">
          <p className="text-sm text-[var(--ws-muted)]">
            <span className="font-bold text-[var(--ws-ink)]">{brands.length}</span> /{' '}
            <span className="font-bold text-[var(--ws-ink)]">{total}</span> <UiText en="brands shown" tr="marka gösteriliyor" />
          </p>
        </div>

        {/* Brands Grid */}
        {brands.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-lg text-[#64748B] mb-2"><UiText en="No brands found" tr="Marka bulunamadı" /></p>
            <p className="text-sm text-[#64748B]"><UiText en="Check back later for featured wholesale brands" tr="Öne çıkan toptan markalar için daha sonra tekrar bakın" /></p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-4 md:gap-6">
              {brands.map((brand) => {
                const followersCount = brand.followersCount || brand.totalFollowers || 0;
                return (
                  <BrandCard
                    key={brand.id}
                    id={brand.id}
                    name={brand.displayName}
                    brandName={brand.brandName}
                    location={brand.country}
                    followers={formatFollowers(followersCount)}
                    image={getBrandImage(brand)}
                    logo={getBrandLogo(brand)}
                    basePath="/wholesale"
                  />
                );
              })}
            </div>

            {/* Load More Button */}
            {hasMore && <LoadMoreButton hasMore={hasMore} nextPage={page + 1} />}
          </>
        )}
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}


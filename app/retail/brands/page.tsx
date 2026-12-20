import RetailNavbar from '@/components/retail/RetailNavbar';
import RetailFooter from '@/components/retail/RetailFooter';
import { serverApi } from '@/lib/api-server';
import Link from 'next/link';

interface Brand {
  id: string;
  brandName: string;
  displayName: string;
  country: string;
  logoUrl?: string;
  coverImageUrl?: string;
  description?: string;
}

interface BrandsPageProps {
  searchParams: Promise<{
    page?: string;
    search?: string;
  }>;
}

async function getAllBrands(page = 1, search?: string) {
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/retail-brands/approved?page=${page}&limit=20${search ? `&search=${encodeURIComponent(search)}` : ''}`,
      { cache: 'no-store' }
    );
    
    if (!response.ok) {
      throw new Error('Failed to fetch brands');
    }

    const data = await response.json();
    
    // Handle different response formats
    let brandsArray: Brand[] = [];
    let total = 0;
    
    if (Array.isArray(data)) {
      brandsArray = data as Brand[];
      total = brandsArray.length;
    } else if (data.brands && Array.isArray(data.brands)) {
      brandsArray = data.brands as Brand[];
      total = data.total || brandsArray.length;
    } else if (data.data && Array.isArray(data.data)) {
      brandsArray = data.data as Brand[];
      total = data.total || brandsArray.length;
    }

    // Fetch all pages up to current page
    const allBrands: Brand[] = [];
    for (let p = 1; p <= page; p++) {
      if (p === page) {
        allBrands.push(...brandsArray);
      } else {
        const prevResponse = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/retail-brands/approved?page=${p}&limit=20${search ? `&search=${encodeURIComponent(search)}` : ''}`,
          { cache: 'no-store' }
        );
        if (prevResponse.ok) {
          const prevData = await prevResponse.json();
          const prevBrands = Array.isArray(prevData) ? prevData : (prevData.brands || prevData.data || []);
          allBrands.push(...prevBrands);
        }
      }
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

// Get brand image
function getBrandImage(brand: Brand): string {
  return brand.coverImageUrl || brand.logoUrl || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80';
}

// Get brand logo
function getBrandLogo(brand: Brand): string {
  return brand.logoUrl || brand.coverImageUrl || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80';
}

export default async function RetailBrandsPage({ searchParams }: BrandsPageProps) {
  const params = await searchParams;
  const page = parseInt(params.page || '1', 10);
  const search = params.search;
  
  const { brands, total, hasMore } = await getAllBrands(page, search);
  
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <RetailNavbar />

      {/* Main Content */}
      <main className="flex-1 retail-shell retail-shell-wide py-8 md:py-12 pb-20 lg:pb-8">
        <div>
        {/* Page Header */}
        <div className="mb-6 md:mb-8">
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-[#0F172A] mb-2">
            Featured Retail Brands
          </h1>
          <p className="text-sm md:text-base text-[#64748B]">
            Discover trusted retail brands and sellers
          </p>
        </div>

        {/* Results Count */}
        <div className="mb-4 md:mb-6">
          <p className="text-sm text-[#64748B]">
            Showing <span className="font-medium text-[#0F172A]">{brands.length}</span> of{' '}
            <span className="font-medium text-[#0F172A]">{total}</span> brands
          </p>
        </div>

        {/* Brands Grid */}
        {brands.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-lg text-[#64748B] mb-2">No brands found</p>
            <p className="text-sm text-[#64748B]">Check back later for featured retail brands</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-4 md:gap-6">
              {brands.map((brand) => (
                <Link key={brand.id} href={`/retail/brands/${brand.brandName}`}>
                  <div className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow cursor-pointer h-full flex flex-col">
                    {/* Brand Image */}
                    <div 
                      className="w-full h-48 bg-cover bg-center bg-no-repeat"
                      style={{
                        backgroundImage: `url('${getBrandImage(brand)}')`
                      }}
                    />
                    <div className="p-6 flex-1 flex flex-col">
                      <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-12 rounded-xl bg-[#FAFAFA] flex items-center justify-center overflow-hidden flex-shrink-0">
                          <img 
                            src={getBrandLogo(brand)} 
                            alt={brand.displayName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-[#0F172A] mb-1 truncate">{brand.displayName}</h3>
                          <p className="text-sm text-[#64748B]">{brand.country}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-4 border-t border-gray-100 mt-auto">
                        <span className="text-sm text-transparent bg-clip-text bg-[#18181B] font-medium">
                          View Products →
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Load More Button */}
            {hasMore && (
              <div className="mt-8 text-center">
                <Link
                  href={`/retail/brands?page=${page + 1}${search ? `&search=${encodeURIComponent(search)}` : ''}`}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#18181B] !text-white rounded-xl font-medium hover:bg-black transition-all shadow-md hover:shadow-lg"
                >
                  Load More Brands
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </Link>
              </div>
            )}
          </>
        )}
        </div>
      </main>

      <RetailFooter />
    </div>
  );
}

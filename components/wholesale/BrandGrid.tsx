import BrandCard from './BrandCard';

interface Brand {
  id: number;
  name: string;
  brandName: string;
  location: string;
  followers: string;
  image: string;
}

interface BrandGridProps {
  brands: Brand[];
  basePath?: string;
}

export default function BrandGrid({ brands, basePath = '/wholesale' }: BrandGridProps) {
  return (
    <div>
      {/* Results Count */}
      <div className="mb-4 md:mb-6">
        <p className="text-sm text-[#64748B]">
          Showing <span className="font-medium text-[#0F172A]">{brands.length}</span> brands
        </p>
      </div>

      {/* Brands Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-4 md:gap-6">
        {brands.map((brand) => (
          <BrandCard
            key={brand.id}
            id={brand.id}
            name={brand.name}
            brandName={brand.brandName}
            location={brand.location}
            followers={brand.followers}
            image={brand.image}
            basePath={basePath}
          />
        ))}
      </div>

      {/* Load More Button (Optional) */}
      {brands.length >= 12 && (
        <div className="mt-8 md:mt-12 flex justify-center">
          <button className="px-8 py-3.5 bg-white border border-gray-200 text-[#0F172A] font-semibold rounded-xl hover:bg-[#FAFAFA] transition-colors">
            Load More
          </button>
        </div>
      )}
    </div>
  );
}


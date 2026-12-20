import Link from 'next/link';
import FollowButton from '@/components/wholesale/FollowButton';

interface BrandCardProps {
  id: string | number;
  name: string;
  brandName: string;
  location: string;
  followers: string;
  image: string;
  logo?: string;
  basePath?: string;
}

export default function BrandCard({ id, name, brandName, location, followers, image, logo, basePath = '/wholesale' }: BrandCardProps) {
  return (
    <Link href={`${basePath}/brands/${brandName}`}>
      <div className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow cursor-pointer h-full flex flex-col">
        {/* Brand Image */}
        <div 
          className="w-full h-48 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `url('${image}')`
          }}
        />
        <div className="p-6 flex-1 flex flex-col">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-xl bg-[#FAFAFA] flex items-center justify-center overflow-hidden flex-shrink-0">
              <img 
                src={logo || image} 
                alt={name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-[#0F172A] mb-1 truncate">{name}</h3>
              <p className="text-sm text-[#64748B]">{location}</p>
            </div>
          </div>
          <div className="flex items-center justify-between pt-4 border-t border-gray-100 mt-auto">
            <span className="text-sm text-[#64748B]">{followers} followers</span>
            <FollowButton brandId={String(id)} />
          </div>
        </div>
      </div>
    </Link>
  );
}


'use client';

import { useState } from 'react';
import Link from 'next/link';

interface Category {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string;
}

interface CategoryGridProps {
  categories: Category[];
}

export default function CategoryGrid({ categories }: CategoryGridProps) {
  const [showAll, setShowAll] = useState(false);
  const displayedCategories = showAll ? categories : categories.slice(0, 8);

  // Fallback gradient colors if no image
  const getFallbackGradient = (index: number) => {
    const gradients = [
      'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)',      // Grey
      'linear-gradient(135deg, #1e40af 0%, #1e3a8a 100%)',      // Dark Blue
      'linear-gradient(135deg, #ec4899 0%, #db2777 100%)',      // Pink
      'linear-gradient(135deg, #a78bfa 0%, #8b5cf6 100%)',      // Purple
      'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)',      // Yellow
      'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',      // Orange
      'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)',      // Green
      'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',      // Blue
    ];
    return gradients[index % gradients.length];
  };

  return (
    <div className="mb-12">
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {displayedCategories.map((category, index) => {
          return (
            <Link
              key={category.id}
              href={`/retail/products?category=${category.slug}`}
              className="rounded-2xl p-5 md:p-6 relative overflow-hidden hover:scale-[1.02] hover:shadow-xl transition-all duration-300 ease-in-out cursor-pointer min-h-[140px] md:min-h-[160px] flex flex-col justify-between group"
              style={{
                backgroundImage: category.imageUrl
                  // Quoted: these are admin-editable URLs and now carry query
                  // strings (the Pexels crop params), which an unquoted url()
                  // token tolerates but a stray paren or space would break.
                  ? `url("${category.imageUrl.replace(/"/g, '%22')}")`
                  : getFallbackGradient(index),
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
              }}
            >
              {/* Overlay for better text readability */}
              <div className="absolute inset-0 bg-gradient-to-br from-black/50 via-black/40 to-black/50 group-hover:from-black/60 group-hover:via-black/50 group-hover:to-black/60 transition-all duration-300 rounded-2xl" />
              
              {/* Category Name */}
              <h3 className="text-white font-bold text-base md:text-lg lg:text-xl z-10 relative leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                {category.name}
              </h3>
              
              {/* Decorative glow effect */}
              <div className="absolute bottom-0 right-0 w-24 h-24 md:w-32 md:h-32 opacity-20 group-hover:opacity-30 transition-opacity">
                <div className="w-full h-full rounded-full bg-white blur-2xl" />
              </div>
            </Link>
          );
        })}
      </div>
      
      {/* More Button - Show if there are more than 8 categories */}
      {categories.length > 8 && !showAll && (
        <div className="flex justify-center mt-8">
          <button
            onClick={() => setShowAll(true)}
            className="px-8 py-3 rounded-full bg-white border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 hover:border-gray-400 hover:shadow-lg transition-all flex items-center justify-center text-base shadow-md hover:scale-105 cursor-pointer"
          >
            More
          </button>
        </div>
      )}
      
      {/* Show Less Button - Show when all categories are displayed */}
      {showAll && categories.length > 8 && (
        <div className="flex justify-center mt-8">
          <button
            onClick={() => {
              setShowAll(false);
              // Scroll to top of categories grid
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="px-8 py-3 rounded-full bg-white border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 hover:border-gray-400 hover:shadow-lg transition-all flex items-center justify-center text-base shadow-md hover:scale-105 cursor-pointer"
          >
            Show Less
          </button>
        </div>
      )}
    </div>
  );
}


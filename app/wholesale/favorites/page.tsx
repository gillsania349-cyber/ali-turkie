'use client';

import { useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ProductCard from '@/components/ProductCard';
import Link from 'next/link';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  fetchFavourites,
  removeFavourite,
  selectFavouriteItems,
  selectFavouritesLoading,
  selectFavouritesPagination,
} from '@/store/slices/favouritesSlice';
import { useAuth } from '@/contexts/AuthContext';
import { TranslatedText } from '@/components/i18n/TranslatedText';
import { useWishlist } from '@/lib/wholesale/wishlist';
import FavouriteStores from '@/components/wholesale/brand/FavouriteStores';

export default function WholesaleFavoritesPage() {
  const dispatch = useAppDispatch();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const favourites = useAppSelector(selectFavouriteItems);
  const loading = useAppSelector(selectFavouritesLoading);
  const pagination = useAppSelector(selectFavouritesPagination);
  // Guests see what they saved in this browser; signed-in buyers see their account's favourites.
  const guestSaved = useWishlist();
  const saved = isAuthenticated ? [] : guestSaved;

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchFavourites({ page: 1, limit: 40 }));
    }
  }, [dispatch, isAuthenticated]);

  const handleRemoveFavourite = (productId: string) => {
    dispatch(removeFavourite(productId));
  };

  const savedIds = new Set(saved.map((item) => item.id));
  const serverOnly = favourites.filter((item) => !savedIds.has(item.product.id));
  const hasFavorites = saved.length > 0 || serverOnly.length > 0;

  // Show loading state
  if ((authLoading || loading) && saved.length === 0) {
    return (
      <div className="min-h-screen bg-[#FAFAFA]">
        <Navbar />
        <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          <div className="mb-6 md:mb-8">
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-[#0F172A] mb-2">
              My Favorites
            </h1>
            <p className="text-sm md:text-base text-[#64748B]">Loading...</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="bg-white rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[3/4] bg-gray-200" />
                <div className="p-3">
                  <div className="h-3 bg-gray-200 rounded mb-2" />
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                </div>
              </div>
            ))}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <Navbar />

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        {/* Page Header */}
        <div className="mb-6 md:mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-[#0F172A] mb-2">
                My Favorites
              </h1>
              <p className="text-sm md:text-base text-[#64748B]">
                {hasFavorites
                  ? `${saved.length + serverOnly.length} ${saved.length + serverOnly.length === 1 ? 'item' : 'items'} saved`
                  : 'Items you save will appear here'}
              </p>
            </div>
          </div>
        </div>

        <FavouriteStores />

        {!isAuthenticated && saved.length > 0 && (
          <p className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            These favourites are saved only in this browser.{' '}
            <Link href="/auth/login?redirect=/wholesale/favorites" className="font-semibold underline">
              Sign in
            </Link>{' '}
            to keep them on your account and see them on any device.
          </p>
        )}

        {/* Favorites Content */}
        {hasFavorites ? (
          <>
            {/* Desktop: Products Grid */}
            <div className="hidden sm:block">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                {saved.map((product) => (
                  <ProductCard
                    key={product.id}
                    id={product.id}
                    slug={product.slug}
                    name={product.name}
                    brand={product.brand}
                    price={product.price}
                    originalPrice={product.originalPrice}
                    image={product.image}
                    rating={product.rating}
                    reviewCount={product.reviewCount}
                    basePath="/wholesale"
                    wholesaleB2B={product.wholesaleB2B}
                  />
                ))}
                {serverOnly.map((favourite) => {
                  const product = favourite.product;
                  const salePercentage = product.salePercentage || 0;
                  const finalPrice =
                    salePercentage > 0
                      ? product.wholesalePrice * (1 - salePercentage / 100)
                      : product.wholesalePrice;
                  const originalPrice =
                    salePercentage > 0 ? product.wholesalePrice : undefined;

                  return (
                    <ProductCard
                      key={favourite.id}
                      id={product.id}
                      slug={product.slug}
                      name={product.name}
                      brand={product.brandName}
                      price={`₺${finalPrice.toFixed(2)}`}
                      originalPrice={
                        originalPrice ? `₺${originalPrice.toFixed(2)}` : undefined
                      }
                      image={product.imageUrl || '/placeholder-product.png'}
                      rating={product.rating}
                      reviewCount={product.reviewCount}
                      favoriteCount={product.favouritesCount}
                      statusBadge={
                        salePercentage > 0
                          ? { text: 'SALE', type: 'sale' }
                          : undefined
                      }
                      basePath="/wholesale"
                      isFavourited={true}
                    />
                  );
                })}
              </div>
            </div>

            {/* Mobile: Products List */}
            <div className="sm:hidden space-y-4">
              {favourites.map((favourite) => {
                const product = favourite.product;
                const salePercentage = product.salePercentage || 0;
                const finalPrice =
                  salePercentage > 0
                    ? product.wholesalePrice * (1 - salePercentage / 100)
                    : product.wholesalePrice;
                const originalPrice =
                  salePercentage > 0 ? product.wholesalePrice : undefined;

                return (
                  <div
                    key={favourite.id}
                    className="bg-white rounded-xl overflow-hidden shadow-sm"
                  >
                    <Link
                      href={`/wholesale/products/${product.slug}`}
                      className="flex gap-4 p-4"
                    >
                      <div className="w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
                        <img
                          src={product.imageUrl || '/placeholder-product.png'}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-[#0F172A] mb-1 truncate">
                          <TranslatedText text={product.name} />
                        </h3>
                        <p className="text-sm text-[#64748B] mb-2">
                          {product.brandName}
                        </p>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-lg font-bold text-[#0F172A]">
                            ₺{finalPrice.toFixed(2)}
                          </span>
                          {originalPrice && (
                            <span className="text-sm text-[#64748B] line-through">
                              ₺{originalPrice.toFixed(2)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {[...Array(5)].map((_, i) => (
                            <svg
                              key={i}
                              className={`w-3 h-3 ${
                                i < Math.floor(product.rating)
                                  ? 'text-yellow-400 fill-yellow-400'
                                  : 'text-gray-300'
                              }`}
                              viewBox="0 0 24 24"
                            >
                              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                            </svg>
                          ))}
                          <span className="text-xs text-[#64748B] ml-1">
                            ({product.reviewCount})
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          handleRemoveFavourite(product.id);
                        }}
                        className="flex-shrink-0 p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <svg
                          className="w-5 h-5"
                          fill="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                        </svg>
                      </button>
                    </Link>
                  </div>
                );
              })}
            </div>

            {/* Pagination info */}
            {pagination.totalPages > 1 && (
              <div className="text-center mt-8">
                <p className="text-sm text-[#64748B]">
                  Showing {favourites.length} of {pagination.total} items
                </p>
              </div>
            )}
          </>
        ) : (
          /* Empty State */
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <div className="max-w-md mx-auto">
              <div className="w-24 h-24 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
                <svg
                  className="w-12 h-12 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                  />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-[#0F172A] mb-2">
                No favorites yet
              </h2>
              <p className="text-[#64748B] mb-6">
                Start saving your favorite products and they'll appear here
              </p>
              <Link
                href="/wholesale/products"
                className="inline-block px-6 py-3 bg-[#18181B] text-white rounded-lg font-medium hover:bg-[#0F172A] transition-colors"
              >
                Browse Products
              </Link>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

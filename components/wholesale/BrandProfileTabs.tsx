'use client';

import { useState } from 'react';
import ProductCard from '@/components/ProductCard';

interface BrandProfileTabsProps {
  posts: {
    id: number;
    image: string;
    likes: number;
    comments: number;
  }[];
  shopProducts: {
    id: number;
    image: string;
    price: string;
    name: string;
    brand: string;
    rating: number;
    reviewCount: number;
  }[];
  likedPosts: {
    id: number;
    image: string;
  }[];
}

export default function BrandProfileTabs({ posts, shopProducts, likedPosts }: BrandProfileTabsProps) {
  const [activeTab, setActiveTab] = useState('shop');

  return (
    <>
      {/* Tab Navigation */}
      <div className="border-t border-gray-200">
        <div className="flex items-center justify-center sm:justify-start gap-8">
          {[
            { id: 'posts', label: 'Posts', icon: 'grid' },
            { id: 'shop', label: 'Shop', icon: 'shop' },
            { id: 'likes', label: 'Likes', icon: 'heart' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 py-4 px-2 transition-colors ${
                activeTab === tab.id
                  ? 'text-[#0F172A]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {tab.icon === 'grid' && (
                <svg className={`w-5 h-5 ${activeTab === tab.id ? 'text-[#0F172A]' : 'text-[#64748B]'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
                </svg>
              )}
              {tab.icon === 'shop' && (
                <svg className={`w-5 h-5 ${activeTab === tab.id ? 'text-[#0F172A]' : 'text-[#64748B]'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a1.125 1.125 0 112.25 0 1.125 1.125 0 01-2.25 0zm11.25 0a1.125 1.125 0 112.25 0 1.125 1.125 0 01-2.25 0z" />
                </svg>
              )}
              {tab.icon === 'heart' && (
                <svg className={`w-5 h-5 ${activeTab === tab.id ? 'text-[#0F172A]' : 'text-[#64748B]'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                </svg>
              )}
              <span className="text-sm font-medium uppercase tracking-wide">{tab.label}</span>
              {/* Active Tab Underline */}
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0F172A]"></div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Content Grid */}
      <div className="mt-6">
        {/* Posts Tab */}
        {activeTab === 'posts' && (
          <div className="grid grid-cols-3 gap-0.5 sm:gap-1">
            {posts.map((post) => (
              <div key={post.id} className="aspect-square relative group cursor-pointer bg-gray-100">
                <img
                  src={post.image}
                  alt={`Post ${post.id}`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center gap-6 opacity-0 group-hover:opacity-100">
                  <div className="flex items-center gap-2 text-white">
                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                    </svg>
                    <span className="font-semibold">{post.likes}</span>
                  </div>
                  <div className="flex items-center gap-2 text-white">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
                    </svg>
                    <span className="font-semibold">{post.comments}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Shop Tab */}
        {activeTab === 'shop' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {shopProducts.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                name={product.name}
                brand={product.brand}
                price={product.price}
                image={product.image}
                rating={product.rating}
                reviewCount={product.reviewCount}
              />
            ))}
          </div>
        )}

        {/* Likes Tab */}
        {activeTab === 'likes' && (
          <div className="grid grid-cols-3 gap-0.5 sm:gap-1">
            {likedPosts.map((post) => (
              <div key={post.id} className="aspect-square relative bg-gray-100">
                <img
                  src={post.image}
                  alt={`Liked post ${post.id}`}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}


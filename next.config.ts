import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Avoid soft-nav restoring a stale client tree for seller forms (e.g. Add Product).
  experimental: {
    staleTimes: {
      dynamic: 0,
      static: 30,
    },
  },
  async redirects() {
    return [
      { source: '/terms', destination: '/legal/terms', permanent: false },
      { source: '/privacy', destination: '/legal/privacy', permanent: false },
      // Early prototype pages with hard-coded sample data; the real ones live under each section.
      { source: '/dashboard', destination: '/wholesale/dashboard', permanent: false },
      { source: '/dashboard/:path*', destination: '/wholesale/dashboard/:path*', permanent: false },
      { source: '/product', destination: '/wholesale/products', permanent: false },
      { source: '/retail-product', destination: '/retail/products', permanent: false },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'images.pexels.com',
      },
      {
        protocol: 'https',
        hostname: 'randomuser.me',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
  // Backend API is proxied via app/api/backend/[...path]/route.ts so auth
  // cookies are not forwarded (prevents HTTP 431 header-size errors).
  // Set NEXT_PUBLIC_API_URL to <frontend origin>/api/backend in production.
};

export default nextConfig;

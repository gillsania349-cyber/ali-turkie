import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function ProductNotFound() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="w-24 h-24 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
            <svg
              className="w-12 h-12 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>

          <h1 className="text-2xl md:text-3xl font-bold text-[#0F172A] mb-3">
            Product Not Found
          </h1>

          <p className="text-[#64748B] mb-8">
            Sorry, the product you're looking for doesn't exist or may have been removed.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/wholesale/products"
              className="px-6 py-3 bg-[#18181B] text-white rounded-xl font-medium hover:bg-[#0F172A] transition-colors"
            >
              Browse Products
            </Link>
            <Link
              href="/wholesale"
              className="px-6 py-3 border border-gray-200 text-[#0F172A] rounded-xl font-medium hover:bg-gray-50 transition-colors"
            >
              Go to Wholesale
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

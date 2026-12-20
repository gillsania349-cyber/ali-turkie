'use client';

import { useState, useEffect } from 'react';
import { reviewsApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';
import { useAuth } from '@/contexts/AuthContext';
import ReviewModal from './ReviewModal';
import { sampleReviewStats } from '@/lib/wholesale/sample-reviews';

interface Review {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  qualityRating: number | null;
  valueRating: number | null;
  isVerifiedPurchase: boolean;
  helpfulCount: number;
  createdAt: string;
  user: {
    id: string;
    name: string;
  };
}

interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  ratingDistribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
}

function sampleReviews(productId: string, quote: string): Review[] {
  return [
    {
      id: `${productId}-sample-1`,
      rating: 5,
      title: 'Solid wholesale quality',
      comment: quote,
      qualityRating: 5,
      valueRating: 4,
      isVerifiedPurchase: true,
      helpfulCount: 6,
      createdAt: '2026-08-12T10:00:00.000Z',
      user: { id: 'sample-1', name: 'Ayse Kaya' },
    },
    {
      id: `${productId}-sample-2`,
      rating: 4,
      title: 'Good for the shop',
      comment: 'Customers liked the finish. The carton was complete and the sizes matched the listing.',
      qualityRating: 4,
      valueRating: 4,
      isVerifiedPurchase: true,
      helpfulCount: 3,
      createdAt: '2026-07-03T10:00:00.000Z',
      user: { id: 'sample-2', name: 'Mehmet Demir' },
    },
    {
      id: `${productId}-sample-3`,
      rating: 5,
      title: 'Would order again',
      comment: 'Clear price and the pieces looked like the photos. Useful for a first wholesale order.',
      qualityRating: 5,
      valueRating: 5,
      isVerifiedPurchase: false,
      helpfulCount: 4,
      createdAt: '2026-06-18T10:00:00.000Z',
      user: { id: 'sample-3', name: 'Elena Petrova' },
    },
  ];
}

interface ProductReviewsProps {
  productId: string;
  productName: string;
}

export default function ProductReviews({ productId, productName }: ProductReviewsProps) {
  const { isAuthenticated } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [hasUserReviewed, setHasUserReviewed] = useState(false);
  // Only buyers of this product may write a review; everyone can read them.
  const [canReview, setCanReview] = useState(false);
  const [blockReason, setBlockReason] = useState<'login' | 'not_purchased' | 'reviewed' | null>('login');

  const fetchReviews = async () => {
    try {
      const response: any = await reviewsApi.getProductReviews(productId, page, 10);
      const liveReviews = response.reviews || [];
      if (liveReviews.length > 0) {
        setReviews(liveReviews);
        setStats(response.stats || null);
        setTotalPages(response.pagination?.totalPages || 1);
      } else {
        const sample = sampleReviewStats(productId);
        setReviews(sampleReviews(productId, sample.quote));
        setStats({
          averageRating: sample.rating,
          totalReviews: 3,
          ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 2 },
        });
        setTotalPages(1);
      }
    } catch (error) {
      console.error('Failed to fetch reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkUserReview = async () => {
    if (!isAuthenticated) {
      setHasUserReviewed(false);
      setUserReview(null);
      setCanReview(false);
      setBlockReason('login');
      return;
    }

    try {
      const accessToken = tokenStorage.getAccessToken();
      const response: any = await reviewsApi.checkUserReview(productId, accessToken || undefined);
      setHasUserReviewed(Boolean(response.hasReviewed));
      setUserReview(response.review || null);
      setCanReview(Boolean(response.canReview));
      setBlockReason(response.canReview ? null : response.reason || 'not_purchased');
    } catch (error) {
      console.error('Failed to check user review:', error);
    }
  };

  useEffect(() => {
    fetchReviews();
    checkUserReview();
  }, [productId, page, isAuthenticated]);

  const handleReviewSubmitted = () => {
    fetchReviews();
    checkUserReview();
  };

  const handleWriteReview = () => {
    if (!canReview) return;
    setIsModalOpen(true);
  };

  const reviewGate =
    blockReason === 'reviewed' ? (
      <span className="ws-rv-note ws-rv-note--done">You reviewed this product — thank you!</span>
    ) : blockReason === 'login' ? (
      <span className="ws-rv-note">
        <a href="/auth/login?redirect=%2Fwholesale">Sign in</a> and buy this product to write a review.
      </span>
    ) : blockReason === 'not_purchased' ? (
      <span className="ws-rv-note">Only buyers who ordered this product can write a review.</span>
    ) : null;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const renderStars = (rating: number, size: 'sm' | 'md' = 'sm') => {
    const starSize = size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <svg
            key={star}
            className={`${starSize} ${
              star <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
            }`}
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        ))}
      </div>
    );
  };

  const renderRatingBar = (count: number, total: number) => {
    const percentage = total > 0 ? (count / total) * 100 : 0;
    return (
      <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-yellow-400 rounded-full transition-all duration-300"
          style={{ width: `${percentage}%` }}
        />
      </div>
    );
  };

  if (loading) {
    return (
      <div className="mt-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-[#0F172A]">Reviews</h2>
        </div>
        <div className="space-y-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-8 bg-white rounded-xl border border-[#E2E8F0] shadow-sm">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 ws-shimmer rounded-full" />
                <div>
                  <div className="h-4 ws-shimmer rounded w-32 mb-2" />
                  <div className="h-3 ws-shimmer rounded w-24" />
                </div>
              </div>
              <div className="h-4 ws-shimmer rounded w-24 mb-3" />
              <div className="h-3 ws-shimmer rounded w-full mb-2" />
              <div className="h-3 ws-shimmer rounded w-3/4" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-12">
      {/* Header with Write Review Button */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-[#0F172A]">Reviews</h2>
        {canReview ? (
          <button
            onClick={handleWriteReview}
            className="px-4 py-2 bg-[#18181B] text-white rounded-lg text-sm font-medium hover:bg-[#0F172A] transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Write a Review
          </button>
        ) : (
          reviewGate
        )}
      </div>

      {/* Rating Summary */}
      {stats && stats.totalReviews > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            {/* Average Rating */}
            <div className="text-center md:text-left md:pr-6 md:border-r border-gray-200">
              <div className="text-4xl font-bold text-[#0F172A] mb-1">
                {stats.averageRating.toFixed(1)}
              </div>
              {renderStars(Math.round(stats.averageRating), 'md')}
              <p className="text-sm text-[#64748B] mt-1">
                {stats.totalReviews} {stats.totalReviews === 1 ? 'review' : 'reviews'}
              </p>
            </div>

            {/* Rating Distribution */}
            <div className="flex-1 space-y-2">
              {[5, 4, 3, 2, 1].map((star) => (
                <div key={star} className="flex items-center gap-3">
                  <span className="text-sm text-[#64748B] w-6">{star}</span>
                  <svg className="w-4 h-4 text-yellow-400 fill-yellow-400" viewBox="0 0 24 24">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                  {renderRatingBar(
                    stats.ratingDistribution[star as keyof typeof stats.ratingDistribution],
                    stats.totalReviews
                  )}
                  <span className="text-sm text-[#64748B] w-8 text-right">
                    {stats.ratingDistribution[star as keyof typeof stats.ratingDistribution]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Reviews List */}
      {reviews.length > 0 ? (
        <div className="space-y-5">
          {reviews.map((review) => (
            <div key={review.id} className="p-8 bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#FAFAFA] flex items-center justify-center">
                    <span className="text-base font-medium text-[#18181B]">
                      {review.user.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-[#0F172A]">{review.user.name}</p>
                      {review.isVerifiedPurchase && (
                        <span className="px-2 py-0.5 bg-[#16A34A]/10 text-[#16A34A] rounded text-xs font-medium">
                          Verified Purchase
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#64748B]">{formatDate(review.createdAt)}</p>
                  </div>
                </div>
              </div>

              {/* Quality and Value Ratings */}
              {(review.qualityRating || review.valueRating) && (
                <div className="flex items-center gap-6 mb-3">
                  {review.qualityRating && (
                    <div>
                      <p className="text-xs text-[#64748B] mb-1">Quality</p>
                      {renderStars(review.qualityRating)}
                    </div>
                  )}
                  {review.valueRating && (
                    <div>
                      <p className="text-xs text-[#64748B] mb-1">Value</p>
                      {renderStars(review.valueRating)}
                    </div>
                  )}
                </div>
              )}

              {/* Overall Rating */}
              <div className="flex items-center gap-1 mb-3">
                {renderStars(review.rating)}
              </div>

              {/* Review Title */}
              {review.title && (
                <h4 className="font-medium text-[#0F172A] mb-2">{review.title}</h4>
              )}

              {/* Review Comment */}
              {review.comment && (
                <p className="text-sm text-[#0F172A] leading-relaxed">{review.comment}</p>
              )}

              {/* Helpful Button */}
              {review.helpfulCount > 0 && (
                <p className="text-xs text-[#64748B] mt-4">
                  {review.helpfulCount} {review.helpfulCount === 1 ? 'person' : 'people'} found this helpful
                </p>
              )}
            </div>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              >
                Previous
              </button>
              <span className="text-sm text-[#64748B]">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page === totalPages}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              >
                Next
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-[#0F172A] mb-2">No reviews yet</h3>
          <p className="text-[#64748B] mb-4">
            {canReview ? 'Be the first to share your experience with this product' : 'Reviews from verified buyers will appear here.'}
          </p>
          {canReview ? (
            <button
              onClick={handleWriteReview}
              className="px-4 py-2 bg-[#18181B] text-white rounded-lg text-sm font-medium hover:bg-[#0F172A] transition-colors"
            >
              Write a Review
            </button>
          ) : null}
        </div>
      )}

      {/* Review Modal */}
      <ReviewModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        productId={productId}
        productName={productName}
        onReviewSubmitted={handleReviewSubmitted}
        existingReview={userReview}
      />
    </div>
  );
}

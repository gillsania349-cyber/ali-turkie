'use client';

import { useState } from 'react';
import { reviewsApi } from '@/lib/api';
import { tokenStorage } from '@/lib/auth';
import { TranslatedText } from '@/components/i18n/TranslatedText';

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  productId: string;
  productName: string;
  onReviewSubmitted: () => void;
  existingReview?: {
    id: string;
    rating: number;
    title?: string | null;
    comment?: string | null;
    qualityRating?: number | null;
    valueRating?: number | null;
  } | null;
}

export default function ReviewModal({
  isOpen,
  onClose,
  productId,
  productName,
  onReviewSubmitted,
  existingReview,
}: ReviewModalProps) {
  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState(existingReview?.title || '');
  const [comment, setComment] = useState(existingReview?.comment || '');
  const [qualityRating, setQualityRating] = useState(existingReview?.qualityRating || 0);
  const [valueRating, setValueRating] = useState(existingReview?.valueRating || 0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (rating === 0) {
      setError('Please select a rating');
      return;
    }

    setIsSubmitting(true);

    try {
      const accessToken = tokenStorage.getAccessToken();
      if (!accessToken) {
        setError('Please log in to submit a review');
        return;
      }

      const reviewData = {
        productId,
        rating,
        title: title.trim() || undefined,
        comment: comment.trim() || undefined,
        qualityRating: qualityRating > 0 ? qualityRating : undefined,
        valueRating: valueRating > 0 ? valueRating : undefined,
      };

      if (existingReview) {
        await reviewsApi.updateReview(existingReview.id, reviewData, accessToken);
      } else {
        await reviewsApi.createReview(reviewData, accessToken);
      }

      onReviewSubmitted();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit review');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStars = (
    currentRating: number,
    setCurrentRating: (r: number) => void,
    size: 'sm' | 'lg' = 'lg'
  ) => {
    const starSize = size === 'lg' ? 'w-8 h-8' : 'w-5 h-5';

    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setCurrentRating(star)}
            onMouseEnter={() => size === 'lg' && setHoverRating(star)}
            onMouseLeave={() => size === 'lg' && setHoverRating(0)}
            className="focus:outline-none transition-transform hover:scale-110"
          >
            <svg
              className={`${starSize} ${
                star <= (size === 'lg' ? hoverRating || currentRating : currentRating)
                  ? 'text-yellow-400 fill-yellow-400'
                  : 'text-gray-300'
              }`}
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-xl">
          <h2 className="text-xl font-semibold text-[#0F172A]">
            {existingReview ? 'Edit Review' : 'Write a Review'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Product Name */}
          <div>
            <p className="text-sm text-[#64748B] mb-1">Reviewing</p>
            <p className="font-medium text-[#0F172A]">
              <TranslatedText text={productName} />
            </p>
          </div>

          {/* Overall Rating */}
          <div>
            <label className="block text-sm font-medium text-[#0F172A] mb-2">
              Overall Rating <span className="text-red-500">*</span>
            </label>
            {renderStars(rating, setRating, 'lg')}
            {rating > 0 && (
              <p className="text-sm text-[#64748B] mt-1">
                {rating === 1 && 'Poor'}
                {rating === 2 && 'Fair'}
                {rating === 3 && 'Good'}
                {rating === 4 && 'Very Good'}
                {rating === 5 && 'Excellent'}
              </p>
            )}
          </div>

          {/* Quality and Value Ratings */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-2">
                Quality
              </label>
              {renderStars(qualityRating, setQualityRating, 'sm')}
            </div>
            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-2">
                Value for Money
              </label>
              {renderStars(valueRating, setValueRating, 'sm')}
            </div>
          </div>

          {/* Review Title */}
          <div>
            <label className="block text-sm font-medium text-[#0F172A] mb-2">
              Review Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summarize your experience"
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
              maxLength={255}
            />
          </div>

          {/* Review Comment */}
          <div>
            <label className="block text-sm font-medium text-[#0F172A] mb-2">
              Your Review
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience with this product..."
              rows={4}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent resize-none"
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg text-[#0F172A] font-medium hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || rating === 0}
              className="flex-1 px-4 py-2.5 bg-[#18181B] text-white rounded-lg font-medium hover:bg-[#0F172A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Submitting...' : existingReview ? 'Update Review' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

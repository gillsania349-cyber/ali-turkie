'use client';

import { Skeleton } from './ui/skeleton';

export function PostSkeleton() {
  return (
    <article className="border-b border-gray-200 pb-4 mb-0">
      {/* Header Skeleton */}
      <div className="flex items-center gap-3 px-4 py-3">
        <Skeleton className="w-9 h-9 rounded-full" />
        <div className="flex-1">
          <Skeleton className="h-4 w-24 mb-1" />
        </div>
      </div>

      {/* Image Skeleton */}
      <Skeleton className="w-full aspect-square" />

      {/* Actions Skeleton */}
      <div className="px-4 pt-3 space-y-2">
        <div className="flex items-center gap-4">
          <Skeleton className="h-6 w-6" />
          <Skeleton className="h-6 w-6" />
          <Skeleton className="h-6 w-6" />
        </div>
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-3 w-32" />
      </div>
    </article>
  );
}

export function ReelSkeleton() {
  return (
    <article className="border-b border-gray-200 pb-4 mb-0">
      {/* Header Skeleton */}
      <div className="flex items-center gap-3 px-4 py-3">
        <Skeleton className="w-9 h-9 rounded-full" />
        <div className="flex-1">
          <Skeleton className="h-4 w-24" />
        </div>
      </div>

      {/* Reel Skeleton */}
      <Skeleton className="w-full aspect-[9/16] max-h-[600px]" />

      {/* Actions Skeleton */}
      <div className="px-4 pt-3 space-y-2">
        <div className="flex items-center gap-4">
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-6 w-16" />
        </div>
        <Skeleton className="h-4 w-3/4" />
      </div>
    </article>
  );
}

export function ProductSkeleton() {
  return (
    <article className="border-b border-gray-200 pb-4 mb-0 bg-gray-50">
      {/* Header Skeleton */}
      <div className="flex items-center gap-3 px-4 py-3">
        <Skeleton className="w-9 h-9 rounded-full" />
        <div className="flex-1">
          <Skeleton className="h-4 w-24 mb-1" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>

      {/* Image Skeleton */}
      <Skeleton className="w-full aspect-square" />

      {/* Product Info Skeleton */}
      <div className="px-4 pt-3 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-10 w-full mt-2" />
      </div>
    </article>
  );
}

export function GridItemSkeleton() {
  return (
    <div className="space-y-2">
      <Skeleton className="w-full aspect-square" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}

export function MessageSkeleton() {
  return (
    <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200">
      <Skeleton className="w-12 h-12 rounded-full" />
      <div className="flex-1">
        <Skeleton className="h-4 w-32 mb-2" />
        <Skeleton className="h-3 w-48" />
      </div>
    </div>
  );
}

export function NotificationSkeleton() {
  return (
    <div className="flex items-start gap-3 px-4 py-3 border-b border-gray-100">
      <Skeleton className="w-10 h-10 rounded-full" />
      <div className="flex-1">
        <Skeleton className="h-4 w-full mb-2" />
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
  );
}

export function StorySkeleton() {
  return (
    <div className="flex flex-col items-center gap-1">
      <Skeleton className="w-16 h-16 rounded-full" />
      <Skeleton className="h-3 w-12" />
    </div>
  );
}

export function ProfileHeaderSkeleton() {
  return (
    <div className="px-4 py-6">
      <div className="flex items-center gap-6 mb-6">
        <Skeleton className="w-20 h-20 rounded-full" />
        <div className="flex-1 space-y-3">
          <Skeleton className="h-5 w-32" />
          <div className="flex gap-4">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-16" />
          </div>
        </div>
      </div>
      <Skeleton className="h-4 w-full mb-2" />
      <Skeleton className="h-4 w-2/3 mb-4" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}




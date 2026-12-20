export default function BrandCardSkeleton() {
  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden h-full">
      <div className="w-full h-48 ws-shimmer" />
      <div className="p-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-xl ws-shimmer flex-shrink-0" />
          <div className="flex-1">
            <div className="h-4 ws-shimmer rounded w-3/4 mb-2" />
            <div className="h-3 ws-shimmer rounded w-1/2" />
          </div>
        </div>
        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
          <div className="h-3 ws-shimmer rounded w-20" />
          <div className="h-6 ws-shimmer rounded w-16" />
        </div>
      </div>
    </div>
  );
}


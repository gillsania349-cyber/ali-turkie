export default function ProductCardSkeleton() {
  return (
    <div className="bg-white rounded-xl overflow-hidden h-full flex flex-col">
      <div className="relative aspect-[3/4] ws-shimmer" />
      <div className="p-4 flex-1 flex flex-col">
        <div className="h-3 ws-shimmer rounded w-1/3 mb-2" />
        <div className="h-4 ws-shimmer rounded w-full mb-1" />
        <div className="h-4 ws-shimmer rounded w-3/4 mb-3" />
        <div className="h-3 ws-shimmer rounded w-16 mb-2" />
        <div className="h-5 ws-shimmer rounded w-24 mb-2" />
        <div className="h-3 ws-shimmer rounded w-1/2" />
      </div>
    </div>
  );
}


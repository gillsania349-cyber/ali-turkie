export default function CategoryCardSkeleton() {
  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="w-full aspect-square ws-shimmer" />
      <div className="p-4">
        <div className="h-4 ws-shimmer rounded w-3/4 mx-auto" />
      </div>
    </div>
  );
}


export default function ProductTableRowSkeleton() {
  return (
    <tr>
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-lg ws-shimmer flex-shrink-0" />
          <div className="flex-1">
            <div className="h-4 ws-shimmer rounded w-3/4 mb-2" />
            <div className="h-3 ws-shimmer rounded w-1/2" />
          </div>
        </div>
      </td>
      <td className="px-6 py-4">
        <div className="h-4 ws-shimmer rounded w-20" />
      </td>
      <td className="px-6 py-4">
        <div className="h-4 ws-shimmer rounded w-16" />
      </td>
      <td className="px-6 py-4">
        <div className="h-4 ws-shimmer rounded w-24" />
      </td>
      <td className="px-6 py-4">
        <div className="h-6 ws-shimmer rounded-full w-20" />
      </td>
      <td className="px-6 py-4 text-right">
        <div className="h-8 ws-shimmer rounded-lg w-16 ml-auto" />
      </td>
    </tr>
  );
}


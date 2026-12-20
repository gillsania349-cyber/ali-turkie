'use client';

/** One product photo: "Main" badge, tap the star to make it the main photo, × to delete it. */
export default function PhotoThumb({
  url,
  isMain,
  onRemove,
  onMakeMain,
  size = 'h-12 w-12',
}: {
  url: string;
  isMain: boolean;
  onRemove?: () => void;
  onMakeMain?: () => void;
  size?: string;
}) {
  return (
    <div className={`group relative ${size} shrink-0`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt=""
        className={`h-full w-full rounded-lg object-cover ${isMain ? 'ring-2 ring-[#16A34A] ring-offset-1' : 'border border-[#E2E8F0]'}`}
      />
      {isMain ? (
        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded bg-[#16A34A] px-1 text-[9px] font-bold uppercase leading-[14px] text-white shadow-sm">
          Main
        </span>
      ) : onMakeMain ? (
        <button
          type="button"
          onClick={onMakeMain}
          title="Make this the main photo"
          aria-label="Make this the main photo"
          className="absolute bottom-0.5 left-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 text-[#64748B] shadow-sm hover:text-[#16A34A]"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3" aria-hidden="true">
            <path strokeLinejoin="round" d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
          </svg>
        </button>
      ) : null}
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          title="Delete photo"
          aria-label="Delete photo"
          className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white shadow-sm hover:bg-red-700"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="h-2.5 w-2.5" aria-hidden="true">
            <path strokeLinecap="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}

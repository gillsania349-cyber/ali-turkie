function Pulse({ className }: { className: string }) {
  return <div className={`animate-pulse rounded ${className}`} />;
}

function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <div key={`product-grid-skeleton-${index}`} className="space-y-2">
          <Pulse className="aspect-square w-full bg-gray-200" />
          <Pulse className="h-4 w-4/5 bg-gray-200" />
          <Pulse className="h-3 w-2/5 bg-gray-100" />
        </div>
      ))}
    </div>
  );
}

export function SocialHomePageSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 px-4 py-3">
        <div className="mx-auto flex max-w-5xl gap-4 overflow-hidden">
          {Array.from({ length: 7 }).map((_, index) => (
            <div key={`home-story-${index}`} className="space-y-2">
              <Pulse className="h-14 w-14 rounded-full bg-gray-200" />
              <Pulse className="h-3 w-12 bg-gray-100" />
            </div>
          ))}
        </div>
      </div>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
        {Array.from({ length: 3 }).map((_, index) => (
          <article key={`home-feed-${index}`} className="space-y-3 border-b border-gray-100 pb-5">
            <div className="flex items-center gap-3">
              <Pulse className="h-9 w-9 rounded-full bg-gray-200" />
              <Pulse className="h-4 w-28 bg-gray-200" />
            </div>
            <Pulse className="aspect-square w-full bg-gray-200" />
            <div className="space-y-2">
              <Pulse className="h-4 w-24 bg-gray-100" />
              <Pulse className="h-4 w-full bg-gray-100" />
              <Pulse className="h-3 w-2/3 bg-gray-100" />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function SocialShopPageSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 px-4 py-4">
        <div className="mx-auto max-w-6xl space-y-3">
          <Pulse className="h-7 w-24 bg-gray-200" />
          <div className="flex gap-2">
            <Pulse className="h-10 flex-1 bg-gray-100" />
            <Pulse className="h-10 w-24 bg-gray-100" />
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-6">
        <ProductGridSkeleton count={8} />
      </div>
    </div>
  );
}

export function SocialClosetPageSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white px-4 py-4">
        <div className="mx-auto max-w-6xl space-y-3">
          <Pulse className="h-7 w-36 bg-gray-200" />
          <Pulse className="h-4 w-52 bg-gray-100" />
          <div className="flex gap-2">
            <Pulse className="h-10 flex-1 bg-gray-100" />
            <Pulse className="h-10 w-24 bg-gray-100" />
          </div>
        </div>
      </div>
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-5 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Pulse key={`closet-stat-${index}`} className="h-24 bg-gray-100" />
          ))}
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-6">
        <ProductGridSkeleton count={8} />
      </div>
    </div>
  );
}

export function SocialExplorePageSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 px-4 py-4">
        <div className="mx-auto max-w-6xl space-y-3">
          <Pulse className="h-7 w-28 bg-gray-200" />
          <div className="flex gap-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <Pulse key={`explore-tab-${index}`} className="h-8 w-20 bg-gray-100" />
            ))}
          </div>
          <Pulse className="h-10 w-full bg-gray-100" />
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-6">
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 12 }).map((_, index) => (
            <Pulse key={`explore-grid-${index}`} className="aspect-square w-full bg-gray-200" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function SocialMessagesPageSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto grid h-[calc(100vh-4rem)] max-w-6xl grid-cols-1 border-x border-gray-200 md:grid-cols-[320px_1fr]">
        <div className="border-r border-gray-200 p-3">
          <Pulse className="mb-3 h-10 w-full bg-gray-100" />
          <div className="space-y-3">
            {Array.from({ length: 7 }).map((_, index) => (
              <div key={`thread-skeleton-${index}`} className="flex items-center gap-3">
                <Pulse className="h-10 w-10 rounded-full bg-gray-200" />
                <div className="flex-1 space-y-2">
                  <Pulse className="h-4 w-2/3 bg-gray-200" />
                  <Pulse className="h-3 w-5/6 bg-gray-100" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col justify-between p-4">
          <div className="space-y-3">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={`message-bubble-${index}`}
                className={`flex ${index % 2 === 0 ? "justify-start" : "justify-end"}`}
              >
                <Pulse className="h-12 w-52 bg-gray-100" />
              </div>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <Pulse className="h-11 flex-1 bg-gray-100" />
            <Pulse className="h-11 w-24 bg-gray-200" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function SocialNotificationsPageSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-2xl">
        <div className="border-b border-gray-200 px-4 py-4">
          <Pulse className="mb-3 h-7 w-36 bg-gray-200" />
          <div className="flex gap-2">
            <Pulse className="h-8 w-20 bg-gray-100" />
            <Pulse className="h-8 w-24 bg-gray-100" />
          </div>
        </div>
        <div className="space-y-2 px-4 py-4">
          {Array.from({ length: 7 }).map((_, index) => (
            <div key={`notification-row-${index}`} className="flex items-start gap-3 border-b border-gray-100 pb-3">
              <Pulse className="h-10 w-10 rounded-full bg-gray-200" />
              <div className="flex-1 space-y-2">
                <Pulse className="h-4 w-full bg-gray-200" />
                <Pulse className="h-3 w-24 bg-gray-100" />
              </div>
              <Pulse className="h-12 w-12 bg-gray-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SocialExchangePageSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 bg-white px-4 py-4">
        <div className="mx-auto max-w-6xl space-y-2">
          <Pulse className="h-7 w-28 bg-gray-200" />
          <Pulse className="h-4 w-80 bg-gray-100" />
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-4">
        <div className="mb-4 flex gap-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Pulse key={`exchange-tab-${index}`} className="h-8 w-28 bg-gray-100" />
          ))}
        </div>
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <article key={`exchange-card-${index}`} className="rounded-2xl border border-gray-200 p-4">
              <div className="space-y-2">
                <Pulse className="h-5 w-2/5 bg-gray-200" />
                <Pulse className="h-4 w-3/5 bg-gray-100" />
                <Pulse className="h-4 w-11/12 bg-gray-100" />
              </div>
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-gray-100 p-2">
                <Pulse className="h-14 w-14 bg-gray-200" />
                <div className="flex-1 space-y-2">
                  <Pulse className="h-4 w-2/3 bg-gray-200" />
                  <Pulse className="h-3 w-1/2 bg-gray-100" />
                </div>
                <Pulse className="h-8 w-16 bg-gray-100" />
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SocialExchangeDetailPageSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 px-4 py-4">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <Pulse className="h-9 w-24 bg-gray-100" />
          <div className="space-y-2">
            <Pulse className="h-5 w-40 bg-gray-200" />
            <Pulse className="h-4 w-56 bg-gray-100" />
          </div>
        </div>
      </div>
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <Pulse className="h-44 bg-gray-100" />
          <Pulse className="h-48 bg-gray-100" />
          <Pulse className="h-64 bg-gray-100" />
        </div>
        <div className="space-y-4">
          <Pulse className="h-96 bg-gray-100" />
          <Pulse className="h-44 bg-gray-100" />
        </div>
      </div>
    </div>
  );
}

export function SocialProductDetailPageSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 px-4 py-3">
        <div className="mx-auto max-w-7xl">
          <Pulse className="h-9 w-24 bg-gray-100" />
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-6 lg:grid lg:grid-cols-[1.1fr_1fr] lg:gap-10">
        <div className="space-y-3">
          <Pulse className="aspect-square w-full bg-gray-200" />
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <Pulse key={`product-thumb-${index}`} className="aspect-square w-full bg-gray-100" />
            ))}
          </div>
        </div>
        <div className="space-y-4 pt-6 lg:pt-0">
          <Pulse className="h-7 w-4/5 bg-gray-200" />
          <Pulse className="h-5 w-3/5 bg-gray-100" />
          <Pulse className="h-24 bg-gray-100" />
          <Pulse className="h-36 bg-gray-100" />
          <Pulse className="h-44 bg-gray-100" />
        </div>
      </div>
      <div className="border-t border-gray-200 px-4 py-8">
        <div className="mx-auto max-w-7xl space-y-4">
          <Pulse className="h-7 w-52 bg-gray-200" />
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 5 }).map((_, index) => (
              <Pulse key={`recommended-${index}`} className="h-56 w-[220px] shrink-0 bg-gray-100" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SocialProductsWorkspaceSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 px-4 py-4">
        <div className="mx-auto max-w-6xl space-y-4">
          <div className="flex items-center justify-between">
            <Pulse className="h-7 w-36 bg-gray-200" />
            <Pulse className="h-10 w-28 bg-gray-100" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <Pulse className="h-20 bg-gray-100" />
            <Pulse className="h-20 bg-gray-100" />
            <Pulse className="h-20 bg-gray-100" />
          </div>
          <div className="flex gap-2">
            <Pulse className="h-8 w-20 bg-gray-100" />
            <Pulse className="h-8 w-24 bg-gray-100" />
            <Pulse className="h-8 w-24 bg-gray-100" />
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-6">
        <Pulse className="mb-4 h-72 bg-gray-100" />
        <Pulse className="h-44 bg-gray-100" />
      </div>
    </div>
  );
}

export function SocialNewProductPageSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 px-4 py-4">
        <div className="mx-auto max-w-4xl space-y-2">
          <Pulse className="h-3 w-40 bg-gray-100" />
          <Pulse className="h-7 w-32 bg-gray-200" />
          <Pulse className="h-4 w-72 bg-gray-100" />
        </div>
      </div>
      <div className="mx-auto max-w-4xl px-4 py-6">
        <Pulse className="h-[620px] bg-gray-100" />
      </div>
    </div>
  );
}

export function SocialImportRetailPageSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 px-4 py-4">
        <div className="mx-auto max-w-5xl space-y-2">
          <Pulse className="h-3 w-44 bg-gray-100" />
          <Pulse className="h-7 w-56 bg-gray-200" />
          <Pulse className="h-4 w-4/5 bg-gray-100" />
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4 py-6">
        <Pulse className="h-16 w-full bg-gray-100" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <Pulse key={`import-row-${index}`} className="h-20 w-full bg-gray-100" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function SocialProfilePageSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-4xl">
        <section className="border-b border-gray-200 px-4 py-6">
          <div className="flex items-start gap-6">
            <Pulse className="h-20 w-20 rounded-full bg-gray-200 md:h-32 md:w-32" />
            <div className="flex-1 space-y-3">
              <Pulse className="h-6 w-40 bg-gray-200" />
              <div className="flex gap-4">
                <Pulse className="h-5 w-20 bg-gray-100" />
                <Pulse className="h-5 w-24 bg-gray-100" />
                <Pulse className="h-5 w-24 bg-gray-100" />
              </div>
              <Pulse className="h-9 w-56 bg-gray-100" />
            </div>
          </div>
        </section>
        <section className="border-b border-gray-200 px-4 py-4">
          <div className="flex gap-2">
            <Pulse className="h-8 w-24 bg-gray-100" />
            <Pulse className="h-8 w-24 bg-gray-100" />
            <Pulse className="h-8 w-24 bg-gray-100" />
          </div>
        </section>
        <div className="px-4 py-5">
          <ProductGridSkeleton count={8} />
        </div>
      </div>
    </div>
  );
}

export function SocialCartPageSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white px-4 py-4">
        <div className="mx-auto flex max-w-6xl items-center gap-4">
          <Pulse className="h-10 w-10 rounded-full bg-gray-100" />
          <div className="space-y-2">
            <Pulse className="h-7 w-44 bg-gray-200" />
            <Pulse className="h-4 w-20 bg-gray-100" />
          </div>
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Pulse key={`cart-item-${index}`} className="h-36 bg-gray-100" />
          ))}
        </div>
        <Pulse className="h-96 bg-gray-100" />
      </div>
    </div>
  );
}

export function SocialCheckoutPageSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white px-4 py-4">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Pulse className="h-10 w-10 rounded-full bg-gray-100" />
            <Pulse className="h-7 w-32 bg-gray-200" />
          </div>
          <Pulse className="h-4 w-20 bg-gray-100" />
        </div>
      </div>
      <div className="border-b border-gray-200 bg-white px-4 py-5">
        <div className="mx-auto flex max-w-4xl items-center justify-center gap-4">
          <Pulse className="h-10 w-10 rounded-full bg-gray-100" />
          <Pulse className="h-1 w-16 bg-gray-200" />
          <Pulse className="h-10 w-10 rounded-full bg-gray-100" />
        </div>
      </div>
      <div className="mx-auto grid max-w-4xl gap-8 px-4 py-6 lg:grid-cols-3">
        <Pulse className="h-[620px] lg:col-span-2 bg-gray-100" />
        <Pulse className="h-72 bg-gray-100" />
      </div>
    </div>
  );
}

export function SocialReelsPageSkeleton() {
  return (
    <div className="min-h-screen bg-black px-4 py-4">
      <div className="mx-auto max-w-md space-y-3">
        <Pulse className="h-4 w-28 bg-gray-700" />
        <Pulse className="h-[72vh] w-full bg-gray-800" />
        <div className="space-y-2">
          <Pulse className="h-4 w-3/4 bg-gray-700" />
          <Pulse className="h-4 w-1/2 bg-gray-700" />
        </div>
      </div>
    </div>
  );
}

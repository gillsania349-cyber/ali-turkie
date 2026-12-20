import { redirect } from 'next/navigation';

export default async function OldRouteRedirect({ params }: { params: Promise<{ listingId: string }> }) {
  const { listingId } = await params;
  redirect(`/social/product/${encodeURIComponent(listingId)}`);
}

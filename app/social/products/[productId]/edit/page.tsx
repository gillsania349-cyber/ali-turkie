import { redirect } from 'next/navigation';

export default async function OldRouteRedirect({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  redirect(`/social/create?type=listing&edit=${encodeURIComponent(productId)}`);
}

import { redirect } from 'next/navigation';

export default async function LiveIdRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/social/live?watch=${encodeURIComponent(id)}`);
}

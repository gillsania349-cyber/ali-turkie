import { redirect } from 'next/navigation';

export default async function OldRouteRedirect({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = (await searchParams).q;
  redirect(q ? `/social/explore?q=${encodeURIComponent(q)}` : '/social/explore');
}

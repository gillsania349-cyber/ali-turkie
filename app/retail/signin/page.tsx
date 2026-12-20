import { redirect } from 'next/navigation';

/**
 * Retail used a separate sign-in UI. Keep this URL working, but send everyone
 * to the shared auth pages (same as wholesale).
 */
export default async function RetailSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const params = await searchParams;
  const redirectTo = params.redirect?.startsWith('/') ? params.redirect : '/retail';
  redirect(`/auth/login?redirect=${encodeURIComponent(redirectTo)}`);
}

import { redirect } from 'next/navigation';

export default function OldRouteRedirect() {
  redirect('/social/settings?s=profile');
}

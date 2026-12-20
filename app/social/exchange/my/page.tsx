import { redirect } from 'next/navigation';

export default function OldRouteRedirect() {
  redirect('/social/exchange?tab=offers');
}

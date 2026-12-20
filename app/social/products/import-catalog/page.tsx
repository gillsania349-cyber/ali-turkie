import { redirect } from 'next/navigation';

export default function OldRouteRedirect() {
  redirect('/social/create?type=listing');
}

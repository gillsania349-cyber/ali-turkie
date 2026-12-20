import { redirect } from 'next/navigation';

/** The account area lives in the wholesale section; keep old /profile links working. */
export default function ProfilePage() {
  redirect('/wholesale/account');
}

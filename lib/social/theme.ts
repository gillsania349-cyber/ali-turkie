export type SocialNavIcon =
  | 'home'
  | 'explore'
  | 'reel'
  | 'swap'
  | 'closet'
  | 'shop'
  | 'messages'
  | 'profile';

export interface SocialNavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: SocialNavIcon;
}

export const SOCIAL_NAV_ITEMS: SocialNavItem[] = [
  { href: '/social', label: 'Home', shortLabel: 'Home', icon: 'home' },
  { href: '/social/explore', label: 'Explore', shortLabel: 'Explore', icon: 'explore' },
  { href: '/social/reels', label: 'Reels', shortLabel: 'Reels', icon: 'reel' },
  { href: '/social/exchange', label: 'Exchange', shortLabel: 'Swap', icon: 'swap' },
  { href: '/social/closet', label: 'Closet', shortLabel: 'Closet', icon: 'closet' },
  { href: '/social/shop', label: 'Shop', shortLabel: 'Shop', icon: 'shop' },
  { href: '/social/messages', label: 'Messages', shortLabel: 'Inbox', icon: 'messages' },
  { href: '/social/profile/me', label: 'Profile', shortLabel: 'Profile', icon: 'profile' },
];

export const SOCIAL_HASHTAGS = ['#streetwear', '#vintage', '#swap-friendly', '#shop-local', '#newdrops'];

export const SOCIAL_QUICK_SEARCH = [
  'denim jacket',
  'retro sneakers',
  'clean minimal',
  'office capsule',
  'festival fit',
];

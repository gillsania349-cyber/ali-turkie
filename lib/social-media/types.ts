export interface SocialUser {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  bio?: string;
  followers: number;
  following: number;
  isFollowing?: boolean;
  isVerified?: boolean;
  isOnline?: boolean;
}

export interface SocialComment {
  id: string;
  user: SocialUser;
  text: string;
  timestamp: Date;
  likes: number;
  replies?: SocialComment[];
}

export interface SocialPost {
  id: string;
  type: "post";
  user: SocialUser;
  image: string;
  images?: string[];
  caption: string;
  likes: number;
  comments: number;
  shares?: number;
  timestamp: Date;
  isLiked?: boolean;
  isSaved?: boolean;
  hashtags?: string[];
  mentions?: string[];
}

export interface SocialReel {
  id: string;
  type: "reel";
  user: SocialUser;
  thumbnail: string;
  video: string;
  caption: string;
  likes: number;
  comments: number;
  views: number;
  timestamp: Date;
  isLiked?: boolean;
  isSaved?: boolean;
  taggedProductIds?: string[];
}

export interface SocialProduct {
  id: string;
  slug?: string;
  type: "product";
  user: SocialUser;
  image: string;
  images?: string[];
  title: string;
  description?: string;
  brand?: string;
  sku?: string;
  price: number;
  currency?: string;
  category: string;
  subcategory?: string;
  subSubcategory?: string;
  condition?:
    | "new"
    | "like-new"
    | "good"
    | "fair"
    | "New"
    | "Like New"
    | "Good"
    | "Fair";
  isShopItem?: boolean;
  /** Listing status: draft | active | inactive | sold | archived. */
  status?: string;
  likes?: number;
  comments?: number;
  shares?: number;
  views?: number;
  isLiked?: boolean;
  isSaved?: boolean;
  createdAt?: string;
  isExchangeable?: boolean;
  size?: string;
  color?: string;
  /** Hex/CSS value of the chosen colour, kept for rendering the swatch. */
  colorValue?: string;
  /** Seller's own labels for the variations, e.g. "Shoe Size" / "Colour". */
  sizeName?: string;
  colorName?: string;
  /**
   * Identifies one cart line. The same product chosen in two different
   * sizes/colours must be two separate lines, so this is the product id
   * combined with the selected variation.
   */
  cartLineId?: string;
  quantity?: number;
  availableQuantity?: number;
  cartQuantity?: number;
  variations?: SocialProductVariation[];
  shippingInfo?: string;
  shippingMethod?: string;
  shippingCost?: number;
  handlingTimeDays?: number;
  returnPolicy?: string;
  productDetails?: Record<string, string | string[]>;
  additionalDetails?: Array<{ key: string; value: string }>;
}

export interface SocialProductVariation {
  name: string;
  type: "text" | "color";
  values: string[];
  options?: SocialProductVariationOption[];
}

export interface SocialProductVariationOption {
  label: string;
  value: string;
  /**
   * 0-based indices into the product's gallery images that show this option.
   * Set by the seller when linking photos to a colour; the product page
   * narrows the gallery to these. Absent means "show every image".
   */
  imageIndices?: number[];
}

export interface SocialMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: Date;
  productId?: string;
  isRead?: boolean;
  type?: "text" | "voice" | "product" | "image";
  voiceDuration?: number;
}

export interface SocialConversation {
  id: string;
  user: SocialUser;
  lastMessage: SocialMessage;
  unread: number;
  productContext?: SocialProduct;
  isTyping?: boolean;
}

export interface SocialExchange {
  id: string;
  withUser: SocialUser;
  myItems: SocialProduct[];
  theirItems: SocialProduct[];
  status: "pending" | "accepted" | "declined" | "shipped" | "completed";
  timestamp: Date;
}

export interface SocialNotification {
  id: string;
  type: "follow" | "like" | "comment" | "swap" | "message" | `swap_${string}`;
  user: SocialUser;
  text: string;
  timestamp: Date;
  read: boolean;
  postImage?: string;
  productImage?: string;
  href?: string;
}

export interface SocialPageSeed<T> {
  generatedAt: string;
  data: T;
  status: 'ok' | 'empty' | 'error';
  message?: string;
  retryable?: boolean;
}

export interface SocialAppState {
  likedPosts: Set<string>;
  likedProducts: Set<string>;
  savedPosts: Set<string>;
  savedProducts: Set<string>;
  viewedStories: Set<string>;
  viewedReels: Set<string>;
  readNotifications: Set<string>;
  followedUsers: Set<string>;
  cartItems: SocialProduct[];
  wishlist: SocialProduct[];
  reelViewerOpen: boolean;
  reelViewerId: string | null;
  isHydrated: boolean;
}

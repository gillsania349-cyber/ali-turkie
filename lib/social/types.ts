export type SocialFeedMode = "all" | "posts" | "reels" | "closet";

export interface SocialMediaVM {
  id?: string;
  media_url: string;
  media_type?: string | null;
  is_primary?: boolean | null;
  sort_order?: number | null;
  display_order?: number | null;
  created_at?: string | null;
}

export interface SocialSellerVM {
  user_id?: string;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
  followers_count?: number | null;
  following_count?: number | null;
  seller_reputation?: number | null;
}

export interface SocialProfileCountsVM {
  posts: number;
  reels: number;
  products: number;
  followers: number;
  following: number;
}

export interface SocialViewerRelationshipVM {
  isSelf: boolean;
  isFollowing: boolean;
  isFollowedBy: boolean;
}

export interface SocialFollowListItemVM {
  user_id: string;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
  followers_count?: number | null;
  following_count?: number | null;
  followed_at?: string | null;
  is_self?: boolean;
  is_following?: boolean;
  ranking_meta?: {
    profile_completeness?: number;
    activity?: number;
    trust?: number;
    text_relevance?: number;
  };
}

export interface SocialFollowListResponse {
  items: SocialFollowListItemVM[];
  nextCursor?: string | null;
}

export interface SocialUserSearchResponse {
  items: SocialFollowListItemVM[];
  nextCursor?: string | null;
}

export type SocialContentType = "post" | "reel" | "product";

export interface SocialFeedPostVM {
  id: string;
  user_id?: string;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
  caption?: string | null;
  hashtags?: string[] | null;
  created_at?: string;
  reactions_count?: number | null;
  comments_count?: number | null;
  saves_count?: number | null;
  shares_count?: number | null;
  comment_count?: number | null;
  share_count?: number | null;
  viewer_has_liked?: boolean;
  viewer_has_saved?: boolean;
  is_comments_enabled?: boolean;
  comments_preview?: SocialCommentVM[];
  social_post_media?: SocialMediaVM[];
}

export interface SocialReelVM {
  id: string;
  user_id?: string;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
  is_following?: boolean;
  caption?: string | null;
  created_at?: string;
  reel_url?: string | null;
  thumbnail_url?: string | null;
  category?: string | null;
  views_count?: number | null;
  likes_count?: number | null;
  comments_count?: number | null;
  saves_count?: number | null;
  shares_count?: number | null;
  comment_count?: number | null;
  share_count?: number | null;
  viewer_has_liked?: boolean;
  viewer_has_saved?: boolean;
  comments_preview?: SocialCommentVM[];
  engagement_rate?: number | null;
  tagged_product_ids?: string[] | null;
}

export interface SocialStatusVM {
  id: string;
  media_url: string;
  media_type: "image" | "video";
  thumbnail_url?: string | null;
  caption?: string | null;
  duration_seconds?: number | null;
  views_count?: number | null;
  created_at?: string;
  expires_at?: string;
  is_viewed?: boolean;
}

export interface SocialStatusUserVM {
  user_id: string;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
  statuses: SocialStatusVM[];
}

export interface SocialStatusViewerVM {
  user_id: string;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
  viewed_at?: string;
}

export interface SocialLiveSessionVM {
  id: string;
  host_id: string;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
  title?: string | null;
  topic?: string | null;
  cover_image_url?: string | null;
  cover_media_path?: string | null;
  status?: "scheduled" | "live" | "ended" | string | null;
  scheduled_at?: string | null;
  provider?: string | null;
  provider_room_id?: string | null;
  playback_url?: string | null;
  playback_hls_url?: string | null;
  replay_url?: string | null;
  replay_expires_at?: string | null;
  viewer_count?: number | null;
  viewer_count_active?: number | null;
  started_at?: string | null;
  ended_at?: string | null;
  status_changed_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  is_host?: boolean;
}

export interface SocialLiveAccessVM {
  session_id?: string;
  provider?: string | null;
  provider_room_id?: string | null;
  host_token?: string | null;
  viewer_token?: string | null;
  viewer_join_url?: string | null;
  viewer_count?: number | null;
  viewer_count_active?: number | null;
}

export interface SocialLiveMessageVM {
  id: string;
  session_id: string;
  user_id: string;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
  body: string;
  created_at?: string | null;
}

export interface SocialLiveSessionDetailVM {
  session: SocialLiveSessionVM;
  pinnedProducts: SocialListingVM[];
  messages: SocialLiveMessageVM[];
  live_access?: SocialLiveAccessVM;
}

export interface SocialListingVM {
  id: string;
  slug?: string | null;
  user_id?: string;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
  followers_count?: number | null;
  following_count?: number | null;
  title: string;
  description?: string | null;
  category?: string | null;
  subcategory?: string | null;
  sub_subcategory?: string | null;
  brand?: string | null;
  sku?: string | null;
  condition?: string | null;
  size?: string | null;
  color?: string | null;
  category_id?: string | null;
  subcategory_id?: string | null;
  sub_subcategory_id?: string | null;
  listing_type?: string | null;
  source_type?: string | null;
  status?: string | null;
  quantity?: number | null;
  available_quantity?: number | null;
  price?: number | null;
  compare_at_price?: number | null;
  allow_offers?: boolean | null;
  currency?: string | null;
  shipping_info?: string | null;
  shipping_method?: string | null;
  shipping_cost?: number | null;
  handling_time_days?: number | null;
  return_policy?: string | null;
  product_details?: Record<string, string | string[]> | null;
  additional_details?: Array<{ key: string; value: string }> | null;
  distanceKm?: number | null;
  is_exchangeable?: boolean | null;
  likes_count?: number | null;
  views_count?: number | null;
  saves_count?: number | null;
  shares_count?: number | null;
  comment_count?: number | null;
  share_count?: number | null;
  viewer_has_liked?: boolean;
  viewer_has_saved?: boolean;
  created_at?: string;
  social_product_media?: SocialMediaVM[];
  social_product_variations?: SocialProductVariationVM[];
}

export interface SocialCommentVM {
  id: string;
  parent_comment_id?: string | null;
  content_type?: "post" | "reel" | "product" | null;
  content_id?: string | null;
  user_id?: string | null;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
  body?: string | null;
  likes_count?: number | null;
  created_at?: string;
  updated_at?: string;
  reply_count?: number | null;
  replies?: SocialCommentVM[];
  can_edit?: boolean;
  can_delete?: boolean;
}

export interface SocialCommentsResponse {
  items: SocialCommentVM[];
  totalCount?: number;
  nextCursor?: string | null;
}

export interface SocialProductVariationVM {
  id: string;
  variation_name: string;
  variation_type?: "text" | "color";
  variation_values: string[];
  variation_options?: Array<{
    label: string;
    value: string;
    imageIndices?: number[];
  }>;
  display_order?: number | null;
}

export interface SocialSwapListingsQueryOptions {
  q?: string;
  status?: string;
  sort?:
    | "recommended"
    | "newest"
    | "most_proposals"
    | "most_viewed"
    | "value_low"
    | "value_high";
  give?: string;
  want?: string;
  value?: string;
  type?: string;
  condition?: string;
  seller?: string;
  limit?: number;
  locale?: string;
}

export interface SocialSwapListingVM {
  id: string;
  owner_id?: string;
  offered_product_id?: string | null;
  offered_quantity?: number | null;
  title?: string | null;
  description?: string | null;
  wanted_category_id?: string | null;
  wanted_subcategory_id?: string | null;
  wanted_sub_subcategory_id?: string | null;
  wanted_category?: string | null;
  wanted_subcategory?: string | null;
  wanted_sub_subcategory?: string | null;
  wanted_description?: string | null;
  wanted_min_value?: number | null;
  wanted_max_value?: number | null;
  offered_value?: number | null;
  is_cash_top_up_allowed?: boolean | null;
  expires_at?: string | null;
  proposal_count?: number | null;
  views_count?: number | null;
  status?: string | null;
  owner_username?: string | null;
  owner_display_name?: string | null;
  owner_avatar_url?: string | null;
  can_manage?: boolean;
  created_at?: string;
  updated_at?: string;
  social_products?: SocialListingVM | null;
  offered_product_preview?: SocialSwapProductPreviewVM | null;
}

export interface SocialSwapProductPreviewVM {
  product_id: string;
  title?: string | null;
  primary_image_url?: string | null;
  price?: number | null;
  offered_quantity?: number | null;
  available_quantity?: number | null;
  condition?: string | null;
  owner_id?: string | null;
}

export interface SocialSwapProposalVM {
  id: string;
  listing_id?: string;
  proposer_id?: string;
  offered_product_id?: string | null;
  offered_quantity?: number | null;
  offered_value?: number | null;
  cash_top_up?: number | null;
  message?: string | null;
  status?: string | null;
  proposer_username?: string | null;
  proposer_display_name?: string | null;
  proposer_avatar_url?: string | null;
  offered_product?: SocialListingVM | null;
  offered_product_preview?: SocialSwapProductPreviewVM | null;
  listing?: SocialSwapListingVM | null;
  can_accept?: boolean;
  can_decline?: boolean;
  can_withdraw?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface SocialSwapAddressVM {
  id: string;
  user_id?: string;
  label?: string | null;
  full_name?: string;
  phone?: string | null;
  address_line1?: string;
  address_line2?: string | null;
  city?: string;
  state?: string | null;
  postal_code?: string | null;
  country?: string;
  is_default?: boolean;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface SocialSwapShipmentVM {
  id: string;
  transaction_id?: string;
  shipper_id?: string;
  carrier?: string | null;
  tracking_number?: string | null;
  status?: string | null;
  shipped_at?: string | null;
  delivered_at?: string | null;
  confirmed_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface SocialSwapDisputeVM {
  id: string;
  transaction_id?: string;
  opened_by?: string;
  reason?: string | null;
  status?: string | null;
  priority?: "low" | "normal" | "high" | "urgent" | null;
  sla_due_at?: string | null;
  reminder_sent_at?: string | null;
  last_activity_at?: string | null;
  escalated_at?: string | null;
  resolved_by?: string | null;
  resolved_at?: string | null;
  resolution_notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface SocialSwapDisputeMessageVM {
  id: string;
  dispute_id?: string;
  transaction_id?: string;
  sender_id?: string;
  body?: string | null;
  message_type?: string | null;
  is_internal?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface SocialSwapDisputeEvidenceVM {
  id: string;
  dispute_id?: string;
  transaction_id?: string;
  uploaded_by?: string;
  file_url?: string;
  file_type?: string | null;
  note?: string | null;
  is_internal?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface SocialSwapDisputeDetailVM {
  dispute: SocialSwapDisputeVM;
  transaction?: SocialSwapTransactionVM | Record<string, unknown> | null;
  listing?: SocialSwapListingVM | Record<string, unknown> | null;
  messages: SocialSwapDisputeMessageVM[];
  evidence: SocialSwapDisputeEvidenceVM[];
  timeline: Array<Record<string, unknown>>;
  viewerRole?: "owner" | "proposer" | "support";
  isSupportView?: boolean;
}

export interface SocialSwapOpsQueueItemVM extends SocialSwapDisputeVM {
  transaction?: Record<string, unknown> | null;
  listing?: SocialSwapListingVM | Record<string, unknown> | null;
  viewer_role?: "owner" | "proposer" | "support";
  queue_state?: {
    priority?: string;
    sla_due_at?: string | null;
    is_overdue?: boolean;
  };
}

export interface SocialSwapTransactionVM {
  id: string;
  listing_id?: string;
  accepted_proposal_id?: string;
  owner_id?: string;
  proposer_id?: string;
  status?: string | null;
  inspection_ends_at?: string | null;
  completed_at?: string | null;
  cancelled_at?: string | null;
  disputed_at?: string | null;
  owner_address_id?: string | null;
  proposer_address_id?: string | null;
  owner_address_snapshot?: Record<string, unknown> | null;
  proposer_address_snapshot?: Record<string, unknown> | null;
  owner_shipped_at?: string | null;
  proposer_shipped_at?: string | null;
  owner_delivery_confirmed_at?: string | null;
  proposer_delivery_confirmed_at?: string | null;
  inspection_started_at?: string | null;
  cash_top_up?: number | null;
  created_at?: string;
  updated_at?: string;
  listing?: SocialSwapListingVM | null;
  accepted_proposal?: SocialSwapProposalVM | null;
  my_role?: 'owner' | 'proposer' | null;
  my_item?: SocialListingVM | null;
  their_item?: SocialListingVM | null;
  counterpart?: {
    user_id?: string | null;
    username?: string | null;
    display_name?: string | null;
    avatar_url?: string | null;
  } | null;
  shipments?: SocialSwapShipmentVM[];
  disputes?: SocialSwapDisputeVM[];
  timeline?: Array<Record<string, unknown>>;
}

export interface SocialSwapManagerFeedVM {
  listings: SocialSwapListingVM[];
  proposals: SocialSwapProposalVM[];
  transactions: SocialSwapTransactionVM[];
  viewerUserId?: string;
  counts?: {
    listings: number;
    proposals: number;
    transactions: number;
  };
}

export interface SocialThreadVM {
  id: string;
  title?: string | null;
  last_message_preview?: string | null;
  unread_count?: number | null;
  counterpart_user_id?: string | null;
  counterpart_username?: string | null;
  counterpart_display_name?: string | null;
  counterpart_avatar_url?: string | null;
  last_read_at?: string | null;
  is_muted?: boolean | null;
  updated_at?: string;
}

export interface SocialMessageVM {
  id: string;
  thread_id?: string;
  sender_id?: string;
  message_type?: string | null;
  body?: string | null;
  message?: string | null;
  metadata?: Record<string, unknown> | null;
  attachments?: Array<{
    id?: string;
    attachment_type?: string | null;
    file_url?: string | null;
    metadata?: Record<string, unknown> | null;
  }>;
  created_at?: string;
}

export interface SocialNotificationVM {
  id: string;
  user_id?: string;
  type?: string | null;
  title?: string | null;
  body?: string | null;
  metadata?: Record<string, unknown> | null;
  is_read?: boolean;
  read_at?: string | null;
  created_at?: string;
}

export interface SocialFeedResponse {
  mode: SocialFeedMode;
  userId?: string | null;
  posts: SocialFeedPostVM[];
  reels: SocialReelVM[];
  closet: SocialListingVM[];
  ranked?: Array<{
    content_type: "post" | "reel" | "product";
    content_id: string;
    score?: number;
    created_at?: string;
  }>;
  nextCursor?: string | null;
}

export interface SocialExploreResponse {
  trendingProducts: SocialListingVM[];
  topReels: SocialReelVM[];
  topSellers: SocialSellerVM[];
}

export type SocialExploreFeedTab = "all" | "posts" | "reels" | "shop";

export interface SocialExploreFeedItemVM {
  content_type: "post" | "reel" | "product";
  content_id: string;
  score?: number | null;
  created_at?: string | null;
  post?: SocialFeedPostVM | null;
  reel?: SocialReelVM | null;
  product?: SocialListingVM | null;
}

export interface SocialExploreFeedResponse {
  tab: SocialExploreFeedTab;
  userId?: string | null;
  items: SocialExploreFeedItemVM[];
  nextCursor?: string | null;
}

export interface SocialReelsResponse {
  reels: SocialReelVM[];
  nextCursor?: string | null;
}

export interface SocialSearchResponse {
  results: SocialListingVM[];
  nextCursor?: string | null;
}

export interface SocialProfileResponse {
  profile: SocialSellerVM & {
    bio?: string | null;
    /** Profile banner chosen by the user (not derived from their posts). */
    cover_url?: string | null;
    is_private?: boolean | null;
    following_count?: number | null;
    swaps_completed?: number | null;
    sales_count?: number | null;
    rating_avg?: number | null;
    response_rate?: number | null;
    response_time_minutes?: number | null;
    counts?: SocialProfileCountsVM | null;
    viewerRelationship?: SocialViewerRelationshipVM | null;
  };
  products: SocialListingVM[];
  reels: SocialReelVM[];
  posts?: SocialFeedPostVM[];
}

export interface SocialImportableRetailItemVM {
  orderItemId: string;
  orderId?: string | null;
  orderNumber?: string | null;
  orderStatus?: string | null;
  productId?: string | null;
  productName?: string | null;
  brandName?: string | null;
  productImage?: string | null;
  purchasedQuantity?: number | null;
  importedQuantity?: number | null;
  remainingQuantity?: number | null;
  unitPrice?: number | null;
  /** Variation originally purchased on the retail order. */
  size?: string | null;
  color?: string | null;
  /** Listings already imported from this same retail product. */
  existingListings?: SocialImportedListingVM[];
}

export interface SocialImportedListingVM {
  id: string;
  title?: string | null;
  price: number;
  size?: string | null;
  color?: string | null;
  condition?: string | null;
  listingType?: string | null;
  status?: string | null;
  availableQuantity?: number | null;
}

export interface SocialImportableRetailResponse {
  items: SocialImportableRetailItemVM[];
}

export interface SocialSwapListingResponse {
  listing: SocialSwapListingVM;
  proposals: SocialSwapProposalVM[];
  transaction?: SocialSwapTransactionVM | null;
  timeline: Array<Record<string, unknown>>;
  viewerScope?: {
    isOwner?: boolean;
    isProposer?: boolean;
  };
}

export interface SocialProductDetailResponse {
  product: SocialListingVM | null;
  similarProducts: SocialListingVM[];
}

export interface SocialTaxonomySubSubcategory {
  id: string;
  name: string;
  slug?: string;
  display_order?: number;
}

export interface SocialTaxonomySubcategory {
  id: string;
  category_id?: string;
  name: string;
  slug?: string;
  display_order?: number;
  subSubcategories?: SocialTaxonomySubSubcategory[];
}

export interface SocialTaxonomyCategory {
  id: string;
  name: string;
  slug?: string;
  display_order?: number;
  subcategories?: SocialTaxonomySubcategory[];
}

export interface SocialCategoryFilterConfig {
  key: string;
  label: string;
  type: 'multi-select' | 'single-select' | 'range' | 'checkbox' | 'text';
  dataPath: string;
  options?: string[];
  isRequired?: boolean;
  subcategoryId?: string | null;
  subSubcategoryId?: string | null;
}

export interface SocialSearchGroupVM {
  key:
    | "all"
    | "users"
    | "posts"
    | "reels"
    | "shop"
    | "closet"
    | "products"
    | "exchange";
  status: "ok" | "empty" | "error";
  items: unknown[];
  nextCursor?: string | null;
  message?: string;
}

export interface SocialGlobalSearchResultVM {
  query: string;
  scope:
    | "all"
    | "users"
    | "posts"
    | "reels"
    | "shop"
    | "closet"
    | "products"
    | "exchange";
  locale?: string;
  groups: SocialSearchGroupVM[];
  nextCursor?: string | null;
  status?: "ok" | "empty" | "error";
  retryable?: boolean;
}

export interface SocialSavedSearchVM {
  id: string;
  user_id?: string;
  query: string;
  scope:
    | "all"
    | "users"
    | "posts"
    | "reels"
    | "shop"
    | "closet"
    | "products"
    | "exchange";
  filters?: Record<string, unknown> | null;
  created_at?: string;
  updated_at?: string;
  last_used_at?: string | null;
}

export type SocialFeatureFlagKey =
  | 'social_exchange_managed_flow'
  | 'social_reels_enhanced_overlay'
  | 'social_messages_rich_share'
  | 'social_observability_tracking';

export interface SocialFeatureFlagState {
  key: SocialFeatureFlagKey;
  enabled: boolean;
  source: 'default' | 'env' | 'service';
  updatedAt: string;
}

export interface SocialFeatureFlagsResponse {
  flags: Record<SocialFeatureFlagKey, SocialFeatureFlagState>;
}

export interface SocialSummaryVM {
  generated_at?: string;
  live_now: number;
  notifications_unread: number;
  messages_unread: number;
}

export interface SocialAnalyticsEvent {
  name: string;
  route?: string | null;
  action?: string | null;
  status?: 'ok' | 'error' | 'empty' | 'pending' | null;
  correlationId?: string | null;
  retryable?: boolean | null;
  metadata?: Record<string, unknown> | null;
  occurredAt?: string;
}

export interface SocialTelemetryBatch {
  events: SocialAnalyticsEvent[];
}

export type SocialLocale = "en" | "tr" | "de" | "es";

export type SocialI18nKey =
  | "search.title"
  | "search.subtitle"
  | "search.empty"
  | "search.error"
  | "dispute.title"
  | "dispute.queue"
  | "dispute.resolve"
  | "dispute.reopen";

export interface SocialCachePolicy {
  key: string;
  ttlMs: number;
  strategy: "network-first" | "cache-first" | "stale-while-revalidate";
  tags?: string[];
}

export interface SocialOwnershipEntry {
  area: string;
  component: string;
  ownerTeam: string;
  onCallGroup?: string;
  notes?: string;
}

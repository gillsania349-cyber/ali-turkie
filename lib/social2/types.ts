export type Person = {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  is_verified: boolean;
  district: string | null;
  city: string | null;
};

export type Place = { district: string | null; city: string; km: number | null; other_side: boolean; same_city: boolean } | null;

export type Listing = {
  id: string;
  title: string;
  brand: string | null;
  category: string | null;
  type_name: string | null;
  gender: string | null;
  size: string | null;
  color: string | null;
  condition: string | null;
  price: number;
  compare_at_price: number | null;
  discount_pct: number;
  images: string[];
  status: string;
  item_state: string;
  for_sale: boolean;
  is_exchangeable: boolean;
  swap_value: number;
  swap_wants: SwapWants | null;
  allow_offers: boolean;
  hand_delivery: boolean;
  ships_today: boolean;
  is_new_stock: boolean;
  seller_hidden: boolean;
  seller: Person | null;
  seller_rating: { avg: number; count: number; sales: number } | null;
  seller_takes_messages: boolean;
  on_vacation: boolean;
  place: Place;
  favourited: boolean;
  is_mine: boolean;
  show_name: boolean;
  likes_count: number;
  views_count: number;
  created_at: string;
};

export type SwapWants = {
  any?: boolean;
  categories?: string[];
  types?: string[];
  sizes?: string[];
  min?: number | null;
  max?: number | null;
  min_condition?: string | null;
};

export type ItemCard = Listing & { state: string; waiting_count: number; favourites_count: number; from_order: boolean };

export type Question = {
  id: string;
  body: string;
  asker: { me: boolean; name: string | null };
  answer: string | null;
  answered_at: string | null;
  answerer: { me: boolean; name: string | null };
  answer_edited?: boolean;
  created_at: string;
  pending: boolean;
  /** Only sent to the seller. */
  hidden?: boolean;
  can_report?: boolean;
};

export type ProfilePage = Person & {
  bio: string | null;
  label: string | null;
  is_private: boolean;
  is_personal: boolean;
  rating_avg: number;
  rating_count: number;
  sales_count: number;
  reply_minutes: number | null;
  joined: string;
  posts_count: number;
  followers_count: number;
  following_count: number;
  follow_state: 'none' | 'pending' | 'approved' | 'self';
  follows_you: boolean;
  can_see_content: boolean;
  mutual_followers: Person[];
  is_me: boolean;
  on_vacation: boolean;
};

export type ListingDetail = Listing & {
  description: string | null;
  seller_profile: ProfilePage | null;
  seller_reply_minutes: number | null;
  questions: Question[];
  more_from_seller: Listing[];
  more_from_seller_hidden: boolean;
  similar: Listing[];
  my_order: { id: string; status: string; order_no: string } | null;
  owner_stats: { views: number; favourites: number; offers: number; chats: number } | null;
  delivery: { shipping_fee: number; free_shipping_from: number; eta: string; hand_delivery_possible: boolean; return_days: number };
  can_message: boolean;
  commission: { rate: number };
};

export type NotifPref = 'swap_offers' | 'price_drops' | 'lives' | 'marketing_email' | 'shopping_messages' | 'personal_messages';

export type Me = Person & {
  bio: string | null;
  label: string | null;
  is_private: boolean;
  is_personal: boolean;
  sales_visibility: 'profile' | 'chosen' | 'none';
  sales_viewers: Person[];
  no_listing_messages: boolean;
  vacation_until: string | null;
  notif_prefs?: Record<NotifPref, boolean>;
  message_policy?: 'requests' | 'following' | 'none';
  country?: string;
  seller_info?: { legal_name: string | null; tckn_masked: string | null; iban_masked: string | null; complete: boolean };
  phone_verified: boolean;
  phone_masked: string | null;
  rating_avg: number;
  rating_count: number;
  sales_count: number;
  posts_count: number;
  followers_count: number;
  following_count: number;
};

export type Counts = { messages: number; notifications: number; tasks: number; cart: number; swap_offers: number; lessons: number };

export type Post = {
  id: string;
  kind: 'photo' | 'text' | 'reel';
  author: Person | null;
  caption: string | null;
  location: string | null;
  hashtags: string[];
  text_bg: string | null;
  media: { url: string; type: string }[];
  video_url: string | null;
  products: Listing[];
  is_shopping: boolean;
  likes_count: number;
  comments_count: number;
  hide_likes: boolean;
  comments_enabled: boolean;
  visibility: string;
  is_pinned: boolean;
  liked: boolean;
  saved: boolean;
  is_mine: boolean;
  comments_preview: { id: string; body: string; author: Person | null }[];
  created_at: string;
};

export type Comment = { id: string; body: string; author: Person | null; created_at: string };

export type StoryGroup = {
  user: Person;
  is_me: boolean;
  is_live: boolean;
  followed: boolean;
  all_seen: boolean;
  stories: {
    id: string;
    media_url: string;
    caption: string | null;
    product: Listing | null;
    seen: boolean;
    created_at: string;
    like_count: number;
    comment_count: number;
    liked: boolean;
  }[];
};

export type StoryComment = { id: string; body: string; author: Person | null; created_at: string; can_delete: boolean };

export type Order = {
  id: string;
  order_no: string;
  role: 'buyer' | 'seller';
  product_id: string;
  title: string;
  image: string | null;
  price: number;
  shipping_fee: number;
  discount: number;
  total: number;
  net: number;
  delivery: 'cargo' | 'hand';
  status: 'paid' | 'shipped' | 'delivered' | 'completed' | 'cancelled';
  handover_code: string | null;
  tracking_no: string | null;
  address: { full_name: string; phone: string | null; city: string; district: string; line: string; country?: string } | null;
  seller: Person | null;
  seller_hidden: boolean;
  seller_rating: number | null;
  buyer_name: string;
  meetup: { place: string; times: string[]; proposed_by: 'buyer' | 'seller'; status: 'proposed' | 'agreed'; time: string | null } | null;
  meetup_today: boolean;
  meetup_passed: boolean;
  meet_spots: string[];
  code_deadline: string | null;
  ship_deadline: string | null;
  auto_confirm_at: string | null;
  cancel_reason: string | null;
  refunded: boolean;
  paid_at: string;
  shipped_at: string | null;
  delivered_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
};

export type Task = {
  kind: string;
  order_id?: string;
  request_id?: string;
  listing_id?: string;
  offer_id?: string;
  product_id?: string;
  thread_id?: string;
  title?: string;
  image?: string | null;
  times?: string[];
  time?: string;
  place?: string;
  due?: string;
  role?: string;
  code?: string | null;
  count?: number;
  titles?: string[];
  cash?: number;
};

export type ThreadSummary = {
  id: string;
  box: 'chat' | 'deal' | 'support';
  role: 'buyer' | 'seller' | null;
  counterpart:
    | { kind: 'person'; person: Person | null }
    | { kind: 'seller'; person: Person | null; rating: number | null; sales: number }
    | { kind: 'seller_hidden'; name: null; rating: number | null; sales: number }
    | { kind: 'buyer'; name: string; initial: string }
    | { kind: 'support'; name: string };
  product: { id: string; title: string; image: string | null; price: number; status: string; allow_offers: boolean } | null;
  seller_id: string | null;
  seller_hidden: boolean;
  order_id: string | null;
  swap_offer_id: string | null;
  status: string | null;
  archived: boolean;
  is_request: boolean;
  unread: number;
  last: { body: string | null; kind: string; mine: boolean; at: string } | null;
  updated_at: string;
};

export type Message = {
  id: string;
  mine: boolean;
  system: boolean;
  kind: string;
  body: string | null;
  masked: string | null;
  offsite_warning: boolean;
  payload: MessagePayload | null;
  created_at: string;
};

export type Tutor = {
  id: string;
  person: Person | null;
  initials: string;
  category: string;
  title: string;
  topics: string[];
  bio: string | null;
  hourly_rate: number | null;
  online: boolean;
  in_person: boolean;
  first_free: boolean;
  age_groups: string[];
  years: number;
  reply_minutes: number | null;
  rating_avg: number;
  rating_count: number;
  reliability: number | null;
  paused: boolean;
  hue: number;
  place: Place;
  is_me: boolean;
};

export type LessonRequest = {
  id: string;
  role: 'student' | 'tutor';
  tutor: Tutor;
  student_name: string;
  for_whom: string;
  topic: string;
  level: string;
  mode: string;
  when_text: string;
  note: string | null;
  status: string;
  credit: string | null;
  credit_refunded: boolean;
  proposed_times: string[];
  scheduled_at: string | null;
  meeting_link: string | null;
  lesson_passed: boolean;
  join_open: boolean;
  my_answer: string | null;
  other_answer: string | null;
  objection_until: string | null;
  decline_reason: string | null;
  reply_deadline: string | null;
  can_review: boolean;
  my_review: number | null;
  thread_id: string;
  unread: number;
  created_at: string;
  updated_at: string;
  messages?: { id: string; mine: boolean; system: boolean; body: string; created_at: string }[];
};

export type Wallet = {
  phone_verified: boolean;
  free_total: number;
  free_left: number;
  paid_credits: number;
  contacted: number;
  pack: { credits: number; price: number };
};

export type SwapOffer = {
  id: string;
  direction: 'in' | 'out';
  status: string;
  listing: Listing;
  offered: Listing[];
  accepted_id: string | null;
  cash_diff: number;
  note: string | null;
  other: { hidden: boolean; username?: string; display_name?: string; avatar_url?: string | null; rating: number | null };
  ship: { owner?: { code?: string; shipped_at?: string; received_at?: string }; offerer?: { code?: string; shipped_at?: string; received_at?: string } };
  my_side: 'owner' | 'offerer';
  thread_id: string | null;
  dispute?: { id: string; status: string } | null;
  expires_at?: string | null;
  created_at: string;
  updated_at: string;
};

export type SwapDispute = {
  id: string;
  offer_id: string;
  reason: string;
  status: 'open' | 'escalated' | 'resolved';
  resolution: string | null;
  opened_by_me: boolean;
  created_at: string;
  updated_at: string;
  messages: { id: string; body: string | null; image_urls: string[]; at: string; author: { role: 'me' | 'owner' | 'offerer' | 'staff'; name: string | null } }[];
};

export type Notification = {
  id: string;
  type: string;
  actor: Person | null;
  actor_followed: boolean;
  entity_type: string | null;
  entity_id: string | null;
  data: NotificationData;
  read: boolean;
  created_at: string;
};

export type Taxonomy = {
  categories: string[];
  conditions: string[];
  type_tree: Record<string, [string, string[]][]>;
  sizes: Record<string, string[]>;
  genders: string[];
  locations: { district: string; city: string; side: string | null }[];
  commission_rate: number;
  shipping_fee: number;
  free_shipping_from: number;
};

export type LiveSummary = {
  id: string;
  title: string;
  topic: string | null;
  status: 'live' | 'scheduled' | 'ended';
  cover_url: string | null;
  viewers: number;
  scheduled_at: string | null;
  started_at: string | null;
  host: Person | null;
  is_mine: boolean;
  reminded?: boolean;
  product_count?: number;
  product_thumbs?: string[];
};

export type LiveSession = LiveSummary & {
  reminded: boolean;
  products: Listing[];
  messages: { id: string; body: string; author: Person | null; created_at: string }[];
};

export type Earnings = {
  commission_rate: number;
  pending: number;
  withdrawable: number;
  transferred: number;
  history: { kind: string; title: string; amount: number; state: string; hand?: boolean; at: string }[];
};

export type Cart = {
  groups: {
    key: string;
    seller: Person | null;
    seller_hidden: boolean;
    seller_rating: { avg: number; count: number; sales: number } | null;
    items: (Listing & { available: boolean; unit_price: number; offer_price: number | null })[];
    subtotal: number;
    bundle_pct: number;
    discount: number;
    shipping: number;
    total: number;
  }[];
  count: number;
  total: number;
  free_shipping_from: number;
};

export type MessagePayload = {
  amount?: number;
  status?: string;
  offer_id?: string;
  product_id?: string;
  order_id?: string;
  card?: Listing | null;
  time?: string;
  kind?: string;
};

export type NotificationData = {
  title?: string;
  text?: string;
  amount?: number;
  price?: number;
  old_price?: number;
  place?: string;
  time?: string;
  tracking?: string;
  topic?: string;
  rating?: number;
  count?: number;
  cash?: number;
  kind?: string;
  reason?: string;
  buyer?: string;
  anonymous?: boolean;
  status?: string;
  dispute_id?: string;
};

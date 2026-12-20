import { api, ApiError, type CreateCheckoutResponse } from '@/lib/api';
import type {
  Cart,
  Comment,
  Earnings,
  Counts,
  ItemCard,
  LessonRequest,
  Listing,
  ListingDetail,
  LiveSession,
  LiveSummary,
  Me,
  Message,
  Notification,
  Order,
  Person,
  Post,
  ProfilePage,
  Question,
  StoryGroup,
  StoryComment,
  SwapWants,
  SwapDispute,
  SwapOffer,
  Task,
  Taxonomy,
  ThreadSummary,
  Tutor,
  Wallet,
} from './types';

const qs = (params: Record<string, unknown> = {}) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) continue;
    s.set(k, Array.isArray(v) ? v.join(',') : String(v));
  }
  const out = s.toString();
  return out ? `?${out}` : '';
};

export function errorCode(e: unknown): string | null {
  return e instanceof ApiError ? (e.data?.code ?? null) : null;
}
export function errorMessage(e: unknown, fallback = 'Something went wrong.'): string {
  if (e instanceof ApiError) return e.message || fallback;
  if (e instanceof Error) return e.message || fallback;
  return fallback;
}

export const sapi = {
  /* me */
  me: () => api.get<Me>('/social/me'),
  updateMe: (body: Partial<Me> & Record<string, unknown>) => api.patch<Me>('/social/me', body),
  counts: () => api.get<Counts>('/social/me/counts'),
  handCount: () => api.get<{ count: number }>('/social/me/hand-delivery-count'),
  taxonomy: () => api.get<Taxonomy>('/social/taxonomy2'),
  suggestions: () => api.get<(Person & { follows_you: boolean })[]>('/social/people/suggestions'),
  profile: (username: string) => api.get<ProfilePage>(`/social/profiles/${encodeURIComponent(username)}`),
  profilePosts: (username: string, kind: 'posts' | 'reels') =>
    api.get<{ items: Post[]; private: boolean }>(`/social/profiles/${encodeURIComponent(username)}/posts?kind=${kind}`),
  profileItems: (username: string) => api.get<{ items: Listing[]; private: boolean }>(`/social/profiles/${encodeURIComponent(username)}/items`),
  followList: (username: string, kind: 'followers' | 'following') =>
    api.get<(Person & { is_following: boolean; is_me: boolean })[]>(`/social/profiles/${encodeURIComponent(username)}/${kind}`),
  follow: (id: string) => api.post<{ state: string }>(`/social/follow/${id}`),
  unfollow: (id: string) => api.delete<{ state: string }>(`/social/follow/${id}`),
  followRequests: () => api.get<(Person & { requested_at: string })[]>('/social/follow-requests'),
  answerFollow: (id: string, approve: boolean) => api.post(`/social/follow-requests/${id}`, { approve }),
  phoneSend: (phone: string) => api.post<{ sent: boolean; dev_code?: string }>('/social/phone/send', { phone }),
  phoneVerify: (code: string) => api.post<{ verified: boolean }>('/social/phone/verify', { code }),
  upload: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post<{ url: string | null; message?: string }>('/social/upload', fd, undefined, true);
  },

  /* notifications */
  notifications: () => api.get<Notification[]>('/social/notifications2'),
  readNotifications: (id?: string) => api.post('/social/notifications2/read', { id }),

  /* content */
  feed: (tab: string, before?: string) => api.get<{ items: Post[]; next: string | null }>(`/social/home/feed${qs({ tab, before })}`),
  explore: (filter: string, offset = 0) => api.get<{ items: Post[] }>(`/social/home/explore${qs({ filter, offset })}`),
  reels: (filter: string, feed?: 'following') => api.get<{ items: Post[] }>(`/social/home/reels${qs({ filter, feed })}`),
  stories: () => api.get<StoryGroup[]>('/social/home/stories'),
  createStory: (body: { media_url: string; caption?: string; product_id?: string }) => api.post<{ id: string }>('/social/stories', body),
  seeStory: (id: string) => api.post(`/social/stories/${id}/seen`),
  likeStory: (id: string, like: boolean) => api.post<{ liked: boolean; like_count: number }>(`/social/stories/${id}/like`, { like }),
  storyComments: (id: string) => api.get<StoryComment[]>(`/social/stories/${id}/comments`),
  commentStory: (id: string, body: string) => api.post<StoryComment[]>(`/social/stories/${id}/comments`, { body }),
  deleteStoryComment: (commentId: string) => api.delete<StoryComment[]>(`/social/stories/comments/${commentId}`),
  search: (q: string) =>
    api.get<{ people: (Person & { is_following: boolean; bio: string | null })[]; posts: Post[]; tags: { tag: string; count: number }[]; places: { place: string; count: number }[]; products: Listing[]; products_total: number }>(
      `/social/home/search${qs({ q })}`,
    ),
  tag: (tag: string, sort: 'top' | 'recent') => api.get<{ tag: string; count: number; items: Post[] }>(`/social/home/tags/${encodeURIComponent(tag.replace(/^#/, ''))}?sort=${sort}`),
  place: (name: string) => api.get<{ place: string; count: number; items: Post[] }>(`/social/home/places${qs({ name })}`),
  trending: (limit?: number) => api.get<{ tag: string; count: number }[]>(`/social/home/trending${qs({ limit })}`),
  popularPlaces: () => api.get<{ place: string; count: number }[]>('/social/home/popular-places'),
  lives: () => api.get<LiveSummary[]>('/social/home/lives'),
  scheduleLive: (body: Record<string, unknown>) => api.post<{ id: string }>('/social/lives', body),
  live: (id: string) => api.get<LiveSession>(`/social/lives/${id}`),
  liveMessages: (id: string) => api.get<LiveSession['messages']>(`/social/lives/${id}/messages`),
  postLiveMessage: (id: string, body: string) => api.post<LiveSession['messages']>(`/social/lives/${id}/messages`, { body }),
  remindLive: (id: string) => api.post<{ reminded: boolean }>(`/social/lives/${id}/remind`),
  liveStatus: (id: string, status: 'live' | 'ended') => api.post(`/social/lives/${id}/status`, { status }),
  savedPosts: () => api.get<{ items: Post[] }>('/social/saved-posts'),
  createPost: (body: Record<string, unknown>) => api.post<Post>('/social/posts2', body),
  post: (id: string) => api.get<Post & { comments: Comment[] }>(`/social/posts2/${id}`),
  deletePost: (id: string) => api.delete(`/social/posts2/${id}`),
  pinPost: (id: string, pinned: boolean) => api.post(`/social/posts2/${id}/pin`, { pinned }),
  like: (id: string) => api.post<{ liked: boolean; likes_count: number }>(`/social/posts2/${id}/like`),
  save: (id: string) => api.post<{ saved: boolean }>(`/social/posts2/${id}/save`),
  comments: (id: string) => api.get<Comment[]>(`/social/posts2/${id}/comments`),
  addComment: (id: string, body: string) => api.post<Comment[]>(`/social/posts2/${id}/comments`, { body }),
  deleteComment: (id: string) => api.delete(`/social/comments2/${id}`),

  /* shop */
  shop: (params: Record<string, unknown>) =>
    api.get<{
      total: number;
      items: Listing[];
      next_offset: number | null;
      facets: {
        type: { value: string; count: number }[];
        size: { value: string; count: number }[];
        brand: { value: string; count: number }[];
        color: { value: string; count: number }[];
        condition: { value: string; count: number }[];
        gender: { value: string; count: number }[];
        price_range: { min: number; max: number } | null;
        categories: { value: string; count: number }[];
      };
      viewer_district: string | null;
    }>(`/social/shop2${qs(params)}`),
  listing: (id: string) => api.get<ListingDetail>(`/social/listings/${id}`),
  createListing: (body: Record<string, unknown>) => api.post<Listing>('/social/listings', body),
  updateListing: (id: string, body: Record<string, unknown>) => api.patch<Listing>(`/social/listings/${id}`, body),
  removeListing: (id: string) => api.delete(`/social/listings/${id}`),
  priceHint: (category: string, type?: string) =>
    api.get<{ low: number; mid: number; high: number; sample: number } | null>(`/social/price-hint${qs({ category, type })}`),
  items: () => api.get<ItemCard[]>('/social/items'),
  questions: (id: string) => api.get<Question[]>(`/social/listings/${id}/questions`),
  ask: (id: string, body: string) => api.post<Question[]>(`/social/listings/${id}/questions`, { body }),
  answer: (qid: string, body: string) => api.post<Question[]>(`/social/questions/${qid}/answer`, { body }),
  reportQuestion: (qid: string, reason?: string) => api.post<{ reported: boolean }>(`/social/questions/${qid}/report`, { reason }),
  hideQuestion: (qid: string, hidden: boolean) => api.post<Question[]>(`/social/questions/${qid}/hide`, { hidden }),
  favourite: (id: string) => api.post<{ favourited: boolean }>(`/social/listings/${id}/favourite`),
  wait: (id: string) => api.post<{ waiting: boolean }>(`/social/listings/${id}/wait`),
  favourites: () => api.get<Listing[]>('/social/favourites'),
  savedSearches: () => api.get<{ id: string; label: string; query: Record<string, string>; created_at: string }[]>('/social/saved-searches'),
  saveSearch: (label: string, query: Record<string, unknown>) => api.post('/social/saved-searches', { label, query }),
  deleteSearch: (id: string) => api.delete(`/social/saved-searches/${id}`),

  /* messages */
  inbox: () =>
    api.get<{ chats: ThreadSummary[]; deals: ThreadSummary[]; archived: ThreadSummary[]; requests: ThreadSummary[]; unread: { chats: number; deals: number; requests: number } }>(
      '/social/inbox',
    ),
  openDeal: (productId: string) => api.post<{ id: string }>('/social/inbox/deal', { product_id: productId }),
  openChat: (username: string) => api.post<{ id: string }>('/social/inbox/chat', { username }),
  openSupport: () => api.post<{ id: string }>('/social/inbox/support'),
  thread: (id: string) =>
    api.get<{ thread: ThreadSummary & { product_card: Listing | null; can_write: boolean; name_hidden_note: boolean }; other_read_at: string | null; messages: Message[] }>(
      `/social/inbox/${id}`,
    ),
  send: (id: string, body: { body?: string; kind?: string; product_id?: string }) => api.post(`/social/inbox/${id}`, body),
  answerRequest: (id: string, accept: boolean) => api.post(`/social/inbox/${id}/request`, { accept }),
  reportThread: (id: string, reason: string) => api.post(`/social/inbox/${id}/report`, { reason }),
  makeOffer: (productId: string, amount: number) => api.post<{ thread_id: string }>(`/social/listings/${productId}/offer`, { amount }),
  answerOffer: (offerId: string, action: 'accept' | 'decline') => api.post(`/social/price-offers/${offerId}`, { action }),

  /* cart / orders */
  cart: () => api.get<Cart>('/social/cart2'),
  addToCart: (id: string) => api.post<Cart>(`/social/cart2/${id}`),
  removeFromCart: (id: string) => api.delete<Cart>(`/social/cart2/${id}`),
  /** With PayTR live, `payment` holds the iframe; orders stay `pending_payment` until paid. */
  checkout: (body: Record<string, unknown>) =>
    api.post<{ orders: Order[]; payment?: CreateCheckoutResponse }>('/social/checkout2', body),
  orders: () => api.get<Order[]>('/social/orders2'),
  sales: () => api.get<Order[]>('/social/sales'),
  order: (id: string) => api.get<Order>(`/social/orders2/${id}`),
  orderAction: (id: string, body: Record<string, unknown>) => api.post<Order>(`/social/orders2/${id}`, body),
  orderThread: (id: string) => api.post<{ id: string }>(`/social/orders2/${id}/thread`),
  earnings: () => api.get<Earnings>('/social/earnings'),
  withdraw: () => api.post<Earnings>('/social/earnings/withdraw'),
  tasks: () => api.get<{ tasks: Task[]; upcoming: Task[] }>('/social/tasks'),

  /* swap */
  swap: (params: Record<string, unknown>) =>
    api.get<{ my_parts: Listing[]; matches: (Listing & { accepts_mine: { id: string; title: string; image: string | null }[] })[]; others: (Listing & { accepts_mine: { id: string; title: string; image: string | null }[] })[]; total: number; prefs: { open: boolean; who: string } | null }>(
      `/social/swap${qs(params)}`,
    ),
  swapForm: (listingId: string) =>
    api.get<{ listing: Listing; wants: SwapWants; block: string | null; parts: (Listing & { fit: { ok: boolean; reason: string | null }; in_other_offer: boolean })[] }>(`/social/swap/form/${listingId}`),
  swapOffers: (listing?: string) => api.get<{ incoming: SwapOffer[]; outgoing: SwapOffer[]; history: SwapOffer[] }>(`/social/swap/offers${qs({ listing })}`),
  createSwapOffer: (body: Record<string, unknown>) => api.post<SwapOffer>('/social/swap/offers', body),
  swapAct: (id: string, body: Record<string, unknown>) => api.post<SwapOffer>(`/social/swap/offers/${id}`, body),
  swapOpenDispute: (offerId: string, body: { reason: string; body: string; image_urls?: string[] }) =>
    api.post<SwapDispute>(`/social/swap/offers/${offerId}/dispute`, body),
  swapDispute: (id: string) => api.get<SwapDispute>(`/social/swap/disputes/${id}`),
  swapDisputeMessage: (id: string, body: { body: string; image_urls?: string[] }) => api.post<SwapDispute>(`/social/swap/disputes/${id}/messages`, body),
  swapList: (body: Record<string, unknown>) => api.post<Listing>('/social/swap/list', body),
  swapUnlist: (id: string) => api.delete(`/social/swap/list/${id}`),
  swapPrefs: (body: Record<string, unknown>) => api.patch<{ open: boolean; who: string }>('/social/swap/prefs', body),

  /* learn */
  tutors: (params: Record<string, unknown>) => api.get<{ items: Tutor[]; categories: [string, string, string][] }>(`/social/learn/tutors${qs(params)}`),
  learnSuggest: (q: string) =>
    api.get<{ topics: { topic: string; count: number }[]; tutors: Tutor[]; categories: { key: string; tr: string; en: string }[] }>(`/social/learn/suggest${qs({ q })}`),
  tutor: (id: string) =>
    api.get<Tutor & { reviews: { id: string; rating: number; body: string; name: string; at: string }[]; already_contacted: boolean; open_request_id: string | null }>(
      `/social/learn/tutors/${id}`,
    ),
  learnMe: () => api.get<{ wallet: Wallet; tutor: Tutor | null }>('/social/learn/me'),
  saveTutor: (body: Record<string, unknown>) => api.post<Tutor>('/social/learn/tutor-profile', body),
  pauseTutor: (paused: boolean) => api.post<Tutor>('/social/learn/tutor-profile/pause', { paused }),
  buyCredits: (card: Record<string, string>) =>
    api.post<Wallet & { payment?: CreateCheckoutResponse }>('/social/learn/credits', { card }),
  lessonRequests: () => api.get<{ as_student: LessonRequest[]; as_tutor: LessonRequest[] }>('/social/learn/requests'),
  createLesson: (body: Record<string, unknown>) => api.post<{ id: string; credit?: string; existing?: boolean }>('/social/learn/requests', body),
  lesson: (id: string) => api.get<LessonRequest>(`/social/learn/requests/${id}`),
  lessonMessage: (id: string, body: string) => api.post<LessonRequest>(`/social/learn/requests/${id}/message`, { body }),
  lessonAction: (id: string, body: Record<string, unknown>) => api.post<LessonRequest>(`/social/learn/requests/${id}/action`, body),
  lessonReview: (id: string, body: Record<string, unknown>) => api.post<LessonRequest>(`/social/learn/requests/${id}/review`, body),
};

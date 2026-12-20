import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtService } from '@nestjs/jwt';
import { memoryStorage } from 'multer';
import { JwtAuthGuard, optionalUser } from '../auth/jwt-auth.guard';
import { clientIp } from '../payments/payments.service';
import { StoreService } from '../store/store.service';
import { ContentService } from './content.service';
import { LearnService } from './learn.service';
import { ListingsService } from './listings.service';
import { MessagesService } from './messages.service';
import { OrdersService } from './orders.service';
import { PeopleService } from './people.service';
import { SwapService } from './swap.service';

const uid = (req: any) => req.user.sub as string;

/** Social section API (v47 design). Read routes accept an optional token; writes require one. */
@Controller('social')
export class SocialApiController {
  constructor(
    private jwt: JwtService,
    private people: PeopleService,
    private content: ContentService,
    private listings: ListingsService,
    private messages: MessagesService,
    private orders: OrdersService,
    private learn: LearnService,
    private swap: SwapService,
    private store: StoreService,
  ) {}

  private viewer(req: any): string | null {
    return (optionalUser(this.jwt, req) as any)?.sub ?? null;
  }

  /* ---------------- Me / profiles ---------------- */

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() req: any) {
    return this.people.me(uid(req));
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  updateMe(@Req() req: any, @Body() body: any) {
    return this.people.updateMe(uid(req), body);
  }

  @Get('me/counts')
  @UseGuards(JwtAuthGuard)
  async counts(@Req() req: any) {
    const id = uid(req);
    const [messages, notif, tasks, cart, swaps, lessons] = await Promise.all([
      this.messages.unreadCount(id),
      this.people.notifications(id, 100),
      this.orders.tasks(id),
      this.orders.cart(id),
      this.swap.offers(id),
      this.learn.requests(id),
    ]);
    return {
      messages,
      notifications: notif.filter((n) => !n.read).length,
      tasks: tasks.tasks.length,
      cart: cart.count,
      swap_offers: swaps.incoming.filter((o) => o.status === 'pending').length,
      lessons: [...lessons.as_student, ...lessons.as_tutor].filter((r) => r.unread > 0 || (r.role === 'tutor' && r.status === 'sent')).length,
    };
  }

  @Get('locations')
  locations() {
    return this.people.locations();
  }

  @Get('taxonomy2')
  taxonomy() {
    return this.listings.taxonomy();
  }

  @Get('people/suggestions')
  suggestions(@Req() req: any) {
    return this.people.suggestions(this.viewer(req));
  }

  @Get('profiles/:username')
  profile(@Req() req: any, @Param('username') username: string) {
    return this.people.profilePage(username, this.viewer(req));
  }

  @Get('profiles/:username/posts')
  profilePosts(@Req() req: any, @Param('username') username: string, @Query('kind') kind?: string) {
    return this.content.userPosts(username, this.viewer(req), kind === 'reels' ? 'reels' : 'posts');
  }

  @Get('profiles/:username/items')
  async profileItems(@Req() req: any, @Param('username') username: string) {
    const p = await this.people.byUsername(username);
    if (!(await this.people.canSeeProfileContent(this.viewer(req), p))) return { items: [], private: true };
    return { items: await this.listings.profileItems(p.id, this.viewer(req)), private: false };
  }

  @Get('profiles/:username/followers')
  followers(@Req() req: any, @Param('username') username: string) {
    return this.people.followList(username, 'followers', this.viewer(req));
  }

  @Get('profiles/:username/following')
  following(@Req() req: any, @Param('username') username: string) {
    return this.people.followList(username, 'following', this.viewer(req));
  }

  @Post('follow/:id')
  @UseGuards(JwtAuthGuard)
  follow(@Req() req: any, @Param('id') id: string) {
    return this.people.follow(uid(req), id);
  }

  @Delete('follow/:id')
  @UseGuards(JwtAuthGuard)
  unfollow(@Req() req: any, @Param('id') id: string) {
    return this.people.unfollow(uid(req), id);
  }

  @Get('follow-requests')
  @UseGuards(JwtAuthGuard)
  followRequests(@Req() req: any) {
    return this.people.followRequests(uid(req));
  }

  @Post('follow-requests/:id')
  @UseGuards(JwtAuthGuard)
  answerFollow(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.people.answerFollowRequest(uid(req), id, body.approve === true);
  }

  @Post('phone/send')
  @UseGuards(JwtAuthGuard)
  phoneSend(@Req() req: any, @Body() body: any) {
    return this.people.requestPhoneCode(uid(req), body.phone);
  }

  @Post('phone/verify')
  @UseGuards(JwtAuthGuard)
  phoneVerify(@Req() req: any, @Body() body: any) {
    return this.people.confirmPhoneCode(uid(req), body.code);
  }

  @Get('me/hand-delivery-count')
  @UseGuards(JwtAuthGuard)
  handCount(@Req() req: any) {
    return this.people.handDeliveryListingCount(uid(req)).then((n) => ({ count: n }));
  }

  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: 60 * 1024 * 1024 } }))
  upload(@UploadedFile() file: Express.Multer.File) {
    return this.store.uploadImage(file, 'social');
  }

  /* ---------------- Notifications ---------------- */

  @Get('notifications2')
  @UseGuards(JwtAuthGuard)
  notifications(@Req() req: any) {
    return this.people.notifications(uid(req));
  }

  @Post('notifications2/read')
  @UseGuards(JwtAuthGuard)
  readNotifications(@Req() req: any, @Body() body: any) {
    return this.people.markNotificationsRead(uid(req), body.id);
  }

  /* ---------------- Posts / feed ---------------- */

  @Get('home/feed')
  feed(@Req() req: any, @Query('tab') tab = 'foryou', @Query('before') before?: string) {
    return this.content.feed(this.viewer(req), tab, before);
  }

  @Get('home/explore')
  explore(@Req() req: any, @Query('filter') filter = 'all', @Query('offset') offset = '0') {
    return this.content.explore(this.viewer(req), filter, 30, Number(offset) || 0);
  }

  @Get('home/reels')
  reels(@Req() req: any, @Query('filter') filter = 'all', @Query('feed') feed?: string) {
    return this.content.reels(this.viewer(req), filter, 20, feed === 'following' ? 'following' : 'for_you');
  }

  @Get('home/stories')
  stories(@Req() req: any) {
    return this.content.stories(this.viewer(req));
  }

  @Post('stories')
  @UseGuards(JwtAuthGuard)
  createStory(@Req() req: any, @Body() body: any) {
    return this.content.createStory(uid(req), body);
  }

  @Post('stories/:id/seen')
  @UseGuards(JwtAuthGuard)
  seeStory(@Req() req: any, @Param('id') id: string) {
    return this.content.seeStory(uid(req), id);
  }

  @Post('stories/:id/like')
  @UseGuards(JwtAuthGuard)
  likeStory(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.content.likeStory(uid(req), id, body?.like !== false);
  }

  @Get('stories/:id/comments')
  storyComments(@Req() req: any, @Param('id') id: string) {
    return this.content.storyComments(this.viewer(req), id);
  }

  @Post('stories/:id/comments')
  @UseGuards(JwtAuthGuard)
  commentStory(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.content.commentStory(uid(req), id, body?.body);
  }

  @Delete('stories/comments/:commentId')
  @UseGuards(JwtAuthGuard)
  deleteStoryComment(@Req() req: any, @Param('commentId') commentId: string) {
    return this.content.deleteStoryComment(uid(req), commentId);
  }

  @Get('home/search')
  search(@Req() req: any, @Query('q') q = '') {
    return this.content.search(this.viewer(req), q);
  }

  @Get('home/tags/:tag')
  tag(@Req() req: any, @Param('tag') tag: string, @Query('sort') sort?: string) {
    return this.content.tag(this.viewer(req), tag, sort === 'recent' ? 'recent' : 'top');
  }

  @Get('home/places')
  place(@Req() req: any, @Query('name') name = '') {
    return this.content.place(this.viewer(req), name);
  }

  @Get('home/trending')
  trending(@Query('limit') limit?: string) {
    return this.content.trendingTags(Math.min(40, Math.max(1, Number(limit) || 10)));
  }

  @Get('home/popular-places')
  popularPlaces() {
    return this.content.popularPlaces();
  }

  @Get('home/lives')
  lives(@Req() req: any) {
    return this.content.lives(this.viewer(req));
  }

  @Post('lives')
  @UseGuards(JwtAuthGuard)
  scheduleLive(@Req() req: any, @Body() body: any) {
    return this.content.scheduleLive(uid(req), body);
  }

  @Get('lives/:id')
  live(@Req() req: any, @Param('id') id: string) {
    return this.content.live(id, this.viewer(req));
  }

  @Get('lives/:id/messages')
  liveMessages(@Param('id') id: string) {
    return this.content.liveMessages(id);
  }

  @Post('lives/:id/messages')
  @UseGuards(JwtAuthGuard)
  postLiveMessage(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.content.postLiveMessage(uid(req), id, body.body);
  }

  @Post('lives/:id/remind')
  @UseGuards(JwtAuthGuard)
  remind(@Req() req: any, @Param('id') id: string) {
    return this.content.toggleReminder(uid(req), id);
  }

  @Post('lives/:id/status')
  @UseGuards(JwtAuthGuard)
  liveStatus(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.content.setLiveStatus(uid(req), id, body.status === 'ended' ? 'ended' : 'live');
  }

  @Get('saved-posts')
  @UseGuards(JwtAuthGuard)
  saved(@Req() req: any) {
    return this.content.savedPosts(uid(req));
  }

  @Post('posts2')
  @UseGuards(JwtAuthGuard)
  createPost(@Req() req: any, @Body() body: any) {
    return this.content.createPost(uid(req), body);
  }

  @Get('posts2/:id')
  post(@Req() req: any, @Param('id') id: string) {
    return this.content.post(id, this.viewer(req));
  }

  @Delete('posts2/:id')
  @UseGuards(JwtAuthGuard)
  deletePost(@Req() req: any, @Param('id') id: string) {
    return this.content.deletePost(uid(req), id);
  }

  @Post('posts2/:id/pin')
  @UseGuards(JwtAuthGuard)
  pin(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.content.pinPost(uid(req), id, body.pinned !== false);
  }

  @Post('posts2/:id/like')
  @UseGuards(JwtAuthGuard)
  like(@Req() req: any, @Param('id') id: string) {
    return this.content.toggleLike(uid(req), id);
  }

  @Post('posts2/:id/save')
  @UseGuards(JwtAuthGuard)
  save(@Req() req: any, @Param('id') id: string) {
    return this.content.toggleSave(uid(req), id);
  }

  @Get('posts2/:id/comments')
  comments(@Param('id') id: string) {
    return this.content.comments(id);
  }

  @Post('posts2/:id/comments')
  @UseGuards(JwtAuthGuard)
  addComment(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.content.addComment(uid(req), id, body.body);
  }

  @Delete('comments2/:id')
  @UseGuards(JwtAuthGuard)
  deleteComment(@Req() req: any, @Param('id') id: string) {
    return this.content.deleteComment(uid(req), id);
  }

  /* ---------------- Shop / listings ---------------- */

  @Get('shop2')
  shop(@Req() req: any, @Query() q: Record<string, string>) {
    return this.listings.search(this.viewer(req), q);
  }

  @Get('listings/:id')
  listing(@Req() req: any, @Param('id') id: string) {
    return this.listings.detail(id, this.viewer(req));
  }

  @Post('listings')
  @UseGuards(JwtAuthGuard)
  createListing(@Req() req: any, @Body() body: any) {
    return this.listings.create(uid(req), body);
  }

  @Patch('listings/:id')
  @UseGuards(JwtAuthGuard)
  updateListing(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.listings.update(uid(req), id, body);
  }

  @Delete('listings/:id')
  @UseGuards(JwtAuthGuard)
  removeListing(@Req() req: any, @Param('id') id: string) {
    return this.listings.remove(uid(req), id);
  }

  @Get('price-hint')
  priceHint(@Query('category') category: string, @Query('type') type?: string) {
    return this.listings.priceHint(category, type);
  }

  @Get('items')
  @UseGuards(JwtAuthGuard)
  items(@Req() req: any) {
    return this.listings.items(uid(req));
  }

  @Get('listings/:id/questions')
  questions(@Req() req: any, @Param('id') id: string) {
    return this.listings.questions(id, this.viewer(req));
  }

  @Post('listings/:id/questions')
  @UseGuards(JwtAuthGuard)
  ask(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.listings.ask(id, uid(req), body.body);
  }

  @Post('questions/:id/answer')
  @UseGuards(JwtAuthGuard)
  answer(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.listings.answer(id, uid(req), body.body);
  }

  @Post('questions/:id/report')
  @UseGuards(JwtAuthGuard)
  reportQuestion(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.listings.reportQuestion(id, uid(req), body?.reason);
  }

  @Post('questions/:id/hide')
  @UseGuards(JwtAuthGuard)
  hideQuestion(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.listings.hideQuestion(id, uid(req), body?.hidden !== false);
  }

  @Post('listings/:id/favourite')
  @UseGuards(JwtAuthGuard)
  favourite(@Req() req: any, @Param('id') id: string) {
    return this.listings.toggleFavourite(uid(req), id);
  }

  @Post('listings/:id/wait')
  @UseGuards(JwtAuthGuard)
  wait(@Req() req: any, @Param('id') id: string) {
    return this.listings.toggleWait(uid(req), id);
  }

  @Get('favourites')
  @UseGuards(JwtAuthGuard)
  favourites(@Req() req: any) {
    return this.listings.favourites(uid(req));
  }

  @Get('saved-searches')
  @UseGuards(JwtAuthGuard)
  savedSearches(@Req() req: any) {
    return this.listings.savedSearches(uid(req));
  }

  @Post('saved-searches')
  @UseGuards(JwtAuthGuard)
  saveSearch(@Req() req: any, @Body() body: any) {
    return this.listings.saveSearch(uid(req), body.label, body.query);
  }

  @Delete('saved-searches/:id')
  @UseGuards(JwtAuthGuard)
  deleteSearch(@Req() req: any, @Param('id') id: string) {
    return this.listings.deleteSearch(uid(req), id);
  }

  /* ---------------- Messages ---------------- */

  @Get('inbox')
  @UseGuards(JwtAuthGuard)
  inbox(@Req() req: any) {
    return this.messages.threads(uid(req));
  }

  @Post('inbox/deal')
  @UseGuards(JwtAuthGuard)
  openDeal(@Req() req: any, @Body() body: any) {
    return this.messages.openDeal(uid(req), body.product_id);
  }

  @Post('inbox/chat')
  @UseGuards(JwtAuthGuard)
  openChat(@Req() req: any, @Body() body: any) {
    return this.messages.openChat(uid(req), body.username);
  }

  @Post('inbox/support')
  @UseGuards(JwtAuthGuard)
  openSupport(@Req() req: any) {
    return this.messages.openSupport(uid(req));
  }

  @Get('inbox/:id')
  @UseGuards(JwtAuthGuard)
  thread(@Req() req: any, @Param('id') id: string) {
    return this.messages.messages(id, uid(req));
  }

  @Post('inbox/:id')
  @UseGuards(JwtAuthGuard)
  send(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.messages.send(id, uid(req), body);
  }

  @Post('inbox/:id/request')
  @UseGuards(JwtAuthGuard)
  answerRequest(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.messages.answerRequest(id, uid(req), body.accept === true);
  }

  @Post('inbox/:id/report')
  @UseGuards(JwtAuthGuard)
  report(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.messages.report(id, uid(req), body.reason);
  }

  @Post('listings/:id/offer')
  @UseGuards(JwtAuthGuard)
  offer(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.messages.makeOffer(uid(req), id, body.amount);
  }

  @Post('price-offers/:id')
  @UseGuards(JwtAuthGuard)
  answerOffer(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.messages.answerOffer(uid(req), id, body.action === 'accept' ? 'accept' : 'decline');
  }

  /* ---------------- Cart / orders ---------------- */

  @Get('cart2')
  @UseGuards(JwtAuthGuard)
  cart(@Req() req: any) {
    return this.orders.cart(uid(req));
  }

  @Post('cart2/:id')
  @UseGuards(JwtAuthGuard)
  addCart(@Req() req: any, @Param('id') id: string) {
    return this.orders.addToCart(uid(req), id);
  }

  @Delete('cart2/:id')
  @UseGuards(JwtAuthGuard)
  removeCart(@Req() req: any, @Param('id') id: string) {
    return this.orders.removeFromCart(uid(req), id);
  }

  @Post('checkout2')
  @UseGuards(JwtAuthGuard)
  checkout(@Req() req: any, @Body() body: any) {
    return this.orders.checkout(uid(req), body, clientIp(req));
  }

  @Get('orders2')
  @UseGuards(JwtAuthGuard)
  myOrders(@Req() req: any) {
    return this.orders.myOrders(uid(req));
  }

  @Get('sales')
  @UseGuards(JwtAuthGuard)
  mySales(@Req() req: any) {
    return this.orders.mySales(uid(req));
  }

  @Get('earnings')
  @UseGuards(JwtAuthGuard)
  earnings(@Req() req: any) {
    return this.orders.earnings(uid(req));
  }

  @Post('earnings/withdraw')
  @UseGuards(JwtAuthGuard)
  withdraw(@Req() req: any) {
    return this.orders.withdraw(uid(req));
  }

  @Get('orders2/:id')
  @UseGuards(JwtAuthGuard)
  order(@Req() req: any, @Param('id') id: string) {
    return this.orders.order(uid(req), id);
  }

  @Post('orders2/:id')
  @UseGuards(JwtAuthGuard)
  orderAction(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.orders.action(uid(req), id, body);
  }

  @Post('orders2/:id/thread')
  @UseGuards(JwtAuthGuard)
  orderThread(@Req() req: any, @Param('id') id: string) {
    return this.orders.orderThread(uid(req), id);
  }

  @Get('tasks')
  @UseGuards(JwtAuthGuard)
  tasks(@Req() req: any) {
    return this.orders.tasks(uid(req));
  }

  /* ---------------- Swap ---------------- */

  @Get('swap')
  swapBrowse(@Req() req: any, @Query() q: Record<string, string>) {
    return this.swap.browse(this.viewer(req), q);
  }

  @Get('swap/form/:listingId')
  @UseGuards(JwtAuthGuard)
  swapForm(@Req() req: any, @Param('listingId') id: string) {
    return this.swap.offerForm(uid(req), id);
  }

  @Get('swap/offers')
  @UseGuards(JwtAuthGuard)
  swapOffers(@Req() req: any, @Query('listing') listing?: string) {
    return this.swap.offers(uid(req), listing);
  }

  @Post('swap/offers')
  @UseGuards(JwtAuthGuard)
  swapCreate(@Req() req: any, @Body() body: any) {
    return this.swap.createOffer(uid(req), body);
  }

  @Get('swap/offers/:id')
  @UseGuards(JwtAuthGuard)
  swapOffer(@Req() req: any, @Param('id') id: string) {
    return this.swap.offer(uid(req), id);
  }

  @Post('swap/offers/:id')
  @UseGuards(JwtAuthGuard)
  swapAct(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.swap.act(uid(req), id, body);
  }

  @Post('swap/offers/:id/dispute')
  @UseGuards(JwtAuthGuard)
  swapOpenDispute(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.swap.openDispute(uid(req), id, body);
  }

  @Get('swap/disputes')
  @UseGuards(JwtAuthGuard)
  swapDisputes(@Req() req: any) {
    return this.swap.myDisputes(uid(req));
  }

  @Get('swap/disputes/:id')
  @UseGuards(JwtAuthGuard)
  swapDispute(@Req() req: any, @Param('id') id: string) {
    return this.swap.dispute(uid(req), id);
  }

  @Post('swap/disputes/:id/messages')
  @UseGuards(JwtAuthGuard)
  swapDisputeMessage(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.swap.postDisputeMessage(uid(req), id, body);
  }

  @Post('swap/list')
  @UseGuards(JwtAuthGuard)
  swapList(@Req() req: any, @Body() body: any) {
    return this.swap.list(uid(req), body);
  }

  @Delete('swap/list/:id')
  @UseGuards(JwtAuthGuard)
  swapUnlist(@Req() req: any, @Param('id') id: string) {
    return this.swap.unlist(uid(req), id);
  }

  @Patch('swap/prefs')
  @UseGuards(JwtAuthGuard)
  swapPrefs(@Req() req: any, @Body() body: any) {
    return this.swap.setPrefs(uid(req), body);
  }

  /* ---------------- Learn ---------------- */

  @Get('learn/tutors')
  tutors(@Req() req: any, @Query() q: Record<string, string>) {
    return this.learn.search(this.viewer(req), q);
  }

  @Get('learn/suggest')
  learnSuggest(@Req() req: any, @Query('q') q = '') {
    return this.learn.suggest(this.viewer(req), q);
  }

  @Get('learn/tutors/:id')
  tutor(@Req() req: any, @Param('id') id: string) {
    return this.learn.tutor(id, this.viewer(req));
  }

  @Get('learn/me')
  @UseGuards(JwtAuthGuard)
  async learnMe(@Req() req: any) {
    const [wallet, tutor] = await Promise.all([this.learn.wallet(uid(req)), this.learn.myTutorProfile(uid(req))]);
    return { wallet, tutor };
  }

  @Post('learn/tutor-profile')
  @UseGuards(JwtAuthGuard)
  saveTutor(@Req() req: any, @Body() body: any) {
    return this.learn.saveTutorProfile(uid(req), body);
  }

  @Post('learn/tutor-profile/pause')
  @UseGuards(JwtAuthGuard)
  pauseTutor(@Req() req: any, @Body() body: any) {
    return this.learn.pauseTutor(uid(req), body.paused === true);
  }

  @Post('learn/credits')
  @UseGuards(JwtAuthGuard)
  buyCredits(@Req() req: any, @Body() body: any) {
    return this.learn.buyCredits(uid(req), body.card, clientIp(req));
  }

  @Get('learn/requests')
  @UseGuards(JwtAuthGuard)
  lessonRequests(@Req() req: any) {
    return this.learn.requests(uid(req));
  }

  @Post('learn/requests')
  @UseGuards(JwtAuthGuard)
  createLesson(@Req() req: any, @Body() body: any) {
    return this.learn.createRequest(uid(req), body);
  }

  @Get('learn/requests/:id')
  @UseGuards(JwtAuthGuard)
  lesson(@Req() req: any, @Param('id') id: string) {
    return this.learn.request(uid(req), id);
  }

  @Post('learn/requests/:id/message')
  @UseGuards(JwtAuthGuard)
  lessonMessage(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.learn.message(uid(req), id, body.body);
  }

  @Post('learn/requests/:id/action')
  @UseGuards(JwtAuthGuard)
  lessonAction(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.learn.act(uid(req), id, body);
  }

  @Post('learn/requests/:id/review')
  @UseGuards(JwtAuthGuard)
  lessonReview(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.learn.review(uid(req), id, body);
  }
}

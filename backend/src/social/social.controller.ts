import { All, Controller, Get, Post, Query, Req } from '@nestjs/common';
import { SocialService } from './social.service';

@Controller('social')
export class SocialController {
  constructor(private social: SocialService) {}

  @Get('feed')
  feed(@Query('mode') mode?: string, @Query('limit') limit?: string) {
    return this.social.getFeed(mode || 'all', Number(limit || 20));
  }

  @Get('explore/feed')
  exploreFeed(@Query('tab') tab?: string, @Query('limit') limit?: string) {
    return this.social.getExploreFeed(tab || 'all', Number(limit || 20));
  }

  @Get('explore')
  explore() {
    return this.social.getExploreSummary();
  }

  @Get('reels')
  reels(@Query('limit') limit?: string) {
    return this.social.getReels(Number(limit || 20));
  }

  @Get('live')
  live(@Query('status') status?: string, @Query('limit') limit?: string) {
    return this.social.getLiveSessions(status, Number(limit || 12));
  }

  @Get('feature-flags')
  featureFlags() {
    return this.social.featureFlags();
  }

  @Get('taxonomy')
  taxonomy() {
    return this.social.taxonomy();
  }

  @Get('summary')
  summary() {
    return this.social.summary();
  }

  @Get('closet/search')
  closetSearch(@Query() query: Record<string, string>) {
    return this.social.searchProducts('closet', query);
  }

  @Get('shop/search')
  shopSearch(@Query() query: Record<string, string>) {
    return this.social.searchProducts('shop', query);
  }

  @Get('users/search')
  userSearch(@Query('q') q?: string, @Query('limit') limit?: string) {
    return this.social.searchUsers(q || '', Number(limit || 24));
  }

  @Post('analytics/events')
  analyticsEvents() {
    return { accepted: 0, dropped: 0 };
  }

  /** Safe defaults for routes the UI may prefetch before full implementations exist. */
  @All('*path')
  fallback(@Req() req: { method: string }) {
    if (req.method === 'GET') {
      return { items: [], results: [], products: [], posts: [], reels: [], nextCursor: null };
    }
    return { ok: true };
  }
}

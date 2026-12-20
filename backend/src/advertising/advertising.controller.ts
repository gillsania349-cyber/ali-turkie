import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { clientIp, PaymentsService } from '../payments/payments.service';
import { AdvertisingService } from './advertising.service';

@Controller('advertising')
export class AdvertisingController {
  constructor(
    private ads: AdvertisingService,
    private payments: PaymentsService,
  ) {}

  @Get('packages')
  packages() {
    return this.ads.listPackages();
  }

  /** Public: featured products for homepage strip (`scope=wholesale|retail`). */
  @Get('featured-products')
  featuredProducts(@Query('limit') limit?: string, @Query('scope') scope?: string) {
    const s = scope === 'retail' ? 'retail' : 'wholesale';
    return this.ads.featuredProducts(s, Number(limit) || 16);
  }

  @Post('campaigns')
  @UseGuards(JwtAuthGuard)
  create(@Req() req: any, @Body() body: any) {
    return this.ads.createCampaign(req.user.sub, body);
  }

  @Post('campaigns/:id/pay')
  @UseGuards(JwtAuthGuard)
  async pay(@Req() req: any, @Param('id') id: string) {
    const payment = await this.payments.start('ad', id, req.user.sub, clientIp(req));
    // Demo: the test card on the page was accepted. Live: the page shows the PayTR iframe.
    if (payment.demo) await this.payments.confirmDemo(payment.transactionId);
    const campaign = await this.ads.campaignFor(req.user.sub, id);
    return payment.demo ? campaign : { ...campaign, payment };
  }

  @Post('campaigns/:id/activate')
  @UseGuards(JwtAuthGuard)
  activate(@Req() req: any, @Param('id') id: string) {
    return this.ads.activateReview(req.user.sub, id);
  }

  @Get('campaigns/me')
  @UseGuards(JwtAuthGuard)
  mine(@Req() req: any) {
    return this.ads.myCampaigns(req.user.sub);
  }
}

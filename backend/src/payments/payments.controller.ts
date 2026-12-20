import { Body, Controller, Get, Header, HttpCode, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AdminService } from '../admin/admin.service';
import { JwtAuthGuard, optionalUser } from '../auth/jwt-auth.guard';
import { clientIp, PaymentScope, PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(
    private payments: PaymentsService,
    private admin: AdminService,
    private jwt: JwtService,
  ) {}

  /** Tells the storefront whether payments are live (PayTR) or demo. */
  @Get('config')
  config() {
    return { provider: this.payments.live ? 'paytr' : 'demo', live: this.payments.live };
  }

  /** Starts a payment for an order and returns the PayTR iframe URL (or `demo: true`). */
  @Post('checkout')
  checkout(@Req() req: any, @Body() body: any) {
    const user = optionalUser(this.jwt, req);
    return this.payments.start(body?.orderScope as PaymentScope, String(body?.orderId || ''), user?.sub ?? null, clientIp(req), {
      buyer: body?.buyer,
      shippingAddress: body?.shippingAddress,
      meta: {
        acceptCommissionAndPayment: Boolean(body?.acceptCommissionAndPayment),
        acceptKvkk: Boolean(body?.acceptKvkk),
        acceptDistanceSalesContract: Boolean(body?.acceptDistanceSalesContract),
      },
    });
  }

  /**
   * PayTR "Bildirim URL". Set it in the PayTR panel to
   * https://<api-domain>/payments/paytr/callback — PayTR posts the result here
   * and expects the plain text "OK".
   */
  @Post('paytr/callback')
  @HttpCode(200)
  @Header('Content-Type', 'text/plain')
  callback(@Body() body: any) {
    return this.payments.handleCallback(body);
  }

  /** Polled by the storefront while the PayTR iframe is open. */
  @Get('status/:id')
  status(@Param('id') id: string) {
    return this.payments.status(id);
  }

  /** Demo mode only (refused when PayTR is configured). */
  @Post('demo/confirm')
  demoConfirm(@Body() body: any) {
    const scope = (body?.scope === 'retail' ? 'retail' : body?.scope || 'wholesale') as PaymentScope;
    return this.payments.confirmDemoForOrder(scope, String(body?.orderId || ''));
  }

  /* ---------------- Seller bank details ---------------- */

  @Get('sub-merchants/me')
  @UseGuards(JwtAuthGuard)
  mySubMerchants(@Req() req: any) {
    return this.payments.mySubMerchants(req.user.sub);
  }

  @Post('sub-merchants/me')
  @UseGuards(JwtAuthGuard)
  upsertSubMerchant(@Req() req: any, @Body() body: any) {
    return this.payments.upsertSubMerchant(req.user.sub, body);
  }

  @Post('sub-merchants/me/submit')
  @UseGuards(JwtAuthGuard)
  submitSubMerchant(@Req() req: any) {
    return this.payments.submitMySubMerchant(req.user.sub);
  }

  @Post('sub-merchants/admin/:id/submit')
  @UseGuards(JwtAuthGuard)
  async adminSubmitSubMerchant(@Req() req: any, @Param('id') id: string) {
    await this.admin.assertAdmin(req.user);
    return this.payments.adminActivateSubMerchant(id);
  }

  @Get('sub-merchants/admin/by-brand/:scope/:brandId')
  @UseGuards(JwtAuthGuard)
  async adminSubMerchantByBrand(@Req() req: any, @Param('scope') scope: string, @Param('brandId') brandId: string) {
    await this.admin.assertAdmin(req.user);
    return this.payments.adminSubMerchantByBrand(scope, brandId);
  }

  @Get('sub-merchants/admin/:id')
  @UseGuards(JwtAuthGuard)
  async adminSubMerchant(@Req() req: any, @Param('id') id: string) {
    await this.admin.assertAdmin(req.user);
    return this.payments.adminSubMerchant(id);
  }

  /* ---------------- Payouts ---------------- */

  @Get('payouts/me')
  @UseGuards(JwtAuthGuard)
  myPayouts(@Req() req: any, @Query() q: Record<string, string>) {
    return this.payments.sellerPayouts(req.user.sub, q);
  }

  @Get('payouts/me/balance')
  @UseGuards(JwtAuthGuard)
  myBalance(@Req() req: any, @Query('brandId') brandId?: string) {
    return this.payments.sellerBalance(req.user.sub, brandId);
  }

  @Get('payouts/admin')
  @UseGuards(JwtAuthGuard)
  async adminPayouts(@Req() req: any, @Query() q: Record<string, string>) {
    await this.admin.assertAdmin(req.user);
    return this.payments.adminPayouts(q);
  }

  @Post('payouts/admin/run-auto-release')
  @UseGuards(JwtAuthGuard)
  async autoRelease(@Req() req: any) {
    await this.admin.assertAdmin(req.user);
    return this.payments.runAutoRelease();
  }

  @Post('payouts/admin/:id/hold')
  @UseGuards(JwtAuthGuard)
  async hold(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.payments.holdSplit(id, String(body?.reason || ''));
  }

  @Post('payouts/admin/:id/release')
  @UseGuards(JwtAuthGuard)
  async release(@Req() req: any, @Param('id') id: string) {
    await this.admin.assertAdmin(req.user);
    return this.payments.releaseSplit(id);
  }

  @Post('payouts/admin/:id/approve')
  @UseGuards(JwtAuthGuard)
  async approve(@Req() req: any, @Param('id') id: string) {
    await this.admin.assertAdmin(req.user);
    return this.payments.approveSplit(id);
  }

  /* ---------------- Refunds ---------------- */

  @Post('refunds/requests')
  @UseGuards(JwtAuthGuard)
  createRefund(@Req() req: any, @Body() body: any) {
    return this.payments.createRefundRequest(req.user.sub, body);
  }

  @Get('refunds/requests/me')
  @UseGuards(JwtAuthGuard)
  myRefunds(@Req() req: any) {
    return this.payments.myRefundRequests(req.user.sub);
  }

  @Post('refunds/evidence')
  @UseGuards(JwtAuthGuard)
  evidence(@Req() req: any, @Body() body: any) {
    return this.payments.addEvidence(req.user.sub, body);
  }

  @Get('refunds/admin/requests')
  @UseGuards(JwtAuthGuard)
  async adminRefunds(@Req() req: any) {
    await this.admin.assertAdmin(req.user);
    return this.payments.adminRefundRequests();
  }

  @Post('refunds/admin/requests/:id/decide')
  @UseGuards(JwtAuthGuard)
  async decide(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.payments.decideRefund(id, body?.decision === 'approved' ? 'approved' : 'rejected', body?.note, req.user.sub);
  }

  @Post('refunds/admin/transactions/:id/refund')
  @UseGuards(JwtAuthGuard)
  async refundTx(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.payments.refundTransactionAdmin(id, body || {});
  }

  @Post('refunds/admin/transactions/:id/cancel')
  @UseGuards(JwtAuthGuard)
  async cancelTx(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.payments.cancelTransactionAdmin(id, String(body?.reason || ''));
  }

  @Get('refunds/admin/transactions/:id/evidence')
  @UseGuards(JwtAuthGuard)
  async adminEvidence(@Req() req: any, @Param('id') id: string) {
    await this.admin.assertAdmin(req.user);
    return this.payments.evidence(id);
  }
}

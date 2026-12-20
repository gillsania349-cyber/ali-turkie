import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SellerService } from './seller.service';
import { StoreService } from '../store/store.service';

@Controller()
export class SellerController {
  constructor(
    private seller: SellerService,
    private store: StoreService,
  ) {}

  @Post('wholesale-brands/register')
  @UseGuards(JwtAuthGuard)
  registerWholesale(@Req() req: any, @Body() body: any) {
    return this.seller.registerBrand('wholesale_brands', req.user.sub, body);
  }

  @Get('wholesale-brands/my-brand')
  @UseGuards(JwtAuthGuard)
  myWholesale(@Req() req: any) {
    return this.seller.myBrand('wholesale_brands', req.user.sub);
  }

  @Put('wholesale-brands/my-brand')
  @UseGuards(JwtAuthGuard)
  updateWholesale(@Req() req: any, @Body() body: any) {
    return this.seller.updateBrand('wholesale_brands', req.user.sub, body);
  }

  @Get('wholesale-brands/categories')
  @UseGuards(JwtAuthGuard)
  wholesaleCategories(@Query('includeInactive') includeInactive?: string) {
    return this.seller.brandCategories(includeInactive === 'true');
  }

  @Get('wholesale-brands/categories/:categoryId/subcategories')
  @UseGuards(JwtAuthGuard)
  wholesaleSubcategories(
    @Param('categoryId') categoryId: string,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.seller.brandSubcategories(categoryId, includeInactive === 'true');
  }

  @Post('retail-brands/register')
  @UseGuards(JwtAuthGuard)
  registerRetail(@Req() req: any, @Body() body: any) {
    return this.seller.registerBrand('retail_brands', req.user.sub, body);
  }

  @Get('retail-brands/my-brand')
  @UseGuards(JwtAuthGuard)
  myRetail(@Req() req: any) {
    return this.seller.myBrand('retail_brands', req.user.sub);
  }

  @Put('retail-brands/my-brand')
  @UseGuards(JwtAuthGuard)
  updateRetail(@Req() req: any, @Body() body: any) {
    return this.seller.updateBrand('retail_brands', req.user.sub, body);
  }

  @Get('wholesale-products/my-products')
  @UseGuards(JwtAuthGuard)
  myProducts(@Req() req: any, @Query() query: Record<string, string>) {
    return this.seller.myWholesaleProducts(req.user.sub, query);
  }

  @Post('wholesale-products')
  @UseGuards(JwtAuthGuard)
  createProduct(@Req() req: any, @Body() body: any) {
    return this.seller.createWholesaleProduct(req.user.sub, body);
  }

  @Get('wholesale-products/:id')
  @UseGuards(JwtAuthGuard)
  async product(@Req() req: any, @Param('id') id: string) {
    await this.seller.assertOwner('wholesale', req.user, id);
    return this.seller.wholesaleProduct(id);
  }

  @Put('wholesale-products/:id')
  @UseGuards(JwtAuthGuard)
  async updateProduct(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.seller.assertOwner('wholesale', req.user, id);
    return this.seller.updateWholesaleProduct(id, body);
  }

  @Delete('wholesale-products/:id')
  @UseGuards(JwtAuthGuard)
  async deleteProduct(@Req() req: any, @Param('id') id: string) {
    await this.seller.assertOwner('wholesale', req.user, id);
    return this.seller.deleteWholesaleProduct(id);
  }

  @Get('wholesale/orders/brand/my-orders')
  @UseGuards(JwtAuthGuard)
  brandOrders(@Req() req: any, @Query() query: Record<string, string>) {
    return this.seller.sellerOrders('wholesale', req.user.sub, query);
  }

  @Get('wholesale/orders/brand/my-orders/:id')
  @UseGuards(JwtAuthGuard)
  brandOrder(@Req() req: any, @Param('id') id: string) {
    return this.seller.sellerOrder('wholesale', req.user.sub, id);
  }

  @Patch('wholesale/orders/brand/:id/status')
  @UseGuards(JwtAuthGuard)
  brandOrderStatus(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.seller.updateSellerOrderStatus('wholesale', req.user.sub, id, String(body?.status || ''), String(body?.note || ''));
  }

  @Get('wholesale/orders/brand/analytics')
  @UseGuards(JwtAuthGuard)
  analytics(@Req() req: any, @Query() query: Record<string, string>) {
    return this.seller.sellerAnalytics('wholesale', req.user.sub, query);
  }

  @Get('retail/orders/brand/my-orders')
  @UseGuards(JwtAuthGuard)
  retailBrandOrders(@Req() req: any, @Query() query: Record<string, string>) {
    return this.seller.sellerOrders('retail', req.user.sub, query);
  }

  @Get('retail/orders/brand/my-orders/:id')
  @UseGuards(JwtAuthGuard)
  retailBrandOrder(@Req() req: any, @Param('id') id: string) {
    return this.seller.sellerOrder('retail', req.user.sub, id);
  }

  @Patch('retail/orders/:id/status')
  @UseGuards(JwtAuthGuard)
  retailBrandOrderStatus(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.seller.updateSellerOrderStatus('retail', req.user.sub, id, String(body?.status || ''), String(body?.note || ''));
  }

  @Get('retail/orders/brand/analytics')
  @UseGuards(JwtAuthGuard)
  retailAnalytics(@Req() req: any, @Query() query: Record<string, string>) {
    return this.seller.sellerAnalytics('retail', req.user.sub, query);
  }

  @Get('retail-products/importable-wholesale')
  @UseGuards(JwtAuthGuard)
  importable(@Req() req: any) {
    return this.seller.importableWholesale(req.user.sub);
  }

  @Post('retail-products/import-wholesale')
  @UseGuards(JwtAuthGuard)
  importWholesale(@Req() req: any, @Body() body: any) {
    return this.seller.importWholesale(req.user.sub, body);
  }

  @Get('retail/questions/brand/my-questions')
  @UseGuards(JwtAuthGuard)
  myRetailQuestions(@Req() req: any) {
    return this.seller.myRetailQuestions(req.user.sub);
  }

  @Post('retail/questions/:id/answer')
  @UseGuards(JwtAuthGuard)
  answerRetailQuestion(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.seller.answerRetailQuestion(req.user.sub, id, body?.answer);
  }

  @Get('retail-products/my-products')
  @UseGuards(JwtAuthGuard)
  myRetailProducts(@Req() req: any, @Query() query: Record<string, string>) {
    return this.seller.myRetailProducts(req.user.sub, query);
  }

  @Patch('retail-products/my-products/bulk-status/exchangeable')
  @UseGuards(JwtAuthGuard)
  bulkExchangeable(@Req() req: any, @Body() body: any) {
    return this.seller.setExchangeable(req.user.sub, null, Boolean(body?.isExchangeable));
  }

  @Patch('retail-products/my-products/:id/exchangeable')
  @UseGuards(JwtAuthGuard)
  exchangeable(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.seller.setExchangeable(req.user.sub, id, Boolean(body?.isExchangeable));
  }

  @Get('retail-products/my-products/:id/inventory')
  @UseGuards(JwtAuthGuard)
  async inventory(@Req() req: any, @Param('id') id: string) {
    await this.seller.assertOwner('retail', req.user, id);
    return this.seller.retailInventory(id);
  }

  @Get('retail-products/my-products/:id')
  @UseGuards(JwtAuthGuard)
  async retailProduct(@Req() req: any, @Param('id') id: string) {
    await this.seller.assertOwner('retail', req.user, id);
    return this.seller.retailProduct(id);
  }

  @Put('retail-products/my-products/:id')
  @UseGuards(JwtAuthGuard)
  async updateRetailProduct(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.seller.assertOwner('retail', req.user, id);
    return this.seller.updateRetailProduct(id, body);
  }

  @Post('retail-products')
  @UseGuards(JwtAuthGuard)
  createRetailProduct(@Req() req: any, @Body() body: any) {
    return this.seller.createRetailProduct(req.user.sub, body);
  }

  @Post('wholesale-brands/:brandId/messages')
  @UseGuards(JwtAuthGuard)
  startWholesaleMessage(@Req() req: any, @Param('brandId') brandId: string, @Body() body: any) {
    return this.seller.startBrandMessage('wholesale', brandId, req.user, body);
  }

  @Post('retail-brands/:brandId/messages')
  @UseGuards(JwtAuthGuard)
  startRetailMessage(@Req() req: any, @Param('brandId') brandId: string, @Body() body: any) {
    return this.seller.startBrandMessage('retail', brandId, req.user, body);
  }

  @Get('wholesale-brands/my-brand/messages')
  @UseGuards(JwtAuthGuard)
  wholesaleSellerMessages(@Req() req: any) {
    return this.seller.listSellerMessageThreads('wholesale', req.user.sub);
  }

  @Get('wholesale-brands/my-brand/messages/:threadId')
  @UseGuards(JwtAuthGuard)
  wholesaleSellerMessage(@Req() req: any, @Param('threadId') threadId: string) {
    return this.seller.getSellerMessageThread('wholesale', req.user.sub, threadId);
  }

  @Post('wholesale-brands/my-brand/messages/:threadId/reply')
  @UseGuards(JwtAuthGuard)
  wholesaleSellerReply(@Req() req: any, @Param('threadId') threadId: string, @Body() body: any) {
    return this.seller.replySellerMessage('wholesale', req.user.sub, threadId, body);
  }

  @Get('wholesale-brands/my-brand/notifications/summary')
  @UseGuards(JwtAuthGuard)
  wholesaleNotificationSummary(@Req() req: any) {
    return this.seller.sellerNotificationSummary('wholesale', req.user.sub);
  }

  @Get('wholesale-brands/my-brand/notifications')
  @UseGuards(JwtAuthGuard)
  wholesaleNotifications(@Req() req: any) {
    return this.seller.listSellerNotifications('wholesale', req.user.sub);
  }

  @Post('wholesale-brands/my-brand/notifications/read-all')
  @UseGuards(JwtAuthGuard)
  wholesaleNotificationsReadAll(@Req() req: any) {
    return this.seller.markAllSellerNotificationsRead('wholesale', req.user.sub);
  }

  @Post('wholesale-brands/my-brand/notifications/:id/read')
  @UseGuards(JwtAuthGuard)
  wholesaleNotificationRead(@Req() req: any, @Param('id') id: string) {
    return this.seller.markSellerNotificationRead('wholesale', req.user.sub, id);
  }

  @Get('retail-brands/my-brand/messages')
  @UseGuards(JwtAuthGuard)
  retailSellerMessages(@Req() req: any) {
    return this.seller.listSellerMessageThreads('retail', req.user.sub);
  }

  @Get('retail-brands/my-brand/messages/:threadId')
  @UseGuards(JwtAuthGuard)
  retailSellerMessage(@Req() req: any, @Param('threadId') threadId: string) {
    return this.seller.getSellerMessageThread('retail', req.user.sub, threadId);
  }

  @Post('retail-brands/my-brand/messages/:threadId/reply')
  @UseGuards(JwtAuthGuard)
  retailSellerReply(@Req() req: any, @Param('threadId') threadId: string, @Body() body: any) {
    return this.seller.replySellerMessage('retail', req.user.sub, threadId, body);
  }

  @Get('retail-brands/my-brand/notifications/summary')
  @UseGuards(JwtAuthGuard)
  retailNotificationSummary(@Req() req: any) {
    return this.seller.sellerNotificationSummary('retail', req.user.sub);
  }

  @Get('retail-brands/my-brand/notifications')
  @UseGuards(JwtAuthGuard)
  retailNotifications(@Req() req: any) {
    return this.seller.listSellerNotifications('retail', req.user.sub);
  }

  @Post('retail-brands/my-brand/notifications/read-all')
  @UseGuards(JwtAuthGuard)
  retailNotificationsReadAll(@Req() req: any) {
    return this.seller.markAllSellerNotificationsRead('retail', req.user.sub);
  }

  @Post('retail-brands/my-brand/notifications/:id/read')
  @UseGuards(JwtAuthGuard)
  retailNotificationRead(@Req() req: any, @Param('id') id: string) {
    return this.seller.markSellerNotificationRead('retail', req.user.sub, id);
  }

  @Get('brand-messages/mine')
  @UseGuards(JwtAuthGuard)
  myCustomerMessages(@Req() req: any) {
    return this.seller.listCustomerMessageThreads(req.user.sub);
  }

  @Get('brand-messages/mine/:threadId')
  @UseGuards(JwtAuthGuard)
  myCustomerMessage(@Req() req: any, @Param('threadId') threadId: string) {
    return this.seller.getCustomerMessageThread(req.user.sub, threadId);
  }

  @Post('brand-messages/mine/:threadId/reply')
  @UseGuards(JwtAuthGuard)
  myCustomerReply(@Req() req: any, @Param('threadId') threadId: string, @Body() body: any) {
    return this.seller.replyCustomerMessage(req.user.sub, threadId, body);
  }

  @Get('product-imports/template.csv')
  @UseGuards(JwtAuthGuard)
  templateCsv(@Query('scope') scope: string, @Res() res: any) {
    const t = this.seller.importTemplateCsv(scope || 'wholesale');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${t.filename}"`);
    return res.send(t.content);
  }

  @Get('product-imports/template.xlsx')
  @UseGuards(JwtAuthGuard)
  templateXlsx(@Query('scope') scope: string, @Res() res: any) {
    const t = this.seller.importTemplateXlsx(scope || 'wholesale');
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${t.filename}"`);
    return res.send(t.buffer);
  }

  @Get('product-imports/my-jobs')
  @UseGuards(JwtAuthGuard)
  myImportJobs(@Req() req: any, @Query('scope') scope?: string) {
    return this.seller.myImportJobs(req.user.sub, scope);
  }

  @Post('product-imports/upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } }))
  async uploadImport(
    @Req() req: any,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: any,
  ) {
    let fileUrl: string | null = null;
    try {
      if (file) {
        const up = await this.store.uploadImage(file, `imports/${body?.scope || 'wholesale'}`);
        fileUrl = up.url || null;
      }
    } catch {
      fileUrl = null;
    }
    return this.seller.uploadImportFile(req.user.sub, body?.scope || 'wholesale', file, fileUrl);
  }

  @Post('product-imports/api-connect')
  @UseGuards(JwtAuthGuard)
  connectImportApi(@Req() req: any, @Body() body: any) {
    return this.seller.connectImportApi(req.user.sub, body || {});
  }

  @Get('wholesale-brands/my-brand/rfqs')
  @UseGuards(JwtAuthGuard)
  wholesaleSellerRfqs(@Req() req: any) {
    return this.seller.listSellerRfqs(req.user.sub);
  }

  @Get('wholesale/redeem-codes')
  @UseGuards(JwtAuthGuard)
  listWholesaleRedeem(@Req() req: any) {
    return this.seller.listRedeemCodes('wholesale', req.user.sub);
  }

  @Post('wholesale/redeem-codes')
  @UseGuards(JwtAuthGuard)
  createWholesaleRedeem(@Req() req: any, @Body() body: any) {
    return this.seller.createRedeemCode('wholesale', req.user.sub, body);
  }

  @Put('wholesale/redeem-codes/:id')
  @UseGuards(JwtAuthGuard)
  updateWholesaleRedeem(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.seller.updateRedeemCode('wholesale', req.user.sub, id, body);
  }

  @Delete('wholesale/redeem-codes/:id')
  @UseGuards(JwtAuthGuard)
  deleteWholesaleRedeem(@Req() req: any, @Param('id') id: string) {
    return this.seller.deleteRedeemCode('wholesale', req.user.sub, id);
  }

  @Get('retail/redeem-codes')
  @UseGuards(JwtAuthGuard)
  listRetailRedeem(@Req() req: any) {
    return this.seller.listRedeemCodes('retail', req.user.sub);
  }

  @Post('retail/redeem-codes')
  @UseGuards(JwtAuthGuard)
  createRetailRedeem(@Req() req: any, @Body() body: any) {
    return this.seller.createRedeemCode('retail', req.user.sub, body);
  }

  @Put('retail/redeem-codes/:id')
  @UseGuards(JwtAuthGuard)
  updateRetailRedeem(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.seller.updateRedeemCode('retail', req.user.sub, id, body);
  }

  @Delete('retail/redeem-codes/:id')
  @UseGuards(JwtAuthGuard)
  deleteRetailRedeem(@Req() req: any, @Param('id') id: string) {
    return this.seller.deleteRedeemCode('retail', req.user.sub, id);
  }
}

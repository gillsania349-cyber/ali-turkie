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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminService } from './admin.service';
import { AdvertisingService } from '../advertising/advertising.service';
import { StoreService } from '../store/store.service';
import { SwapService } from '../social/swap.service';
import { LearnService } from '../social/learn.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class AdminController {
  constructor(
    private admin: AdminService,
    private ads: AdvertisingService,
    private store: StoreService,
    private swap: SwapService,
    private learn: LearnService,
  ) {}

  @Get('admin/rfqs/suggest')
  async rfqSuggest(@Req() req: any, @Query('q') q?: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.suggestRfqs(String(q || ''));
  }

  @Get('admin/rfqs')
  async rfqs(@Req() req: any, @Query() query: Record<string, string>) {
    await this.admin.assertAdmin(req.user);
    return this.admin.listRfqs(query);
  }

  @Patch('admin/rfqs/:id/status')
  async rfqStatus(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.updateRfqStatus(id, String(body?.status || ''));
  }

  @Post('admin/rfqs/:id/forward')
  async rfqForward(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.forwardRfq(id, Array.isArray(body?.categorySlugs) ? body.categorySlugs : []);
  }

  @Get('wholesale-brands/admin/all')
  async wholesaleBrands(@Req() req: any, @Query() query: Record<string, string>) {
    await this.admin.assertAdmin(req.user);
    return this.admin.listBrands('wholesale_brands', query);
  }

  @Get('wholesale-brands/admin/pending')
  async wholesalePending(@Req() req: any, @Query() query: Record<string, string>) {
    await this.admin.assertAdmin(req.user);
    return this.admin.listBrands('wholesale_brands', { ...query, status: 'pending' });
  }

  @Patch('wholesale-brands/admin/:brandId/status')
  async wholesaleStatus(@Req() req: any, @Param('brandId') brandId: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.updateBrandStatus('wholesale_brands', brandId, body.status, body.rejectionReason);
  }

  @Get('retail-brands/admin/all')
  async retailBrands(@Req() req: any, @Query() query: Record<string, string>) {
    await this.admin.assertAdmin(req.user);
    return this.admin.listBrands('retail_brands', query);
  }

  @Get('retail-brands/admin/pending')
  async retailPending(@Req() req: any, @Query() query: Record<string, string>) {
    await this.admin.assertAdmin(req.user);
    return this.admin.listBrands('retail_brands', { ...query, status: 'pending' });
  }

  @Patch('retail-brands/admin/:brandId/status')
  async retailStatus(@Req() req: any, @Param('brandId') brandId: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.updateBrandStatus('retail_brands', brandId, body.status, body.rejectionReason);
  }

  @Get('admin/categories')
  async categories(@Req() req: any, @Query('includeInactive') includeInactive?: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.listCategories(includeInactive !== 'false');
  }

  @Get('admin/categories/subcategories/category/:categoryId')
  async subs(@Req() req: any, @Param('categoryId') categoryId: string, @Query('includeInactive') includeInactive?: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.subcategoriesByCategory(categoryId, includeInactive !== 'false');
  }

  @Post('admin/categories/subcategories')
  async createSub(@Req() req: any, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.createSubcategory(body);
  }

  @Put('admin/categories/subcategories/:id')
  async updateSub(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.updateSubcategory(id, body);
  }

  @Delete('admin/categories/subcategories/:id')
  async deleteSub(@Req() req: any, @Param('id') id: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.deleteSubcategory(id);
  }

  @Get('admin/categories/:id')
  async category(@Req() req: any, @Param('id') id: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.getCategory(id);
  }

  @Post('admin/categories/upload-image')
  @UseInterceptors(FileInterceptor('image', { storage: memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } }))
  async uploadCategoryImage(@Req() req: any, @UploadedFile() file: Express.Multer.File) {
    await this.admin.assertAdmin(req.user);
    return this.store.uploadImage(file, 'categories');
  }

  @Post('admin/categories')
  async createCategory(@Req() req: any, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.createCategory(body);
  }

  @Put('admin/categories/:id')
  async updateCategory(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.updateCategory(id, body);
  }

  @Delete('admin/categories/:id')
  async deleteCategory(@Req() req: any, @Param('id') id: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.deleteCategory(id);
  }

  @Get('admin/wholesale/products/suggest')
  async wholesaleProductSuggest(@Req() req: any, @Query('q') q?: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.suggestProducts('wholesale', String(q || ''));
  }

  @Get('admin/retail/products/suggest')
  async retailProductSuggest(@Req() req: any, @Query('q') q?: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.suggestProducts('retail', String(q || ''));
  }

  @Get('admin/wholesale/products')
  async wholesaleProducts(@Req() req: any, @Query() query: Record<string, string>) {
    await this.admin.assertAdmin(req.user);
    return this.admin.listProducts('wholesale', query);
  }

  @Get('admin/retail/products')
  async retailProducts(@Req() req: any, @Query() query: Record<string, string>) {
    await this.admin.assertAdmin(req.user);
    return this.admin.listProducts('retail', query);
  }

  @Get('admin/wholesale/products/:id')
  async wholesaleProductDetail(@Req() req: any, @Param('id') id: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.getProductDetail('wholesale', id);
  }

  @Get('admin/retail/products/:id')
  async retailProductDetail(@Req() req: any, @Param('id') id: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.getProductDetail('retail', id);
  }

  @Patch('admin/:kind/products/:id/status')
  async productStatus(@Req() req: any, @Param('kind') kind: string, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.updateProductStatus(kind === 'retail' ? 'retail' : 'wholesale', id, String(body?.status || ''), body?.rejectionReason);
  }

  @Post('admin/:kind/brands/:brandId/messages')
  async messageBrand(@Req() req: any, @Param('kind') kind: string, @Param('brandId') brandId: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.messageSellerBrand(kind === 'retail' ? 'retail' : 'wholesale', brandId, body);
  }

  @Get('admin/wholesale/orders/suggest')
  async wholesaleOrderSuggest(@Req() req: any, @Query('q') q?: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.suggestOrders('wholesale', String(q || ''));
  }

  @Get('admin/retail/orders/suggest')
  async retailOrderSuggest(@Req() req: any, @Query('q') q?: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.suggestOrders('retail', String(q || ''));
  }

  @Get('admin/wholesale/orders')
  async wholesaleOrders(@Req() req: any, @Query() query: Record<string, string>) {
    await this.admin.assertAdmin(req.user);
    return this.admin.listOrders('wholesale', query);
  }

  @Get('admin/retail/orders')
  async retailOrders(@Req() req: any, @Query() query: Record<string, string>) {
    await this.admin.assertAdmin(req.user);
    return this.admin.listOrders('retail', query);
  }

  @Patch('admin/:kind/orders/:id/status')
  async orderStatus(@Req() req: any, @Param('kind') kind: string, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.updateOrderStatus(kind === 'retail' ? 'retail' : 'wholesale', id, String(body?.status || ''), 'admin');
  }

  @Get('admin/summary')
  async summary(@Req() req: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.summary();
  }

  @Get('admin/users')
  async users(@Req() req: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.listUsers(req.user);
  }

  @Patch('admin/users/:id/admin')
  async setAdmin(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.setUserAdmin(req.user, id, body.isAdmin === true);
  }

  @Patch('admin/users/:id/status')
  async setUserStatus(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.setUserStatus(req.user, id, body.status, body.rejectionReason);
  }

  @Delete('admin/users/:id')
  async deleteUser(@Req() req: any, @Param('id') id: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.deleteUser(req.user, id);
  }

  @Get('admin/social/posts')
  async posts(@Req() req: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.listPosts();
  }

  // ── Social moderation: reported questions, swap disputes, lesson disputes ──

  @Get('admin/social/questions')
  async reportedQuestions(@Req() req: any, @Query('filter') filter?: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.listReportedQuestions(filter || 'reported');
  }

  @Post('admin/social/questions/:id/:action')
  async moderateQuestion(@Req() req: any, @Param('id') id: string, @Param('action') action: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.moderateQuestion(id, action);
  }

  @Get('admin/social/swap-disputes')
  async swapDisputes(@Req() req: any, @Query('status') status?: string) {
    await this.admin.assertAdmin(req.user);
    return this.swap.adminDisputes(status);
  }

  @Get('admin/social/swap-disputes/:id')
  async swapDispute(@Req() req: any, @Param('id') id: string) {
    await this.admin.assertAdmin(req.user);
    return this.swap.dispute(null, id, true);
  }

  @Post('admin/social/swap-disputes/:id/messages')
  async swapDisputeMessage(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.swap.adminDisputeMessage(id, body);
  }

  @Patch('admin/social/swap-disputes/:id/status')
  async swapDisputeStatus(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.swap.adminSetDisputeStatus(id, String(body?.status || ''), body?.resolution);
  }

  @Get('admin/social/lesson-disputes')
  async lessonDisputes(@Req() req: any, @Query('status') status?: string) {
    await this.admin.assertAdmin(req.user);
    return this.learn.adminDisputes(status || 'disputed');
  }

  @Post('admin/social/lesson-disputes/:id/resolve')
  async resolveLesson(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.learn.adminResolve(id, String(body?.outcome || ''), String(body?.note || ''));
  }

  // ── Retail: store-to-store exchanges ──

  @Get('admin/retail/exchanges')
  async retailExchanges(@Req() req: any, @Query() query: Record<string, string>) {
    await this.admin.assertAdmin(req.user);
    return this.admin.listRetailExchanges(query);
  }

  @Get('admin/retail/exchanges/:id')
  async retailExchange(@Req() req: any, @Param('id') id: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.getRetailExchange(id);
  }

  @Get('admin/wholesale/imports')
  async wholesaleImports(@Req() req: any, @Query() query: Record<string, string>) {
    await this.admin.assertAdmin(req.user);
    return this.admin.listImportJobs('wholesale', query);
  }

  @Get('admin/retail/imports')
  async retailImports(@Req() req: any, @Query() query: Record<string, string>) {
    await this.admin.assertAdmin(req.user);
    return this.admin.listImportJobs('retail', query);
  }

  @Get('admin/imports/:id')
  async importJob(@Req() req: any, @Param('id') id: string) {
    await this.admin.assertAdmin(req.user);
    return this.admin.getImportJob(id);
  }

  @Patch('admin/imports/:id/column-map')
  async importColumnMap(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.updateImportColumnMap(id, body || {});
  }

  @Post('admin/imports/:id/approve')
  async importApprove(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.approveImportRows(id, body || {});
  }

  @Post('admin/imports/:id/reject')
  async importReject(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.admin.rejectImportJob(id, body || {});
  }

  @Get('admin/wholesale/ads')
  async wholesaleAds(@Req() req: any, @Query() query: Record<string, string>) {
    await this.admin.assertAdmin(req.user);
    return this.ads.adminList('wholesale', query);
  }

  @Get('admin/wholesale/ads/:id')
  async wholesaleAdDetail(@Req() req: any, @Param('id') id: string) {
    await this.admin.assertAdmin(req.user);
    return this.ads.adminGet(id);
  }

  @Post('admin/wholesale/ads/:id/place')
  async wholesaleAdPlace(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.ads.placeCampaign(id, body || {});
  }

  @Post('admin/wholesale/ads/:id/reject')
  async wholesaleAdReject(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.ads.rejectCampaign(id, body?.reason || body?.rejectionReason);
  }

  @Get('admin/retail/ads')
  async retailAds(@Req() req: any, @Query() query: Record<string, string>) {
    await this.admin.assertAdmin(req.user);
    return this.ads.adminList('retail', query);
  }

  @Get('admin/retail/ads/:id')
  async retailAdDetail(@Req() req: any, @Param('id') id: string) {
    await this.admin.assertAdmin(req.user);
    return this.ads.adminGet(id);
  }

  @Post('admin/retail/ads/:id/place')
  async retailAdPlace(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.ads.placeCampaign(id, body || {});
  }

  @Post('admin/retail/ads/:id/reject')
  async retailAdReject(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    await this.admin.assertAdmin(req.user);
    return this.ads.rejectCampaign(id, body?.reason || body?.rejectionReason);
  }
}

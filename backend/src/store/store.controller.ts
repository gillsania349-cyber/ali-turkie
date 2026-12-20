import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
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
import { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard, optionalUser } from '../auth/jwt-auth.guard';
import { SellerService } from '../seller/seller.service';
import { StoreService } from './store.service';

@Controller()
export class StoreController {
  constructor(
    private store: StoreService,
    private jwt: JwtService,
    private seller: SellerService,
  ) {}

  @Get('wholesale/cart')
  @UseGuards(JwtAuthGuard)
  wholesaleCart(@Req() req: any) {
    return this.store.getWholesaleCart(req.user.sub);
  }

  @Get('wholesale/cart/count')
  @UseGuards(JwtAuthGuard)
  async wholesaleCount(@Req() req: any) {
    const cart = await this.store.getWholesaleCart(req.user.sub);
    return { count: cart.summary.itemCount };
  }

  @Post('wholesale/cart/add')
  @UseGuards(JwtAuthGuard)
  addWholesale(@Req() req: any, @Body() body: any) {
    return this.store.addWholesaleCart(req.user.sub, body);
  }

  @Post('wholesale/cart/sync')
  @UseGuards(JwtAuthGuard)
  syncWholesale(@Req() req: any, @Body() body: any) {
    return this.store.syncWholesale(req.user.sub, body.items || []);
  }

  @Put('wholesale/cart/item/:id')
  @UseGuards(JwtAuthGuard)
  updateWholesale(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.store.updateWholesaleItem(req.user.sub, id, body);
  }

  @Delete('wholesale/cart/item/:id')
  @UseGuards(JwtAuthGuard)
  removeWholesale(@Req() req: any, @Param('id') id: string) {
    return this.store.removeWholesaleItem(req.user.sub, id);
  }

  @Delete('wholesale/cart/clear')
  @UseGuards(JwtAuthGuard)
  clearWholesale(@Req() req: any) {
    return this.store.clearWholesale(req.user.sub);
  }

  @Delete('wholesale/cart/remove')
  @UseGuards(JwtAuthGuard)
  async removeByProduct(@Req() req: any, @Query('productId') productId: string) {
    const cart = await this.store.getWholesaleCart(req.user.sub);
    const match = cart.items.find((i) => i.productId === productId);
    if (match) return this.store.removeWholesaleItem(req.user.sub, match.id);
    return cart;
  }

  @Get('retail/cart')
  @UseGuards(JwtAuthGuard)
  retailCart(@Req() req: any) {
    return this.store.getRetailCart(req.user.sub);
  }

  @Post('retail/cart')
  @UseGuards(JwtAuthGuard)
  addRetail(@Req() req: any, @Body() body: any) {
    return this.store.addRetailCart(req.user.sub, body);
  }

  @Post('retail/cart/sync')
  @UseGuards(JwtAuthGuard)
  syncRetail(@Req() req: any, @Body() body: any) {
    return this.store.syncRetail(req.user.sub, body.items || []);
  }

  @Put('retail/cart/:id')
  @UseGuards(JwtAuthGuard)
  updateRetail(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.store.updateRetailItem(req.user.sub, id, body.quantity);
  }

  @Delete('retail/cart/:id')
  @UseGuards(JwtAuthGuard)
  removeRetail(@Req() req: any, @Param('id') id: string) {
    return this.store.removeRetailItem(req.user.sub, id);
  }

  @Delete('retail/cart')
  @UseGuards(JwtAuthGuard)
  clearRetail(@Req() req: any) {
    return this.store.clearRetail(req.user.sub);
  }

  @Get('account/checkout-details')
  @UseGuards(JwtAuthGuard)
  checkoutDetails(@Req() req: any) {
    return this.store.getCheckoutDetails(req.user.sub);
  }

  @Put('account/checkout-details')
  @UseGuards(JwtAuthGuard)
  saveCheckoutDetails(@Req() req: any, @Body() body: any) {
    return this.store.saveCheckoutDetails(req.user.sub, body);
  }

  @Post('redeem-codes/validate')
  validateRedeem(@Body() body: any) {
    const scope = body?.scope === 'retail' ? 'retail' : 'wholesale';
    return this.store.validateRedeemCode(scope, String(body?.code || ''), Array.isArray(body?.items) ? body.items : []);
  }

  @Post('wholesale/orders')
  createWholesale(@Req() req: any, @Body() body: any) {
    const user = optionalUser(this.jwt, req);
    return this.store.createOrder('wholesale', user?.sub || null, body);
  }

  @Get('wholesale/orders/track/:orderNumber')
  track(@Param('orderNumber') orderNumber: string, @Query('email') email?: string) {
    return this.store.trackOrder(orderNumber, email);
  }

  @Get('wholesale/orders')
  @UseGuards(JwtAuthGuard)
  listWholesale(@Req() req: any, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.store.listOrders('wholesale', req.user.sub, Number(page || 1), Number(limit || 10));
  }

  @Get('wholesale/orders/:id')
  @UseGuards(JwtAuthGuard)
  oneWholesale(@Req() req: any, @Param('id') id: string) {
    return this.store.getOrder('wholesale', id, req.user.sub);
  }

  @Post('retail/orders')
  createRetail(@Req() req: any, @Body() body: any) {
    const user = optionalUser(this.jwt, req);
    return this.store.createOrder('retail', user?.sub || null, body);
  }

  @Get('retail/orders')
  @UseGuards(JwtAuthGuard)
  listRetail(@Req() req: any, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.store.listOrders('retail', req.user.sub, Number(page || 1), Number(limit || 10));
  }

  @Get('retail/orders/:id')
  @UseGuards(JwtAuthGuard)
  oneRetail(@Req() req: any, @Param('id') id: string) {
    return this.store.getOrder('retail', id, req.user.sub);
  }

  // Declared before `wholesale/favourites/:productId` so "check-batch" isn't taken for a product id.
  @Post('wholesale/favourites/check-batch')
  @UseGuards(JwtAuthGuard)
  checkBatch(@Req() req: any, @Body() body: any) {
    return this.store.checkFavouriteBatch(req.user.sub, body.productIds || []);
  }

  @Post('wholesale/favourites/:productId/toggle')
  @UseGuards(JwtAuthGuard)
  toggleFav(@Req() req: any, @Param('productId') productId: string) {
    return this.store.toggleFavourite(req.user.sub, productId);
  }

  @Post('wholesale/favourites/:productId')
  @UseGuards(JwtAuthGuard)
  async addFav(@Req() req: any, @Param('productId') productId: string) {
    // Adding twice must not remove it (the toggle route is for that).
    const current = await this.store.checkFavourite(req.user.sub, productId);
    if (!current.favourited) return this.store.toggleFavourite(req.user.sub, productId);
    return { favourited: true, isFavourited: true };
  }

  @Get('wholesale/coupons')
  coupons() {
    return this.store.publicCoupons();
  }

  @Get('wholesale/coupons/saved')
  @UseGuards(JwtAuthGuard)
  savedCoupons(@Req() req: any) {
    return this.store.savedCoupons(req.user.sub);
  }

  @Post('wholesale/coupons/saved')
  @UseGuards(JwtAuthGuard)
  saveCoupon(@Req() req: any, @Body() body: any) {
    return this.store.saveCoupon(req.user.sub, String(body?.code || ''));
  }

  @Delete('wholesale/coupons/saved/:id')
  @UseGuards(JwtAuthGuard)
  removeCoupon(@Req() req: any, @Param('id') id: string) {
    return this.store.removeCoupon(req.user.sub, id);
  }

  @Delete('wholesale/favourites/:productId')
  @UseGuards(JwtAuthGuard)
  async removeFav(@Req() req: any, @Param('productId') productId: string) {
    const current = await this.store.checkFavourite(req.user.sub, productId);
    if (current.favourited) return this.store.toggleFavourite(req.user.sub, productId);
    return { favourited: false };
  }

  @Get('wholesale/favourites/count')
  @UseGuards(JwtAuthGuard)
  favCount(@Req() req: any) {
    return this.store.favouriteCount(req.user.sub);
  }

  @Get('wholesale/favourites/check/:productId')
  @UseGuards(JwtAuthGuard)
  checkFav(@Req() req: any, @Param('productId') productId: string) {
    return this.store.checkFavourite(req.user.sub, productId);
  }


  @Get('wholesale/favourites')
  @UseGuards(JwtAuthGuard)
  favs(@Req() req: any, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.store.listFavourites(req.user.sub, Number(page || 1), Number(limit || 20));
  }

  @Delete('wholesale/favourites')
  @UseGuards(JwtAuthGuard)
  clearFav(@Req() req: any) {
    return this.store.clearFavourites(req.user.sub);
  }

  @Get('wholesale/reviews/product/:productId')
  reviews(@Param('productId') productId: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.store.productReviews(productId, Number(page || 1), Number(limit || 10));
  }

  @Get('wholesale/reviews/check/:productId')
  checkReview(@Req() req: any, @Param('productId') productId: string) {
    const user = optionalUser(this.jwt, req);
    return this.store.reviewEligibility(user?.sub || null, productId);
  }

  @Post('wholesale/reviews')
  @UseGuards(JwtAuthGuard)
  createReview(@Req() req: any, @Body() body: any) {
    return this.store.createReview(req.user.sub, req.user.name || req.user.email, body);
  }

  @Get('wholesale/favourite-brands')
  @UseGuards(JwtAuthGuard)
  favouriteBrands(@Req() req: any) {
    return this.store.favouriteBrands(req.user.sub);
  }

  @Get('wholesale/favourite-brands/:brandId')
  favouriteBrand(@Req() req: any, @Param('brandId') brandId: string) {
    const user = optionalUser(this.jwt, req);
    return this.store.isFavouriteBrand(user?.sub || null, brandId);
  }

  @Post('wholesale/favourite-brands')
  @UseGuards(JwtAuthGuard)
  addFavouriteBrand(@Req() req: any, @Body() body: any) {
    return this.store.setFavouriteBrand(req.user.sub, String(body?.brandId || ''), true);
  }

  @Delete('wholesale/favourite-brands/:brandId')
  @UseGuards(JwtAuthGuard)
  removeFavouriteBrand(@Req() req: any, @Param('brandId') brandId: string) {
    return this.store.setFavouriteBrand(req.user.sub, brandId, false);
  }

  @Get('wholesale/reviews/brand/:brandId')
  brandReviews(@Param('brandId') brandId: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.store.brandReviews(brandId, Math.max(1, Number(page || 1)), Math.min(50, Number(limit || 10)));
  }

  @Post('wholesale/rfq')
  createRfq(@Req() req: any, @Body() body: any) {
    const user = optionalUser(this.jwt, req);
    return this.store.createRfq(user?.sub || null, body);
  }

  @Get('retail/favourites')
  @UseGuards(JwtAuthGuard)
  retailFavourites(@Req() req: any) {
    return this.store.retailFavouriteIds(req.user.sub);
  }

  @Put('retail/favourites/:productId')
  @UseGuards(JwtAuthGuard)
  addRetailFavourite(@Req() req: any, @Param('productId') productId: string) {
    return this.store.setRetailFavourite(req.user.sub, productId, true);
  }

  @Delete('retail/favourites/:productId')
  @UseGuards(JwtAuthGuard)
  removeRetailFavourite(@Req() req: any, @Param('productId') productId: string) {
    return this.store.setRetailFavourite(req.user.sub, productId, false);
  }

  @Get('retail/reviews/latest')
  latestRetailReviews(@Query('limit') limit?: string) {
    return this.store.latestRetailReviews(Number(limit) || 6);
  }

  @Get('retail/reviews/product/:productId')
  retailReviews(@Param('productId') productId: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.store.productReviews(productId, Number(page || 1), Math.min(50, Number(limit || 10)), 'retail');
  }

  @Get('retail/reviews/check/:productId')
  retailCheckReview(@Req() req: any, @Param('productId') productId: string) {
    const user = optionalUser(this.jwt, req);
    return this.store.reviewEligibility(user?.sub || null, productId, 'retail');
  }

  @Get('retail/questions/product/:productId')
  retailQuestions(@Param('productId') productId: string) {
    return this.store.productQuestions(productId);
  }

  @Post('retail/questions')
  @UseGuards(JwtAuthGuard)
  retailAskQuestion(@Req() req: any, @Body() body: any) {
    return this.store.askQuestion(req.user.sub, req.user.name || req.user.email, body);
  }

  @Post('retail/reviews')
  @UseGuards(JwtAuthGuard)
  retailCreateReview(@Req() req: any, @Body() body: any) {
    return this.store.createReview(req.user.sub, req.user.name || req.user.email, body, 'retail');
  }

  @Post('wholesale/reviews/:id/helpful')
  helpful() {
    return { ok: true };
  }

  @Post('wholesale-brands/my-brand/upload-image')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('image', { storage: memoryStorage() }))
  uploadBrand(@UploadedFile() file: Express.Multer.File) {
    return this.store.uploadImage(file, 'brands');
  }

  @Post('retail-brands/my-brand/upload-image')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('image', { storage: memoryStorage() }))
  uploadRetailBrand(@UploadedFile() file: Express.Multer.File) {
    return this.store.uploadImage(file, 'brands');
  }

  @Post('wholesale-products/:productId/upload-image')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('image', { storage: memoryStorage() }))
  async uploadProduct(
    @Param('productId') productId: string,
    @UploadedFile() file: Express.Multer.File,
    @Query('displayOrder') displayOrder?: string,
    @Query('isPrimary') isPrimary?: string,
    @Query('colorName') colorName?: string,
    @Query('colorValue') colorValue?: string,
    @Body() body?: { isPrimary?: string; colorName?: string; colorValue?: string },
  ) {
    const uploaded = await this.store.uploadImage(file, 'wholesale/products');
    if (uploaded.url) {
      const primaryFlag = (isPrimary ?? body?.isPrimary ?? '').toString().toLowerCase();
      const saved = await this.seller.saveProductImage(
        'wholesale_product_images',
        productId,
        uploaded.url,
        Number(displayOrder || 0),
        {
          isPrimary: primaryFlag === 'true' || primaryFlag === '1' || Number(displayOrder || 0) === 0,
          colorName: colorName || body?.colorName || null,
          colorValue: colorValue || body?.colorValue || null,
        },
      );
      return { ...uploaded, ...saved };
    }
    return uploaded;
  }

  @Post('retail-products/upload-image')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('image', { storage: memoryStorage() }))
  uploadRetail(@UploadedFile() file: Express.Multer.File) {
    return this.store.uploadImage(file, 'retail/products');
  }
}

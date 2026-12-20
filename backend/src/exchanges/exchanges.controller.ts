import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ExchangesService } from './exchanges.service';

/** Retail store-to-store exchanges. Static paths are declared before `:id` so they match first. */
@Controller('retail/exchanges')
@UseGuards(JwtAuthGuard)
export class ExchangesController {
  constructor(private exchanges: ExchangesService) {}

  @Get('addresses/list')
  addresses(@Req() req: any) {
    return this.exchanges.addresses(req.user.sub);
  }

  @Post('addresses')
  createAddress(@Req() req: any, @Body() body: any) {
    return this.exchanges.createAddress(req.user.sub, body);
  }

  @Delete('addresses/:id')
  deleteAddress(@Req() req: any, @Param('id') id: string) {
    return this.exchanges.deleteAddress(req.user.sub, id);
  }

  @Get('marketplace/retailers')
  retailers(@Req() req: any, @Query('search') search?: string) {
    return this.exchanges.retailers(req.user.sub, search);
  }

  @Get('marketplace/my-products')
  myProducts(@Req() req: any) {
    return this.exchanges.myProducts(req.user.sub);
  }

  @Get('marketplace/retailer-products/:brandId')
  retailerProducts(@Req() req: any, @Param('brandId') brandId: string, @Query() q: Record<string, string>) {
    return this.exchanges.retailerProducts(req.user.sub, brandId, q);
  }

  @Get('marketplace/all-products')
  allProducts(@Req() req: any, @Query() q: Record<string, string>) {
    return this.exchanges.allProducts(req.user.sub, q);
  }

  @Post()
  create(@Req() req: any, @Body() body: any) {
    return this.exchanges.create(req.user.sub, body);
  }

  @Get()
  list(@Req() req: any, @Query() q: Record<string, string>) {
    return this.exchanges.list(req.user.sub, q);
  }

  @Get(':id/initiator-products')
  initiatorProducts(@Req() req: any, @Param('id') id: string, @Query() q: Record<string, string>) {
    return this.exchanges.initiatorProducts(req.user.sub, id, q);
  }

  @Get(':id')
  get(@Req() req: any, @Param('id') id: string) {
    return this.exchanges.get(req.user.sub, id);
  }

  @Patch(':id/approve')
  approve(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.exchanges.approve(req.user.sub, id, body);
  }

  @Patch(':id/reject')
  reject(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.exchanges.reject(req.user.sub, id, String(body?.reason || ''));
  }

  @Patch(':id/cancel')
  cancel(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.exchanges.cancel(req.user.sub, id, String(body?.reason || ''));
  }

  @Patch(':id/delivery')
  delivery(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.exchanges.delivery(req.user.sub, id, body);
  }
}

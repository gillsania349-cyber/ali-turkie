import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { CatalogService } from './catalog/catalog.service';
import {
  CategoriesController,
  RetailBrandsController,
  RetailProductsController,
  WholesaleBrandsController,
  WholesaleProductsController,
} from './catalog/catalog.controller';
import { DbModule } from './db/db.module';
import { StoreController } from './store/store.controller';
import { StoreService } from './store/store.service';
import { AdminController } from './admin/admin.controller';
import { AdminService } from './admin/admin.service';
import { SellerController } from './seller/seller.controller';
import { SellerService } from './seller/seller.service';
import { SocialController } from './social/social.controller';
import { SocialService } from './social/social.service';
import { SocialApiController } from './social/social-api.controller';
import { SocialSchemaService } from './social/social.schema';
import { PeopleService } from './social/people.service';
import { ListingsService } from './social/listings.service';
import { ContentService } from './social/content.service';
import { MessagesService } from './social/messages.service';
import { OrdersService } from './social/orders.service';
import { LearnService } from './social/learn.service';
import { SwapService } from './social/swap.service';
import { AdvertisingController } from './advertising/advertising.controller';
import { AdvertisingService } from './advertising/advertising.service';
import { PaymentsController } from './payments/payments.controller';
import { PaymentsService } from './payments/payments.service';
import { PaytrClient } from './payments/paytr.client';
import { OrderPaymentScopes } from './payments/order-scopes';
import { ExchangesController } from './exchanges/exchanges.controller';
import { ExchangesService } from './exchanges/exchanges.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
    }),
    DbModule,
    AuthModule,
  ],
  controllers: [
    CategoriesController,
    WholesaleProductsController,
    WholesaleBrandsController,
    RetailProductsController,
    RetailBrandsController,
    StoreController,
    AdminController,
    SellerController,
    ExchangesController,
    SocialApiController,
    SocialController,
    AdvertisingController,
    PaymentsController,
  ],
  providers: [
    CatalogService,
    StoreService,
    AdminService,
    SellerService,
    SocialService,
    AdvertisingService,
    SocialSchemaService,
    PeopleService,
    ListingsService,
    ContentService,
    MessagesService,
    OrdersService,
    LearnService,
    SwapService,
    PaytrClient,
    PaymentsService,
    OrderPaymentScopes,
    ExchangesService,
  ],
})
export class AppModule {}

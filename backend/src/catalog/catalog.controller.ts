import { Controller, Get, Param, Query } from '@nestjs/common';
import { CatalogService } from './catalog.service';

@Controller('categories')
export class CategoriesController {
  constructor(private catalog: CatalogService) {}

  @Get()
  list(@Query('scope') scope?: string) {
    return this.catalog.categories(scope);
  }

  @Get(':slug')
  one(@Param('slug') slug: string) {
    return this.catalog.categoryBySlug(slug);
  }
}

@Controller('wholesale-products')
export class WholesaleProductsController {
  constructor(private catalog: CatalogService) {}

  @Get('popular')
  popular(@Query('limit') limit?: string) {
    return this.catalog.wholesaleHighlights('popular', Number(limit || 24));
  }

  @Get('new-arrivals')
  arrivals(@Query('limit') limit?: string) {
    return this.catalog.wholesaleHighlights('new', Number(limit || 24));
  }

  @Get('sale')
  sale(@Query('limit') limit?: string) {
    return this.catalog.wholesaleHighlights('sale', Number(limit || 24));
  }

  @Get('slug/:slug')
  bySlug(@Param('slug') slug: string) {
    return this.catalog.wholesaleBySlug(slug);
  }

  @Get('categories')
  categories() {
    return this.catalog.categories('wholesale');
  }

  @Get('subcategories')
  async subcategories(@Query('categoryId') categoryId?: string) {
    const cats = await this.catalog.categories('wholesale');
    const match = categoryId ? cats.find((c) => c.id === categoryId) : null;
    return match ? match.subcategories : cats.flatMap((c) => c.subcategories);
  }

  @Get('category-filters')
  filters() {
    return { colors: [], sizes: [], filters: [] };
  }

  @Get('brands')
  brands() {
    return this.catalog.wholesaleFilterBrands();
  }

  @Get('search-suggestions')
  suggestions(@Query('q') q = '', @Query('limit') limit?: string) {
    return this.catalog.searchSuggestions(q, Number(limit || 8));
  }

  @Get()
  list(@Query() query: Record<string, string>) {
    return this.catalog.listWholesale(query);
  }
}

@Controller('wholesale-brands')
export class WholesaleBrandsController {
  constructor(private catalog: CatalogService) {}

  @Get('approved')
  approved(@Query() query: Record<string, string>) {
    return this.catalog.approvedBrands('wholesale_brands', query);
  }

  @Get('profile/:brandId')
  profile(@Param('brandId') brandId: string) {
    return this.catalog.brandProfile('wholesale_brands', brandId);
  }

  @Get('profile/:brandId/products')
  products(@Param('brandId') brandId: string, @Query() query: Record<string, string>) {
    return this.catalog.listWholesale({ ...query, brandId });
  }

  @Get('name/:brandName')
  byName(@Param('brandName') brandName: string) {
    return this.catalog.brandByName(decodeURIComponent(brandName));
  }

  @Get('name/:brandName/products')
  async byNameProducts(@Param('brandName') brandName: string, @Query() query: Record<string, string>) {
    const brand = await this.catalog.brandByName(decodeURIComponent(brandName));
    return this.catalog.listWholesale({ ...query, brandId: brand.id });
  }

  @Get('name/:brandName/categories')
  async byNameCategories(@Param('brandName') brandName: string) {
    // Only the categories this supplier actually sells in.
    const brand = await this.catalog.brandByName(decodeURIComponent(brandName));
    const facets = await this.catalog.wholesaleBrandFacets(brand.id);
    return facets.categories;
  }

  @Get('name/:brandName/facets')
  async byNameFacets(@Param('brandName') brandName: string) {
    const brand = await this.catalog.brandByName(decodeURIComponent(brandName));
    return this.catalog.wholesaleBrandFacets(brand.id);
  }
}

@Controller('retail-products')
export class RetailProductsController {
  constructor(private catalog: CatalogService) {}

  @Get('slug/:slug')
  bySlug(@Param('slug') slug: string) {
    return this.catalog.retailBySlug(slug);
  }

  @Get('brand-categories')
  async brandCategories() {
    return this.catalog.categories('retail');
  }

  @Get('categories')
  categories() {
    return this.catalog.categories('retail');
  }

  @Get()
  list(@Query() query: Record<string, string>) {
    return this.catalog.listRetail(query);
  }
}

@Controller('retail-brands')
export class RetailBrandsController {
  constructor(private catalog: CatalogService) {}

  @Get('approved')
  approved(@Query() query: Record<string, string>) {
    return this.catalog.approvedBrands('retail_brands', query);
  }

  @Get('profile/:brandId')
  profile(@Param('brandId') brandId: string) {
    return this.catalog.brandProfile('retail_brands', brandId);
  }

  @Get('profile/:brandId/products')
  products(@Param('brandId') brandId: string, @Query() query: Record<string, string>) {
    return this.catalog.listRetail({ ...query, brandId });
  }
}

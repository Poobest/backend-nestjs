import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  ParseUUIDPipe,
  ParseIntPipe,
  Req,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse as SwaggerApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { Request } from 'express';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role, UserRole } from '../users/user.entity';
import { ResponseBuilderService } from '../common/services/response-builder.service';
import { ApiResponse } from '../common/types/api-response.type';
import { HttpStatus } from '../common/enums/http-status.enum';
import { Product } from './product.entity';

@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
    private readonly responseBuilder: ResponseBuilderService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create a new product', description: 'Creates a new product. Requires ADMIN or MODERATOR role.' })
  @ApiBody({ type: CreateProductDto, description: 'Product creation data' })
  @SwaggerApiResponse({ status: 201, description: 'Product created successfully' })
  @SwaggerApiResponse({ status: 400, description: 'Invalid input data' })
  @SwaggerApiResponse({ status: 401, description: 'Unauthorized - JWT token required' })
  @SwaggerApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async create(
    @Body() createProductDto: CreateProductDto,
    @Req() req: Request,
  ): Promise<ApiResponse<Product>> {
    const product = await this.productsService.create(createProductDto);
    return this.responseBuilder.created(product, 'Product created successfully', req);
  }

  @Get()
  @ApiOperation({ summary: 'Get all products', description: 'Retrieves a paginated list of products with optional filtering and sorting.' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number for pagination', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of items per page', example: 10 })
  @ApiQuery({ name: 'search', required: false, description: 'Search term for product name or description' })
  @ApiQuery({ name: 'categoryId', required: false, description: 'Filter by category UUID' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by product status' })
  @ApiQuery({ name: 'sortBy', required: false, description: 'Sort field (name, price, createdAt)', example: 'createdAt' })
  @ApiQuery({ name: 'sortOrder', required: false, description: 'Sort order (ASC, DESC)', example: 'DESC' })
  @SwaggerApiResponse({ status: 200, description: 'Products retrieved successfully' })
  async findAll(
    @Query() queryDto: ProductQueryDto,
    @Req() req: Request,
  ): Promise<ApiResponse<Product[]>> {
    const { products, total } = await this.productsService.findAll(queryDto);
    
    const { page = 1, limit = 10 } = queryDto;
    const totalPages = Math.ceil(total / limit);
    
    return this.responseBuilder.successWithPagination(
      products,
      'Products retrieved successfully',
      req,
      {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    );
  }

  @Get('featured')
  @ApiOperation({ summary: 'Get featured products', description: 'Retrieves a list of featured products.' })
  @ApiQuery({ name: 'limit', required: false, description: 'Maximum number of featured products to return', example: 10 })
  @SwaggerApiResponse({ status: 200, description: 'Featured products retrieved successfully' })
  async getFeatured(
    @Query('limit', ParseIntPipe) limit: number = 10,
    @Req() req: Request,
  ): Promise<ApiResponse<Product[]>> {
    const products = await this.productsService.getFeaturedProducts(limit);
    return this.responseBuilder.success(products, 'Featured products retrieved successfully', HttpStatus.OK, req);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get product by ID', description: 'Retrieves a single product by its UUID.' })
  @ApiParam({ name: 'id', description: 'Product UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @SwaggerApiResponse({ status: 200, description: 'Product retrieved successfully' })
  @SwaggerApiResponse({ status: 404, description: 'Product not found' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
  ): Promise<ApiResponse<Product>> {
    const product = await this.productsService.findOne(id);
    return this.responseBuilder.success(product, 'Product retrieved successfully', HttpStatus.OK, req);
  }

  @Get('slug/:slug')
  @ApiOperation({ summary: 'Get product by slug', description: 'Retrieves a single product by its URL slug.' })
  @ApiParam({ name: 'slug', description: 'Product URL slug', example: 'awesome-product' })
  @SwaggerApiResponse({ status: 200, description: 'Product retrieved successfully' })
  @SwaggerApiResponse({ status: 404, description: 'Product not found' })
  async findBySlug(
    @Param('slug') slug: string,
    @Req() req: Request,
  ): Promise<ApiResponse<Product>> {
    const product = await this.productsService.findBySlug(slug);
    return this.responseBuilder.success(product, 'Product retrieved successfully', HttpStatus.OK, req);
  }

  @Get(':id/related')
  @ApiOperation({ summary: 'Get related products', description: 'Retrieves products related to the specified product.' })
  @ApiParam({ name: 'id', description: 'Product UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiQuery({ name: 'limit', required: false, description: 'Maximum number of related products to return', example: 5 })
  @SwaggerApiResponse({ status: 200, description: 'Related products retrieved successfully' })
  @SwaggerApiResponse({ status: 404, description: 'Product not found' })
  async getRelated(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('limit', ParseIntPipe) limit: number = 5,
    @Req() req: Request,
  ): Promise<ApiResponse<Product[]>> {
    const products = await this.productsService.getRelatedProducts(id, limit);
    return this.responseBuilder.success(products, 'Related products retrieved successfully', HttpStatus.OK, req);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update product', description: 'Updates an existing product. Requires ADMIN or MODERATOR role.' })
  @ApiParam({ name: 'id', description: 'Product UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: UpdateProductDto, description: 'Product update data' })
  @SwaggerApiResponse({ status: 200, description: 'Product updated successfully' })
  @SwaggerApiResponse({ status: 400, description: 'Invalid input data' })
  @SwaggerApiResponse({ status: 401, description: 'Unauthorized - JWT token required' })
  @SwaggerApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  @SwaggerApiResponse({ status: 404, description: 'Product not found' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateProductDto: UpdateProductDto,
    @Req() req: Request,
  ): Promise<ApiResponse<Product>> {
    const product = await this.productsService.update(id, updateProductDto);
    return this.responseBuilder.success(product, 'Product updated successfully', HttpStatus.OK, req);
  }

  @Patch(':id/stock')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update product stock', description: 'Updates the stock quantity of a product. Requires ADMIN or MODERATOR role.' })
  @ApiParam({ name: 'id', description: 'Product UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ schema: { type: 'object', properties: { quantity: { type: 'number', example: 100 } } } })
  @SwaggerApiResponse({ status: 200, description: 'Product stock updated successfully' })
  @SwaggerApiResponse({ status: 400, description: 'Invalid quantity value' })
  @SwaggerApiResponse({ status: 401, description: 'Unauthorized - JWT token required' })
  @SwaggerApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  @SwaggerApiResponse({ status: 404, description: 'Product not found' })
  async updateStock(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('quantity', ParseIntPipe) quantity: number,
    @Req() req: Request,
  ): Promise<ApiResponse<Product>> {
    const product = await this.productsService.updateStock(id, quantity);
    return this.responseBuilder.success(product, 'Product stock updated successfully', HttpStatus.OK, req);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete product', description: 'Deletes a product permanently. Requires ADMIN role.' })
  @ApiParam({ name: 'id', description: 'Product UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @SwaggerApiResponse({ status: 200, description: 'Product deleted successfully' })
  @SwaggerApiResponse({ status: 401, description: 'Unauthorized - JWT token required' })
  @SwaggerApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  @SwaggerApiResponse({ status: 404, description: 'Product not found' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
  ): Promise<ApiResponse<null>> {
    await this.productsService.remove(id);
    return this.responseBuilder.success(null, 'Product deleted successfully', HttpStatus.OK, req);
  }
}
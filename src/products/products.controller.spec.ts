import { Test, TestingModule } from '@nestjs/testing';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { ResponseBuilderService } from '../common/services/response-builder.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  createMockProduct,
  createProductDto,
  createMockProductArray,
} from '../test/fixtures/product.fixture';
import { createMockRequest } from '../test/utils/test-db.util';
import { HttpStatus, ResponseStatus } from '../common/enums/http-status.enum';

describe('ProductsController', () => {
  let controller: ProductsController;
  let productsService: jest.Mocked<ProductsService>;
  let responseBuilder: jest.Mocked<ResponseBuilderService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        {
          provide: ProductsService,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findOne: jest.fn(),
            findBySlug: jest.fn(),
            update: jest.fn(),
            updateStock: jest.fn(),
            remove: jest.fn(),
            incrementSalesCount: jest.fn(),
            getFeaturedProducts: jest.fn(),
            getRelatedProducts: jest.fn(),
          },
        },
        {
          provide: ResponseBuilderService,
          useValue: {
            success: jest.fn(),
            successWithPagination: jest.fn(),
            created: jest.fn(),
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<ProductsController>(ProductsController);
    productsService = module.get(ProductsService);
    responseBuilder = module.get(ResponseBuilderService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a new product', async () => {
      const createProductDtoData = createProductDto();
      const mockProduct = createMockProduct({ name: createProductDtoData.name });
      const mockRequest = createMockRequest();
      const mockResponse: any = {
        data: mockProduct,
        message: 'Product created successfully',
      };

      productsService.create.mockResolvedValue(mockProduct);
      responseBuilder.created.mockReturnValue(mockResponse);

      const result = await controller.create(createProductDtoData, mockRequest);

      expect(productsService.create).toHaveBeenCalledWith(createProductDtoData);
      expect(responseBuilder.created).toHaveBeenCalledWith(
        mockProduct,
        'Product created successfully',
        mockRequest,
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('findAll', () => {
    it('should return paginated products', async () => {
      const query = { page: 1, limit: 10 };
      const mockProducts = createMockProductArray(5);
      const total = 5;
      const mockRequest = createMockRequest();
      const serviceResult = { products: mockProducts, total };
      const mockResponse: any = {
        status: ResponseStatus.SUCCESS as any,
        statusCode: 200,
        message: 'Products retrieved successfully',
        data: mockProducts,
        timestamp: '2023-01-01T00:00:00Z',
        path: '/products',
      };

      productsService.findAll.mockResolvedValue(serviceResult);
      responseBuilder.successWithPagination.mockReturnValue(mockResponse);

      const result = await controller.findAll(query, mockRequest);

      expect(productsService.findAll).toHaveBeenCalledWith(query);
      expect(responseBuilder.successWithPagination).toHaveBeenCalledWith(
        mockProducts,
        'Products retrieved successfully',
        mockRequest,
        {
          page: 1,
          limit: 10,
          total: 5,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      );
      expect(result).toEqual(mockResponse);
    });

    it('should handle search and category filters', async () => {
      const query = {
        page: 1,
        limit: 10,
        search: 'laptop',
        categoryId: 'category-1',
      };
      const mockProducts = createMockProductArray(3);
      const total = 3;
      const mockRequest = createMockRequest();
      const serviceResult = { products: mockProducts, total };

      productsService.findAll.mockResolvedValue(serviceResult);
      responseBuilder.successWithPagination.mockReturnValue({
        status: ResponseStatus.SUCCESS as any,
        statusCode: 200,
        message: 'Products retrieved successfully',
        data: mockProducts,
        timestamp: '2023-01-01T00:00:00Z',
        path: '/products',
      });

      await controller.findAll(query, mockRequest);

      expect(productsService.findAll).toHaveBeenCalledWith(query);
    });
  });

  describe('findOne', () => {
    it('should return a product by id', async () => {
      const productId = 'product-1';
      const mockProduct = createMockProduct({ id: productId });
      const mockRequest = createMockRequest();
      const mockResponse: any = { data: mockProduct };

      productsService.findOne.mockResolvedValue(mockProduct);
      responseBuilder.success.mockReturnValue(mockResponse);

      const result = await controller.findOne(productId, mockRequest);

      expect(productsService.findOne).toHaveBeenCalledWith(productId);
      expect(responseBuilder.success).toHaveBeenCalledWith(
        mockProduct,
        'Product retrieved successfully',
        HttpStatus.OK,
        mockRequest,
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('findBySlug', () => {
    it('should return a product by slug', async () => {
      const slug = 'test-product';
      const mockProduct = createMockProduct({ slug });
      const mockRequest = createMockRequest();
      const mockResponse: any = { data: mockProduct };

      productsService.findBySlug.mockResolvedValue(mockProduct);
      responseBuilder.success.mockReturnValue(mockResponse);

      const result = await controller.findBySlug(slug, mockRequest);

      expect(productsService.findBySlug).toHaveBeenCalledWith(slug);
      expect(responseBuilder.success).toHaveBeenCalledWith(
        mockProduct,
        'Product retrieved successfully',
        HttpStatus.OK,
        mockRequest,
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('update', () => {
    it('should update a product', async () => {
      const productId = 'product-1';
      const updateData = { name: 'Updated Product', price: 199.99 };
      const mockProduct = createMockProduct({ id: productId, ...updateData });
      const mockRequest = createMockRequest();
      const mockResponse: any = { data: mockProduct };

      productsService.update.mockResolvedValue(mockProduct);
      responseBuilder.success.mockReturnValue(mockResponse);

      const result = await controller.update(
        productId,
        updateData,
        mockRequest,
      );

      expect(productsService.update).toHaveBeenCalledWith(
        productId,
        updateData,
      );
      expect(responseBuilder.success).toHaveBeenCalledWith(
        mockProduct,
        'Product updated successfully',
        HttpStatus.OK,
        mockRequest,
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('updateStock', () => {
    it('should update product stock', async () => {
      const productId = 'product-1';
      const quantity = 50;
      const mockProduct = createMockProduct({
        id: productId,
        stockQuantity: 50,
      });
      const mockRequest = createMockRequest();
      const mockResponse: any = { data: mockProduct };

      productsService.updateStock.mockResolvedValue(mockProduct);
      responseBuilder.success.mockReturnValue(mockResponse);

      const result = await controller.updateStock(
        productId,
        quantity,
        mockRequest,
      );

      expect(productsService.updateStock).toHaveBeenCalledWith(
        productId,
        quantity,
      );
      expect(responseBuilder.success).toHaveBeenCalledWith(
        mockProduct,
        'Product stock updated successfully',
        HttpStatus.OK,
        mockRequest,
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('remove', () => {
    it('should remove a product', async () => {
      const productId = 'product-1';
      const mockRequest = createMockRequest();
      const mockResponse: any = { message: 'Product deleted successfully' };

      productsService.remove.mockResolvedValue(undefined);
      responseBuilder.success.mockReturnValue(mockResponse);

      const result = await controller.remove(productId, mockRequest);

      expect(productsService.remove).toHaveBeenCalledWith(productId);
      expect(responseBuilder.success).toHaveBeenCalledWith(
        null,
        'Product deleted successfully',
        HttpStatus.OK,
        mockRequest,
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('getFeatured', () => {
    it('should return featured products', async () => {
      const limit = 10;
      const mockProducts = createMockProductArray(5);
      const mockRequest = createMockRequest();
      const mockResponse: any = { data: mockProducts };

      productsService.getFeaturedProducts.mockResolvedValue(mockProducts);
      responseBuilder.success.mockReturnValue(mockResponse);

      const result = await controller.getFeatured(limit, mockRequest);

      expect(productsService.getFeaturedProducts).toHaveBeenCalledWith(
        limit,
      );
      expect(responseBuilder.success).toHaveBeenCalledWith(
        mockProducts,
        'Featured products retrieved successfully',
        HttpStatus.OK,
        mockRequest,
      );
      expect(result).toEqual(mockResponse);
    });

    it('should use default limit when not provided', async () => {
      const mockProducts = createMockProductArray(6);
      const mockRequest = createMockRequest();

      productsService.getFeaturedProducts.mockResolvedValue(mockProducts);
      responseBuilder.success.mockReturnValue({
        status: ResponseStatus.SUCCESS as any,
        statusCode: 200,
        message: 'Featured products retrieved successfully',
        data: mockProducts,
        timestamp: '2023-01-01T00:00:00Z',
        path: '/products/featured',
      });

      await controller.getFeatured(undefined, mockRequest);

      expect(productsService.getFeaturedProducts).toHaveBeenCalledWith(10);
    });
  });

  describe('getRelated', () => {
    it('should return related products', async () => {
      const productId = 'product-1';
      const limit = 5;
      const mockProducts = createMockProductArray(5);
      const mockRequest = createMockRequest();
      const mockResponse: any = { data: mockProducts };

      productsService.getRelatedProducts.mockResolvedValue(mockProducts);
      responseBuilder.success.mockReturnValue(mockResponse);

      const result = await controller.getRelated(
        productId,
        limit,
        mockRequest,
      );

      expect(productsService.getRelatedProducts).toHaveBeenCalledWith(
        productId,
        limit,
      );
      expect(responseBuilder.success).toHaveBeenCalledWith(
        mockProducts,
        'Related products retrieved successfully',
        HttpStatus.OK,
        mockRequest,
      );
      expect(result).toEqual(mockResponse);
    });

    it('should use default limit when not provided', async () => {
      const productId = 'product-1';
      const mockProducts = createMockProductArray(3);
      const mockRequest = createMockRequest();

      productsService.getRelatedProducts.mockResolvedValue(mockProducts);
      responseBuilder.success.mockReturnValue({
        status: ResponseStatus.SUCCESS as any,
        statusCode: 200,
        message: 'Related products retrieved successfully',
        data: mockProducts,
        timestamp: '2023-01-01T00:00:00Z',
        path: '/products/1/related',
      });

      await controller.getRelated(productId, undefined, mockRequest);

      expect(productsService.getRelatedProducts).toHaveBeenCalledWith(
        productId,
        5,
      );
    });
  });
});

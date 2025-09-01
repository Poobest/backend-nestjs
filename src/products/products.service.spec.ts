import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { ProductsService } from './products.service';
import { Product, ProductStatus } from './product.entity';
import { createMockRepository, MockRepository } from '../test/utils/repository.mock';
import { createMockProduct, createProductDto, createMockProductArray } from '../test/fixtures/product.fixture';

describe('ProductsService', () => {
  let service: ProductsService;
  let productRepository: MockRepository<Product>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        {
          provide: getRepositoryToken(Product),
          useValue: createMockRepository<Product>(),
        },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
    productRepository = module.get<MockRepository<Product>>(getRepositoryToken(Product));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new product', async () => {
      const productDto = createProductDto();
      const mockProduct = createMockProduct({
        name: productDto.name,
        slug: service['generateSlug'](productDto.name),
      });

      productRepository.findOne!.mockResolvedValue(null);
      productRepository.create!.mockReturnValue(mockProduct);
      productRepository.save!.mockResolvedValue(mockProduct);

      const result = await service.create(productDto);

      expect(productRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        ...productDto,
        slug: expect.any(String),
      }));
      expect(productRepository.save).toHaveBeenCalledWith(mockProduct);
      expect(result).toEqual(mockProduct);
    });

    it('should generate slug if not provided', async () => {
      const productDto = createProductDto({ name: 'Test Product' });
      const mockProduct = createMockProduct();

      productRepository.findOne!.mockResolvedValue(null);
      productRepository.create!.mockReturnValue(mockProduct);
      productRepository.save!.mockResolvedValue(mockProduct);

      await service.create(productDto);

      expect(productRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        slug: 'test-product',
      }));
    });

    it('should throw ConflictException if slug already exists', async () => {
      const productDto = createProductDto();
      const existingProduct = createMockProduct();

      productRepository.findOne!.mockResolvedValue(existingProduct);

      await expect(service.create(productDto)).rejects.toThrow(ConflictException);
      expect(productRepository.save).not.toHaveBeenCalled();
    });

    it('should throw ConflictException if SKU already exists', async () => {
      const productDto = createProductDto({ sku: 'EXISTING-SKU' });
      const existingProduct = createMockProduct();

      productRepository.findOne!
        .mockResolvedValueOnce(null) // slug check
        .mockResolvedValueOnce(existingProduct); // sku check

      await expect(service.create(productDto)).rejects.toThrow(ConflictException);
      expect(productRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return paginated products', async () => {
      const mockProducts = createMockProductArray(5);
      const total = 5;
      const queryDto = { page: 1, limit: 10 };

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([mockProducts, total]),
      };

      productRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      const result = await service.findAll(queryDto);

      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('product.category', 'category');
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('product.createdAt', 'DESC');
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
      expect(result).toEqual({
        products: mockProducts,
        total,
      });
    });

    it('should apply search filter', async () => {
      const mockProducts = createMockProductArray(2);
      const total = 2;
      const queryDto = { page: 1, limit: 10, search: 'test' };

      const mockQueryBuilder = {
        andWhere: jest.fn().mockReturnThis(),
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([mockProducts, total]),
      };

      productRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      const result = await service.findAll(queryDto);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(product.name ILIKE :search OR product.description ILIKE :search OR product.tags::text ILIKE :search)',
        { search: '%test%' }
      );
      expect(result).toEqual({
        products: mockProducts,
        total,
      });
    });

    it('should apply category filter', async () => {
      const mockProducts = createMockProductArray(2);
      const total = 2;
      const queryDto = { page: 1, limit: 10, categoryId: 'category-1' };

      const mockQueryBuilder = {
        andWhere: jest.fn().mockReturnThis(),
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([mockProducts, total]),
      };

      productRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      const result = await service.findAll(queryDto);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'product.categoryId = :categoryId',
        { categoryId: 'category-1' }
      );
    });
  });

  describe('findOne', () => {
    it('should return a product and increment view count', async () => {
      const mockProduct = createMockProduct();

      productRepository.findOne!.mockResolvedValue(mockProduct);
      productRepository.increment!.mockResolvedValue(undefined);

      const result = await service.findOne(mockProduct.id);

      expect(productRepository.findOne).toHaveBeenCalledWith({
        where: { id: mockProduct.id },
        relations: ['category'],
      });
      expect(productRepository.increment).toHaveBeenCalledWith(
        { id: mockProduct.id },
        'viewCount',
        1
      );
      expect(result).toEqual(mockProduct);
    });

    it('should throw NotFoundException if product not found', async () => {
      const productId = 'non-existent-id';

      productRepository.findOne!.mockResolvedValue(null);

      await expect(service.findOne(productId)).rejects.toThrow(NotFoundException);
      expect(productRepository.increment).not.toHaveBeenCalled();
    });
  });

  describe('findBySlug', () => {
    it('should return a product by slug and increment view count', async () => {
      const mockProduct = createMockProduct();

      productRepository.findOne!.mockResolvedValue(mockProduct);
      productRepository.increment!.mockResolvedValue(undefined);

      const result = await service.findBySlug(mockProduct.slug);

      expect(productRepository.findOne).toHaveBeenCalledWith({
        where: { slug: mockProduct.slug },
        relations: ['category'],
      });
      expect(productRepository.increment).toHaveBeenCalledWith(
        { id: mockProduct.id },
        'viewCount',
        1
      );
      expect(result).toEqual(mockProduct);
    });

    it('should throw NotFoundException if product not found', async () => {
      const slug = 'non-existent-slug';

      productRepository.findOne!.mockResolvedValue(null);

      await expect(service.findBySlug(slug)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a product', async () => {
      const productId = 'product-1';
      const updateData = { name: 'Updated Product', price: 199.99 };
      const existingProduct = createMockProduct({ id: productId });
      const updatedProduct = { ...existingProduct, ...updateData };

      productRepository.findOne!.mockResolvedValue(existingProduct);
      productRepository.save!.mockResolvedValue(updatedProduct);

      const result = await service.update(productId, updateData);

      expect(productRepository.save).toHaveBeenCalledWith(expect.objectContaining(updateData));
      expect(result).toEqual(updatedProduct);
    });

    it('should generate slug if name is updated but slug not provided', async () => {
      const productId = 'product-1';
      const updateData = { name: 'New Product Name' };
      const existingProduct = createMockProduct({ id: productId });

      productRepository.findOne!
        .mockResolvedValueOnce(existingProduct) // findOne call
        .mockResolvedValueOnce(null); // slug conflict check

      await service.update(productId, updateData);

      expect(productRepository.save).toHaveBeenCalledWith(expect.objectContaining({
        slug: 'new-product-name',
      }));
    });

    it('should throw ConflictException if slug already exists', async () => {
      const productId = 'product-1';
      const updateData = { slug: 'existing-slug' };
      const existingProduct = createMockProduct({ id: productId });
      const conflictProduct = createMockProduct({ id: 'product-2', slug: updateData.slug });

      productRepository.findOne!
        .mockResolvedValueOnce(existingProduct) // findOne call
        .mockResolvedValueOnce(conflictProduct); // slug conflict check

      await expect(service.update(productId, updateData)).rejects.toThrow(ConflictException);
      expect(productRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('updateStock', () => {
    it('should update product stock', async () => {
      const productId = 'product-1';
      const quantity = 50;
      const existingProduct = createMockProduct({ 
        id: productId,
        stockQuantity: 100,
        status: ProductStatus.ACTIVE,
        allowBackorder: false,
      });
      const updatedProduct = { ...existingProduct, stockQuantity: quantity };

      productRepository.findOne!.mockResolvedValue(existingProduct);
      productRepository.save!.mockResolvedValue(updatedProduct);

      const result = await service.updateStock(productId, quantity);

      expect(result.stockQuantity).toBe(quantity);
      expect(result.status).toBe(ProductStatus.ACTIVE);
    });

    it('should set status to OUT_OF_STOCK when quantity is 0 and backorder not allowed', async () => {
      const productId = 'product-1';
      const quantity = 0;
      const existingProduct = createMockProduct({ 
        id: productId,
        stockQuantity: 100,
        status: ProductStatus.ACTIVE,
        allowBackorder: false,
      });

      productRepository.findOne!.mockResolvedValue(existingProduct);
      productRepository.save!.mockResolvedValue({ 
        ...existingProduct, 
        stockQuantity: quantity, 
        status: ProductStatus.OUT_OF_STOCK,
      });

      const result = await service.updateStock(productId, quantity);

      expect(result.stockQuantity).toBe(0);
      expect(result.status).toBe(ProductStatus.OUT_OF_STOCK);
    });

    it('should set status to ACTIVE when stock is replenished', async () => {
      const productId = 'product-1';
      const quantity = 50;
      const existingProduct = createMockProduct({ 
        id: productId,
        stockQuantity: 0,
        status: ProductStatus.OUT_OF_STOCK,
      });

      productRepository.findOne!.mockResolvedValue(existingProduct);
      productRepository.save!.mockResolvedValue({ 
        ...existingProduct, 
        stockQuantity: quantity, 
        status: ProductStatus.ACTIVE,
      });

      const result = await service.updateStock(productId, quantity);

      expect(result.stockQuantity).toBe(50);
      expect(result.status).toBe(ProductStatus.ACTIVE);
    });
  });

  describe('remove', () => {
    it('should remove a product', async () => {
      const productId = 'product-1';
      const mockProduct = createMockProduct({ id: productId });

      productRepository.findOne!.mockResolvedValue(mockProduct);
      productRepository.remove!.mockResolvedValue(mockProduct);

      await service.remove(productId);

      expect(productRepository.remove).toHaveBeenCalledWith(mockProduct);
    });

    it('should throw NotFoundException if product not found', async () => {
      const productId = 'non-existent-id';

      productRepository.findOne!.mockResolvedValue(null);

      await expect(service.remove(productId)).rejects.toThrow(NotFoundException);
      expect(productRepository.remove).not.toHaveBeenCalled();
    });
  });

  describe('incrementSalesCount', () => {
    it('should increment sales count', async () => {
      const productId = 'product-1';
      const count = 5;

      productRepository.increment!.mockResolvedValue(undefined);

      await service.incrementSalesCount(productId, count);

      expect(productRepository.increment).toHaveBeenCalledWith(
        { id: productId },
        'salesCount',
        count
      );
    });

    it('should use default count of 1', async () => {
      const productId = 'product-1';

      productRepository.increment!.mockResolvedValue(undefined);

      await service.incrementSalesCount(productId);

      expect(productRepository.increment).toHaveBeenCalledWith(
        { id: productId },
        'salesCount',
        1
      );
    });
  });

  describe('getFeaturedProducts', () => {
    it('should return featured products', async () => {
      const mockProducts = createMockProductArray(3).map(p => ({ 
        ...p, 
        isFeatured: true,
        status: ProductStatus.ACTIVE,
      }));

      productRepository.find!.mockResolvedValue(mockProducts);

      const result = await service.getFeaturedProducts(10);

      expect(productRepository.find).toHaveBeenCalledWith({
        where: {
          isFeatured: true,
          status: ProductStatus.ACTIVE,
        },
        relations: ['category'],
        order: { sortOrder: 'ASC', createdAt: 'DESC' },
        take: 10,
      });
      expect(result).toEqual(mockProducts);
    });
  });

  describe('getRelatedProducts', () => {
    it('should return related products in the same category', async () => {
      const productId = 'product-1';
      const categoryId = 'category-1';
      const mockProduct = createMockProduct({ id: productId, categoryId });
      const relatedProducts = createMockProductArray(4).map(p => ({
        ...p,
        categoryId,
        status: ProductStatus.ACTIVE,
      }));

      productRepository.findOne!.mockResolvedValue(mockProduct);
      productRepository.find!.mockResolvedValue([mockProduct, ...relatedProducts]);

      const result = await service.getRelatedProducts(productId, 3);

      expect(productRepository.find).toHaveBeenCalledWith({
        where: {
          categoryId,
          status: ProductStatus.ACTIVE,
        },
        relations: ['category'],
        order: { salesCount: 'DESC', rating: 'DESC' },
        take: 4, // limit + 1 to exclude current product
      });
      expect(result).toHaveLength(3); // Current product filtered out
      expect(result).not.toContainEqual(expect.objectContaining({ id: productId }));
    });

    it('should return empty array if product has no category', async () => {
      const productId = 'product-1';
      const mockProduct = createMockProduct({ id: productId });
      mockProduct.categoryId = undefined as any;

      productRepository.findOne!.mockResolvedValue(mockProduct);

      const result = await service.getRelatedProducts(productId);

      expect(result).toEqual([]);
      expect(productRepository.find).not.toHaveBeenCalled();
    });
  });

  describe('generateSlug', () => {
    it('should generate proper slug from name', () => {
      const name = 'Test Product With Special Characters!@#$%';
      const expectedSlug = 'test-product-with-special-characters';

      const slug = service['generateSlug'](name);

      expect(slug).toBe(expectedSlug);
    });

    it('should handle multiple spaces and dashes', () => {
      const name = 'Test   Product---With   Spaces';
      const expectedSlug = 'test-product-with-spaces';

      const slug = service['generateSlug'](name);

      expect(slug).toBe(expectedSlug);
    });
  });
});
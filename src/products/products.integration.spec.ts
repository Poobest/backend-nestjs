import { ProductsModule } from './products.module';
import { CategoriesModule } from '../categories/categories.module';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import {
  IntegrationTestHelper,
  IntegrationTestContext,
  expectSuccessResponse,
  expectErrorResponse,
  expectPaginatedResponse,
} from '../test/utils/integration-test.util';
import { UserRole } from '../users/user.entity';

describe('ProductsController (Integration)', () => {
  let context: IntegrationTestContext;

  beforeAll(async () => {
    context = await IntegrationTestHelper.createTestApp([
      UsersModule,
      AuthModule,
      CategoriesModule,
      ProductsModule,
      PassportModule,
      JwtModule.register({
        secret: 'test-secret',
        signOptions: { expiresIn: '1h' },
      }),
    ]);
  });

  afterAll(async () => {
    await IntegrationTestHelper.closeTestApp(context);
  });

  beforeEach(async () => {
    await IntegrationTestHelper.clearDatabase(context.dataSource);
  });

  describe('GET /products', () => {
    let adminAuth: any;
    let userAuth: any;
    let testData: any;

    beforeEach(async () => {
      testData = await IntegrationTestHelper.setupBasicData(context);
      adminAuth = testData.adminAuth;
      userAuth = testData.userAuth;

      // Create additional products for testing
      const category2 = await IntegrationTestHelper.createTestCategory(context.dataSource, {
        name: 'Electronics',
      });

      await Promise.all([
        IntegrationTestHelper.createTestProduct(context.dataSource, testData.category, {
          name: 'Product 1',
          price: 100,
          stockQuantity: 10,
        }),
        IntegrationTestHelper.createTestProduct(context.dataSource, testData.category, {
          name: 'Product 2',
          price: 200,
          isFeatured: true,
        }),
        IntegrationTestHelper.createTestProduct(context.dataSource, category2, {
          name: 'Laptop',
          price: 1000,
          stockQuantity: 5,
        }),
      ]);
    });

    it('should return paginated products for public access', async () => {
      const response = await context.request.get('/products?page=1&limit=3');

      expectPaginatedResponse(response);
      expect(response.body.data).toHaveLength(3);
      expect(response.body.meta.total).toBeGreaterThanOrEqual(3);

      // Check product structure
      response.body.data.forEach((product: any) => {
        expect(product).toHaveProperty('id');
        expect(product).toHaveProperty('name');
        expect(product).toHaveProperty('price');
        expect(product).toHaveProperty('description');
        expect(product).toHaveProperty('stockQuantity');
        expect(product).toHaveProperty('category');
        expect(product.category).toHaveProperty('name');
      });
    });

    it('should filter products by category', async () => {
      const response = await context.request.get(
        `/products?categoryId=${testData.category.id}`,
      );

      expectSuccessResponse(response);
      response.body.data.forEach((product: any) => {
        expect(product.category.id).toBe(testData.category.id);
      });
    });

    it('should filter products by price range', async () => {
      const response = await context.request.get('/products?minPrice=150&maxPrice=300');

      expectSuccessResponse(response);
      response.body.data.forEach((product: any) => {
        expect(product.price).toBeGreaterThanOrEqual(150);
        expect(product.price).toBeLessThanOrEqual(300);
      });
    });

    it('should search products by name', async () => {
      const response = await context.request.get('/products?search=Product');

      expectSuccessResponse(response);
      response.body.data.forEach((product: any) => {
        expect(product.name.toLowerCase()).toContain('product');
      });
    });

    it('should sort products by price', async () => {
      const ascResponse = await context.request.get('/products?sortBy=price&sortOrder=asc');

      expectSuccessResponse(ascResponse);
      const ascPrices = ascResponse.body.data.map((p: any) => p.price);
      expect(ascPrices).toEqual([...ascPrices].sort((a, b) => a - b));

      const descResponse = await context.request.get('/products?sortBy=price&sortOrder=desc');

      expectSuccessResponse(descResponse);
      const descPrices = descResponse.body.data.map((p: any) => p.price);
      expect(descPrices).toEqual([...descPrices].sort((a, b) => b - a));
    });
  });

  describe('GET /products/featured', () => {
    beforeEach(async () => {
      const testData = await IntegrationTestHelper.setupBasicData(context);

      // Create featured and regular products
      await Promise.all([
        IntegrationTestHelper.createTestProduct(context.dataSource, testData.category, {
          name: 'Featured Product 1',
          isFeatured: true,
        }),
        IntegrationTestHelper.createTestProduct(context.dataSource, testData.category, {
          name: 'Featured Product 2',
          isFeatured: true,
        }),
        IntegrationTestHelper.createTestProduct(context.dataSource, testData.category, {
          name: 'Regular Product',
          isFeatured: false,
        }),
      ]);
    });

    it('should return only featured products', async () => {
      const response = await context.request.get('/products/featured?limit=10');

      expectSuccessResponse(response);
      expect(response.body.data.length).toBeGreaterThan(0);
      response.body.data.forEach((product: any) => {
        expect(product.isFeatured).toBe(true);
      });
    });

    it('should respect limit parameter', async () => {
      const response = await context.request.get('/products/featured?limit=1');

      expectSuccessResponse(response);
      expect(response.body.data).toHaveLength(1);
    });
  });

  describe('GET /products/:id', () => {
    let testData: any;

    beforeEach(async () => {
      testData = await IntegrationTestHelper.setupBasicData(context);
    });

    it('should return specific product by id', async () => {
      const response = await context.request.get(`/products/${testData.product.id}`);

      expectSuccessResponse(response);
      expect(response.body.data).toMatchObject({
        id: testData.product.id,
        name: testData.product.name,
        price: testData.product.price,
        description: testData.product.description,
        stockQuantity: testData.product.stockQuantity,
      });
      expect(response.body.data.category).toHaveProperty('name');
    });

    it('should return 404 for non-existent product', async () => {
      const response = await context.request.get('/products/non-existent-id');

      expectErrorResponse(response, 404);
    });
  });

  describe('GET /products/:id/related', () => {
    let testData: any;
    let relatedProducts: any[];

    beforeEach(async () => {
      testData = await IntegrationTestHelper.setupBasicData(context);

      // Create related products in the same category
      relatedProducts = await Promise.all([
        IntegrationTestHelper.createTestProduct(context.dataSource, testData.category, {
          name: 'Related Product 1',
          price: 150,
        }),
        IntegrationTestHelper.createTestProduct(context.dataSource, testData.category, {
          name: 'Related Product 2',
          price: 175,
        }),
      ]);
    });

    it('should return related products', async () => {
      const response = await context.request.get(
        `/products/${testData.product.id}/related?limit=5`,
      );

      expectSuccessResponse(response);
      expect(response.body.data.length).toBeGreaterThan(0);
      
      // Should not include the original product
      response.body.data.forEach((product: any) => {
        expect(product.id).not.toBe(testData.product.id);
        expect(product.category.id).toBe(testData.category.id);
      });
    });

    it('should respect limit parameter', async () => {
      const response = await context.request.get(
        `/products/${testData.product.id}/related?limit=1`,
      );

      expectSuccessResponse(response);
      expect(response.body.data).toHaveLength(1);
    });
  });

  describe('POST /products', () => {
    let adminAuth: any;
    let userAuth: any;
    let testData: any;

    beforeEach(async () => {
      testData = await IntegrationTestHelper.setupBasicData(context);
      adminAuth = testData.adminAuth;
      userAuth = testData.userAuth;
    });

    it('should create product as admin', async () => {
      const createProductDto = {
        name: 'New Product',
        description: 'A new product description',
        price: 299.99,
        stockQuantity: 20,
        categoryId: testData.category.id,
        isFeatured: false,
      };

      const response = await context.request
        .post('/products')
        .set(adminAuth.headers)
        .send(createProductDto);

      expectSuccessResponse(response, 201);
      expect(response.body.data).toMatchObject({
        name: createProductDto.name,
        description: createProductDto.description,
        price: createProductDto.price,
        stockQuantity: createProductDto.stockQuantity,
        isFeatured: createProductDto.isFeatured,
      });
      expect(response.body.data.category.id).toBe(testData.category.id);

      // Verify in database
      const productRepository = context.dataSource.getRepository('Product');
      const createdProduct = await productRepository.findOne({
        where: { name: createProductDto.name },
        relations: ['category'],
      });
      expect(createdProduct).toBeTruthy();
    });

    it('should return 403 for regular user', async () => {
      const createProductDto = {
        name: 'Unauthorized Product',
        price: 100,
        categoryId: testData.category.id,
      };

      const response = await context.request
        .post('/products')
        .set(userAuth.headers)
        .send(createProductDto);

      expectErrorResponse(response, 403);
    });

    it('should return 401 without authentication', async () => {
      const createProductDto = {
        name: 'Unauthorized Product',
        price: 100,
        categoryId: testData.category.id,
      };

      const response = await context.request
        .post('/products')
        .send(createProductDto);

      expectErrorResponse(response, 401);
    });

    it('should return 400 for invalid category', async () => {
      const createProductDto = {
        name: 'Invalid Category Product',
        price: 100,
        categoryId: 'non-existent-category',
      };

      const response = await context.request
        .post('/products')
        .set(adminAuth.headers)
        .send(createProductDto);

      expectErrorResponse(response, 400);
    });

    it('should return 400 for invalid input', async () => {
      const invalidProductDto = {
        name: '', // Empty name
        price: -10, // Negative price
        stockQuantity: -5, // Negative stock
      };

      const response = await context.request
        .post('/products')
        .set(adminAuth.headers)
        .send(invalidProductDto);

      expectErrorResponse(response, 400);
    });
  });

  describe('PATCH /products/:id', () => {
    let adminAuth: any;
    let userAuth: any;
    let testData: any;

    beforeEach(async () => {
      testData = await IntegrationTestHelper.setupBasicData(context);
      adminAuth = testData.adminAuth;
      userAuth = testData.userAuth;
    });

    it('should update product as admin', async () => {
      const updateProductDto = {
        name: 'Updated Product Name',
        price: 199.99,
        description: 'Updated description',
      };

      const response = await context.request
        .patch(`/products/${testData.product.id}`)
        .set(adminAuth.headers)
        .send(updateProductDto);

      expectSuccessResponse(response);
      expect(response.body.data).toMatchObject({
        id: testData.product.id,
        name: updateProductDto.name,
        price: updateProductDto.price,
        description: updateProductDto.description,
      });

      // Verify in database
      const productRepository = context.dataSource.getRepository('Product');
      const updatedProduct = await productRepository.findOne({
        where: { id: testData.product.id },
      });
      expect(updatedProduct).toBeTruthy();
      expect(updatedProduct!.name).toBe(updateProductDto.name);
    });

    it('should return 403 for regular user', async () => {
      const updateProductDto = {
        name: 'Unauthorized Update',
      };

      const response = await context.request
        .patch(`/products/${testData.product.id}`)
        .set(userAuth.headers)
        .send(updateProductDto);

      expectErrorResponse(response, 403);
    });

    it('should return 404 for non-existent product', async () => {
      const updateProductDto = {
        name: 'Updated Name',
      };

      const response = await context.request
        .patch('/products/non-existent-id')
        .set(adminAuth.headers)
        .send(updateProductDto);

      expectErrorResponse(response, 404);
    });
  });

  describe('DELETE /products/:id', () => {
    let adminAuth: any;
    let userAuth: any;
    let testData: any;

    beforeEach(async () => {
      testData = await IntegrationTestHelper.setupBasicData(context);
      adminAuth = testData.adminAuth;
      userAuth = testData.userAuth;
    });

    it('should delete product as admin', async () => {
      const response = await context.request
        .delete(`/products/${testData.product.id}`)
        .set(adminAuth.headers);

      expectSuccessResponse(response, 204);

      // Verify product was deleted
      const productRepository = context.dataSource.getRepository('Product');
      const deletedProduct = await productRepository.findOne({
        where: { id: testData.product.id },
      });
      expect(deletedProduct).toBeNull();
    });

    it('should return 403 for regular user', async () => {
      const response = await context.request
        .delete(`/products/${testData.product.id}`)
        .set(userAuth.headers);

      expectErrorResponse(response, 403);
    });

    it('should return 404 for non-existent product', async () => {
      const response = await context.request
        .delete('/products/non-existent-id')
        .set(adminAuth.headers);

      expectErrorResponse(response, 404);
    });
  });

  describe('PATCH /products/:id/stock', () => {
    let adminAuth: any;
    let testData: any;

    beforeEach(async () => {
      testData = await IntegrationTestHelper.setupBasicData(context);
      adminAuth = testData.adminAuth;
    });

    it('should update product stock as admin', async () => {
      const newQuantity = 50;

      const response = await context.request
        .patch(`/products/${testData.product.id}/stock`)
        .set(adminAuth.headers)
        .send({ quantity: newQuantity });

      expectSuccessResponse(response);
      expect(response.body.data.stockQuantity).toBe(newQuantity);

      // Verify in database
      const productRepository = context.dataSource.getRepository('Product');
      const updatedProduct = await productRepository.findOne({
        where: { id: testData.product.id },
      });
      expect(updatedProduct).toBeTruthy();
      expect(updatedProduct!.stockQuantity).toBe(newQuantity);
    });

    it('should return 400 for negative stock quantity', async () => {
      const response = await context.request
        .patch(`/products/${testData.product.id}/stock`)
        .set(adminAuth.headers)
        .send({ quantity: -10 });

      expectErrorResponse(response, 400);
    });
  });

  describe('Product Management Workflows', () => {
    let adminAuth: any;

    beforeEach(async () => {
      const testData = await IntegrationTestHelper.setupBasicData(context);
      adminAuth = testData.adminAuth;
    });

    it('should support complete product lifecycle', async () => {
      // 1. Create category
      const categoryResponse = await context.request
        .post('/categories')
        .set(adminAuth.headers)
        .send({
          name: 'Lifecycle Category',
          description: 'For lifecycle testing',
        });

      expectSuccessResponse(categoryResponse, 201);
      const categoryId = categoryResponse.body.data.id;

      // 2. Create product
      const createProductDto = {
        name: 'Lifecycle Product',
        description: 'For lifecycle testing',
        price: 100,
        stockQuantity: 20,
        categoryId,
      };

      const createResponse = await context.request
        .post('/products')
        .set(adminAuth.headers)
        .send(createProductDto);

      expectSuccessResponse(createResponse, 201);
      const productId = createResponse.body.data.id;

      // 3. Update product
      const updateResponse = await context.request
        .patch(`/products/${productId}`)
        .set(adminAuth.headers)
        .send({ name: 'Updated Lifecycle Product' });

      expectSuccessResponse(updateResponse);
      expect(updateResponse.body.data.name).toBe('Updated Lifecycle Product');

      // 4. Update stock
      const stockResponse = await context.request
        .patch(`/products/${productId}/stock`)
        .set(adminAuth.headers)
        .send({ quantity: 50 });

      expectSuccessResponse(stockResponse);
      expect(stockResponse.body.data.stockQuantity).toBe(50);

      // 5. Get product details
      const getResponse = await context.request.get(`/products/${productId}`);

      expectSuccessResponse(getResponse);
      expect(getResponse.body.data.name).toBe('Updated Lifecycle Product');
      expect(getResponse.body.data.stockQuantity).toBe(50);

      // 6. Delete product
      const deleteResponse = await context.request
        .delete(`/products/${productId}`)
        .set(adminAuth.headers);

      expectSuccessResponse(deleteResponse, 204);
    });

    it('should handle product filtering and pagination', async () => {
      const testData = await IntegrationTestHelper.setupBasicData(context);

      // Create multiple categories and products
      const category2 = await IntegrationTestHelper.createTestCategory(
        context.dataSource,
        { name: 'Category 2' },
      );

      await Promise.all([
        IntegrationTestHelper.createTestProduct(context.dataSource, testData.category, {
          name: 'Affordable Product',
          price: 50,
        }),
        IntegrationTestHelper.createTestProduct(context.dataSource, testData.category, {
          name: 'Premium Product',
          price: 500,
          isFeatured: true,
        }),
        IntegrationTestHelper.createTestProduct(context.dataSource, category2, {
          name: 'Different Category Product',
          price: 200,
        }),
      ]);

      // Test pagination
      const paginationResponse = await context.request.get('/products?page=1&limit=2');
      expectPaginatedResponse(paginationResponse);
      expect(paginationResponse.body.data).toHaveLength(2);

      // Test price filtering
      const priceResponse = await context.request.get('/products?minPrice=100&maxPrice=300');
      expectSuccessResponse(priceResponse);

      // Test category filtering
      const categoryResponse = await context.request.get(
        `/products?categoryId=${testData.category.id}`,
      );
      expectSuccessResponse(categoryResponse);

      // Test featured products
      const featuredResponse = await context.request.get('/products/featured');
      expectSuccessResponse(featuredResponse);
    });
  });
});
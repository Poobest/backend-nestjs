import { CategoriesModule } from './categories.module';
import { ProductsModule } from '../products/products.module';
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

describe('CategoriesController (Integration)', () => {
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

  describe('GET /categories', () => {
    beforeEach(async () => {
      // Create test categories
      await Promise.all([
        IntegrationTestHelper.createTestCategory(context.dataSource, {
          name: 'Electronics',
          description: 'Electronic devices and gadgets',
          slug: 'electronics',
        }),
        IntegrationTestHelper.createTestCategory(context.dataSource, {
          name: 'Books',
          description: 'Books and literature',
          slug: 'books',
        }),
        IntegrationTestHelper.createTestCategory(context.dataSource, {
          name: 'Clothing',
          description: 'Apparel and fashion',
          slug: 'clothing',
        }),
      ]);
    });

    it('should return all categories for public access', async () => {
      const response = await context.request.get('/categories');

      expectSuccessResponse(response);
      expect(response.body.data).toHaveLength(3);

      // Check category structure
      response.body.data.forEach((category: any) => {
        expect(category).toHaveProperty('id');
        expect(category).toHaveProperty('name');
        expect(category).toHaveProperty('description');
        expect(category).toHaveProperty('slug');
        expect(category).toHaveProperty('createdAt');
        expect(category).toHaveProperty('updatedAt');
      });
    });

    it('should return paginated categories when pagination params provided', async () => {
      const response = await context.request.get('/categories?page=1&limit=2');

      expectPaginatedResponse(response);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.meta.total).toBe(3);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(2);
    });

    it('should support search functionality', async () => {
      const response = await context.request.get('/categories?search=Electronics');

      expectSuccessResponse(response);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].name).toBe('Electronics');
    });

    it('should support case-insensitive search', async () => {
      const response = await context.request.get('/categories?search=electronics');

      expectSuccessResponse(response);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].name).toBe('Electronics');
    });
  });

  describe('GET /categories/:id', () => {
    let testCategory: any;

    beforeEach(async () => {
      testCategory = await IntegrationTestHelper.createTestCategory(context.dataSource, {
        name: 'Test Category',
        description: 'A test category',
      });
    });

    it('should return specific category by id', async () => {
      const response = await context.request.get(`/categories/${testCategory.id}`);

      expectSuccessResponse(response);
      expect(response.body.data).toMatchObject({
        id: testCategory.id,
        name: testCategory.name,
        description: testCategory.description,
        slug: testCategory.slug,
      });
    });

    it('should return 404 for non-existent category', async () => {
      const response = await context.request.get('/categories/non-existent-id');

      expectErrorResponse(response, 404);
    });
  });

  describe('GET /categories/slug/:slug', () => {
    let testCategory: any;

    beforeEach(async () => {
      testCategory = await IntegrationTestHelper.createTestCategory(context.dataSource, {
        name: 'Unique Category',
        slug: 'unique-category',
      });
    });

    it('should return category by slug', async () => {
      const response = await context.request.get(`/categories/slug/${testCategory.slug}`);

      expectSuccessResponse(response);
      expect(response.body.data).toMatchObject({
        id: testCategory.id,
        name: testCategory.name,
        slug: testCategory.slug,
      });
    });

    it('should return 404 for non-existent slug', async () => {
      const response = await context.request.get('/categories/slug/non-existent-slug');

      expectErrorResponse(response, 404);
    });
  });

  describe('POST /categories', () => {
    let adminAuth: any;
    let userAuth: any;

    beforeEach(async () => {
      const testData = await IntegrationTestHelper.setupBasicData(context);
      adminAuth = testData.adminAuth;
      userAuth = testData.userAuth;
    });

    it('should create category as admin', async () => {
      const createCategoryDto = {
        name: 'New Category',
        description: 'A new category description',
        slug: 'new-category',
      };

      const response = await context.request
        .post('/categories')
        .set(adminAuth.headers)
        .send(createCategoryDto);

      expectSuccessResponse(response, 201);
      expect(response.body.data).toMatchObject({
        name: createCategoryDto.name,
        description: createCategoryDto.description,
        slug: createCategoryDto.slug,
      });

      // Verify in database
      const categoryRepository = context.dataSource.getRepository('Category');
      const createdCategory = await categoryRepository.findOne({
        where: { name: createCategoryDto.name },
      });
      expect(createdCategory).toBeTruthy();
    });

    it('should auto-generate slug if not provided', async () => {
      const createCategoryDto = {
        name: 'Auto Slug Category',
        description: 'Category without explicit slug',
      };

      const response = await context.request
        .post('/categories')
        .set(adminAuth.headers)
        .send(createCategoryDto);

      expectSuccessResponse(response, 201);
      expect(response.body.data.slug).toBe('auto-slug-category');
    });

    it('should return 403 for regular user', async () => {
      const createCategoryDto = {
        name: 'Unauthorized Category',
        description: 'Should not be created',
      };

      const response = await context.request
        .post('/categories')
        .set(userAuth.headers)
        .send(createCategoryDto);

      expectErrorResponse(response, 403);
    });

    it('should return 401 without authentication', async () => {
      const createCategoryDto = {
        name: 'Unauthorized Category',
        description: 'Should not be created',
      };

      const response = await context.request
        .post('/categories')
        .send(createCategoryDto);

      expectErrorResponse(response, 401);
    });

    it('should return 400 for duplicate name', async () => {
      const categoryName = 'Duplicate Category';
      
      // Create first category
      await context.request
        .post('/categories')
        .set(adminAuth.headers)
        .send({ name: categoryName, description: 'First one' });

      // Try to create duplicate
      const response = await context.request
        .post('/categories')
        .set(adminAuth.headers)
        .send({ name: categoryName, description: 'Duplicate' });

      expectErrorResponse(response, 400);
    });

    it('should return 400 for duplicate slug', async () => {
      const categorySlug = 'duplicate-slug';
      
      // Create first category
      await context.request
        .post('/categories')
        .set(adminAuth.headers)
        .send({ name: 'First Category', slug: categorySlug });

      // Try to create with duplicate slug
      const response = await context.request
        .post('/categories')
        .set(adminAuth.headers)
        .send({ name: 'Second Category', slug: categorySlug });

      expectErrorResponse(response, 400);
    });

    it('should return 400 for invalid input', async () => {
      const invalidCategoryDto = {
        name: '', // Empty name
        description: '',
      };

      const response = await context.request
        .post('/categories')
        .set(adminAuth.headers)
        .send(invalidCategoryDto);

      expectErrorResponse(response, 400);
    });
  });

  describe('PATCH /categories/:id', () => {
    let adminAuth: any;
    let userAuth: any;
    let testCategory: any;

    beforeEach(async () => {
      const testData = await IntegrationTestHelper.setupBasicData(context);
      adminAuth = testData.adminAuth;
      userAuth = testData.userAuth;
      
      testCategory = await IntegrationTestHelper.createTestCategory(context.dataSource, {
        name: 'To Update',
        description: 'Category to be updated',
      });
    });

    it('should update category as admin', async () => {
      const updateCategoryDto = {
        name: 'Updated Category',
        description: 'Updated description',
      };

      const response = await context.request
        .patch(`/categories/${testCategory.id}`)
        .set(adminAuth.headers)
        .send(updateCategoryDto);

      expectSuccessResponse(response);
      expect(response.body.data).toMatchObject({
        id: testCategory.id,
        name: updateCategoryDto.name,
        description: updateCategoryDto.description,
      });

      // Verify in database
      const categoryRepository = context.dataSource.getRepository('Category');
      const updatedCategory = await categoryRepository.findOne({
        where: { id: testCategory.id },
      });
      expect(updatedCategory).toBeTruthy();
      expect(updatedCategory!.name).toBe(updateCategoryDto.name);
    });

    it('should return 403 for regular user', async () => {
      const updateCategoryDto = {
        name: 'Unauthorized Update',
      };

      const response = await context.request
        .patch(`/categories/${testCategory.id}`)
        .set(userAuth.headers)
        .send(updateCategoryDto);

      expectErrorResponse(response, 403);
    });

    it('should return 404 for non-existent category', async () => {
      const updateCategoryDto = {
        name: 'Updated Name',
      };

      const response = await context.request
        .patch('/categories/non-existent-id')
        .set(adminAuth.headers)
        .send(updateCategoryDto);

      expectErrorResponse(response, 404);
    });

    it('should update slug when name changes', async () => {
      const updateCategoryDto = {
        name: 'New Category Name',
      };

      const response = await context.request
        .patch(`/categories/${testCategory.id}`)
        .set(adminAuth.headers)
        .send(updateCategoryDto);

      expectSuccessResponse(response);
      expect(response.body.data.slug).toBe('new-category-name');
    });
  });

  describe('DELETE /categories/:id', () => {
    let adminAuth: any;
    let userAuth: any;
    let testCategory: any;

    beforeEach(async () => {
      const testData = await IntegrationTestHelper.setupBasicData(context);
      adminAuth = testData.adminAuth;
      userAuth = testData.userAuth;
      
      testCategory = await IntegrationTestHelper.createTestCategory(context.dataSource, {
        name: 'To Delete',
      });
    });

    it('should delete category as admin', async () => {
      const response = await context.request
        .delete(`/categories/${testCategory.id}`)
        .set(adminAuth.headers);

      expectSuccessResponse(response, 204);

      // Verify category was deleted
      const categoryRepository = context.dataSource.getRepository('Category');
      const deletedCategory = await categoryRepository.findOne({
        where: { id: testCategory.id },
      });
      expect(deletedCategory).toBeNull();
    });

    it('should return 403 for regular user', async () => {
      const response = await context.request
        .delete(`/categories/${testCategory.id}`)
        .set(userAuth.headers);

      expectErrorResponse(response, 403);
    });

    it('should return 404 for non-existent category', async () => {
      const response = await context.request
        .delete('/categories/non-existent-id')
        .set(adminAuth.headers);

      expectErrorResponse(response, 404);
    });

    it('should return 400 when trying to delete category with products', async () => {
      // Create a product in the category
      await IntegrationTestHelper.createTestProduct(context.dataSource, testCategory, {
        name: 'Product in Category',
      });

      const response = await context.request
        .delete(`/categories/${testCategory.id}`)
        .set(adminAuth.headers);

      expectErrorResponse(response, 400);
      expect(response.body.message).toContain('products');
    });
  });

  describe('GET /categories/:id/products', () => {
    let testCategory: any;
    let products: any[];

    beforeEach(async () => {
      testCategory = await IntegrationTestHelper.createTestCategory(context.dataSource, {
        name: 'Category with Products',
      });

      // Create products in the category
      products = await Promise.all([
        IntegrationTestHelper.createTestProduct(context.dataSource, testCategory, {
          name: 'Product 1',
          price: 100,
        }),
        IntegrationTestHelper.createTestProduct(context.dataSource, testCategory, {
          name: 'Product 2',
          price: 200,
        }),
        IntegrationTestHelper.createTestProduct(context.dataSource, testCategory, {
          name: 'Product 3',
          price: 300,
        }),
      ]);
    });

    it('should return products in category with pagination', async () => {
      const response = await context.request.get(
        `/categories/${testCategory.id}/products?page=1&limit=2`,
      );

      expectPaginatedResponse(response);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.meta.total).toBe(3);

      // Check that products belong to the category
      response.body.data.forEach((product: any) => {
        expect(product.category.id).toBe(testCategory.id);
      });
    });

    it('should return all products when no pagination provided', async () => {
      const response = await context.request.get(`/categories/${testCategory.id}/products`);

      expectSuccessResponse(response);
      expect(response.body.data).toHaveLength(3);
    });

    it('should filter products by price range', async () => {
      const response = await context.request.get(
        `/categories/${testCategory.id}/products?minPrice=150&maxPrice=250`,
      );

      expectSuccessResponse(response);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].price).toBe(200);
    });

    it('should return empty array for category with no products', async () => {
      const emptyCategory = await IntegrationTestHelper.createTestCategory(
        context.dataSource,
        { name: 'Empty Category' },
      );

      const response = await context.request.get(`/categories/${emptyCategory.id}/products`);

      expectSuccessResponse(response);
      expect(response.body.data).toHaveLength(0);
    });

    it('should return 404 for non-existent category', async () => {
      const response = await context.request.get('/categories/non-existent-id/products');

      expectErrorResponse(response, 404);
    });
  });

  describe('Category Management Workflows', () => {
    let adminAuth: any;

    beforeEach(async () => {
      const testData = await IntegrationTestHelper.setupBasicData(context);
      adminAuth = testData.adminAuth;
    });

    it('should support complete category lifecycle', async () => {
      // 1. Create category
      const createCategoryDto = {
        name: 'Lifecycle Category',
        description: 'For testing complete lifecycle',
      };

      const createResponse = await context.request
        .post('/categories')
        .set(adminAuth.headers)
        .send(createCategoryDto);

      expectSuccessResponse(createResponse, 201);
      const categoryId = createResponse.body.data.id;

      // 2. Update category
      const updateResponse = await context.request
        .patch(`/categories/${categoryId}`)
        .set(adminAuth.headers)
        .send({ name: 'Updated Lifecycle Category' });

      expectSuccessResponse(updateResponse);
      expect(updateResponse.body.data.name).toBe('Updated Lifecycle Category');

      // 3. Create products in category
      const productResponse1 = await context.request
        .post('/products')
        .set(adminAuth.headers)
        .send({
          name: 'Product 1',
          price: 100,
          categoryId,
        });

      const productResponse2 = await context.request
        .post('/products')
        .set(adminAuth.headers)
        .send({
          name: 'Product 2',
          price: 200,
          categoryId,
        });

      expectSuccessResponse(productResponse1, 201);
      expectSuccessResponse(productResponse2, 201);

      // 4. Get category with products
      const productsResponse = await context.request.get(`/categories/${categoryId}/products`);

      expectSuccessResponse(productsResponse);
      expect(productsResponse.body.data).toHaveLength(2);

      // 5. Try to delete category with products (should fail)
      const deleteWithProductsResponse = await context.request
        .delete(`/categories/${categoryId}`)
        .set(adminAuth.headers);

      expectErrorResponse(deleteWithProductsResponse, 400);

      // 6. Delete products first
      await context.request
        .delete(`/products/${productResponse1.body.data.id}`)
        .set(adminAuth.headers);

      await context.request
        .delete(`/products/${productResponse2.body.data.id}`)
        .set(adminAuth.headers);

      // 7. Now delete category (should succeed)
      const deleteResponse = await context.request
        .delete(`/categories/${categoryId}`)
        .set(adminAuth.headers);

      expectSuccessResponse(deleteResponse, 204);
    });

    it('should handle category search and filtering', async () => {
      // Create categories with different characteristics
      await Promise.all([
        context.request
          .post('/categories')
          .set(adminAuth.headers)
          .send({ name: 'Technology', description: 'Tech products' }),
        
        context.request
          .post('/categories')
          .set(adminAuth.headers)
          .send({ name: 'Fashion', description: 'Clothing and accessories' }),
        
        context.request
          .post('/categories')
          .set(adminAuth.headers)
          .send({ name: 'Home & Garden', description: 'Home improvement' }),
      ]);

      // Test search functionality
      const searchResponse = await context.request.get('/categories?search=Tech');
      expectSuccessResponse(searchResponse);
      expect(searchResponse.body.data).toHaveLength(1);
      expect(searchResponse.body.data[0].name).toBe('Technology');

      // Test pagination
      const paginatedResponse = await context.request.get('/categories?page=1&limit=2');
      expectPaginatedResponse(paginatedResponse);
      expect(paginatedResponse.body.data).toHaveLength(2);

      // Test getting all categories
      const allResponse = await context.request.get('/categories');
      expectSuccessResponse(allResponse);
      expect(allResponse.body.data.length).toBeGreaterThanOrEqual(3);
    });

    it('should handle slug operations correctly', async () => {
      // Create category with custom slug
      const customSlugResponse = await context.request
        .post('/categories')
        .set(adminAuth.headers)
        .send({
          name: 'Custom Slug Category',
          slug: 'custom-category-slug',
        });

      expectSuccessResponse(customSlugResponse, 201);
      expect(customSlugResponse.body.data.slug).toBe('custom-category-slug');

      // Access by slug
      const bySlugResponse = await context.request.get('/categories/slug/custom-category-slug');
      expectSuccessResponse(bySlugResponse);
      expect(bySlugResponse.body.data.name).toBe('Custom Slug Category');

      // Update name should update slug
      const updateResponse = await context.request
        .patch(`/categories/${customSlugResponse.body.data.id}`)
        .set(adminAuth.headers)
        .send({ name: 'Updated Category Name' });

      expectSuccessResponse(updateResponse);
      expect(updateResponse.body.data.slug).toBe('updated-category-name');

      // Old slug should return 404
      const oldSlugResponse = await context.request.get('/categories/slug/custom-category-slug');
      expectErrorResponse(oldSlugResponse, 404);

      // New slug should work
      const newSlugResponse = await context.request.get('/categories/slug/updated-category-name');
      expectSuccessResponse(newSlugResponse);
    });
  });
});
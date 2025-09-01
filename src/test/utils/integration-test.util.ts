import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import * as request from 'supertest';
import { JwtService } from '@nestjs/jwt';
import { User } from '../../users/user.entity';
import { Category } from '../../categories/category.entity';
import { Product } from '../../products/product.entity';
import { Order } from '../../orders/order.entity';
import { OrderItem } from '../../order-items/order-item.entity';
import { UserRole } from '../../users/user.entity';
import { createMockUser } from '../fixtures/user.fixture';
import { createMockCategory } from '../fixtures/category.fixture';
import { createMockProduct } from '../fixtures/product.fixture';
import { CommonModule } from '../../common/common.module';

export interface IntegrationTestContext {
  app: INestApplication;
  dataSource: DataSource;
  jwtService: JwtService;
  request: request.SuperTest<request.Test>;
}

export class IntegrationTestHelper {
  static async createTestApp(
    moduleImports: any[] = [],
  ): Promise<IntegrationTestContext> {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: '.env.test',
        }),
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [User, Category, Product, Order, OrderItem],
          synchronize: true,
          logging: false,
          dropSchema: true,
        }),
        TypeOrmModule.forFeature([User, Category, Product, Order, OrderItem]),
        JwtModule.registerAsync({
          imports: [ConfigModule],
          useFactory: async (configService: ConfigService) => ({
            secret: configService.get<string>('JWT_SECRET'),
            signOptions: {
              expiresIn: configService.get<string>('JWT_EXPIRE_TIME'),
            },
          }),
          inject: [ConfigService],
        }),
        CommonModule,
        ...moduleImports,
      ],
    }).compile();

    const app = moduleFixture.createNestApplication();

    // Apply global middleware, guards, filters, interceptors here
    const { AllExceptionsFilter } = await import('../../common/filters/all-exceptions.filter');
    const { ValidationPipe } = await import('@nestjs/common');
    const { ResponseBuilderService } = await import('../../common/services/response-builder.service');
    
    const responseBuilder = new ResponseBuilderService();
    app.useGlobalFilters(new AllExceptionsFilter(responseBuilder));
    app.useGlobalPipes(new ValidationPipe({ 
      whitelist: true, 
      transform: true,
      forbidNonWhitelisted: true,
    }));

    await app.init();

    const dataSource = moduleFixture.get<DataSource>(DataSource);
    const jwtService = moduleFixture.get<JwtService>(JwtService);

    return {
      app,
      dataSource,
      jwtService,
      request: request(app.getHttpServer()) as any,
    };
  }

  static async closeTestApp(context: IntegrationTestContext): Promise<void> {
    if (context.dataSource?.isInitialized) {
      await context.dataSource.destroy();
    }
    if (context.app) {
      await context.app.close();
    }
  }

  static async clearDatabase(dataSource: DataSource): Promise<void> {
    if (!dataSource?.isInitialized) return;

    const entities = dataSource.entityMetadatas;

    for (const entity of entities) {
      const repository = dataSource.getRepository(entity.name);
      await repository.clear();
    }
  }

  static async createTestUser(
    dataSource: DataSource,
    overrides: Partial<User> = {},
  ): Promise<User> {
    const userRepository = dataSource.getRepository(User);
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(7);
    const userData = createMockUser({
      email: `user-${timestamp}-${randomId}@example.com`,
      firstName: `User-${randomId}`,
      lastName: `Test-${timestamp}`,
      ...overrides,
    });

    const user = userRepository.create(userData);
    return await userRepository.save(user);
  }

  static async createTestCategory(
    dataSource: DataSource,
    overrides: Partial<Category> = {},
  ): Promise<Category> {
    const categoryRepository = dataSource.getRepository(Category);
    const timestamp = Date.now();
    const categoryData = createMockCategory({
      slug: `test-category-${timestamp}`,
      name: `Test Category ${timestamp}`,
      ...overrides,
    });

    const category = categoryRepository.create(categoryData);
    return await categoryRepository.save(category);
  }

  static async createTestProduct(
    dataSource: DataSource,
    category: Category,
    overrides: Partial<Product> = {},
  ): Promise<Product> {
    const productRepository = dataSource.getRepository(Product);
    const timestamp = Date.now();
    const productData = createMockProduct({
      category,
      slug: `test-product-${timestamp}`,
      sku: `TEST-${timestamp}`,
      name: `Test Product ${timestamp}`,
      ...overrides,
    });

    const product = productRepository.create(productData);
    return await productRepository.save(product);
  }

  static generateAuthToken(jwtService: JwtService, user: User): string {
    return jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    }, { expiresIn: '1h' });
  }

  static getAuthHeaders(token: string): { Authorization: string } {
    return {
      Authorization: `Bearer ${token}`,
    };
  }

  // Helper methods for common test scenarios
  static async createUserWithAuth(
    context: IntegrationTestContext,
    role: UserRole = UserRole.USER,
  ): Promise<{
    user: User;
    token: string;
    headers: { Authorization: string };
  }> {
    const user = await this.createTestUser(context.dataSource, { role });
    const token = this.generateAuthToken(context.jwtService, user);
    const headers = this.getAuthHeaders(token);

    return { user, token, headers };
  }

  static async createAdminWithAuth(context: IntegrationTestContext): Promise<{
    user: User;
    token: string;
    headers: { Authorization: string };
  }> {
    return this.createUserWithAuth(context, UserRole.ADMIN);
  }

  static async setupBasicData(context: IntegrationTestContext): Promise<{
    admin: User;
    user: User;
    category: Category;
    product: Product;
    adminAuth: { token: string; headers: { Authorization: string } };
    userAuth: { token: string; headers: { Authorization: string } };
  }> {
    // Create users
    const admin = await this.createTestUser(context.dataSource, {
      role: UserRole.ADMIN,
      email: 'admin@test.com',
    });
    const user = await this.createTestUser(context.dataSource, {
      role: UserRole.USER,
      email: 'user@test.com',
    });

    // Create category and product
    const category = await this.createTestCategory(context.dataSource, {
      name: 'Test Category',
    });
    const product = await this.createTestProduct(context.dataSource, category, {
      name: 'Test Product',
      price: 100,
    });

    // Generate auth tokens
    const adminToken = this.generateAuthToken(context.jwtService, admin);
    const userToken = this.generateAuthToken(context.jwtService, user);

    return {
      admin,
      user,
      category,
      product,
      adminAuth: {
        token: adminToken,
        headers: this.getAuthHeaders(adminToken),
      },
      userAuth: {
        token: userToken,
        headers: this.getAuthHeaders(userToken),
      },
    };
  }
}

// Common test patterns
export const expectApiResponse = (
  response: request.Response,
  statusCode: number,
) => {
  expect(response.status).toBe(statusCode);
  expect(response.body).toHaveProperty('status');
  expect(response.body).toHaveProperty('statusCode', statusCode);
  expect(response.body).toHaveProperty('message');
  expect(response.body).toHaveProperty('data');
  expect(response.body).toHaveProperty('timestamp');
  expect(response.body).toHaveProperty('path');
};

export const expectSuccessResponse = (
  response: request.Response,
  statusCode: number = 200,
) => {
  expectApiResponse(response, statusCode);
  expect(response.body.status).toBe('success');
};

export const expectErrorResponse = (
  response: request.Response,
  statusCode: number,
) => {
  expectApiResponse(response, statusCode);
  expect(response.body.status).toMatch(/^(error|fail)$/);
};

export const expectPaginatedResponse = (response: request.Response) => {
  expectSuccessResponse(response);
  expect(response.body).toHaveProperty('meta');
  expect(response.body.meta).toHaveProperty('page');
  expect(response.body.meta).toHaveProperty('limit');
  expect(response.body.meta).toHaveProperty('total');
  expect(response.body.meta).toHaveProperty('totalPages');
};

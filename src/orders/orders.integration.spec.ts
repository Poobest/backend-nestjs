import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { User, UserRole } from '../users/user.entity';
import { Order, OrderStatus, PaymentStatus, PaymentMethod } from './order.entity';
import { OrderItem } from '../order-items/order-item.entity';
import { Product } from '../products/product.entity';
import { Category } from '../categories/category.entity';
import { OrdersModule } from './orders.module';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { ProductsModule } from '../products/products.module';
import { CategoriesModule } from '../categories/categories.module';
import { CommonModule } from '../common/common.module';
import { ConfigModule } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';

describe('Orders Integration Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let jwtService: JwtService;
  let userRepository: any;
  let orderRepository: any;
  let orderItemRepository: any;
  let productRepository: any;
  let categoryRepository: any;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: '.env.test',
        }),
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          synchronize: true,
          logging: false,
          entities: [User, Category, Product, Order, OrderItem],
          // Configure SQLite to handle enums as strings
          entityPrefix: '',
          migrationsRun: false,
          dropSchema: true,
          entitySkipConstructor: true,
        }),
        TypeOrmModule.forFeature([User, Category, Product, Order, OrderItem]),
        JwtModule.register({
          secret: 'test-secret',
          signOptions: { expiresIn: '1h' },
        }),
        CommonModule,
        OrdersModule,
        AuthModule,
        UsersModule,
        ProductsModule,
        CategoriesModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    dataSource = moduleFixture.get<DataSource>(DataSource);
    jwtService = moduleFixture.get<JwtService>(JwtService);
    userRepository = dataSource.getRepository(User);
    orderRepository = dataSource.getRepository(Order);
    orderItemRepository = dataSource.getRepository(OrderItem);
    productRepository = dataSource.getRepository(Product);
    categoryRepository = dataSource.getRepository(Category);
    
    await app.init();
  });

  afterAll(async () => {
    await dataSource.dropDatabase();
    await dataSource.destroy();
    await app.close();
  });

  beforeEach(async () => {
    // Clear all repositories in the correct order (child to parent)
    await orderItemRepository.clear();
    await orderRepository.clear();
    await productRepository.clear();
    await categoryRepository.clear();
    await userRepository.clear();
  });

  const createTestUser = async (overrides: Partial<User> = {}) => {
    const user = userRepository.create({
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      password: await bcrypt.hash('password123', 10),
      role: UserRole.USER,
      isActive: true,
      ...overrides,
    });
    return await userRepository.save(user);
  };

  const createTestCategory = async (overrides: Partial<Category> = {}) => {
    const category = categoryRepository.create({
      name: 'Test Category',
      slug: 'test-category',
      description: 'Test category description',
      isActive: true,
      ...overrides,
    });
    return await categoryRepository.save(category);
  };

  const createTestProduct = async (category: Category, overrides: Partial<Product> = {}) => {
    const product = productRepository.create({
      name: 'Test Product',
      slug: 'test-product',
      sku: 'TEST-001',
      description: 'Test product description',
      price: 99.99,
      comparePrice: 129.99,
      stockQuantity: 100,
      isActive: true,
      isDigital: false,
      weight: 1.5,
      dimensions: '10x10x10',
      status: 'active', // Use string instead of enum
      category,
      ...overrides,
    });
    return await productRepository.save(product);
  };

  const createAuthToken = (user: User) => {
    return jwtService.sign({
      email: user.email,
      sub: user.id,
      role: user.role,
    }, { expiresIn: '1h' });
  };

  const createOrderDto = (product: Product) => ({
    orderItems: [
      {
        productId: product.id,
        quantity: 2,
        unitPrice: product.price,
      },
    ],
    paymentMethod: PaymentMethod.CREDIT_CARD,
    billingEmail: 'billing@example.com',
    billingAddress: {
      firstName: 'John',
      lastName: 'Doe',
      phone: '+1234567890',
      addressLine1: '123 Billing St',
      city: 'Billing City',
      state: 'BC',
      postalCode: '12345',
      country: 'USA',
    },
    shippingAddress: {
      firstName: 'Jane',
      lastName: 'Smith',
      phone: '+0987654321',
      addressLine1: '456 Shipping Ave',
      city: 'Shipping City',
      state: 'SC',
      postalCode: '67890',
      country: 'USA',
    },
    notes: 'Please handle with care',
  });

  describe('/orders (POST)', () => {
    let user: User;
    let userToken: string;
    let product: Product;

    beforeEach(async () => {
      user = await createTestUser();
      userToken = createAuthToken(user);
      
      const category = await createTestCategory();
      product = await createTestProduct(category);
    });

    it('should create a new order for authenticated user', async () => {
      const orderDto = createOrderDto(product);

      const response = await request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .send(orderDto)
        .expect(201);

      expect(response.body).toMatchObject({
        status: 'success',
        statusCode: 201,
        message: 'Order created successfully',
        data: expect.objectContaining({
          orderNumber: expect.any(String),
          subtotal: expect.any(Number),
          total: expect.any(Number),
          status: OrderStatus.PENDING,
          paymentStatus: PaymentStatus.PENDING,
          paymentMethod: PaymentMethod.CREDIT_CARD,
          userId: user.id,
          billingEmail: orderDto.billingEmail,
          billingFirstName: orderDto.billingAddress.firstName,
          shippingFirstName: orderDto.shippingAddress.firstName,
          orderItems: expect.arrayContaining([
            expect.objectContaining({
              productId: product.id,
              quantity: 2,
              unitPrice: product.price,
            }),
          ]),
        }),
      });

      // Verify order was saved to database
      const savedOrder = await orderRepository.findOne({
        where: { id: response.body.data.id },
        relations: ['orderItems'],
      });
      expect(savedOrder).toBeTruthy();
      expect(savedOrder.orderItems).toHaveLength(1);
    });

    it('should return 401 without authentication', async () => {
      const orderDto = createOrderDto(product);

      const response = await request(app.getHttpServer())
        .post('/orders')
        .send(orderDto)
        .expect(401);

      expect(response.body.status).toBe('fail');
      expect(response.body.statusCode).toBe(401);
    });

    it('should return 422 for invalid order data', async () => {
      const invalidOrderDto = {
        orderItems: [], // Empty order items
        paymentMethod: 'invalid_method',
      };

      const response = await request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .send(invalidOrderDto)
        .expect(422);

      expect(response.body.status).toBe('fail');
      expect(response.body.statusCode).toBe(422);
    });
  });

  describe('/orders (GET)', () => {
    let adminUser: User;
    let regularUser: User;
    let adminToken: string;
    let userToken: string;
    let orders: Order[];

    beforeEach(async () => {
      adminUser = await createTestUser({ 
        email: 'admin@example.com', 
        role: UserRole.ADMIN 
      });
      regularUser = await createTestUser({ email: 'user@example.com' });
      adminToken = createAuthToken(adminUser);
      userToken = createAuthToken(regularUser);

      const category = await createTestCategory();
      const product = await createTestProduct(category);

      // Create test orders
      const order1 = orderRepository.create({
        orderNumber: 'ORD240101001',
        subtotal: 199.98,
        total: 199.98,
        status: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.PENDING,
        paymentMethod: PaymentMethod.CREDIT_CARD,
        userId: regularUser.id,
        billingFirstName: 'User',
        billingLastName: 'One',
        billingEmail: 'user1@example.com',
        billingAddressLine1: '123 St',
        billingCity: 'City',
        billingState: 'State',
        billingPostalCode: '12345',
        billingCountry: 'Country',
        shippingFirstName: 'User',
        shippingLastName: 'One',
        shippingAddressLine1: '123 St',
        shippingCity: 'City',
        shippingState: 'State',
        shippingPostalCode: '12345',
        shippingCountry: 'Country',
      });

      const order2 = orderRepository.create({
        orderNumber: 'ORD240101002',
        subtotal: 99.99,
        total: 99.99,
        status: OrderStatus.PROCESSING,
        paymentStatus: PaymentStatus.PAID,
        paymentMethod: PaymentMethod.PAYPAL,
        userId: adminUser.id,
        billingFirstName: 'Admin',
        billingLastName: 'User',
        billingEmail: 'admin@example.com',
        billingAddressLine1: '456 Ave',
        billingCity: 'City',
        billingState: 'State',
        billingPostalCode: '67890',
        billingCountry: 'Country',
        shippingFirstName: 'Admin',
        shippingLastName: 'User',
        shippingAddressLine1: '456 Ave',
        shippingCity: 'City',
        shippingState: 'State',
        shippingPostalCode: '67890',
        shippingCountry: 'Country',
      });

      orders = await orderRepository.save([order1, order2]);
    });

    it('should return paginated orders for admin', async () => {
      const response = await request(app.getHttpServer())
        .get('/orders?page=1&limit=10')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        status: 'success',
        statusCode: 200,
        message: 'Orders retrieved successfully',
        data: expect.arrayContaining([
          expect.objectContaining({
            orderNumber: expect.any(String),
            total: expect.any(Number),
            status: expect.any(String),
          }),
        ]),
        meta: {
          page: 1,
          limit: 10,
          total: 2,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      });
    });

    it('should return 403 for non-admin users', async () => {
      const response = await request(app.getHttpServer())
        .get('/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);

      expect(response.body.status).toBe('fail');
      expect(response.body.statusCode).toBe(403);
    });
  });

  describe('/orders/my-orders (GET)', () => {
    let user: User;
    let otherUser: User;
    let userToken: string;

    beforeEach(async () => {
      user = await createTestUser();
      otherUser = await createTestUser({ email: 'other@example.com' });
      userToken = createAuthToken(user);

      // Create orders for different users
      const userOrder = orderRepository.create({
        orderNumber: 'ORD240101001',
        subtotal: 199.98,
        total: 199.98,
        status: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.PENDING,
        paymentMethod: PaymentMethod.CREDIT_CARD,
        userId: user.id,
        billingFirstName: 'Test',
        billingLastName: 'User',
        billingEmail: 'test@example.com',
        billingAddressLine1: '123 St',
        billingCity: 'City',
        billingState: 'State',
        billingPostalCode: '12345',
        billingCountry: 'Country',
        shippingFirstName: 'Test',
        shippingLastName: 'User',
        shippingAddressLine1: '123 St',
        shippingCity: 'City',
        shippingState: 'State',
        shippingPostalCode: '12345',
        shippingCountry: 'Country',
      });

      const otherUserOrder = orderRepository.create({
        orderNumber: 'ORD240101002',
        subtotal: 99.99,
        total: 99.99,
        status: OrderStatus.PROCESSING,
        paymentStatus: PaymentStatus.PAID,
        paymentMethod: PaymentMethod.PAYPAL,
        userId: otherUser.id,
        billingFirstName: 'Other',
        billingLastName: 'User',
        billingEmail: 'other@example.com',
        billingAddressLine1: '456 Ave',
        billingCity: 'City',
        billingState: 'State',
        billingPostalCode: '67890',
        billingCountry: 'Country',
        shippingFirstName: 'Other',
        shippingLastName: 'User',
        shippingAddressLine1: '456 Ave',
        shippingCity: 'City',
        shippingState: 'State',
        shippingPostalCode: '67890',
        shippingCountry: 'Country',
      });

      await orderRepository.save([userOrder, otherUserOrder]);
    });

    it('should return only user own orders', async () => {
      const response = await request(app.getHttpServer())
        .get('/orders/my-orders')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        status: 'success',
        statusCode: 200,
        message: 'My orders retrieved successfully',
        data: expect.arrayContaining([
          expect.objectContaining({
            userId: user.id,
            billingEmail: 'test@example.com',
          }),
        ]),
        meta: expect.objectContaining({
          total: 1,
        }),
      });

      // Ensure no other user's orders are returned
      response.body.data.forEach((order: any) => {
        expect(order.userId).toBe(user.id);
      });
    });
  });

  describe('/orders/stats (GET)', () => {
    let adminUser: User;
    let adminToken: string;

    beforeEach(async () => {
      adminUser = await createTestUser({ 
        email: 'admin@example.com', 
        role: UserRole.ADMIN 
      });
      adminToken = createAuthToken(adminUser);

      // Create test orders with different statuses
      const orders = [
        orderRepository.create({
          orderNumber: 'ORD240101001',
          subtotal: 100,
          total: 100,
          status: OrderStatus.PENDING,
          paymentStatus: PaymentStatus.PENDING,
          paymentMethod: PaymentMethod.CREDIT_CARD,
          userId: adminUser.id,
          billingFirstName: 'Test',
          billingLastName: 'User',
          billingEmail: 'test@example.com',
          billingAddressLine1: '123 St',
          billingCity: 'City',
          billingState: 'State',
          billingPostalCode: '12345',
          billingCountry: 'Country',
          shippingFirstName: 'Test',
          shippingLastName: 'User',
          shippingAddressLine1: '123 St',
          shippingCity: 'City',
          shippingState: 'State',
          shippingPostalCode: '12345',
          shippingCountry: 'Country',
        }),
        orderRepository.create({
          orderNumber: 'ORD240101002',
          subtotal: 200,
          total: 200,
          status: OrderStatus.DELIVERED,
          paymentStatus: PaymentStatus.PAID,
          paymentMethod: PaymentMethod.PAYPAL,
          userId: adminUser.id,
          billingFirstName: 'Test',
          billingLastName: 'User',
          billingEmail: 'test@example.com',
          billingAddressLine1: '123 St',
          billingCity: 'City',
          billingState: 'State',
          billingPostalCode: '12345',
          billingCountry: 'Country',
          shippingFirstName: 'Test',
          shippingLastName: 'User',
          shippingAddressLine1: '123 St',
          shippingCity: 'City',
          shippingState: 'State',
          shippingPostalCode: '12345',
          shippingCountry: 'Country',
        }),
      ];

      await orderRepository.save(orders);
    });

    it('should return order statistics for admin', async () => {
      const response = await request(app.getHttpServer())
        .get('/orders/stats')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        status: 'success',
        statusCode: 200,
        message: 'Order statistics retrieved successfully',
        data: expect.objectContaining({
          totalOrders: expect.any(Number),
          totalRevenue: expect.any(Number),
        }),
      });
    });
  });

  describe('/orders/:id (GET)', () => {
    let user: User;
    let otherUser: User;
    let adminUser: User;
    let userToken: string;
    let otherUserToken: string;
    let adminToken: string;
    let userOrder: Order;
    let otherUserOrder: Order;

    beforeEach(async () => {
      user = await createTestUser();
      otherUser = await createTestUser({ email: 'other@example.com' });
      adminUser = await createTestUser({ 
        email: 'admin@example.com', 
        role: UserRole.ADMIN 
      });
      userToken = createAuthToken(user);
      otherUserToken = createAuthToken(otherUser);
      adminToken = createAuthToken(adminUser);

      userOrder = await orderRepository.save(orderRepository.create({
        orderNumber: 'ORD240101001',
        subtotal: 199.98,
        total: 199.98,
        status: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.PENDING,
        paymentMethod: PaymentMethod.CREDIT_CARD,
        userId: user.id,
        billingFirstName: 'Test',
        billingLastName: 'User',
        billingEmail: 'test@example.com',
        billingAddressLine1: '123 St',
        billingCity: 'City',
        billingState: 'State',
        billingPostalCode: '12345',
        billingCountry: 'Country',
        shippingFirstName: 'Test',
        shippingLastName: 'User',
        shippingAddressLine1: '123 St',
        shippingCity: 'City',
        shippingState: 'State',
        shippingPostalCode: '12345',
        shippingCountry: 'Country',
      }));

      otherUserOrder = await orderRepository.save(orderRepository.create({
        orderNumber: 'ORD240101002',
        subtotal: 99.99,
        total: 99.99,
        status: OrderStatus.PROCESSING,
        paymentStatus: PaymentStatus.PAID,
        paymentMethod: PaymentMethod.PAYPAL,
        userId: otherUser.id,
        billingFirstName: 'Other',
        billingLastName: 'User',
        billingEmail: 'other@example.com',
        billingAddressLine1: '456 Ave',
        billingCity: 'City',
        billingState: 'State',
        billingPostalCode: '67890',
        billingCountry: 'Country',
        shippingFirstName: 'Other',
        shippingLastName: 'User',
        shippingAddressLine1: '456 Ave',
        shippingCity: 'City',
        shippingState: 'State',
        shippingPostalCode: '67890',
        shippingCountry: 'Country',
      }));
    });

    it('should return order by id for order owner', async () => {
      const response = await request(app.getHttpServer())
        .get(`/orders/${userOrder.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        status: 'success',
        statusCode: 200,
        message: 'Order retrieved successfully',
        data: expect.objectContaining({
          id: userOrder.id,
          orderNumber: userOrder.orderNumber,
          userId: user.id,
        }),
      });
    });

    it('should return order by id for admin', async () => {
      const response = await request(app.getHttpServer())
        .get(`/orders/${otherUserOrder.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        status: 'success',
        statusCode: 200,
        message: 'Order retrieved successfully',
        data: expect.objectContaining({
          id: otherUserOrder.id,
          userId: otherUser.id,
        }),
      });
    });

    it('should return 403 when user tries to access other user order', async () => {
      const response = await request(app.getHttpServer())
        .get(`/orders/${otherUserOrder.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);

      expect(response.body.status).toBe('fail');
      expect(response.body.statusCode).toBe(403);
    });
  });

  describe('/orders/:id/cancel (PATCH)', () => {
    let user: User;
    let adminUser: User;
    let userToken: string;
    let adminToken: string;
    let pendingOrder: Order;

    beforeEach(async () => {
      user = await createTestUser();
      adminUser = await createTestUser({ 
        email: 'admin@example.com', 
        role: UserRole.ADMIN 
      });
      userToken = createAuthToken(user);
      adminToken = createAuthToken(adminUser);

      pendingOrder = await orderRepository.save(orderRepository.create({
        orderNumber: 'ORD240101001',
        subtotal: 199.98,
        total: 199.98,
        status: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.PENDING,
        paymentMethod: PaymentMethod.CREDIT_CARD,
        userId: user.id,
        billingFirstName: 'Test',
        billingLastName: 'User',
        billingEmail: 'test@example.com',
        billingAddressLine1: '123 St',
        billingCity: 'City',
        billingState: 'State',
        billingPostalCode: '12345',
        billingCountry: 'Country',
        shippingFirstName: 'Test',
        shippingLastName: 'User',
        shippingAddressLine1: '123 St',
        shippingCity: 'City',
        shippingState: 'State',
        shippingPostalCode: '12345',
        shippingCountry: 'Country',
      }));
    });

    it('should allow user to cancel their own order', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/orders/${pendingOrder.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        status: 'success',
        statusCode: 200,
        message: 'Order cancelled successfully',
        data: expect.objectContaining({
          id: pendingOrder.id,
          status: OrderStatus.CANCELLED,
        }),
      });

      // Verify order was cancelled in database
      const cancelledOrder = await orderRepository.findOne({
        where: { id: pendingOrder.id },
      });
      expect(cancelledOrder.status).toBe(OrderStatus.CANCELLED);
    });

    it('should allow admin to cancel any order', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/orders/${pendingOrder.id}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.data.status).toBe(OrderStatus.CANCELLED);
    });
  });

  describe('/orders/:id (PATCH)', () => {
    let adminUser: User;
    let adminToken: string;
    let testOrder: Order;

    beforeEach(async () => {
      adminUser = await createTestUser({ 
        email: 'admin@example.com', 
        role: UserRole.ADMIN 
      });
      adminToken = createAuthToken(adminUser);

      testOrder = await orderRepository.save(orderRepository.create({
        orderNumber: 'ORD240101001',
        subtotal: 199.98,
        total: 199.98,
        status: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.PENDING,
        paymentMethod: PaymentMethod.CREDIT_CARD,
        userId: adminUser.id,
        billingFirstName: 'Test',
        billingLastName: 'User',
        billingEmail: 'test@example.com',
        billingAddressLine1: '123 St',
        billingCity: 'City',
        billingState: 'State',
        billingPostalCode: '12345',
        billingCountry: 'Country',
        shippingFirstName: 'Test',
        shippingLastName: 'User',
        shippingAddressLine1: '123 St',
        shippingCity: 'City',
        shippingState: 'State',
        shippingPostalCode: '12345',
        shippingCountry: 'Country',
      }));
    });

    it('should update order status for admin', async () => {
      const updateDto = {
        status: OrderStatus.PROCESSING,
        paymentStatus: PaymentStatus.PAID,
        trackingNumber: 'TRK123456',
      };

      const response = await request(app.getHttpServer())
        .patch(`/orders/${testOrder.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateDto)
        .expect(200);

      expect(response.body).toMatchObject({
        status: 'success',
        statusCode: 200,
        message: 'Order updated successfully',
        data: expect.objectContaining({
          id: testOrder.id,
          status: OrderStatus.PROCESSING,
          paymentStatus: PaymentStatus.PAID,
          trackingNumber: 'TRK123456',
        }),
      });
    });
  });
});
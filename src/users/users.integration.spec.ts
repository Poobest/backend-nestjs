import { User, UserRole } from './user.entity';
import { UsersModule } from './users.module';
import { AuthModule } from '../auth/auth.module';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import {
  IntegrationTestHelper,
  IntegrationTestContext,
  expectSuccessResponse,
  expectErrorResponse,
} from '../test/utils/integration-test.util';

describe('Users Integration Tests', () => {
  let context: IntegrationTestContext;

  beforeAll(async () => {
    context = await IntegrationTestHelper.createTestApp([
      UsersModule,
      AuthModule,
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

  describe('/users (GET)', () => {
    let adminUser: User;
    let adminToken: string;

    beforeEach(async () => {
      const { user, token } = await IntegrationTestHelper.createAdminWithAuth(context);
      adminUser = user;
      adminToken = token;

      // Create some test users for pagination
      await Promise.all([
        IntegrationTestHelper.createTestUser(context.dataSource, { email: 'user1@example.com', firstName: 'User', lastName: 'One' }),
        IntegrationTestHelper.createTestUser(context.dataSource, { email: 'user2@example.com', firstName: 'User', lastName: 'Two' }),
        IntegrationTestHelper.createTestUser(context.dataSource, { email: 'user3@example.com', firstName: 'John', lastName: 'Doe' }),
      ]);
    });

    it('should return paginated users for admin', async () => {
      const response = await context.request
        .get('/users?page=1&limit=10')
        .set('Authorization', `Bearer ${adminToken}`);

      expectSuccessResponse(response, 200);
      
      expect(response.body.data).toEqual(expect.arrayContaining([
        expect.objectContaining({
          email: expect.any(String),
          firstName: expect.any(String),
          lastName: expect.any(String),
          role: expect.any(String),
        }),
      ]));
      
      expect(response.body.meta).toMatchObject({
        page: 1,
        limit: 10,
        total: 4, // Including admin user
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      });
    });

    it('should filter users by search query', async () => {
      const response = await context.request
        .get('/users?search=john')
        .set('Authorization', `Bearer ${adminToken}`);

      expectSuccessResponse(response, 200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].firstName).toBe('John');
    });

    it('should return 403 for non-admin users', async () => {
      const { token: userToken } = await IntegrationTestHelper.createUserWithAuth(context, UserRole.USER);

      const response = await context.request
        .get('/users')
        .set('Authorization', `Bearer ${userToken}`);

      expectErrorResponse(response, 403);
    });

    it('should return 401 without authentication', async () => {
      const response = await context.request
        .get('/users');

      expectErrorResponse(response, 401);
    });
  });

  describe('/users/:id (GET)', () => {
    let adminUser: User;
    let testUser: User;
    let adminToken: string;

    beforeEach(async () => {
      const { user, token } = await IntegrationTestHelper.createAdminWithAuth(context);
      adminUser = user;
      adminToken = token;
      testUser = await IntegrationTestHelper.createTestUser(context.dataSource);
    });

    it('should return user by id for admin', async () => {
      const response = await context.request
        .get(`/users/${testUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expectSuccessResponse(response, 200);
      expect(response.body.data).toMatchObject({
        id: testUser.id,
        email: testUser.email,
        firstName: testUser.firstName,
        lastName: testUser.lastName,
        role: testUser.role,
        isActive: testUser.isActive,
      });
    });

    it('should return 404 for non-existent user', async () => {
      const response = await context.request
        .get('/users/00000000-0000-4000-8000-000000000000')
        .set('Authorization', `Bearer ${adminToken}`);

      expectErrorResponse(response, 404);
    });

    it('should return 403 for non-admin users', async () => {
      const { token: userToken } = await IntegrationTestHelper.createUserWithAuth(context, UserRole.USER);

      const response = await context.request
        .get(`/users/${testUser.id}`)
        .set('Authorization', `Bearer ${userToken}`);

      expectErrorResponse(response, 403);
    });
  });

  describe('/users/me (GET)', () => {
    let testUser: User;
    let userToken: string;

    beforeEach(async () => {
      const { user, token } = await IntegrationTestHelper.createUserWithAuth(context, UserRole.USER);
      testUser = user;
      userToken = token;
    });

    it('should return current user profile', async () => {
      const response = await context.request
        .get('/users/me')
        .set('Authorization', `Bearer ${userToken}`);

      expectSuccessResponse(response, 200);
      expect(response.body.data).toMatchObject({
        id: testUser.id,
        email: testUser.email,
        firstName: testUser.firstName,
        lastName: testUser.lastName,
        role: testUser.role,
      });
    });

    it('should return 401 without authentication', async () => {
      const response = await context.request
        .get('/users/me');

      expectErrorResponse(response, 401);
    });
  });

  describe('/users/:id (PUT)', () => {
    let adminUser: User;
    let testUser: User;
    let adminToken: string;

    beforeEach(async () => {
      const { user, token } = await IntegrationTestHelper.createAdminWithAuth(context);
      adminUser = user;
      adminToken = token;
      testUser = await IntegrationTestHelper.createTestUser(context.dataSource);
    });

    it('should update user for admin', async () => {
      const updateData = {
        firstName: 'Updated',
        lastName: 'Name',
      };

      const response = await context.request
        .put(`/users/${testUser.id}`)
        .send(updateData)
        .set('Authorization', `Bearer ${adminToken}`);

      expectSuccessResponse(response, 200);
      expect(response.body.data).toMatchObject({
        id: testUser.id,
        firstName: updateData.firstName,
        lastName: updateData.lastName,
      });

      // Verify user was updated in database
      const userRepository = context.dataSource.getRepository(User);
      const updatedUser = await userRepository.findOne({
        where: { id: testUser.id },
      });
      expect(updatedUser).toBeTruthy();
      expect(updatedUser!.firstName).toBe(updateData.firstName);
      expect(updatedUser!.lastName).toBe(updateData.lastName);
    });

    it('should return 404 for non-existent user', async () => {
      const response = await context.request
        .put('/users/00000000-0000-4000-8000-000000000000')
        .send({ firstName: 'Updated' })
        .set('Authorization', `Bearer ${adminToken}`);

      expectErrorResponse(response, 404);
    });

    it('should return 403 for non-admin users', async () => {
      const { token: userToken } = await IntegrationTestHelper.createUserWithAuth(context, UserRole.USER);

      const response = await context.request
        .put(`/users/${testUser.id}`)
        .send({ firstName: 'Updated' })
        .set('Authorization', `Bearer ${userToken}`);

      expectErrorResponse(response, 403);
    });
  });

  describe('/users/:id (DELETE)', () => {
    let adminUser: User;
    let testUser: User;
    let adminToken: string;

    beforeEach(async () => {
      const { user, token } = await IntegrationTestHelper.createAdminWithAuth(context);
      adminUser = user;
      adminToken = token;
      testUser = await IntegrationTestHelper.createTestUser(context.dataSource);
    });

    it('should delete user for admin', async () => {
      const response = await context.request
        .delete(`/users/${testUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expectSuccessResponse(response, 200);

      // Verify user was deleted from database
      const userRepository = context.dataSource.getRepository(User);
      const deletedUser = await userRepository.findOne({
        where: { id: testUser.id },
      });
      expect(deletedUser).toBeNull();
    });

    it('should return 404 for non-existent user', async () => {
      const response = await context.request
        .delete('/users/00000000-0000-4000-8000-000000000000')
        .set('Authorization', `Bearer ${adminToken}`);

      expectErrorResponse(response, 404);
    });

    it('should return 403 for non-admin users', async () => {
      const { token: userToken } = await IntegrationTestHelper.createUserWithAuth(context, UserRole.USER);

      const response = await context.request
        .delete(`/users/${testUser.id}`)
        .set('Authorization', `Bearer ${userToken}`);

      expectErrorResponse(response, 403);
    });
  });
});
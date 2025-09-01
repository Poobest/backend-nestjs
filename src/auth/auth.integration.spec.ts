import { AuthModule } from './auth.module';
import { UsersModule } from '../users/users.module';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import {
  IntegrationTestHelper,
  IntegrationTestContext,
  expectSuccessResponse,
  expectErrorResponse,
} from '../test/utils/integration-test.util';
import { User, UserRole } from '../users/user.entity';

describe('Auth Integration Tests', () => {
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

  describe('/auth/register (POST)', () => {
    it('should register a new user successfully', async () => {
      const registerDto = {
        email: 'newuser@example.com',
        firstName: 'New',
        lastName: 'User',
        password: 'password123',
      };

      const response = await context.request
        .post('/auth/register')
        .send(registerDto);

      expectSuccessResponse(response, 201);
      expect(response.body.data).toMatchObject({
        access_token: expect.any(String),
        user: {
          id: expect.any(String),
          email: registerDto.email,
          firstName: registerDto.firstName,
          lastName: registerDto.lastName,
          role: 'user',
        },
      });

      // Verify user was created in database
      const userRepository = context.dataSource.getRepository(User);
      const createdUser = await userRepository.findOne({
        where: { email: registerDto.email },
      });
      expect(createdUser).toBeTruthy();
      expect(createdUser!.email).toBe(registerDto.email);
    });

    it('should return 409 if email already exists', async () => {
      const registerDto = {
        email: 'existing@example.com',
        firstName: 'Existing',
        lastName: 'User',
        password: 'password123',
      };

      // Create user first
      await IntegrationTestHelper.createTestUser(context.dataSource, {
        email: registerDto.email,
        firstName: registerDto.firstName,
        lastName: registerDto.lastName,
      });

      const response = await context.request
        .post('/auth/register')
        .send(registerDto);

      expectErrorResponse(response, 409);
    });

    it('should return 422 for invalid input', async () => {
      const invalidDto = {
        email: 'invalid-email',
        firstName: '',
        lastName: '',
        password: '123', // Too short
      };

      const response = await context.request
        .post('/auth/register')
        .send(invalidDto);

      expectErrorResponse(response, 422);
      expect(response.body.errors).toBeDefined();
    });
  });

  describe('/auth/login (POST)', () => {
    let testUser: User;

    beforeEach(async () => {
      testUser = await IntegrationTestHelper.createTestUser(context.dataSource, {
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
        role: UserRole.USER,
        isActive: true,
      });
    });

    it('should login user with valid credentials', async () => {
      const loginDto = {
        email: 'test@example.com',
        password: 'password123',
      };

      const response = await context.request
        .post('/auth/login')
        .send(loginDto);

      expectSuccessResponse(response, 200);
      expect(response.body.data).toMatchObject({
        access_token: expect.any(String),
        user: {
          id: testUser.id,
          email: testUser.email,
          firstName: testUser.firstName,
          lastName: testUser.lastName,
          role: testUser.role,
        },
      });

      // Verify JWT token is valid
      const decoded = context.jwtService.verify(response.body.data.access_token);
      expect(decoded.email).toBe(testUser.email);
      expect(decoded.sub).toBe(testUser.id);
    });

    it('should return 401 for invalid credentials', async () => {
      const loginDto = {
        email: 'test@example.com',
        password: 'wrongpassword',
      };

      const response = await context.request
        .post('/auth/login')
        .send(loginDto)
;

      expectErrorResponse(response, 401);
    });

    it('should return 401 for non-existent user', async () => {
      const loginDto = {
        email: 'nonexistent@example.com',
        password: 'password123',
      };

      const response = await context.request
        .post('/auth/login')
        .send(loginDto)
;

      expectErrorResponse(response, 401);
    });

    it('should return 401 for inactive user', async () => {
      testUser.isActive = false;
      const userRepository = context.dataSource.getRepository(User);
      await userRepository.save(testUser);

      const loginDto = {
        email: 'test@example.com',
        password: 'password123',
      };

      const response = await context.request
        .post('/auth/login')
        .send(loginDto)
;

      expectErrorResponse(response, 401);
    });
  });

  describe('/auth/profile (GET)', () => {
    let testUser: User;
    let authToken: string;

    beforeEach(async () => {
      testUser = await IntegrationTestHelper.createTestUser(context.dataSource, {
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
        role: UserRole.USER,
        isActive: true,
      });

      authToken = IntegrationTestHelper.generateAuthToken(context.jwtService, testUser);
    });

    it('should return user profile with valid token', async () => {
      const response = await context.request
        .get('/auth/profile')
        .set('Authorization', `Bearer ${authToken}`);

      expectSuccessResponse(response, 200);
      expect(response.body.data).toMatchObject({
        id: testUser.id,
        email: testUser.email,
        firstName: testUser.firstName,
        lastName: testUser.lastName,
        role: testUser.role,
        isActive: testUser.isActive,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
    });

    it('should return 401 without authorization header', async () => {
      const response = await context.request
        .get('/auth/profile')
;

      expectErrorResponse(response, 401);
    });

    it('should return 401 with invalid token', async () => {
      const response = await context.request
        .get('/auth/profile')
        .set('Authorization', 'Bearer invalid.token.here')
;

      expectErrorResponse(response, 401);
    });

    it('should return 401 with expired token', async () => {
      const expiredToken = context.jwtService.sign(
        {
          email: testUser.email,
          sub: testUser.id,
          role: testUser.role,
        },
        { expiresIn: '-1h' } // Expired 1 hour ago
      );

      const response = await context.request
        .get('/auth/profile')
        .set('Authorization', `Bearer ${expiredToken}`)
;

      expectErrorResponse(response, 401);
    });
  });
});
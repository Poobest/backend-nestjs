import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ResponseBuilderService } from '../common/services/response-builder.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { createMockUser } from '../test/fixtures/user.fixture';
import { createMockRequest } from '../test/utils/test-db.util';
import { HttpStatus, ResponseStatus } from '../common/enums/http-status.enum';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: jest.Mocked<AuthService>;
  let responseBuilder: jest.Mocked<ResponseBuilderService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            login: jest.fn(),
            register: jest.fn(),
          },
        },
        {
          provide: ResponseBuilderService,
          useValue: {
            success: jest.fn(),
            created: jest.fn(),
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get(AuthService);
    responseBuilder = module.get(ResponseBuilderService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('login', () => {
    it('should login user with valid credentials', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'password123',
      };
      const mockUser = createMockUser({ email: loginDto.email });
      const mockToken = 'jwt.token.here';
      const loginResult = {
        access_token: mockToken,
        user: {
          id: mockUser.id,
          email: mockUser.email,
          firstName: mockUser.firstName,
          lastName: mockUser.lastName,
          role: mockUser.role,
          isActive: mockUser.isActive,
          createdAt: mockUser.createdAt,
          updatedAt: mockUser.updatedAt,
        },
      };
      const mockRequest = createMockRequest();
      const mockResponse = {
        status: ResponseStatus.SUCCESS as any,
        statusCode: 200,
        message: 'Login successful',
        data: loginResult,
        timestamp: '2023-01-01T00:00:00Z',
        path: '/auth/login',
      };

      authService.login.mockResolvedValue(loginResult);
      responseBuilder.success.mockReturnValue(mockResponse);

      const result = await controller.login(mockUser, mockRequest);

      expect(authService.login).toHaveBeenCalledWith(mockUser);
      expect(responseBuilder.success).toHaveBeenCalledWith(
        loginResult,
        'Login successful',
        HttpStatus.OK,
        mockRequest
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('register', () => {
    it('should register a new user', async () => {
      const registerDto: RegisterDto = {
        email: 'newuser@example.com',
        firstName: 'New',
        lastName: 'User',
        password: 'password123',
      };
      const mockUser = createMockUser({
        email: registerDto.email,
        firstName: registerDto.firstName,
        lastName: registerDto.lastName,
      });
      const mockToken = 'jwt.token.here';
      const registerResult = {
        access_token: mockToken,
        user: {
          id: mockUser.id,
          email: mockUser.email,
          firstName: mockUser.firstName,
          lastName: mockUser.lastName,
          role: mockUser.role,
          isActive: mockUser.isActive,
          createdAt: mockUser.createdAt,
          updatedAt: mockUser.updatedAt,
        },
      };
      const mockRequest = createMockRequest();
      const mockResponse = {
        status: ResponseStatus.SUCCESS as any,
        statusCode: 201,
        message: 'User registered successfully',
        data: registerResult,
        timestamp: '2023-01-01T00:00:00Z',
        path: '/auth/register',
      };

      authService.register.mockResolvedValue(registerResult);
      responseBuilder.created.mockReturnValue(mockResponse);

      const result = await controller.register(registerDto, mockRequest);

      expect(authService.register).toHaveBeenCalledWith(registerDto);
      expect(responseBuilder.created).toHaveBeenCalledWith(
        registerResult,
        'User registered successfully',
        mockRequest
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('getProfile', () => {
    it('should return user profile', async () => {
      const mockUser = createMockUser();
      const mockRequest = createMockRequest({ user: mockUser });
      const profileResult = {
        id: mockUser.id,
        email: mockUser.email,
        firstName: mockUser.firstName,
        lastName: mockUser.lastName,
        role: mockUser.role,
        isActive: mockUser.isActive,
        createdAt: mockUser.createdAt,
        updatedAt: mockUser.updatedAt,
      };
      const mockResponse = {
        status: ResponseStatus.SUCCESS as any,
        statusCode: 200,
        message: 'Profile retrieved successfully',
        data: profileResult,
        timestamp: '2023-01-01T00:00:00Z',
        path: '/auth/profile',
      };

      responseBuilder.success.mockReturnValue(mockResponse);

      const result = await controller.getProfile(mockUser, mockRequest);

      // getProfile doesn't call authService, it just returns the current user without password
      expect(responseBuilder.success).toHaveBeenCalledWith(
        profileResult,
        'Profile retrieved successfully',
        HttpStatus.OK,
        mockRequest
      );
      expect(result).toEqual(mockResponse);
    });
  });

});
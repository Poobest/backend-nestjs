import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { ResponseBuilderService } from '../common/services/response-builder.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { createMockUser, createMockUserArray } from '../test/fixtures/user.fixture';
import { createMockRequest } from '../test/utils/test-db.util';
import { HttpStatus } from '../common/enums/http-status.enum';

describe('UsersController', () => {
  let controller: UsersController;
  let usersService: jest.Mocked<UsersService>;
  let responseBuilder: jest.Mocked<ResponseBuilderService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: {
            findAllPaginated: jest.fn(),
            findById: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
          },
        },
        {
          provide: ResponseBuilderService,
          useValue: {
            paginated: jest.fn(),
            success: jest.fn(),
            notFound: jest.fn(),
            noContent: jest.fn(),
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<UsersController>(UsersController);
    usersService = module.get(UsersService);
    responseBuilder = module.get(ResponseBuilderService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return paginated users', async () => {
      const query = { page: 1, limit: 10 };
      const mockUsers = createMockUserArray(5);
      const total = 5;
      const mockRequest = createMockRequest();
      const serviceResult = { users: mockUsers, total };
      const mockResponse = {
        status: 'success' as any,
        statusCode: 200,
        message: 'Users retrieved successfully',
        data: mockUsers,
        meta: {
          page: 1,
          limit: 10,
          total: 5,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
        timestamp: new Date().toISOString(),
        path: '/users',
        requestId: 'test-id',
      };

      usersService.findAllPaginated.mockResolvedValue(serviceResult);
      responseBuilder.paginated.mockReturnValue(mockResponse);

      const result = await controller.findAll(query, mockRequest);

      expect(usersService.findAllPaginated).toHaveBeenCalledWith(query);
      expect(responseBuilder.paginated).toHaveBeenCalledWith(
        mockUsers,
        1,
        10,
        5,
        'Users retrieved successfully',
        mockRequest
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('findOne', () => {
    it('should return a user by id', async () => {
      const userId = 'user-1';
      const mockUser = createMockUser({ id: userId });
      const mockRequest = createMockRequest();
      const mockResponse = {
        status: 'success' as any,
        statusCode: 200,
        message: 'User retrieved successfully',
        data: { 
          id: mockUser.id,
          email: mockUser.email,
          firstName: mockUser.firstName,
          lastName: mockUser.lastName,
          role: mockUser.role,
          isActive: mockUser.isActive,
          createdAt: mockUser.createdAt,
          updatedAt: mockUser.updatedAt,
        },
        timestamp: new Date().toISOString(),
        path: '/users/user-1',
        requestId: 'test-id',
      };

      usersService.findById.mockResolvedValue(mockUser);
      responseBuilder.success.mockReturnValue(mockResponse);

      const result = await controller.findOne(userId, mockRequest);

      expect(usersService.findById).toHaveBeenCalledWith(userId);
      expect(responseBuilder.success).toHaveBeenCalledWith(
        expect.objectContaining({
          id: mockUser.id,
          email: mockUser.email,
          firstName: mockUser.firstName,
          lastName: mockUser.lastName,
          role: mockUser.role,
        }),
        'User retrieved successfully',
        HttpStatus.OK,
        mockRequest
      );
      expect(result).toEqual(mockResponse);
    });

    it('should return 404 when user not found', async () => {
      const userId = 'non-existent-id';
      const mockRequest = createMockRequest();
      const mockResponse = {
        status: 'fail' as any,
        statusCode: 404,
        message: 'User not found',
        data: null,
        timestamp: new Date().toISOString(),
        path: '/users/non-existent-id',
        requestId: 'test-id',
      };

      usersService.findById.mockResolvedValue(null);
      responseBuilder.notFound.mockReturnValue(mockResponse);

      const result = await controller.findOne(userId, mockRequest);

      expect(usersService.findById).toHaveBeenCalledWith(userId);
      expect(responseBuilder.notFound).toHaveBeenCalledWith('User not found', mockRequest);
      expect(result).toEqual(mockResponse);
    });
  });

  describe('update', () => {
    it('should update a user', async () => {
      const userId = 'user-1';
      const updateData = { firstName: 'Updated', lastName: 'Name' };
      const mockUser = createMockUser({ id: userId, ...updateData });
      const mockRequest = createMockRequest();
      const mockResponse = {
        status: 'success' as any,
        statusCode: 200,
        message: 'User updated successfully',
        data: {
          id: mockUser.id,
          email: mockUser.email,
          firstName: mockUser.firstName,
          lastName: mockUser.lastName,
          role: mockUser.role,
          isActive: mockUser.isActive,
          createdAt: mockUser.createdAt,
          updatedAt: mockUser.updatedAt,
        },
        timestamp: new Date().toISOString(),
        path: '/users/user-1',
        requestId: 'test-id',
      };

      usersService.update.mockResolvedValue(mockUser);
      responseBuilder.success.mockReturnValue(mockResponse);

      const result = await controller.update(userId, updateData, mockRequest);

      expect(usersService.update).toHaveBeenCalledWith(userId, updateData);
      expect(responseBuilder.success).toHaveBeenCalledWith(
        expect.objectContaining({
          id: mockUser.id,
          firstName: 'Updated',
          lastName: 'Name',
        }),
        'User updated successfully',
        HttpStatus.OK,
        mockRequest
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('remove', () => {
    it('should remove a user', async () => {
      const userId = 'user-1';
      const mockRequest = createMockRequest();
      const mockResponse = {
        status: 'success' as any,
        statusCode: 204,
        message: 'User deleted successfully',
        data: null,
        timestamp: new Date().toISOString(),
        path: '/users/user-1',
        requestId: 'test-id',
      };

      usersService.remove.mockResolvedValue(undefined);
      responseBuilder.noContent.mockReturnValue(mockResponse);

      const result = await controller.remove(userId, mockRequest);

      expect(usersService.remove).toHaveBeenCalledWith(userId);
      expect(responseBuilder.noContent).toHaveBeenCalledWith(
        'User deleted successfully',
        mockRequest
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('getMe', () => {
    it('should return current user profile', () => {
      const mockUser = createMockUser();
      const mockRequest = createMockRequest();
      const mockResponse = {
        status: 'success' as any,
        statusCode: 200,
        message: 'Current user profile retrieved successfully',
        data: {
          id: mockUser.id,
          email: mockUser.email,
          firstName: mockUser.firstName,
          lastName: mockUser.lastName,
          role: mockUser.role,
          isActive: mockUser.isActive,
          createdAt: mockUser.createdAt,
          updatedAt: mockUser.updatedAt,
        },
        timestamp: new Date().toISOString(),
        path: '/users/me',
        requestId: 'test-id',
      };

      responseBuilder.success.mockReturnValue(mockResponse);

      const result = controller.getMe(mockUser, mockRequest);

      expect(responseBuilder.success).toHaveBeenCalledWith(
        expect.objectContaining({
          id: mockUser.id,
          email: mockUser.email,
          firstName: mockUser.firstName,
          lastName: mockUser.lastName,
          role: mockUser.role,
        }),
        'Current user profile retrieved successfully',
        HttpStatus.OK,
        mockRequest
      );
      expect(result).toEqual(mockResponse);
    });

    it('should exclude password from response', () => {
      const mockUser = createMockUser({ password: 'hashedPassword' });
      const mockRequest = createMockRequest();

      responseBuilder.success.mockReturnValue({} as any);

      controller.getMe(mockUser, mockRequest);

      expect(responseBuilder.success).toHaveBeenCalledWith(
        expect.not.objectContaining({ password: 'hashedPassword' }),
        expect.any(String),
        expect.any(Number),
        expect.any(Object)
      );
    });
  });
});
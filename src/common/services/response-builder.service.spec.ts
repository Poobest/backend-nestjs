import { Test, TestingModule } from '@nestjs/testing';
import { ResponseBuilderService } from './response-builder.service';
import { HttpStatus, ResponseStatus } from '../enums/http-status.enum';
import { createMockRequest } from '../../test/utils/test-db.util';

describe('ResponseBuilderService', () => {
  let service: ResponseBuilderService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ResponseBuilderService],
    }).compile();

    service = module.get<ResponseBuilderService>(ResponseBuilderService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('success', () => {
    it('should build a success response', () => {
      const data = { id: 1, name: 'Test' };
      const message = 'Success message';
      const request = createMockRequest();

      const response = service.success(data, message, HttpStatus.OK, request);

      expect(response).toEqual({
        status: ResponseStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        message,
        data,
        meta: undefined,
        timestamp: expect.any(String),
        path: '/test',
        requestId: expect.any(String),
      });
    });

    it('should use default message when not provided', () => {
      const data = { id: 1 };
      const request = createMockRequest();

      const response = service.success(data, undefined, HttpStatus.OK, request);

      expect(response.message).toBe('Request successful');
    });

    it('should include pagination metadata', () => {
      const data = [{ id: 1 }, { id: 2 }];
      const meta = {
        page: 1,
        limit: 10,
        total: 2,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      };
      const request = createMockRequest();

      const response = service.success(data, 'Success', HttpStatus.OK, request, meta);

      expect(response.meta).toEqual(meta);
    });
  });

  describe('successWithPagination', () => {
    it('should build a paginated success response', () => {
      const data = [{ id: 1 }, { id: 2 }];
      const message = 'Retrieved items';
      const request = createMockRequest();
      const paginationMeta = {
        page: 1,
        limit: 10,
        total: 2,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      };

      const response = service.successWithPagination(data, message, request, paginationMeta);

      expect(response).toEqual({
        status: ResponseStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        message,
        data,
        meta: paginationMeta,
        timestamp: expect.any(String),
        path: '/test',
        requestId: expect.any(String),
      });
    });
  });

  describe('created', () => {
    it('should build a created response', () => {
      const data = { id: 1, name: 'New Item' };
      const message = 'Created successfully';
      const request = createMockRequest();

      const response = service.created(data, message, request);

      expect(response).toEqual({
        status: ResponseStatus.SUCCESS,
        statusCode: HttpStatus.CREATED,
        message,
        data,
        meta: undefined,
        timestamp: expect.any(String),
        path: '/test',
        requestId: expect.any(String),
      });
    });
  });

  describe('error', () => {
    it('should build an error response', () => {
      const message = 'Something went wrong';
      const statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      const request = createMockRequest();

      const response = service.error(message, statusCode, request);

      expect(response).toEqual({
        status: ResponseStatus.ERROR,
        statusCode,
        message,
        data: null,
        errors: undefined,
        timestamp: expect.any(String),
        path: '/test',
        requestId: expect.any(String),
      });
    });

    it('should include stack trace in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      const message = 'Error message';
      const statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      const request = createMockRequest();
      const stack = 'Error stack trace';

      const response = service.error(message, statusCode, request, undefined, stack);

      expect(response.stack).toBe(stack);

      process.env.NODE_ENV = originalEnv;
    });

    it('should not include stack trace in production', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const message = 'Error message';
      const statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      const request = createMockRequest();
      const stack = 'Error stack trace';

      const response = service.error(message, statusCode, request, undefined, stack);

      expect(response.stack).toBeUndefined();

      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('badRequest', () => {
    it('should build a bad request response', () => {
      const message = 'Invalid input';
      const request = createMockRequest();
      const errors = [{ field: 'name', message: 'Name is required' }];

      const response = service.badRequest(message, request, errors);

      expect(response).toEqual({
        status: ResponseStatus.FAIL,
        statusCode: HttpStatus.BAD_REQUEST,
        message,
        data: null,
        errors,
        timestamp: expect.any(String),
        path: '/test',
        requestId: expect.any(String),
      });
    });
  });

  describe('notFound', () => {
    it('should build a not found response', () => {
      const message = 'Resource not found';
      const request = createMockRequest();

      const response = service.notFound(message, request);

      expect(response).toEqual({
        status: ResponseStatus.FAIL,
        statusCode: HttpStatus.NOT_FOUND,
        message,
        data: null,
        errors: undefined,
        timestamp: expect.any(String),
        path: '/test',
        requestId: expect.any(String),
      });
    });
  });

  describe('unauthorized', () => {
    it('should build an unauthorized response', () => {
      const message = 'Unauthorized access';
      const request = createMockRequest();

      const response = service.unauthorized(message, request);

      expect(response).toEqual({
        status: ResponseStatus.FAIL,
        statusCode: HttpStatus.UNAUTHORIZED,
        message,
        data: null,
        errors: undefined,
        timestamp: expect.any(String),
        path: '/test',
        requestId: expect.any(String),
      });
    });
  });

  describe('forbidden', () => {
    it('should build a forbidden response', () => {
      const message = 'Access forbidden';
      const request = createMockRequest();

      const response = service.forbidden(message, request);

      expect(response).toEqual({
        status: ResponseStatus.FAIL,
        statusCode: HttpStatus.FORBIDDEN,
        message,
        data: null,
        errors: undefined,
        timestamp: expect.any(String),
        path: '/test',
        requestId: expect.any(String),
      });
    });
  });
});
import { Test, TestingModule } from '@nestjs/testing';
import { TransformResponseInterceptor } from './transform-response.interceptor';
import { ResponseBuilderService } from '../services/response-builder.service';
import { ExecutionContext, CallHandler } from '@nestjs/common';
import { of } from 'rxjs';
import { createMockRequest } from '../../test/utils/test-db.util';
import { HttpStatus, ResponseStatus } from '../enums/http-status.enum';
import { SuccessResponse } from '../types/api-response.type';

describe('TransformResponseInterceptor', () => {
  let interceptor: TransformResponseInterceptor<any>;
  let responseBuilder: jest.Mocked<ResponseBuilderService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransformResponseInterceptor,
        {
          provide: ResponseBuilderService,
          useValue: {
            success: jest.fn(),
          },
        },
      ],
    }).compile();

    interceptor = module.get<TransformResponseInterceptor<any>>(
      TransformResponseInterceptor,
    );
    responseBuilder = module.get(ResponseBuilderService);
  });

  const createMockExecutionContext = (request: any = createMockRequest()) =>
    ({
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => ({}),
      }),
    }) as ExecutionContext;

  const createMockCallHandler = (data: any) =>
    ({
      handle: () => of(data),
    }) as CallHandler;

  it('should be defined', () => {
    expect(interceptor).toBeDefined();
  });

  describe('intercept', () => {
    it('should transform response data using ResponseBuilderService', (done) => {
      const responseData = { id: 1, name: 'Test' };
      const mockRequest = createMockRequest();
      const mockContext = createMockExecutionContext(mockRequest);
      const mockHandler = createMockCallHandler(responseData);
      const mockTransformedResponse: SuccessResponse<typeof responseData> = {
        status: ResponseStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        message: 'Success',
        data: responseData,
        timestamp: new Date().toISOString(),
        path: '/test',
        requestId: 'test-request-id',
      };

      responseBuilder.success.mockReturnValue(mockTransformedResponse);

      interceptor.intercept(mockContext, mockHandler).subscribe({
        next: (result) => {
          expect(responseBuilder.success).toHaveBeenCalledWith(
            responseData,
            'Success',
            HttpStatus.OK,
            mockRequest,
          );
          expect(result).toEqual(mockTransformedResponse);
          done();
        },
      });
    });

    it('should handle null response data', (done) => {
      const responseData = null;
      const mockRequest = createMockRequest();
      const mockContext = createMockExecutionContext(mockRequest);
      const mockHandler = createMockCallHandler(responseData);
      const mockTransformedResponse: SuccessResponse<typeof responseData> = {
        status: ResponseStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        message: 'Success',
        data: null,
        timestamp: new Date().toISOString(),
        path: '/test',
        requestId: 'test-request-id',
      };

      responseBuilder.success.mockReturnValue(mockTransformedResponse);

      interceptor.intercept(mockContext, mockHandler).subscribe({
        next: (result) => {
          expect(responseBuilder.success).toHaveBeenCalledWith(
            null,
            'Success',
            HttpStatus.OK,
            mockRequest,
          );
          expect(result).toEqual(mockTransformedResponse);
          done();
        },
      });
    });

    it('should handle undefined response data', (done) => {
      const responseData = undefined;
      const mockRequest = createMockRequest();
      const mockContext = createMockExecutionContext(mockRequest);
      const mockHandler = createMockCallHandler(responseData);
      const mockTransformedResponse: SuccessResponse<typeof responseData> = {
        status: ResponseStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        message: 'Success',
        data: undefined,
        timestamp: new Date().toISOString(),
        path: '/test',
        requestId: 'test-request-id',
      };

      responseBuilder.success.mockReturnValue(mockTransformedResponse);

      interceptor.intercept(mockContext, mockHandler).subscribe({
        next: (result) => {
          expect(responseBuilder.success).toHaveBeenCalledWith(
            undefined,
            'Success',
            HttpStatus.OK,
            mockRequest,
          );
          expect(result).toEqual(mockTransformedResponse);
          done();
        },
      });
    });

    it('should handle array response data', (done) => {
      const responseData = [{ id: 1 }, { id: 2 }];
      const mockRequest = createMockRequest();
      const mockContext = createMockExecutionContext(mockRequest);
      const mockHandler = createMockCallHandler(responseData);
      const mockTransformedResponse: SuccessResponse<typeof responseData> = {
        status: ResponseStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        message: 'Success',
        data: responseData,
        timestamp: new Date().toISOString(),
        path: '/test',
        requestId: 'test-request-id',
      };

      responseBuilder.success.mockReturnValue(mockTransformedResponse);

      interceptor.intercept(mockContext, mockHandler).subscribe({
        next: (result) => {
          expect(responseBuilder.success).toHaveBeenCalledWith(
            responseData,
            'Success',
            HttpStatus.OK,
            mockRequest,
          );
          expect(result).toEqual(mockTransformedResponse);
          done();
        },
      });
    });

    it('should handle complex object response data', (done) => {
      const responseData = {
        user: { id: 1, name: 'John' },
        meta: { total: 1, page: 1 },
      };
      const mockRequest = createMockRequest();
      const mockContext = createMockExecutionContext(mockRequest);
      const mockHandler = createMockCallHandler(responseData);
      const mockTransformedResponse: SuccessResponse<typeof responseData> = {
        status: ResponseStatus.SUCCESS,
        statusCode: HttpStatus.OK,
        message: 'Success',
        data: responseData,
        timestamp: new Date().toISOString(),
        path: '/test',
        requestId: 'test-request-id',
      };

      responseBuilder.success.mockReturnValue(mockTransformedResponse);

      interceptor.intercept(mockContext, mockHandler).subscribe({
        next: (result) => {
          expect(responseBuilder.success).toHaveBeenCalledWith(
            responseData,
            'Success',
            HttpStatus.OK,
            mockRequest,
          );
          expect(result).toEqual(mockTransformedResponse);
          done();
        },
      });
    });

    it('should pass correct request object to ResponseBuilderService', (done) => {
      const responseData = { test: true };
      const mockRequest = createMockRequest({
        url: '/custom/path',
        method: 'POST',
        headers: { 'custom-header': 'value' },
      });
      const mockContext = createMockExecutionContext(mockRequest);
      const mockHandler = createMockCallHandler(responseData);

      responseBuilder.success.mockReturnValue({} as any);

      interceptor.intercept(mockContext, mockHandler).subscribe({
        next: () => {
          expect(responseBuilder.success).toHaveBeenCalledWith(
            responseData,
            'Success',
            HttpStatus.OK,
            mockRequest,
          );
          done();
        },
      });
    });
  });
});

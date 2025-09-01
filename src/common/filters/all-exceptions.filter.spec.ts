import { Test, TestingModule } from '@nestjs/testing';
import { AllExceptionsFilter } from './all-exceptions.filter';
import { ResponseBuilderService } from '../services/response-builder.service';
import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import {
  createMockRequest,
  createMockResponse,
} from '../../test/utils/test-db.util';
import { ErrorResponse } from '../types/api-response.type';
import { ResponseStatus } from '../enums/http-status.enum';

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;
  let responseBuilder: jest.Mocked<ResponseBuilderService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AllExceptionsFilter,
        {
          provide: ResponseBuilderService,
          useValue: {
            error: jest.fn(),
            badRequest: jest.fn(),
            unauthorized: jest.fn(),
            forbidden: jest.fn(),
            notFound: jest.fn(),
            internalServerError: jest.fn(),
          },
        },
      ],
    }).compile();

    filter = module.get<AllExceptionsFilter>(AllExceptionsFilter);
    responseBuilder = module.get(ResponseBuilderService);
  });

  const createMockArgumentsHost = (
    request: any = createMockRequest(),
    response: any = createMockResponse(),
  ) =>
    ({
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => response,
      }),
    }) as ArgumentsHost;

  it('should be defined', () => {
    expect(filter).toBeDefined();
  });

  describe('catch', () => {
    it('should handle HttpException with status code', () => {
      const exception = new HttpException(
        'Bad Request',
        HttpStatus.BAD_REQUEST,
      );
      const mockRequest = createMockRequest();
      const mockResponse = createMockResponse();
      const host = createMockArgumentsHost(mockRequest, mockResponse);
      const mockErrorResponse = {
        status: 'fail' as any,
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'Bad Request',
        data: null,
        timestamp: new Date().toISOString(),
        path: '/test',
        requestId: 'test-id',
      };

      responseBuilder.error.mockReturnValue(mockErrorResponse);

      filter.catch(exception, host);

      expect(responseBuilder.error).toHaveBeenCalledWith(
        'Bad Request',
        HttpStatus.BAD_REQUEST,
        mockRequest,
        undefined,
        undefined,
      );
      expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
      expect(mockResponse.json).toHaveBeenCalledWith(mockErrorResponse);
    });

    it('should handle HttpException with validation errors', () => {
      // class-validator format
      const exception = new HttpException(
        { message: ['email should not be empty', 'password must be at least 8 characters'] },
        HttpStatus.BAD_REQUEST,
      );
      const mockRequest = createMockRequest();
      const mockResponse = createMockResponse();
      const host = createMockArgumentsHost(mockRequest, mockResponse);
      const mockErrorResponse: ErrorResponse = {
        message: 'Validation failed',
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        status: ResponseStatus.ERROR,
        data: null,
        timestamp: '',
        path: '',
        errors: undefined,
      };

      responseBuilder.error.mockReturnValue(mockErrorResponse);

      filter.catch(exception, host);

      expect(responseBuilder.error).toHaveBeenCalledWith(
        'Validation failed',
        HttpStatus.BAD_REQUEST,
        mockRequest,
        expect.any(Array),
        undefined,
      );
      expect(mockResponse.status).toHaveBeenCalledWith(
        HttpStatus.BAD_REQUEST,
      );
      expect(mockResponse.json).toHaveBeenCalledWith(mockErrorResponse);
    });

    it('should handle 401 Unauthorized HttpException', () => {
      const exception = new HttpException(
        'Unauthorized',
        HttpStatus.UNAUTHORIZED,
      );
      const mockRequest = createMockRequest();
      const mockResponse = createMockResponse();
      const host = createMockArgumentsHost(mockRequest, mockResponse);
      const mockErrorResponse: ErrorResponse = {
        message: 'Unauthorized',
        statusCode: HttpStatus.UNAUTHORIZED,
        status: ResponseStatus.ERROR,
        data: null,
        timestamp: '',
        path: '',
      };

      responseBuilder.error.mockReturnValue(mockErrorResponse);

      filter.catch(exception, host);

      expect(responseBuilder.error).toHaveBeenCalledWith(
        'Unauthorized',
        HttpStatus.UNAUTHORIZED,
        mockRequest,
        undefined,
        undefined,
      );
      expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.UNAUTHORIZED);
    });

    it('should handle 403 Forbidden HttpException', () => {
      const exception = new HttpException('Forbidden', HttpStatus.FORBIDDEN);
      const mockRequest = createMockRequest();
      const mockResponse = createMockResponse();
      const host = createMockArgumentsHost(mockRequest, mockResponse);
      const mockErrorResponse: ErrorResponse = {
        message: 'Forbidden',
        statusCode: HttpStatus.FORBIDDEN,
        status: ResponseStatus.ERROR,
        data: null,
        timestamp: '',
        path: '',
      };

      responseBuilder.error.mockReturnValue(mockErrorResponse);

      filter.catch(exception, host);

      expect(responseBuilder.error).toHaveBeenCalledWith(
        'Forbidden',
        HttpStatus.FORBIDDEN,
        mockRequest,
        undefined,
        undefined,
      );
      expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.FORBIDDEN);
    });

    it('should handle 404 Not Found HttpException', () => {
      const exception = new HttpException('Not Found', HttpStatus.NOT_FOUND);
      const mockRequest = createMockRequest();
      const mockResponse = createMockResponse();
      const host = createMockArgumentsHost(mockRequest, mockResponse);
      const mockErrorResponse: ErrorResponse = {
        message: 'Not Found',
        statusCode: HttpStatus.NOT_FOUND,
        status: ResponseStatus.ERROR,
        data: null,
        timestamp: '',
        path: '',
      };

      responseBuilder.error.mockReturnValue(mockErrorResponse);

      filter.catch(exception, host);

      expect(responseBuilder.error).toHaveBeenCalledWith(
        'Not Found',
        HttpStatus.NOT_FOUND,
        mockRequest,
        undefined,
        undefined,
      );
      expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    });

    it('should handle generic Error as Internal Server Error', () => {
      const exception = new Error('Something went wrong');
      const mockRequest = createMockRequest();
      const mockResponse = createMockResponse();
      const host = createMockArgumentsHost(mockRequest, mockResponse);
      const mockErrorResponse: ErrorResponse = {
        message: 'Internal Server Error',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        status: ResponseStatus.ERROR,
        data: null,
        timestamp: '',
        path: '',
      };

      responseBuilder.internalServerError.mockReturnValue(mockErrorResponse);

      filter.catch(exception, host);

      expect(responseBuilder.internalServerError).toHaveBeenCalledWith(
        'Something went wrong',
        mockRequest,
        exception.stack,
      );
      expect(mockResponse.status).toHaveBeenCalledWith(
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
      expect(mockResponse.json).toHaveBeenCalledWith(mockErrorResponse);
    });

    it('should handle non-Error exceptions', () => {
      const exception = 'String error';
      const mockRequest = createMockRequest();
      const mockResponse = createMockResponse();
      const host = createMockArgumentsHost(mockRequest, mockResponse);
      const mockErrorResponse: ErrorResponse = {
        message: 'Internal Server Error',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        status: ResponseStatus.ERROR,
        data: null,
        timestamp: '',
        path: '',
      };

      responseBuilder.internalServerError.mockReturnValue(mockErrorResponse);

      filter.catch(exception, host);

      expect(responseBuilder.internalServerError).toHaveBeenCalledWith(
        'Unknown error occurred',
        mockRequest,
      );
      expect(mockResponse.status).toHaveBeenCalledWith(
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    });

    it('should extract message from HttpException response object', () => {
      const exception = new HttpException(
        { message: ['Email is invalid', 'Password is too short'] },
        HttpStatus.BAD_REQUEST,
      );
      const mockRequest = createMockRequest();
      const mockResponse = createMockResponse();
      const host = createMockArgumentsHost(mockRequest, mockResponse);

      filter.catch(exception, host);

      expect(responseBuilder.error).toHaveBeenCalledWith(
        'Validation failed',
        HttpStatus.BAD_REQUEST,
        mockRequest,
        expect.any(Array),
        undefined,
      );
    });

    it('should use default message when HttpException message is not extractable', () => {
      // const exception = new HttpException(null, HttpStatus.BAD_REQUEST);
      const exception = new HttpException('', HttpStatus.BAD_REQUEST);
      const mockRequest = createMockRequest();
      const mockResponse = createMockResponse();
      const host = createMockArgumentsHost(mockRequest, mockResponse);

      filter.catch(exception, host);

      expect(responseBuilder.error).toHaveBeenCalledWith(
        '',
        HttpStatus.BAD_REQUEST,
        mockRequest,
        undefined,
        undefined,
      );
    });
  });
});

import { RequestIdMiddleware } from './request-id.middleware';
import {
  createMockRequest,
  createMockResponse,
} from '../../test/utils/test-db.util';

describe('RequestIdMiddleware', () => {
  let middleware: RequestIdMiddleware;

  beforeEach(() => {
    middleware = new RequestIdMiddleware();
  });

  it('should be defined', () => {
    expect(middleware).toBeDefined();
  });

  describe('use', () => {
    it('should generate and assign request ID to request object', () => {
      const mockRequest = createMockRequest();
      const mockResponse = createMockResponse();
      const mockNext = jest.fn();

      middleware.use(mockRequest, mockResponse, mockNext);

      expect(mockRequest.requestId).toBeDefined();
      expect(typeof mockRequest.requestId).toBe('string');
      expect(mockRequest.requestId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
      expect(mockNext).toHaveBeenCalledTimes(1);
    });

    it('should use existing request ID if present in headers', () => {
      const existingRequestId = 'existing-request-id-12345';
      const mockRequest = createMockRequest({
        headers: {
          'x-request-id': existingRequestId,
        },
      });
      const mockResponse = createMockResponse();
      const mockNext = jest.fn();

      middleware.use(mockRequest, mockResponse, mockNext);

      expect(mockRequest.requestId).toBe(existingRequestId);
      expect(mockNext).toHaveBeenCalledTimes(1);
    });

    it('should set response header with request ID', () => {
      const mockRequest = createMockRequest();
      const mockResponse = createMockResponse();
      const mockNext = jest.fn();

      mockResponse.setHeader = jest.fn();

      middleware.use(mockRequest, mockResponse, mockNext);

      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'x-request-id',
        mockRequest.requestId,
      );
      expect(mockNext).toHaveBeenCalledTimes(1);
    });

    it('should generate different request IDs for different requests', () => {
      const mockRequest1 = createMockRequest();
      const mockRequest2 = createMockRequest();
      const mockResponse = createMockResponse();
      const mockNext = jest.fn();

      middleware.use(mockRequest1, mockResponse, mockNext);
      middleware.use(mockRequest2, mockResponse, mockNext);

      expect(mockRequest1.requestId).toBeDefined();
      expect(mockRequest2.requestId).toBeDefined();
      expect(mockRequest1.requestId).not.toBe(mockRequest2.requestId);
    });

    it('should handle different case request ID header', () => {
      const existingRequestId = 'case-insensitive-id';
      const mockRequest = createMockRequest({
        headers: {
          'X-Request-ID': existingRequestId, // Capital letters
        },
      });
      const mockResponse = createMockResponse();
      const mockNext = jest.fn();

      middleware.use(mockRequest, mockResponse, mockNext);

      // Since Express normalizes headers to lowercase, this should generate a new ID
      expect(mockRequest.requestId).toBeDefined();
      expect(typeof mockRequest.requestId).toBe('string');
    });

    it('should handle empty request ID header by generating new one', () => {
      const mockRequest = createMockRequest({
        headers: {
          'x-request-id': '', // Empty string
        },
      });
      const mockResponse = createMockResponse();
      const mockNext = jest.fn();

      middleware.use(mockRequest, mockResponse, mockNext);

      expect(mockRequest.requestId).toBeDefined();
      expect(mockRequest.requestId).not.toBe('');
      expect(typeof mockRequest.requestId).toBe('string');
    });

    it('should handle null request ID header by generating new one', () => {
      const mockRequest = createMockRequest({
        headers: {
          'x-request-id': null, // Null value
        },
      });
      const mockResponse = createMockResponse();
      const mockNext = jest.fn();

      middleware.use(mockRequest, mockResponse, mockNext);

      expect(mockRequest.requestId).toBeDefined();
      expect(mockRequest.requestId).not.toBeNull();
      expect(typeof mockRequest.requestId).toBe('string');
    });

    it('should call next function after setting request ID', () => {
      const mockRequest = createMockRequest();
      const mockResponse = createMockResponse();
      const mockNext = jest.fn();

      middleware.use(mockRequest, mockResponse, mockNext);

      expect(mockNext).toHaveBeenCalledTimes(1);
      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should work with response object that does not have setHeader method', () => {
      const mockRequest = createMockRequest();
      const mockResponse = {} as any; // No setHeader method - cast to avoid TS error
      const mockNext = jest.fn();

      expect(() => {
        middleware.use(mockRequest, mockResponse, mockNext);
      }).not.toThrow();

      expect(mockRequest.requestId).toBeDefined();
      expect(mockNext).toHaveBeenCalledTimes(1);
    });
  });
});

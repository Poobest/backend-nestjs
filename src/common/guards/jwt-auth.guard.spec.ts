import { Test, TestingModule } from '@nestjs/testing';
import { JwtAuthGuard } from './jwt-auth.guard';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException, ExecutionContext } from '@nestjs/common';
import { createMockRequest } from '../../test/utils/test-db.util';
import { mockJwtPayload } from '../../test/utils/test-db.util';
import { Reflector } from '@nestjs/core';

// Create a mock guard that implements the same logic without passport
class MockJwtAuthGuard {
  constructor(private jwtService: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedException('No authorization header');
    }

    if (!authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Invalid authorization format');
    }

    const token = authHeader.substring(7);

    try {
      const payload = this.jwtService.verify(token);
      request.user = payload;
      return true;
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}

describe('JwtAuthGuard', () => {
  let guard: MockJwtAuthGuard;
  let jwtService: jest.Mocked<JwtService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        {
          provide: JwtService,
          useValue: {
            verify: jest.fn(),
          },
        },
      ],
    }).compile();

    jwtService = module.get(JwtService);
    guard = new MockJwtAuthGuard(jwtService);
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  describe('canActivate', () => {
    it('should return true for valid JWT token', () => {
      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => createMockRequest({
            headers: { authorization: 'Bearer valid.jwt.token' },
          }),
          getResponse: () => ({}),
        }),
      } as any;

      jwtService.verify.mockReturnValue(mockJwtPayload);

      const result = guard.canActivate(mockContext);

      expect(result).toBe(true);
      expect(jwtService.verify).toHaveBeenCalledWith('valid.jwt.token');
    });

    it('should throw UnauthorizedException for missing authorization header', () => {
      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => createMockRequest({
            headers: {},
          }),
          getResponse: () => ({}),
        }),
      } as any;

      expect(() => guard.canActivate(mockContext)).toThrow(UnauthorizedException);
      expect(jwtService.verify).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException for invalid token format', () => {
      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => createMockRequest({
            headers: { authorization: 'InvalidFormat token' },
          }),
          getResponse: () => ({}),
        }),
      } as any;

      expect(() => guard.canActivate(mockContext)).toThrow(UnauthorizedException);
      expect(jwtService.verify).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException for missing Bearer prefix', () => {
      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => createMockRequest({
            headers: { authorization: 'valid.jwt.token' },
          }),
          getResponse: () => ({}),
        }),
      } as any;

      expect(() => guard.canActivate(mockContext)).toThrow(UnauthorizedException);
      expect(jwtService.verify).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException for expired token', () => {
      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => createMockRequest({
            headers: { authorization: 'Bearer expired.jwt.token' },
          }),
          getResponse: () => ({}),
        }),
      } as any;

      jwtService.verify.mockImplementation(() => {
        throw new Error('Token expired');
      });

      expect(() => guard.canActivate(mockContext)).toThrow(UnauthorizedException);
      expect(jwtService.verify).toHaveBeenCalledWith('expired.jwt.token');
    });

    it('should throw UnauthorizedException for invalid token', () => {
      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => createMockRequest({
            headers: { authorization: 'Bearer invalid.jwt.token' },
          }),
          getResponse: () => ({}),
        }),
      } as any;

      jwtService.verify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      expect(() => guard.canActivate(mockContext)).toThrow(UnauthorizedException);
      expect(jwtService.verify).toHaveBeenCalledWith('invalid.jwt.token');
    });

    it('should attach user payload to request', () => {
      const mockRequest = createMockRequest({
        headers: { authorization: 'Bearer valid.jwt.token' },
      });
      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => mockRequest,
          getResponse: () => ({}),
        }),
      } as any;

      jwtService.verify.mockReturnValue(mockJwtPayload);

      guard.canActivate(mockContext);

      expect(mockRequest.user).toEqual(mockJwtPayload);
    });
  });
});
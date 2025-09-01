import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { createMockRepository, createMockDataSource } from './repository.mock';
import type { Response } from 'express';

// Database test utilities
export class TestDatabase {
  static async createTestingModule(
    imports: any[] = [],
    providers: any[] = [],
    controllers: any[] = [],
  ): Promise<TestingModule> {
    return Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: '.env.test',
        }),
        ...imports,
      ],
      providers: [
        {
          provide: DataSource,
          useValue: createMockDataSource(),
        },
        ...providers,
      ],
      controllers,
    }).compile();
  }

  static mockRepository<T>(entity: any) {
    return {
      provide: getRepositoryToken(entity),
      useValue: createMockRepository<T>(),
    };
  }

  static mockRepositories(...entities: any[]) {
    return entities.map((entity) => this.mockRepository(entity));
  }
}

// Helper to create test module with common setup
export const createTestModule = async (options: {
  imports?: any[];
  providers?: any[];
  controllers?: any[];
  entities?: any[];
}) => {
  const {
    imports = [],
    providers = [],
    controllers = [],
    entities = [],
  } = options;

  const mockRepositories = entities.map((entity) =>
    TestDatabase.mockRepository(entity),
  );

  return TestDatabase.createTestingModule(
    imports,
    [...mockRepositories, ...providers],
    controllers,
  );
};

// Mock JWT token for testing
export const mockJwtToken = 'test-jwt-token';
export const mockJwtPayload = {
  sub: 'user-1',
  email: 'test@example.com',
  role: 'user',
  iat: Math.floor(Date.now() / 1000),
  exp: Math.floor(Date.now() / 1000) + 3600,
};

// Mock request object
export const createMockRequest = (overrides: any = {}) => ({
  user: { id: 'user-1', email: 'test@example.com', role: 'user' },
  headers: { authorization: `Bearer ${mockJwtToken}` },
  url: '/test',
  method: 'GET',
  ...overrides,
});

// Mock response object
// export const createMockResponse = () => ({
//   status: jest.fn().mockReturnThis(),
//   json: jest.fn().mockReturnThis(),
//   send: jest.fn().mockReturnThis(),
//   setHeader: jest.fn().mockReturnThis(),
//   getHeader: jest.fn(),
//   removeHeader: jest.fn().mockReturnThis(),
// });
export const createMockResponse = (): Response => {
  const res: Partial<Response> = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis(),
    setHeader: jest.fn().mockReturnThis(),
    removeHeader: jest.fn().mockReturnThis(),
  };
  return res as Response;
};

// Helper for testing async functions
export const expectAsync = async (fn: () => Promise<any>) => {
  let result: any;
  let error: any;

  try {
    result = await fn();
  } catch (e) {
    error = e;
  }

  return {
    toResolve: () => {
      expect(error).toBeUndefined();
      return result;
    },
    toReject: () => {
      expect(error).toBeDefined();
      return error;
    },
    toRejectWith: (expectedError: any) => {
      expect(error).toBeInstanceOf(expectedError);
      return error;
    },
  };
};

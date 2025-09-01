# Testing Guide

This document provides comprehensive guidance on testing strategies, patterns, and best practices for our NestJS backend application.

## Table of Contents

1. [Testing Philosophy](#testing-philosophy)
2. [Types of Tests](#types-of-tests)
3. [Test Setup and Configuration](#test-setup-and-configuration)
4. [Unit Testing](#unit-testing)
5. [Integration Testing](#integration-testing)
6. [Test Utilities and Helpers](#test-utilities-and-helpers)
7. [Common Testing Patterns](#common-testing-patterns)
8. [Troubleshooting](#troubleshooting)
9. [Best Practices](#best-practices)

## Testing Philosophy

Our testing strategy follows the testing pyramid:
- **Unit Tests (70%)**: Fast, isolated tests for individual components
- **Integration Tests (20%)**: Tests that verify component interactions
- **End-to-End Tests (10%)**: Full workflow tests

### Key Principles

1. **Fast Feedback**: Tests should run quickly during development
2. **Reliability**: Tests should be deterministic and not flaky
3. **Maintainability**: Tests should be easy to read and update
4. **Coverage**: Aim for high test coverage with meaningful assertions

## Types of Tests

### Unit Tests
- Test individual functions, classes, and components in isolation
- Use mocks and stubs for dependencies
- Located alongside source files with `.spec.ts` extension

### Integration Tests
- Test component interactions and API endpoints
- Use test databases and real service instances
- Located with `.integration.spec.ts` extension

### End-to-End Tests
- Test complete user workflows
- Use real browsers or HTTP clients
- Located in `/test` directory with `.e2e-spec.ts` extension

## Test Setup and Configuration

### Jest Configuration

**Unit Tests** (`jest.config.js`):
```javascript
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testEnvironment: 'node',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  collectCoverageFrom: [
    'src/**/*.(t|j)s',
    '!src/**/*.spec.ts',
    '!src/**/*.integration.spec.ts',
    '!src/**/*.e2e-spec.ts',
    '!src/test/**',
    '!src/main.ts',
  ],
  coverageDirectory: './coverage',
  testPathIgnorePatterns: ['.*\\.integration\\.spec\\.ts$'],
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.ts'],
};
```

**Integration Tests** (`jest.integration.config.js`):
```javascript
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testEnvironment: 'node',
  testRegex: '.*\\.integration\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  collectCoverageFrom: [
    'src/**/*.(t|j)s',
    '!src/**/*.spec.ts',
    '!src/**/*.integration.spec.ts',
    '!src/**/*.e2e-spec.ts',
    '!src/test/**',
    '!src/main.ts',
  ],
  coverageDirectory: './coverage/integration',
  testTimeout: 30000,
  setupFilesAfterEnv: ['<rootDir>/src/test/setup-integration.ts'],
  moduleNameMapper: {
    '^src/(.*)$': '<rootDir>/src/$1',
  },
  maxWorkers: 1,
};
```

## Unit Testing

Unit tests verify individual components in isolation using mocks and stubs.

### Testing Services

```typescript
describe('UsersService', () => {
  let service: UsersService;
  let mockRepository: MockRepository<User>;
  let responseBuilder: ResponseBuilderService;

  beforeEach(async () => {
    const mockRepo = createMockRepository<User>();
    
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        ResponseBuilderService,
        {
          provide: getRepositoryToken(User),
          useValue: mockRepo,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    mockRepository = module.get(getRepositoryToken(User));
    responseBuilder = module.get<ResponseBuilderService>(ResponseBuilderService);
  });

  describe('findById', () => {
    it('should return user when found', async () => {
      const mockUser = createMockUser({ id: '1', email: 'test@example.com' });
      mockRepository.findOne.mockResolvedValue(mockUser);

      const result = await service.findById('1');

      expect(result).toEqual(mockUser);
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: '1' }
      });
    });
  });
});
```

### Testing Controllers

```typescript
describe('UsersController', () => {
  let controller: UsersController;
  let service: UsersService;
  let responseBuilder: ResponseBuilderService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: {
            findAll: jest.fn(),
            findById: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
          },
        },
        ResponseBuilderService,
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
    service = module.get<UsersService>(UsersService);
    responseBuilder = module.get<ResponseBuilderService>(ResponseBuilderService);
  });

  describe('findAll', () => {
    it('should return paginated users', async () => {
      const mockUsers = createMockUserArray(3);
      const mockResult = { users: mockUsers, total: 3 };
      
      jest.spyOn(service, 'findAll').mockResolvedValue(mockResult);
      
      const queryDto = { page: 1, limit: 10 };
      const mockRequest = { url: '/users' } as any;
      
      const result = await controller.findAll(queryDto, mockRequest);
      
      expect(result.data).toEqual(mockUsers);
      expect(result.meta).toMatchObject({
        page: 1,
        limit: 10,
        total: 3,
        totalPages: 1,
      });
    });
  });
});
```

### Testing Guards

```typescript
describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let jwtService: JwtService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtAuthGuard,
        {
          provide: JwtService,
          useValue: {
            verify: jest.fn(),
          },
        },
      ],
    }).compile();

    guard = module.get<JwtAuthGuard>(JwtAuthGuard);
    jwtService = module.get<JwtService>(JwtService);
  });

  it('should allow access with valid token', () => {
    const mockContext = createMockExecutionContext({
      headers: { authorization: 'Bearer valid.jwt.token' }
    });
    
    jest.spyOn(jwtService, 'verify').mockReturnValue({
      sub: '1',
      email: 'test@example.com',
      role: 'user'
    });

    expect(guard.canActivate(mockContext)).toBe(true);
  });
});
```

## Integration Testing

Integration tests verify that different parts of your application work correctly together. Our integration tests use a real NestJS application instance with a test database.

### Database Requirements for Integration Tests

**Important Note**: The integration tests are currently configured to work with SQLite in-memory database, but due to TypeORM enum limitations in SQLite, they require a PostgreSQL or MySQL database to run properly. The entities in this project use TypeScript enums which are not fully supported by SQLite.

To run integration tests:
1. Set up a test PostgreSQL/MySQL database
2. Update the integration test configuration to use the appropriate database
3. Or modify the entities to use simple string fields instead of enums for SQLite compatibility

### Example Integration Test

```typescript
describe('Auth Integration Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let jwtService: JwtService;
  let userRepository: any;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    dataSource = moduleFixture.get<DataSource>(DataSource);
    jwtService = moduleFixture.get<JwtService>(JwtService);
    userRepository = dataSource.getRepository(User);
    
    await app.init();
  });

  afterAll(async () => {
    await dataSource.dropDatabase();
    await dataSource.destroy();
    await app.close();
  });

  beforeEach(async () => {
    await userRepository.clear();
  });

  describe('/auth/register (POST)', () => {
    it('should register a new user successfully', async () => {
      const registerDto = {
        email: 'newuser@example.com',
        firstName: 'New',
        lastName: 'User',
        password: 'password123',
      };

      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send(registerDto)
        .expect(201);

      expect(response.body).toMatchObject({
        status: 'success',
        statusCode: 201,
        message: 'Registration successful',
        data: {
          access_token: expect.any(String),
          user: {
            id: expect.any(String),
            email: registerDto.email,
            firstName: registerDto.firstName,
            lastName: registerDto.lastName,
            role: 'user',
          },
        },
      });
    });
  });
});
```

## Test Utilities and Helpers

### Mock Factories

```typescript
// src/test/fixtures/user.fixture.ts
export const createMockUser = (overrides: Partial<User> = {}): User => {
  const user = new User();
  user.id = 'user-1';
  user.email = 'test@example.com';
  user.firstName = 'Test';
  user.lastName = 'User';
  user.role = UserRole.USER;
  user.isActive = true;
  user.createdAt = new Date('2024-01-01');
  user.updatedAt = new Date('2024-01-01');

  return Object.assign(user, overrides);
};
```

### Repository Mocks

```typescript
// src/test/utils/repository.mock.ts
export type MockRepository<T = any> = Partial<Record<keyof Repository<T>, jest.Mock>>;

export const createMockRepository = <T = any>(): MockRepository<T> => ({
  find: jest.fn(),
  findOne: jest.fn(),
  findOneBy: jest.fn(),
  save: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  remove: jest.fn(),
  count: jest.fn(),
  createQueryBuilder: jest.fn(() => ({
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
    getOne: jest.fn(),
    getManyAndCount: jest.fn(),
  })),
});
```

### Integration Test Helpers

```typescript
// src/test/utils/integration-test.util.ts
export class IntegrationTestHelper {
  static async createTestApp(moduleImports: any[] = []): Promise<IntegrationTestContext> {
    // Setup test application with database
  }

  static async createTestUser(
    dataSource: DataSource,
    overrides: Partial<User> = {},
  ): Promise<User> {
    // Create test user in database
  }

  static generateAuthToken(jwtService: JwtService, user: User): string {
    return jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
  }
}
```

## Common Testing Patterns

### Testing API Responses

```typescript
export const expectApiResponse = (response: request.Response, statusCode: number) => {
  expect(response.status).toBe(statusCode);
  expect(response.body).toHaveProperty('status');
  expect(response.body).toHaveProperty('statusCode', statusCode);
  expect(response.body).toHaveProperty('message');
  expect(response.body).toHaveProperty('data');
  expect(response.body).toHaveProperty('timestamp');
  expect(response.body).toHaveProperty('path');
};

export const expectSuccessResponse = (response: request.Response, statusCode: number = 200) => {
  expectApiResponse(response, statusCode);
  expect(response.body.status).toBe('success');
};

export const expectErrorResponse = (response: request.Response, statusCode: number) => {
  expectApiResponse(response, statusCode);
  expect(response.body.status).toMatch(/^(error|fail)$/);
};
```

### Testing Pagination

```typescript
export const expectPaginatedResponse = (response: request.Response) => {
  expectSuccessResponse(response);
  expect(response.body).toHaveProperty('meta');
  expect(response.body.meta).toHaveProperty('page');
  expect(response.body.meta).toHaveProperty('limit');
  expect(response.body.meta).toHaveProperty('total');
  expect(response.body.meta).toHaveProperty('totalPages');
};
```

### Testing Authentication

```typescript
describe('Protected Endpoints', () => {
  it('should return 401 without authentication', async () => {
    await request(app.getHttpServer())
      .get('/protected')
      .expect(401);
  });

  it('should return 403 for insufficient permissions', async () => {
    const userToken = generateAuthToken(regularUser);
    
    await request(app.getHttpServer())
      .get('/admin-only')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);
  });
});
```

## Troubleshooting

### Common Issues and Solutions

#### Issue: Test Database Connection Errors
**Problem**: Tests fail with database connection errors
**Solution**: 
- Ensure test database is properly configured
- Check connection settings in test configuration
- Verify database is running and accessible

#### Issue: Tests Are Flaky
**Problem**: Tests pass sometimes and fail other times
**Solution**:
- Ensure proper test isolation with `beforeEach`/`afterEach`
- Reset mocks between tests
- Use deterministic test data
- Avoid shared state between tests

#### Issue: TypeORM Entity Relations Not Loading
**Problem**: Related entities are undefined in tests
**Solution**:
```typescript
// Include relations in find options
const user = await userRepository.findOne({
  where: { id: userId },
  relations: ['orders', 'profile']
});
```

#### Issue: Jest Mocks Not Working
**Problem**: Mocks don't seem to be called or return expected values
**Solution**:
```typescript
// Clear mocks between tests
beforeEach(() => {
  jest.clearAllMocks();
});

// Use proper mock syntax
jest.spyOn(service, 'method').mockResolvedValue(expectedValue);
```

#### Issue: Async Test Failures
**Problem**: Promises not being awaited properly
**Solution**:
```typescript
// Always await async operations in tests
it('should handle async operations', async () => {
  await expect(service.asyncMethod()).resolves.toBe(expected);
});
```

#### Issue: TypeScript Errors in Tests
**Problem**: Type checking errors in test files
**Solution**:
- Use proper type assertions: `as jest.Mock`
- Mock dependencies with correct types
- Use `!` for non-null assertions when needed

### Debugging Tests

#### Running Specific Tests
```bash
# Run specific test file
npm test -- users.service.spec.ts

# Run tests with pattern
npm test -- --testNamePattern="should create user"

# Run tests in watch mode
npm test -- --watch
```

#### Debug Mode
```bash
# Run tests with debugging
node --inspect-brk node_modules/.bin/jest --runInBand
```

## Best Practices

### Test Organization

1. **Group Related Tests**: Use `describe` blocks to organize related tests
2. **Descriptive Names**: Use clear, descriptive test names that explain intent
3. **Arrange-Act-Assert**: Structure tests with clear setup, action, and verification
4. **Single Responsibility**: Each test should verify one specific behavior

### Test Data Management

1. **Use Factories**: Create test data using factory functions
2. **Isolation**: Each test should have its own independent data
3. **Cleanup**: Always clean up test data after tests
4. **Realistic Data**: Use realistic test data that resembles production data

### Mock Strategy

1. **Mock External Dependencies**: Always mock external services and APIs
2. **Partial Mocks**: Only mock what's necessary for the test
3. **Reset Mocks**: Clear mocks between tests to avoid interference
4. **Verify Mocks**: Assert that mocks were called with expected parameters

### Performance Considerations

1. **Fast Tests**: Keep unit tests fast (< 100ms each)
2. **Parallel Execution**: Run tests in parallel when possible
3. **Shared Setup**: Use `beforeAll` for expensive setup operations
4. **Test Databases**: Use in-memory databases for faster test execution

### Coverage Guidelines

1. **Aim for High Coverage**: Target 80%+ code coverage
2. **Quality Over Quantity**: Focus on meaningful test cases
3. **Test Edge Cases**: Include tests for error conditions and edge cases
4. **Critical Path Coverage**: Ensure business-critical code is well tested

## Running Tests

### Commands

```bash
# Run all unit tests
npm test

# Run tests with coverage
npm run test:cov

# Run integration tests
npm run test:integration

# Run e2e tests
npm run test:e2e

# Run tests in watch mode
npm run test:watch

# Run specific test file
npm test -- specific-file.spec.ts
```

### Continuous Integration

Ensure tests run in CI/CD pipelines:
- Run tests on every pull request
- Generate coverage reports
- Fail builds if tests don't pass
- Run different test suites in parallel

This comprehensive testing guide provides the foundation for maintaining a robust, well-tested codebase. Regular testing ensures code quality, reduces bugs, and enables confident refactoring and feature development.
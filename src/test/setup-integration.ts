import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';

// Global test database connection
let testDataSource: DataSource;

// Setup before all tests
beforeAll(async () => {
  // Initialize test database connection
  testDataSource = new DataSource({
    type: 'sqlite',
    database: ':memory:',
    synchronize: true,
    logging: false,
    dropSchema: true,
    entities: [
      __dirname + '/../**/*.entity{.ts,.js}',
    ],
  });

  await testDataSource.initialize();

  // Set test environment
  process.env.NODE_ENV = 'test';
});

// Cleanup after each test
afterEach(async () => {
  if (testDataSource?.isInitialized) {
    // Clear all data after each test
    const entities = testDataSource.entityMetadatas;
    
    for (const entity of entities) {
      const repository = testDataSource.getRepository(entity.name);
      await repository.clear();
    }
  }
});

// Cleanup after all tests
afterAll(async () => {
  if (testDataSource?.isInitialized) {
    await testDataSource.destroy();
  }
});

// Export for use in tests
export { testDataSource };
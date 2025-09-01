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
  maxWorkers: 1, // Run tests sequentially to avoid database conflicts
};
import { Repository, SelectQueryBuilder, DeleteResult } from 'typeorm';

export type MockRepository<T = any> = Partial<Record<keyof Repository<any>, jest.Mock>>;

export const createMockRepository = <T = any>(): MockRepository<T> => ({
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
  findOneBy: jest.fn(),
  findBy: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  remove: jest.fn(),
  count: jest.fn(),
  increment: jest.fn(),
  createQueryBuilder: jest.fn(() => createMockQueryBuilder()),
  findAndCount: jest.fn(),
  preload: jest.fn(),
});

export const createMockQueryBuilder = (): Partial<SelectQueryBuilder<any>> => ({
  select: jest.fn().mockReturnThis(),
  addSelect: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  orWhere: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  addOrderBy: jest.fn().mockReturnThis(),
  groupBy: jest.fn().mockReturnThis(),
  addGroupBy: jest.fn().mockReturnThis(),
  having: jest.fn().mockReturnThis(),
  andHaving: jest.fn().mockReturnThis(),
  orHaving: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  offset: jest.fn().mockReturnThis(),
  take: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  innerJoin: jest.fn().mockReturnThis(),
  leftJoin: jest.fn().mockReturnThis(),
  leftJoinAndSelect: jest.fn().mockReturnThis(),
  innerJoinAndSelect: jest.fn().mockReturnThis(),
  getMany: jest.fn(),
  getOne: jest.fn(),
  getRawMany: jest.fn(),
  getRawOne: jest.fn(),
  getCount: jest.fn(),
  getManyAndCount: jest.fn(),
  getRawAndEntities: jest.fn(),
  execute: jest.fn(),
});

export const createMockDataSource = () => ({
  transaction: jest.fn((fn) => fn({
    save: jest.fn(),
    create: jest.fn(),
    findOne: jest.fn(),
  })),
  manager: {
    save: jest.fn(),
    create: jest.fn(),
    findOne: jest.fn(),
  },
});

// Common repository method implementations
export const mockRepositoryMethods = {
  // Simulate successful save
  save: jest.fn().mockImplementation((entity) => Promise.resolve(entity)),
  
  // Simulate successful find
  find: jest.fn().mockResolvedValue([]),
  
  // Simulate not found
  findOne: jest.fn().mockResolvedValue(null),
  
  // Simulate successful creation
  create: jest.fn().mockImplementation((dto) => ({ id: 'generated-id', ...dto })),
  
  // Simulate successful update
  update: jest.fn().mockResolvedValue({ affected: 1 }),
  
  // Simulate successful delete
  delete: jest.fn().mockResolvedValue({ affected: 1 } as DeleteResult),
  
  // Simulate count
  count: jest.fn().mockResolvedValue(0),
  
  // Simulate findAndCount
  findAndCount: jest.fn().mockResolvedValue([[], 0]),
};
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { UsersService } from './users.service';
import { User } from './user.entity';
import { createMockRepository, MockRepository } from '../test/utils/repository.mock';
import { createMockUser, createUserDto, createMockUserArray } from '../test/fixtures/user.fixture';

describe('UsersService', () => {
  let service: UsersService;
  let userRepository: MockRepository<User>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: createMockRepository<User>(),
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    userRepository = module.get<MockRepository<User>>(getRepositoryToken(User));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new user', async () => {
      const registerDto = createUserDto();
      const mockUser = createMockUser({ email: registerDto.email });

      userRepository.findOne!.mockResolvedValue(null);
      userRepository.create!.mockReturnValue(mockUser);
      userRepository.save!.mockResolvedValue(mockUser);

      const result = await service.create(registerDto);

      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { email: registerDto.email },
      });
      expect(userRepository.create).toHaveBeenCalledWith(registerDto);
      expect(userRepository.save).toHaveBeenCalledWith(mockUser);
      expect(result).toEqual(mockUser);
    });

    it('should throw ConflictException if email already exists', async () => {
      const registerDto = createUserDto();
      const existingUser = createMockUser({ email: registerDto.email });

      userRepository.findOne!.mockResolvedValue(existingUser);

      await expect(service.create(registerDto)).rejects.toThrow(ConflictException);
      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { email: registerDto.email },
      });
      expect(userRepository.create).not.toHaveBeenCalled();
      expect(userRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return all users', async () => {
      const mockUsers = createMockUserArray(5);

      userRepository.find!.mockResolvedValue(mockUsers);

      const result = await service.findAll();

      expect(userRepository.find).toHaveBeenCalledWith({
        select: ['id', 'email', 'firstName', 'lastName', 'role', 'isActive', 'createdAt', 'updatedAt'],
      });
      expect(result).toEqual(mockUsers);
    });
  });

  describe('findAllPaginated', () => {
    it('should return paginated users', async () => {
      const mockUsers = createMockUserArray(5);
      const total = 5;
      const query = { page: 1, limit: 10 };

      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([mockUsers, total]),
      };

      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      const result = await service.findAllPaginated(query);

      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
      expect(result).toEqual({
        users: mockUsers,
        total,
      });
    });

    it('should apply search filter', async () => {
      const mockUsers = createMockUserArray(2);
      const total = 2;
      const query = { page: 1, limit: 10, search: 'john' };

      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([mockUsers, total]),
      };

      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      const result = await service.findAllPaginated(query);

      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'user.firstName ILIKE :search OR user.lastName ILIKE :search OR user.email ILIKE :search',
        { search: '%john%' }
      );
      expect(result).toEqual({
        users: mockUsers,
        total,
      });
    });
  });

  describe('findById', () => {
    it('should return a user by id', async () => {
      const mockUser = createMockUser();

      userRepository.findOne!.mockResolvedValue(mockUser);

      const result = await service.findById(mockUser.id);

      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { id: mockUser.id },
      });
      expect(result).toEqual(mockUser);
    });

    it('should return null if user not found', async () => {
      const userId = 'non-existent-id';

      userRepository.findOne!.mockResolvedValue(null);

      const result = await service.findById(userId);

      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { id: userId },
      });
      expect(result).toBeNull();
    });
  });

  describe('findByEmail', () => {
    it('should return a user by email', async () => {
      const mockUser = createMockUser();

      userRepository.findOne!.mockResolvedValue(mockUser);

      const result = await service.findByEmail(mockUser.email);

      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { email: mockUser.email },
      });
      expect(result).toEqual(mockUser);
    });

    it('should return null if user not found', async () => {
      const email = 'non-existent@example.com';

      userRepository.findOne!.mockResolvedValue(null);

      const result = await service.findByEmail(email);

      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { email },
      });
      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('should update a user', async () => {
      const userId = 'user-1';
      const updateData = { firstName: 'Updated', lastName: 'Name' };
      const existingUser = createMockUser({ id: userId });
      const updatedUser = { ...existingUser, ...updateData };

      userRepository.findOne!.mockResolvedValue(existingUser);
      userRepository.save!.mockResolvedValue(updatedUser);

      const result = await service.update(userId, updateData);

      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { id: userId },
      });
      expect(userRepository.save).toHaveBeenCalledWith(expect.objectContaining(updateData));
      expect(result).toEqual(updatedUser);
    });

    it('should throw NotFoundException if user not found', async () => {
      const userId = 'non-existent-id';
      const updateData = { firstName: 'Updated' };

      userRepository.findOne!.mockResolvedValue(null);

      await expect(service.update(userId, updateData)).rejects.toThrow(NotFoundException);
      expect(userRepository.save).not.toHaveBeenCalled();
    });

    it('should exclude password from updates', async () => {
      const userId = 'user-1';
      const updateData = { firstName: 'Updated', password: 'newpassword' };
      const existingUser = createMockUser({ id: userId });
      const updatedUser = { ...existingUser, firstName: 'Updated' };

      userRepository.findOne!.mockResolvedValue(existingUser);
      userRepository.save!.mockResolvedValue(updatedUser);

      const result = await service.update(userId, updateData);

      expect(userRepository.save).toHaveBeenCalledWith(expect.not.objectContaining({ password: 'newpassword' }));
    });
  });

  describe('remove', () => {
    it('should remove a user', async () => {
      const userId = 'user-1';
      const mockUser = createMockUser({ id: userId });

      userRepository.findOne!.mockResolvedValue(mockUser);
      userRepository.remove!.mockResolvedValue(mockUser);

      await service.remove(userId);

      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { id: userId },
      });
      expect(userRepository.remove).toHaveBeenCalledWith(mockUser);
    });

    it('should throw NotFoundException if user not found', async () => {
      const userId = 'non-existent-id';

      userRepository.findOne!.mockResolvedValue(null);

      await expect(service.remove(userId)).rejects.toThrow(NotFoundException);
      expect(userRepository.remove).not.toHaveBeenCalled();
    });
  });
});
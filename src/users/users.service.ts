import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { User } from './user.entity';
import { RegisterDto } from '../auth/dto/register.dto';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(registerDto: RegisterDto): Promise<User> {
    const existingUser = await this.findByEmail(registerDto.email);
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const user = this.usersRepository.create(registerDto);
    return this.usersRepository.save(user);
  }

  async findAll(): Promise<User[]> {
    return this.usersRepository.find({
      select: ['id', 'email', 'firstName', 'lastName', 'role', 'isActive', 'createdAt', 'updatedAt'],
    });
  }

  async findAllPaginated(paginationDto: PaginationDto): Promise<{
    users: User[];
    total: number;
  }> {
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'DESC', search } = paginationDto;
    
    const queryBuilder = this.usersRepository.createQueryBuilder('user');

    // Apply search filter if provided
    if (search) {
      const searchOperator = process.env.NODE_ENV === 'test' ? 'LIKE' : 'ILIKE';
      queryBuilder.where(
        `user.firstName ${searchOperator} :search OR user.lastName ${searchOperator} :search OR user.email ${searchOperator} :search`,
        { search: `%${search}%` }
      );
    }

    // Apply sorting
    if (sortBy && ['firstName', 'lastName', 'email', 'role', 'createdAt', 'updatedAt'].includes(sortBy)) {
      queryBuilder.orderBy(`user.${sortBy}`, sortOrder);
    }

    // Apply pagination
    queryBuilder.skip((page - 1) * limit).take(limit);

    // Select specific fields (exclude password)
    queryBuilder.select([
      'user.id',
      'user.email',
      'user.firstName',
      'user.lastName',
      'user.role',
      'user.isActive',
      'user.createdAt',
      'user.updatedAt',
    ]);

    const [users, total] = await queryBuilder.getManyAndCount();

    return { users, total };
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async update(id: string, updateData: Partial<User>): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Don't allow direct password updates through this method
    const { password, ...allowedUpdates } = updateData;
    Object.assign(user, allowedUpdates);
    
    return this.usersRepository.save(user);
  }

  async remove(id: string): Promise<void> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.usersRepository.remove(user);
  }
}
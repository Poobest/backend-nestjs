import { User, UserRole } from '../../users/user.entity';
import { RegisterDto } from '../../auth/dto/register.dto';

export const createMockUser = (overrides: Partial<User> = {}): User => {
  const user = new User();
  user.id = '87654321-4321-8765-2109-987654321098';
  user.email = 'test@example.com';
  user.firstName = 'John';
  user.lastName = 'Doe';
  user.password = 'hashedPassword';
  user.role = UserRole.USER;
  user.isActive = true;
  user.createdAt = new Date('2023-01-01');
  user.updatedAt = new Date('2023-01-01');

  return Object.assign(user, overrides);
};

export const createAdminUser = (overrides: Partial<User> = {}): User => {
  return createMockUser({
    id: '11111111-2222-3333-4444-555555555555',
    email: 'admin@example.com',
    role: UserRole.ADMIN,
    ...overrides,
  });
};

export const createModeratorUser = (overrides: Partial<User> = {}): User => {
  return createMockUser({
    id: '22222222-3333-4444-5555-666666666666',
    email: 'moderator@example.com',
    role: UserRole.MODERATOR,
    ...overrides,
  });
};

export const createUserDto = (overrides: Partial<RegisterDto> = {}): RegisterDto => {
  return {
    email: 'newuser@example.com',
    firstName: 'New',
    lastName: 'User',
    password: 'password123',
    ...overrides,
  };
};

export const createMockUserArray = (count: number = 3): User[] => {
  return Array.from({ length: count }, (_, index) =>
    createMockUser({
      id: `user-${index + 1}`,
      email: `user${index + 1}@example.com`,
    })
  );
};
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from '../../users/user.entity';
import { faker } from '@faker-js/faker';

@Injectable()
export class UserSeeder {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async seed(count: number = 100): Promise<void> {
    console.log(`🌱 Seeding ${count} users...`);

    const users: User[] = [];

    // Create admin user
    const adminUser = this.userRepository.create({
      email: 'admin@example.com',
      firstName: 'Admin',
      lastName: 'User',
      password: 'password123',
      role: UserRole.ADMIN,
      isActive: true,
    });
    users.push(adminUser);

    // Create moderator user
    const moderatorUser = this.userRepository.create({
      email: 'moderator@example.com',
      firstName: 'Moderator',
      lastName: 'User',
      password: 'password123',
      role: UserRole.MODERATOR,
      isActive: true,
    });
    users.push(moderatorUser);

    // Create regular users
    for (let i = 0; i < count - 2; i++) {
      const user = this.userRepository.create({
        email: faker.internet.email().toLowerCase(),
        firstName: faker.person.firstName(),
        lastName: faker.person.lastName(),
        password: 'password123',
        role: UserRole.USER,
        isActive: faker.datatype.boolean({ probability: 0.95 }), // 95% active users
      });
      users.push(user);
    }

    // Save in batches
    const batchSize = 50;
    for (let i = 0; i < users.length; i += batchSize) {
      const batch = users.slice(i, i + batchSize);
      await this.userRepository.save(batch);
      console.log(`👤 Saved users batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(users.length / batchSize)}`);
    }

    console.log(`✅ Successfully seeded ${users.length} users`);
  }

  async clear(): Promise<void> {
    console.log('🧹 Clearing users...');
    await this.userRepository.delete({});
    console.log('✅ Users cleared');
  }
}
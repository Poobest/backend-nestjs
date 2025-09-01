import { Injectable } from '@nestjs/common';
import { UserSeeder } from './user.seeder';
import { CategorySeeder } from './category.seeder';
import { ProductSeeder } from './product.seeder';
import { OrderSeeder } from './order.seeder';

@Injectable()
export class DatabaseSeeder {
  constructor(
    private readonly userSeeder: UserSeeder,
    private readonly categorySeeder: CategorySeeder,
    private readonly productSeeder: ProductSeeder,
    private readonly orderSeeder: OrderSeeder,
  ) {}

  async seed(): Promise<void> {
    console.log('🚀 Starting database seeding...');
    const startTime = Date.now();

    try {
      // Clear existing data
      console.log('\n📋 Clearing existing data...');
      await this.orderSeeder.clear();
      await this.productSeeder.clear();
      await this.categorySeeder.clear();
      await this.userSeeder.clear();

      // Seed new data in order
      console.log('\n👥 Seeding users...');
      await this.userSeeder.seed(200); // 200 users

      console.log('\n🏷️ Seeding categories...');
      await this.categorySeeder.seed(30); // 30 categories

      console.log('\n📦 Seeding products...');
      await this.productSeeder.seed(2000); // 2000 products for pagination testing

      console.log('\n🛒 Seeding orders...');
      await this.orderSeeder.seed(800); // 800 orders

      const endTime = Date.now();
      const duration = ((endTime - startTime) / 1000).toFixed(2);

      console.log('\n🎉 Database seeding completed successfully!');
      console.log(`⏱️ Total time: ${duration} seconds`);
      console.log('\n📊 Seeded data summary:');
      console.log('  • Users: 200 (including 1 admin, 1 moderator)');
      console.log('  • Categories: 30');
      console.log('  • Products: 2000');
      console.log('  • Orders: 800 (with order items)');
      console.log('\n🔑 Admin credentials:');
      console.log('  Email: admin@example.com');
      console.log('  Password: password123');
      console.log('\n🔑 Moderator credentials:');
      console.log('  Email: moderator@example.com');
      console.log('  Password: password123');

    } catch (error) {
      console.error('❌ Error during seeding:', error);
      throw error;
    }
  }

  async clearAll(): Promise<void> {
    console.log('🧹 Clearing all seeded data...');
    
    await this.orderSeeder.clear();
    await this.productSeeder.clear();
    await this.categorySeeder.clear();
    await this.userSeeder.clear();
    
    console.log('✅ All data cleared successfully');
  }
}
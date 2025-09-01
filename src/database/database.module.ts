import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { Category } from '../categories/category.entity';
import { Product } from '../products/product.entity';
import { Order } from '../orders/order.entity';
import { OrderItem } from '../order-items/order-item.entity';
import { DatabaseSeeder } from './seeders/database.seeder';
import { UserSeeder } from './seeders/user.seeder';
import { CategorySeeder } from './seeders/category.seeder';
import { ProductSeeder } from './seeders/product.seeder';
import { OrderSeeder } from './seeders/order.seeder';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Category,
      Product,
      Order,
      OrderItem,
    ]),
  ],
  providers: [
    DatabaseSeeder,
    UserSeeder,
    CategorySeeder,
    ProductSeeder,
    OrderSeeder,
  ],
  exports: [DatabaseSeeder],
})
export class DatabaseModule {}
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { DatabaseSeeder } from '../database/seeders/database.seeder';

async function runSeeder() {
  console.log('🌱 Starting database seeding process...\n');

  const app = await NestFactory.createApplicationContext(AppModule);
  const seeder = app.get(DatabaseSeeder);

  try {
    await seeder.seed();
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  } finally {
    await app.close();
  }

  console.log('\n🎯 Seeding process completed successfully!');
  process.exit(0);
}

runSeeder();
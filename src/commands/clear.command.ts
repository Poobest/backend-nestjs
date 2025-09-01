import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { DatabaseSeeder } from '../database/seeders/database.seeder';

async function clearData() {
  console.log('🧹 Starting database clearing process...\n');

  const app = await NestFactory.createApplicationContext(AppModule);
  const seeder = app.get(DatabaseSeeder);

  try {
    await seeder.clearAll();
  } catch (error) {
    console.error('❌ Clearing failed:', error);
    process.exit(1);
  } finally {
    await app.close();
  }

  console.log('\n🎯 Database clearing completed successfully!');
  process.exit(0);
}

clearData();
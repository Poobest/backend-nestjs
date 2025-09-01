import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../../categories/category.entity';
import { faker } from '@faker-js/faker';

@Injectable()
export class CategorySeeder {
  constructor(
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
  ) {}

  async seed(count: number = 50): Promise<Category[]> {
    console.log(`🌱 Seeding ${count} categories...`);

    const categories: Category[] = [];
    const categoryNames = [
      // Electronics
      'Electronics', 'Computers & Laptops', 'Smartphones', 'Audio & Headphones',
      'Gaming', 'Cameras & Photography', 'Smart Home', 'Tablets',
      
      // Fashion
      'Fashion', 'Men\'s Clothing', 'Women\'s Clothing', 'Shoes', 'Accessories',
      'Bags & Purses', 'Jewelry', 'Watches', 'Sunglasses',
      
      // Home & Garden
      'Home & Garden', 'Furniture', 'Home Decor', 'Kitchen & Dining',
      'Bedding', 'Bath', 'Garden & Outdoor', 'Tools & Hardware',
      
      // Sports & Recreation
      'Sports & Recreation', 'Fitness & Exercise', 'Outdoor Sports',
      'Team Sports', 'Water Sports', 'Winter Sports',
      
      // Books & Media
      'Books & Media', 'Books', 'Movies & TV', 'Music', 'Video Games',
      
      // Health & Beauty
      'Health & Beauty', 'Skincare', 'Makeup', 'Hair Care', 'Fragrances',
      'Health Supplements', 'Personal Care',
      
      // Automotive
      'Automotive', 'Car Parts', 'Motorcycle Parts', 'Car Accessories',
      
      // Toys & Games
      'Toys & Games', 'Action Figures', 'Board Games', 'Educational Toys',
    ];

    // Create main categories first
    const mainCategories: Category[] = [];
    for (let i = 0; i < Math.min(count, categoryNames.length); i++) {
      const name = categoryNames[i];
      const category = this.categoryRepository.create({
        name,
        slug: this.generateSlug(name),
        description: faker.commerce.productDescription(),
        imageUrl: `https://picsum.photos/300/200?random=${i}`,
        isActive: faker.datatype.boolean({ probability: 0.95 }),
        sortOrder: i + 1,
      });
      
      categories.push(category);
      mainCategories.push(category);
    }

    // Save main categories first
    await this.categoryRepository.save(categories);
    console.log(`✅ Successfully seeded ${categories.length} categories`);

    return categories;
  }

  async clear(): Promise<void> {
    console.log('🧹 Clearing categories...');
    await this.categoryRepository.delete({});
    console.log('✅ Categories cleared');
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }
}
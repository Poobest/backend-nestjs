import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product, ProductStatus } from '../../products/product.entity';
import { Category } from '../../categories/category.entity';
import { faker } from '@faker-js/faker';

@Injectable()
export class ProductSeeder {
  constructor(
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
  ) {}

  async seed(count: number = 1000): Promise<void> {
    console.log(`🌱 Seeding ${count} products...`);

    // Get all categories
    const categories = await this.categoryRepository.find();
    if (categories.length === 0) {
      throw new Error('No categories found. Please seed categories first.');
    }

    const products: Product[] = [];
    const productNames = this.generateProductNames();

    for (let i = 0; i < count; i++) {
      const category = faker.helpers.arrayElement(categories);
      const name = faker.helpers.arrayElement(productNames);
      const price = faker.number.float({ min: 9.99, max: 999.99, fractionDigits: 2 });
      const comparePrice = faker.datatype.boolean({ probability: 0.3 }) 
        ? faker.number.float({ min: price * 1.1, max: price * 1.8, fractionDigits: 2 })
        : undefined;
      const costPrice = faker.number.float({ min: price * 0.4, max: price * 0.7, fractionDigits: 2 });

      const product = this.productRepository.create({
        name: `${name} ${faker.color.human()} ${faker.commerce.productMaterial()}`,
        slug: this.generateSlug(`${name}-${faker.string.alphanumeric(6)}`),
        description: faker.commerce.productDescription(),
        detailedDescription: faker.lorem.paragraphs(3, '\n\n'),
        price,
        comparePrice,
        costPrice,
        sku: faker.string.alphanumeric({ length: 8 }).toUpperCase(),
        barcode: faker.string.numeric(12),
        stockQuantity: faker.number.int({ min: 0, max: 200 }),
        lowStockThreshold: faker.number.int({ min: 5, max: 20 }),
        weight: faker.number.float({ min: 0.1, max: 50, fractionDigits: 2 }),
        images: this.generateImageUrls(),
        featuredImage: `https://picsum.photos/400/400?random=${i}`,
        tags: faker.helpers.arrayElements([
          'new', 'sale', 'popular', 'trending', 'bestseller', 'limited',
          'eco-friendly', 'premium', 'budget', 'durable', 'lightweight',
          'waterproof', 'wireless', 'portable', 'vintage', 'modern'
        ], { min: 1, max: 4 }),
        status: faker.helpers.weightedArrayElement([
          { weight: 0.8, value: ProductStatus.ACTIVE },
          { weight: 0.1, value: ProductStatus.INACTIVE },
          { weight: 0.05, value: ProductStatus.DRAFT },
          { weight: 0.05, value: ProductStatus.OUT_OF_STOCK }
        ]),
        isFeatured: faker.datatype.boolean({ probability: 0.2 }),
        trackQuantity: faker.datatype.boolean({ probability: 0.9 }),
        allowBackorder: faker.datatype.boolean({ probability: 0.3 }),
        rating: faker.number.float({ min: 3, max: 5, fractionDigits: 1 }),
        reviewCount: faker.number.int({ min: 0, max: 500 }),
        viewCount: faker.number.int({ min: 0, max: 10000 }),
        salesCount: faker.number.int({ min: 0, max: 1000 }),
        sortOrder: i + 1,
        metaTitle: `${name} - Buy Online`,
        metaDescription: `Shop ${name} at great prices. Free shipping and returns.`,
        metaKeywords: [name.toLowerCase(), category.name.toLowerCase(), 'shop', 'buy'] as string[],
        categoryId: category.id,
      });

      products.push(product);
    }

    // Save in batches
    const batchSize = 100;
    for (let i = 0; i < products.length; i += batchSize) {
      const batch = products.slice(i, i + batchSize);
      await this.productRepository.save(batch);
      console.log(`📦 Saved products batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(products.length / batchSize)}`);
    }

    console.log(`✅ Successfully seeded ${products.length} products`);
  }

  async clear(): Promise<void> {
    console.log('🧹 Clearing products...');
    await this.productRepository.delete({});
    console.log('✅ Products cleared');
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }

  private generateImageUrls(): string[] {
    const count = faker.number.int({ min: 1, max: 5 });
    const images: string[] = [];
    for (let i = 0; i < count; i++) {
      images.push(`https://picsum.photos/400/400?random=${faker.number.int({ min: 1, max: 10000 })}`);
    }
    return images;
  }

  private generateProductNames(): string[] {
    return [
      // Electronics
      'Wireless Headphones', 'Bluetooth Speaker', 'Gaming Mouse', 'Mechanical Keyboard',
      'Smartphone Case', 'Laptop Stand', 'USB Cable', 'Power Bank', 'Webcam',
      'Monitor', 'Graphics Card', 'SSD Drive', 'RAM Memory', 'Motherboard',
      
      // Fashion
      'T-Shirt', 'Jeans', 'Sneakers', 'Jacket', 'Hoodie', 'Dress', 'Shorts',
      'Backpack', 'Watch', 'Sunglasses', 'Belt', 'Hat', 'Scarf', 'Gloves',
      
      // Home
      'Coffee Mug', 'Pillow', 'Blanket', 'Lamp', 'Mirror', 'Picture Frame',
      'Candle', 'Vase', 'Clock', 'Rug', 'Curtains', 'Storage Box',
      
      // Sports
      'Yoga Mat', 'Dumbbell Set', 'Running Shoes', 'Water Bottle', 'Gym Bag',
      'Resistance Bands', 'Jump Rope', 'Basketball', 'Soccer Ball', 'Tennis Racket',
      
      // Books & Media
      'Novel', 'Cookbook', 'Art Book', 'Magazine', 'Comic Book', 'Audiobook',
      'DVD Movie', 'Blu-ray Disc', 'Music Album', 'Video Game',
      
      // Health & Beauty
      'Face Cream', 'Shampoo', 'Body Lotion', 'Perfume', 'Lipstick', 'Mascara',
      'Vitamin Supplements', 'Protein Powder', 'Essential Oil', 'Face Mask',
      
      // Kitchen
      'Coffee Maker', 'Blender', 'Toaster', 'Pan Set', 'Knife Set', 'Cutting Board',
      'Food Container', 'Water Filter', 'Spice Rack', 'Kitchen Scale',
      
      // Outdoor
      'Tent', 'Sleeping Bag', 'Camping Chair', 'Flashlight', 'Cooler',
      'Hiking Boots', 'Backpack', 'Thermos', 'Compass', 'Multi-tool'
    ];
  }
}
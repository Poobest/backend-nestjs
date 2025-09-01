import { Product, ProductStatus } from '../../products/product.entity';
import { CreateProductDto } from '../../products/dto/create-product.dto';
import { createMockCategory } from './category.fixture';

export const createMockProduct = (overrides: Partial<Product> = {}): Product => {
  const product = new Product();
  product.id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
  product.name = 'Test Product';
  product.slug = 'test-product';
  product.description = 'A test product description';
  product.price = 99.99;
  product.comparePrice = 129.99;
  product.costPrice = 50.00;
  product.sku = 'TEST-001';
  product.stockQuantity = 100;
  product.lowStockThreshold = 10;
  product.weight = 1.5;
  product.images = ['https://example.com/image1.jpg'];
  product.featuredImage = 'https://example.com/featured.jpg';
  product.tags = ['test', 'product'];
  product.status = ProductStatus.ACTIVE;
  product.isFeatured = false;
  product.trackQuantity = true;
  product.allowBackorder = false;
  product.rating = 4.5;
  product.reviewCount = 10;
  product.viewCount = 100;
  product.salesCount = 5;
  product.sortOrder = 1;
  product.metaTitle = 'Test Product - Buy Now';
  product.metaDescription = 'Buy test product with great deals';
  product.metaKeywords = ['test', 'product', 'buy'];
  product.categoryId = '12345678-1234-5678-9012-123456789012';
  product.category = createMockCategory();
  product.orderItems = [];
  product.createdAt = new Date('2023-01-01');
  product.updatedAt = new Date('2023-01-01');

  return Object.assign(product, overrides);
};

export const createProductDto = (overrides: Partial<CreateProductDto> = {}): CreateProductDto => {
  return {
    name: 'New Test Product',
    description: 'New test product description',
    price: 79.99,
    categoryId: 'category-1',
    stockQuantity: 50,
    ...overrides,
  };
};

export const createMockProductArray = (count: number = 3): Product[] => {
  return Array.from({ length: count }, (_, index) =>
    createMockProduct({
      id: `product-${index + 1}`,
      name: `Product ${index + 1}`,
      slug: `product-${index + 1}`,
      sku: `PROD-${(index + 1).toString().padStart(3, '0')}`,
      sortOrder: index + 1,
    })
  );
};
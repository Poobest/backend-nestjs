import { Category } from '../../categories/category.entity';
import { CreateCategoryDto } from '../../categories/dto/create-category.dto';

export const createMockCategory = (overrides: Partial<Category> = {}): Category => {
  const category = new Category();
  category.id = '12345678-1234-5678-9012-123456789012';
  category.name = 'Electronics';
  category.slug = 'electronics';
  category.description = 'Electronic products and gadgets';
  category.imageUrl = 'https://example.com/electronics.jpg';
  category.isActive = true;
  category.sortOrder = 1;
  category.products = [];
  category.createdAt = new Date('2023-01-01');
  category.updatedAt = new Date('2023-01-01');

  return Object.assign(category, overrides);
};

export const createCategoryDto = (overrides: Partial<CreateCategoryDto> = {}): CreateCategoryDto => {
  return {
    name: 'Test Category',
    description: 'Test category description',
    imageUrl: 'https://example.com/test.jpg',
    ...overrides,
  };
};

export const createMockCategoryArray = (count: number = 3): Category[] => {
  return Array.from({ length: count }, (_, index) =>
    createMockCategory({
      id: `category-${index + 1}`,
      name: `Category ${index + 1}`,
      slug: `category-${index + 1}`,
      sortOrder: index + 1,
    })
  );
};
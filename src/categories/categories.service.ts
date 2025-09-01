import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private categoriesRepository: Repository<Category>,
  ) {}

  async create(createCategoryDto: CreateCategoryDto): Promise<Category> {
    // Generate slug if not provided
    if (!createCategoryDto.slug) {
      createCategoryDto.slug = this.generateSlug(createCategoryDto.name);
    }

    // Check if name or slug already exists
    const existingCategory = await this.categoriesRepository.findOne({
      where: [
        { name: createCategoryDto.name },
        { slug: createCategoryDto.slug },
      ],
    });

    if (existingCategory) {
      if (existingCategory.name === createCategoryDto.name) {
        throw new ConflictException('Category name already exists');
      }
      if (existingCategory.slug === createCategoryDto.slug) {
        throw new ConflictException('Category slug already exists');
      }
    }

    const category = this.categoriesRepository.create(createCategoryDto);
    return this.categoriesRepository.save(category);
  }

  async findAll(): Promise<Category[]> {
    return this.categoriesRepository.find({
      order: { sortOrder: 'ASC', name: 'ASC' },
      relations: ['products'],
    });
  }

  async findAllPaginated(paginationDto: PaginationDto): Promise<{
    categories: Category[];
    total: number;
  }> {
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'DESC', search } = paginationDto;
    
    const queryBuilder = this.categoriesRepository.createQueryBuilder('category');

    // Add search functionality
    if (search) {
      const searchOperator = process.env.NODE_ENV === 'test' ? 'LIKE' : 'ILIKE';
      queryBuilder.where(
        `category.name ${searchOperator} :search OR category.description ${searchOperator} :search`,
        { search: `%${search}%` }
      );
    }

    // Add sorting
    if (sortBy && ['name', 'createdAt', 'updatedAt', 'sortOrder'].includes(sortBy)) {
      queryBuilder.orderBy(`category.${sortBy}`, sortOrder);
    }

    // Add relations
    queryBuilder.leftJoinAndSelect('category.products', 'products');

    // Add pagination
    queryBuilder.skip((page - 1) * limit).take(limit);

    const [categories, total] = await queryBuilder.getManyAndCount();

    return { categories, total };
  }

  async findOne(id: string): Promise<Category> {
    const category = await this.categoriesRepository.findOne({
      where: { id },
      relations: ['products'],
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    return category;
  }

  async findBySlug(slug: string): Promise<Category> {
    const category = await this.categoriesRepository.findOne({
      where: { slug },
      relations: ['products'],
    });

    if (!category) {
      throw new NotFoundException(`Category with slug ${slug} not found`);
    }

    return category;
  }

  async update(id: string, updateCategoryDto: UpdateCategoryDto): Promise<Category> {
    const category = await this.findOne(id);

    // Generate slug if name is updated but slug is not provided
    if (updateCategoryDto.name && !updateCategoryDto.slug) {
      updateCategoryDto.slug = this.generateSlug(updateCategoryDto.name);
    }

    // Check for conflicts if name or slug is being updated
    if (updateCategoryDto.name || updateCategoryDto.slug) {
      const conflictQuery: any[] = [];
      
      if (updateCategoryDto.name) {
        conflictQuery.push({ name: updateCategoryDto.name });
      }
      if (updateCategoryDto.slug) {
        conflictQuery.push({ slug: updateCategoryDto.slug });
      }

      const existingCategory = await this.categoriesRepository.findOne({
        where: conflictQuery,
      });

      if (existingCategory && existingCategory.id !== id) {
        if (existingCategory.name === updateCategoryDto.name) {
          throw new ConflictException('Category name already exists');
        }
        if (existingCategory.slug === updateCategoryDto.slug) {
          throw new ConflictException('Category slug already exists');
        }
      }
    }

    Object.assign(category, updateCategoryDto);
    return this.categoriesRepository.save(category);
  }

  async remove(id: string): Promise<void> {
    const category = await this.findOne(id);
    
    // Check if category has products
    const productCount = await this.categoriesRepository
      .createQueryBuilder('category')
      .leftJoin('category.products', 'products')
      .where('category.id = :id', { id })
      .getCount();

    if (productCount > 0) {
      throw new ConflictException('Cannot delete category with associated products');
    }

    await this.categoriesRepository.remove(category);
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
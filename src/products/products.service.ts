import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Product, ProductStatus } from './product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductQueryDto } from './dto/product-query.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private productsRepository: Repository<Product>,
  ) {}

  async create(createProductDto: CreateProductDto): Promise<Product> {
    // Generate slug if not provided
    if (!createProductDto.slug) {
      createProductDto.slug = this.generateSlug(createProductDto.name);
    }

    // Check if slug already exists
    const existingProduct = await this.productsRepository.findOne({
      where: { slug: createProductDto.slug },
    });

    if (existingProduct) {
      throw new ConflictException('Product slug already exists');
    }

    // Check if SKU already exists (if provided)
    if (createProductDto.sku) {
      const existingBySku = await this.productsRepository.findOne({
        where: { sku: createProductDto.sku },
      });

      if (existingBySku) {
        throw new ConflictException('Product SKU already exists');
      }
    }

    const product = this.productsRepository.create(createProductDto);
    return this.productsRepository.save(product);
  }

  async findAll(queryDto: ProductQueryDto): Promise<{
    products: Product[];
    total: number;
  }> {
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'DESC' } = queryDto;
    
    const queryBuilder = this.createQueryBuilder(queryDto);

    // Add sorting
    if (sortBy && this.isValidSortField(sortBy)) {
      queryBuilder.orderBy(`product.${sortBy}`, sortOrder);
    }

    // Add pagination
    queryBuilder.skip((page - 1) * limit).take(limit);

    // Add relations
    queryBuilder.leftJoinAndSelect('product.category', 'category');

    const [products, total] = await queryBuilder.getManyAndCount();

    return { products, total };
  }

  async findOne(id: string): Promise<Product> {
    const product = await this.productsRepository.findOne({
      where: { id },
      relations: ['category'],
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    // Increment view count
    await this.productsRepository.increment({ id }, 'viewCount', 1);

    return product;
  }

  async findBySlug(slug: string): Promise<Product> {
    const product = await this.productsRepository.findOne({
      where: { slug },
      relations: ['category'],
    });

    if (!product) {
      throw new NotFoundException(`Product with slug ${slug} not found`);
    }

    // Increment view count
    await this.productsRepository.increment({ id: product.id }, 'viewCount', 1);

    return product;
  }

  async update(id: string, updateProductDto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);

    // Generate slug if name is updated but slug is not provided
    if (updateProductDto.name && !updateProductDto.slug) {
      updateProductDto.slug = this.generateSlug(updateProductDto.name);
    }

    // Check for conflicts
    if (updateProductDto.slug) {
      const existingBySlug = await this.productsRepository.findOne({
        where: { slug: updateProductDto.slug },
      });

      if (existingBySlug && existingBySlug.id !== id) {
        throw new ConflictException('Product slug already exists');
      }
    }

    if (updateProductDto.sku) {
      const existingBySku = await this.productsRepository.findOne({
        where: { sku: updateProductDto.sku },
      });

      if (existingBySku && existingBySku.id !== id) {
        throw new ConflictException('Product SKU already exists');
      }
    }

    Object.assign(product, updateProductDto);
    return this.productsRepository.save(product);
  }

  async remove(id: string): Promise<void> {
    const product = await this.findOne(id);
    await this.productsRepository.remove(product);
  }

  async updateStock(id: string, quantity: number): Promise<Product> {
    const product = await this.findOne(id);
    
    product.stockQuantity = quantity;
    
    // Update status based on stock
    if (quantity <= 0 && !product.allowBackorder) {
      product.status = ProductStatus.OUT_OF_STOCK;
    } else if (product.status === ProductStatus.OUT_OF_STOCK && quantity > 0) {
      product.status = ProductStatus.ACTIVE;
    }

    return this.productsRepository.save(product);
  }

  async incrementSalesCount(id: string, count: number = 1): Promise<void> {
    await this.productsRepository.increment({ id }, 'salesCount', count);
  }

  async getFeaturedProducts(limit: number = 10): Promise<Product[]> {
    return this.productsRepository.find({
      where: { 
        isFeatured: true,
        status: ProductStatus.ACTIVE
      },
      relations: ['category'],
      order: { sortOrder: 'ASC', createdAt: 'DESC' },
      take: limit,
    });
  }

  async getRelatedProducts(productId: string, limit: number = 5): Promise<Product[]> {
    const product = await this.findOne(productId);
    
    if (!product.categoryId) {
      return [];
    }

    return this.productsRepository.find({
      where: {
        categoryId: product.categoryId,
        status: ProductStatus.ACTIVE,
      },
      relations: ['category'],
      order: { salesCount: 'DESC', rating: 'DESC' },
      take: limit + 1, // Get one extra to exclude current product
    }).then(products => 
      products.filter(p => p.id !== productId).slice(0, limit)
    );
  }

  private createQueryBuilder(queryDto: ProductQueryDto): SelectQueryBuilder<Product> {
    const queryBuilder = this.productsRepository.createQueryBuilder('product');

    // Search functionality
    if (queryDto.search) {
      // Use LIKE for SQLite compatibility in tests
      const searchOperator = process.env.NODE_ENV === 'test' ? 'LIKE' : 'ILIKE';
      const tagsColumn = process.env.NODE_ENV === 'test' ? 'product.tags' : 'product.tags::text';
      
      queryBuilder.andWhere(
        `(product.name ${searchOperator} :search OR product.description ${searchOperator} :search OR ${tagsColumn} ${searchOperator} :search)`,
        { search: `%${queryDto.search}%` }
      );
    }

    // Category filter
    if (queryDto.categoryId) {
      queryBuilder.andWhere('product.categoryId = :categoryId', { 
        categoryId: queryDto.categoryId 
      });
    }

    // Status filter
    if (queryDto.status) {
      queryBuilder.andWhere('product.status = :status', { status: queryDto.status });
    }

    // Featured filter
    if (queryDto.isFeatured !== undefined) {
      queryBuilder.andWhere('product.isFeatured = :isFeatured', { 
        isFeatured: queryDto.isFeatured 
      });
    }

    // In stock filter
    if (queryDto.inStock) {
      queryBuilder.andWhere(
        '(product.stockQuantity > 0 OR product.allowBackorder = true)'
      );
    }

    // Price range filter
    if (queryDto.minPrice !== undefined) {
      queryBuilder.andWhere('product.price >= :minPrice', { minPrice: queryDto.minPrice });
    }

    if (queryDto.maxPrice !== undefined) {
      queryBuilder.andWhere('product.price <= :maxPrice', { maxPrice: queryDto.maxPrice });
    }

    // Rating filter
    if (queryDto.minRating !== undefined) {
      queryBuilder.andWhere('product.rating >= :minRating', { 
        minRating: queryDto.minRating 
      });
    }

    // Tags filter
    if (queryDto.tags) {
      const tags = queryDto.tags.split(',').map(tag => tag.trim());
      queryBuilder.andWhere('product.tags && :tags', { tags });
    }

    return queryBuilder;
  }

  private isValidSortField(field: string): boolean {
    const validFields = [
      'name', 'price', 'createdAt', 'updatedAt', 'salesCount', 
      'rating', 'viewCount', 'stockQuantity', 'sortOrder'
    ];
    return validFields.includes(field);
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
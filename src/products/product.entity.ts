import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Category } from '../categories/category.entity';
import { OrderItem } from '../order-items/order-item.entity';

export enum ProductStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  OUT_OF_STOCK = 'out_of_stock',
}

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ unique: true })
  slug: string;

  @Column('text', { nullable: true })
  detailedDescription: string;

  @Column('decimal', { precision: 10, scale: 2 })
  price: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  comparePrice: number; // Original price for discount display

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  costPrice: number; // Cost for profit calculation

  @Column({ nullable: true })
  sku: string; // Stock Keeping Unit

  @Column({ nullable: true })
  barcode: string;

  @Column('int', { default: 0 })
  stockQuantity: number;

  @Column('int', { nullable: true })
  lowStockThreshold: number;

  @Column('decimal', { precision: 5, scale: 2, nullable: true })
  weight: number; // in kg

  @Column('simple-array', { nullable: true })
  images: string[]; // Array of image URLs

  @Column({ nullable: true })
  featuredImage: string;

  @Column('simple-array', { nullable: true })
  tags: string[];

  @Column({
    type: process.env.NODE_ENV === 'test' ? 'varchar' : 'enum',
    enum: process.env.NODE_ENV === 'test' ? undefined : ProductStatus,
    default: ProductStatus.DRAFT,
    length: process.env.NODE_ENV === 'test' ? 50 : undefined,
  })
  status: ProductStatus;

  @Column({ default: false })
  isFeatured: boolean;

  @Column({ default: true })
  trackQuantity: boolean;

  @Column({ default: true })
  allowBackorder: boolean;

  @Column('decimal', { precision: 3, scale: 2, nullable: true })
  rating: number; // Average rating

  @Column('int', { default: 0 })
  reviewCount: number;

  @Column('int', { default: 0 })
  viewCount: number;

  @Column('int', { default: 0 })
  salesCount: number;

  @Column({ default: 0 })
  sortOrder: number;

  // SEO fields
  @Column({ nullable: true })
  metaTitle: string;

  @Column({ nullable: true })
  metaDescription: string;

  @Column('simple-array', { nullable: true })
  metaKeywords: string[];

  // Relations
  @ManyToOne(() => Category, category => category.products, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'categoryId' })
  category: Category;

  @Column({ nullable: true })
  categoryId: string;

  @OneToMany(() => OrderItem, orderItem => orderItem.product)
  orderItems: OrderItem[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Virtual fields
  get isOnSale(): boolean {
    return !!(this.comparePrice && this.comparePrice > this.price);
  }

  get discountPercentage(): number {
    if (!this.comparePrice || this.comparePrice <= this.price) {
      return 0;
    }
    return Math.round(((this.comparePrice - this.price) / this.comparePrice) * 100);
  }

  get isInStock(): boolean {
    return this.stockQuantity > 0 || this.allowBackorder;
  }

  get isLowStock(): boolean {
    return !!(this.lowStockThreshold && this.stockQuantity <= this.lowStockThreshold);
  }
}
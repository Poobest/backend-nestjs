import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Order } from '../orders/order.entity';
import { Product } from '../products/product.entity';

@Entity('order_items')
export class OrderItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('int')
  quantity: number;

  @Column('decimal', { precision: 10, scale: 2 })
  unitPrice: number;

  @Column('decimal', { precision: 10, scale: 2 })
  totalPrice: number;

  // Product snapshot data (in case product is deleted or changed)
  @Column()
  productName: string;

  @Column({ nullable: true })
  productSku: string;

  @Column({ nullable: true })
  productImage: string;

  @Column('decimal', { precision: 5, scale: 2, nullable: true })
  productWeight: number;

  // Relations
  @ManyToOne(() => Order, order => order.orderItems, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'orderId' })
  order: Order;

  @Column()
  orderId: string;

  @ManyToOne(() => Product, product => product.orderItems, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'productId' })
  product: Product;

  @Column({ nullable: true })
  productId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Virtual fields
  get totalWeight(): number {
    return this.productWeight ? this.productWeight * this.quantity : 0;
  }

  get unitDiscount(): number {
    if (!this.product) return 0;
    return this.product.comparePrice ? this.product.comparePrice - this.unitPrice : 0;
  }

  get totalDiscount(): number {
    return this.unitDiscount * this.quantity;
  }

  get discountPercentage(): number {
    if (!this.product || !this.product.comparePrice) return 0;
    return Math.round(((this.product.comparePrice - this.unitPrice) / this.product.comparePrice) * 100);
  }
}
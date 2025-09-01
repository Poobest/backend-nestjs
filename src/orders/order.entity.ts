import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { OrderItem } from '../order-items/order-item.entity';

export enum OrderStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  FAILED = 'failed',
  REFUNDED = 'refunded',
}

export enum PaymentMethod {
  CREDIT_CARD = 'credit_card',
  DEBIT_CARD = 'debit_card',
  PAYPAL = 'paypal',
  BANK_TRANSFER = 'bank_transfer',
  CASH_ON_DELIVERY = 'cash_on_delivery',
}

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  orderNumber: string;

  @Column('decimal', { precision: 10, scale: 2 })
  subtotal: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  taxAmount: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  shippingCost: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  discountAmount: number;

  @Column('decimal', { precision: 10, scale: 2 })
  total: number;

  @Column({
    type: process.env.NODE_ENV === 'test' ? 'varchar' : 'enum',
    enum: process.env.NODE_ENV === 'test' ? undefined : OrderStatus,
    default: OrderStatus.PENDING,
    length: process.env.NODE_ENV === 'test' ? 50 : undefined,
  })
  status: OrderStatus;

  @Column({
    type: process.env.NODE_ENV === 'test' ? 'varchar' : 'enum',
    enum: process.env.NODE_ENV === 'test' ? undefined : PaymentStatus,
    default: PaymentStatus.PENDING,
    length: process.env.NODE_ENV === 'test' ? 50 : undefined,
  })
  paymentStatus: PaymentStatus;

  @Column({
    type: process.env.NODE_ENV === 'test' ? 'varchar' : 'enum',
    enum: process.env.NODE_ENV === 'test' ? undefined : PaymentMethod,
    nullable: true,
    length: process.env.NODE_ENV === 'test' ? 50 : undefined,
  })
  paymentMethod: PaymentMethod;

  @Column({ nullable: true })
  paymentTransactionId: string;

  @Column({ nullable: true })
  couponCode: string;

  @Column('text', { nullable: true })
  notes: string;

  // Billing Address
  @Column()
  billingFirstName: string;

  @Column()
  billingLastName: string;

  @Column()
  billingEmail: string;

  @Column({ nullable: true })
  billingPhone: string;

  @Column()
  billingAddressLine1: string;

  @Column({ nullable: true })
  billingAddressLine2: string;

  @Column()
  billingCity: string;

  @Column()
  billingState: string;

  @Column()
  billingPostalCode: string;

  @Column()
  billingCountry: string;

  // Shipping Address
  @Column()
  shippingFirstName: string;

  @Column()
  shippingLastName: string;

  @Column({ nullable: true })
  shippingPhone: string;

  @Column()
  shippingAddressLine1: string;

  @Column({ nullable: true })
  shippingAddressLine2: string;

  @Column()
  shippingCity: string;

  @Column()
  shippingState: string;

  @Column()
  shippingPostalCode: string;

  @Column()
  shippingCountry: string;

  @Column({ nullable: true })
  trackingNumber: string;

  @Column({ nullable: true })
  shippingCarrier: string;

  @Column({ nullable: true })
  estimatedDeliveryDate: Date;

  @Column({ nullable: true })
  actualDeliveryDate: Date;

  // Relations
  @ManyToOne(() => User, user => user.orders, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: string;

  @OneToMany(() => OrderItem, orderItem => orderItem.order, {
    cascade: true,
  })
  orderItems: OrderItem[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Virtual fields
  get fullBillingName(): string {
    return `${this.billingFirstName} ${this.billingLastName}`;
  }

  get fullShippingName(): string {
    return `${this.shippingFirstName} ${this.shippingLastName}`;
  }

  get fullBillingAddress(): string {
    const addressLine2 = this.billingAddressLine2 ? `, ${this.billingAddressLine2}` : '';
    return `${this.billingAddressLine1}${addressLine2}, ${this.billingCity}, ${this.billingState} ${this.billingPostalCode}, ${this.billingCountry}`;
  }

  get fullShippingAddress(): string {
    const addressLine2 = this.shippingAddressLine2 ? `, ${this.shippingAddressLine2}` : '';
    return `${this.shippingAddressLine1}${addressLine2}, ${this.shippingCity}, ${this.shippingState} ${this.shippingPostalCode}, ${this.shippingCountry}`;
  }

  get isShippingRequired(): boolean {
    return this.status !== OrderStatus.CANCELLED && this.status !== OrderStatus.REFUNDED;
  }

  get canBeCancelled(): boolean {
    return this.status === OrderStatus.PENDING || this.status === OrderStatus.PROCESSING;
  }

  get canBeRefunded(): boolean {
    return this.paymentStatus === PaymentStatus.PAID && 
           (this.status === OrderStatus.DELIVERED || this.status === OrderStatus.SHIPPED);
  }
}
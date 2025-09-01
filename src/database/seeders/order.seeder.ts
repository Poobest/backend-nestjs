import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Order, OrderStatus, PaymentStatus, PaymentMethod } from '../../orders/order.entity';
import { OrderItem } from '../../order-items/order-item.entity';
import { User } from '../../users/user.entity';
import { Product } from '../../products/product.entity';
import { faker } from '@faker-js/faker';

@Injectable()
export class OrderSeeder {
  constructor(
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private orderItemRepository: Repository<OrderItem>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
    private dataSource: DataSource,
  ) {}

  async seed(count: number = 500): Promise<void> {
    console.log(`🌱 Seeding ${count} orders...`);

    // Get all users and products
    const users = await this.userRepository.find();
    const products = await this.productRepository.find();

    if (users.length === 0 || products.length === 0) {
      throw new Error('No users or products found. Please seed users and products first.');
    }

    const orders: any[] = [];
    
    for (let i = 0; i < count; i++) {
      const user = faker.helpers.arrayElement(users);
      const orderDate = faker.date.between({ 
        from: new Date('2023-01-01'), 
        to: new Date() 
      });

      // Generate order items (1-5 items per order)
      const itemsCount = faker.number.int({ min: 1, max: 5 });
      const selectedProducts = faker.helpers.arrayElements(products, itemsCount);
      
      let subtotal = 0;
      const orderItems: any[] = [];

      for (const product of selectedProducts) {
        const quantity = faker.number.int({ min: 1, max: 3 });
        const unitPrice = Number(product.price);
        const totalPrice = unitPrice * quantity;
        subtotal += totalPrice;

        orderItems.push({
          quantity,
          unitPrice,
          totalPrice,
          productName: product.name,
          productSku: product.sku,
          productImage: product.featuredImage,
          productWeight: Number(product.weight || 0),
          productId: product.id,
        });
      }

      const taxAmount = subtotal * 0.08; // 8% tax
      const shippingCost = subtotal > 50 ? 0 : faker.number.float({ min: 5, max: 15, fractionDigits: 2 });
      const discountAmount = faker.datatype.boolean({ probability: 0.2 }) 
        ? faker.number.float({ min: 1, max: Math.max(5, subtotal * 0.2), fractionDigits: 2 }) 
        : 0;
      const total = subtotal + taxAmount + shippingCost - discountAmount;

      const order = {
        orderNumber: this.generateOrderNumber(orderDate, i),
        userId: user.id,
        subtotal,
        taxAmount,
        shippingCost,
        discountAmount,
        total,
        status: faker.helpers.weightedArrayElement([
          { weight: 0.4, value: OrderStatus.DELIVERED },
          { weight: 0.3, value: OrderStatus.SHIPPED },
          { weight: 0.15, value: OrderStatus.PROCESSING },
          { weight: 0.1, value: OrderStatus.PENDING },
          { weight: 0.05, value: OrderStatus.CANCELLED }
        ]),
        paymentStatus: faker.helpers.weightedArrayElement([
          { weight: 0.85, value: PaymentStatus.PAID },
          { weight: 0.1, value: PaymentStatus.PENDING },
          { weight: 0.05, value: PaymentStatus.FAILED }
        ]),
        paymentMethod: faker.helpers.arrayElement(Object.values(PaymentMethod)),
        paymentTransactionId: faker.string.alphanumeric(16),
        couponCode: faker.datatype.boolean({ probability: 0.2 }) ? `SAVE${faker.number.int({ min: 10, max: 30 })}` : null,
        notes: faker.datatype.boolean({ probability: 0.3 }) ? faker.lorem.sentence() : null,
        
        // Billing Address
        billingFirstName: user.firstName,
        billingLastName: user.lastName,
        billingEmail: user.email,
        billingPhone: faker.phone.number(),
        billingAddressLine1: faker.location.streetAddress(),
        billingAddressLine2: faker.datatype.boolean({ probability: 0.3 }) ? faker.location.secondaryAddress() : null,
        billingCity: faker.location.city(),
        billingState: faker.location.state(),
        billingPostalCode: faker.location.zipCode(),
        billingCountry: faker.location.country(),

        // Shipping Address (sometimes different from billing)
        shippingFirstName: faker.datatype.boolean({ probability: 0.8 }) ? user.firstName : faker.person.firstName(),
        shippingLastName: faker.datatype.boolean({ probability: 0.8 }) ? user.lastName : faker.person.lastName(),
        shippingPhone: faker.phone.number(),
        shippingAddressLine1: faker.location.streetAddress(),
        shippingAddressLine2: faker.datatype.boolean({ probability: 0.3 }) ? faker.location.secondaryAddress() : null,
        shippingCity: faker.location.city(),
        shippingState: faker.location.state(),
        shippingPostalCode: faker.location.zipCode(),
        shippingCountry: faker.location.country(),

        trackingNumber: faker.datatype.boolean({ probability: 0.7 }) ? faker.string.alphanumeric(10).toUpperCase() : null,
        shippingCarrier: faker.datatype.boolean({ probability: 0.7 }) ? faker.helpers.arrayElement(['FedEx', 'UPS', 'DHL', 'USPS']) : null,
        
        estimatedDeliveryDate: faker.datatype.boolean({ probability: 0.8 }) 
          ? new Date(orderDate.getTime() + (7 * 24 * 60 * 60 * 1000))
          : null,
        actualDeliveryDate: faker.datatype.boolean({ probability: 0.6 }) 
          ? faker.date.between({ from: orderDate, to: new Date() }) 
          : null,

        createdAt: orderDate,
        updatedAt: faker.date.between({ from: orderDate, to: new Date() }),
        orderItems,
      };

      orders.push(order);
    }

    // Save orders with their items using transaction
    const batchSize = 50;
    for (let i = 0; i < orders.length; i += batchSize) {
      const batch = orders.slice(i, i + batchSize);
      
      await this.dataSource.transaction(async manager => {
        for (const orderData of batch) {
          const { orderItems, ...orderInfo } = orderData;
          
          // Save order
          const savedOrder = await manager.save(Order, orderInfo);
          
          // Save order items
          const items = orderItems.map(item => ({
            ...item,
            orderId: savedOrder.id,
          }));
          
          await manager.save(OrderItem, items);
        }
      });

      console.log(`🛒 Saved orders batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(orders.length / batchSize)}`);
    }

    console.log(`✅ Successfully seeded ${orders.length} orders`);
  }

  async clear(): Promise<void> {
    console.log('🧹 Clearing orders and order items...');
    await this.orderItemRepository.delete({});
    await this.orderRepository.delete({});
    console.log('✅ Orders cleared');
  }

  private generateOrderNumber(date: Date, index: number): string {
    const year = date.getFullYear().toString().substr(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const sequence = (index + 1).toString().padStart(4, '0');
    return `ORD${year}${month}${day}${sequence}`;
  }
}
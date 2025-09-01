import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder, DataSource } from 'typeorm';
import { Order, OrderStatus, PaymentStatus } from './order.entity';
import { OrderItem } from '../order-items/order-item.entity';
import { Product } from '../products/product.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { ProductsService } from '../products/products.service';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private ordersRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private orderItemsRepository: Repository<OrderItem>,
    private productsService: ProductsService,
    private dataSource: DataSource,
  ) {}

  async create(createOrderDto: CreateOrderDto, userId: string): Promise<Order> {
    return this.dataSource.transaction(async manager => {
      // Validate products and calculate totals
      let subtotal = 0;
      const orderItems: any[] = [];

      for (const itemDto of createOrderDto.orderItems) {
        const product = await this.productsService.findOne(itemDto.productId);
        
        // Check stock availability
        if (product.trackQuantity && !product.allowBackorder && product.stockQuantity < itemDto.quantity) {
          throw new BadRequestException(
            `Insufficient stock for product ${product.name}. Available: ${product.stockQuantity}, Requested: ${itemDto.quantity}`
          );
        }

        const totalPrice = itemDto.unitPrice * itemDto.quantity;
        subtotal += totalPrice;

        orderItems.push({
          productId: product.id,
          quantity: itemDto.quantity,
          unitPrice: itemDto.unitPrice,
          totalPrice,
          productName: product.name,
          productSku: product.sku,
          productImage: product.featuredImage,
          productWeight: product.weight,
        });
      }

      // Apply discount if coupon is provided
      let discountAmount = 0;
      if (createOrderDto.couponCode) {
        // TODO: Implement coupon validation and discount calculation
        discountAmount = 0;
      }

      const taxAmount = createOrderDto.taxAmount || 0;
      const shippingCost = createOrderDto.shippingCost || 0;
      const total = subtotal + taxAmount + shippingCost - discountAmount;

      // Generate order number
      const orderNumber = await this.generateOrderNumber();

      // Create order
      const order = manager.create(Order, {
        orderNumber,
        userId,
        subtotal,
        taxAmount,
        shippingCost,
        discountAmount,
        total,
        paymentMethod: createOrderDto.paymentMethod,
        couponCode: createOrderDto.couponCode,
        notes: createOrderDto.notes,
        billingEmail: createOrderDto.billingEmail,
        billingFirstName: createOrderDto.billingAddress.firstName,
        billingLastName: createOrderDto.billingAddress.lastName,
        billingPhone: createOrderDto.billingAddress.phone,
        billingAddressLine1: createOrderDto.billingAddress.addressLine1,
        billingAddressLine2: createOrderDto.billingAddress.addressLine2,
        billingCity: createOrderDto.billingAddress.city,
        billingState: createOrderDto.billingAddress.state,
        billingPostalCode: createOrderDto.billingAddress.postalCode,
        billingCountry: createOrderDto.billingAddress.country,
        shippingFirstName: createOrderDto.shippingAddress.firstName,
        shippingLastName: createOrderDto.shippingAddress.lastName,
        shippingPhone: createOrderDto.shippingAddress.phone,
        shippingAddressLine1: createOrderDto.shippingAddress.addressLine1,
        shippingAddressLine2: createOrderDto.shippingAddress.addressLine2,
        shippingCity: createOrderDto.shippingAddress.city,
        shippingState: createOrderDto.shippingAddress.state,
        shippingPostalCode: createOrderDto.shippingAddress.postalCode,
        shippingCountry: createOrderDto.shippingAddress.country,
      });

      const savedOrder = await manager.save(Order, order);

      // Create order items
      const orderItemEntities = orderItems.map(item => 
        manager.create(OrderItem, {
          ...item,
          orderId: savedOrder.id,
        })
      );

      await manager.save(OrderItem, orderItemEntities);

      // Update product stock and sales count
      for (const itemDto of createOrderDto.orderItems) {
        const product = await manager.findOne(Product, { where: { id: itemDto.productId } });
        if (product && product.trackQuantity) {
          product.stockQuantity = Math.max(0, product.stockQuantity - itemDto.quantity);
          if (product.stockQuantity <= 0 && !product.allowBackorder) {
            product.status = 'out_of_stock' as any;
          }
          await manager.save(Product, product);
        }
        
        // Increment sales count
        await this.productsService.incrementSalesCount(itemDto.productId, itemDto.quantity);
      }

      return this.findOne(savedOrder.id);
    });
  }

  async findAll(queryDto: OrderQueryDto): Promise<{
    orders: Order[];
    total: number;
  }> {
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'DESC' } = queryDto;
    
    const queryBuilder = this.createQueryBuilder(queryDto);

    // Add sorting
    if (sortBy && this.isValidSortField(sortBy)) {
      queryBuilder.orderBy(`order.${sortBy}`, sortOrder);
    }

    // Add pagination
    queryBuilder.skip((page - 1) * limit).take(limit);

    // Add relations
    queryBuilder
      .leftJoinAndSelect('order.orderItems', 'orderItems')
      .leftJoinAndSelect('orderItems.product', 'product')
      .leftJoinAndSelect('order.user', 'user');

    const [orders, total] = await queryBuilder.getManyAndCount();

    return { orders, total };
  }

  async findOne(id: string): Promise<Order> {
    const order = await this.ordersRepository.findOne({
      where: { id },
      relations: ['orderItems', 'orderItems.product', 'user'],
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return order;
  }

  async findByOrderNumber(orderNumber: string): Promise<Order> {
    const order = await this.ordersRepository.findOne({
      where: { orderNumber },
      relations: ['orderItems', 'orderItems.product', 'user'],
    });

    if (!order) {
      throw new NotFoundException(`Order with number ${orderNumber} not found`);
    }

    return order;
  }

  async findByUserId(userId: string, queryDto: OrderQueryDto): Promise<{
    orders: Order[];
    total: number;
  }> {
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'DESC' } = queryDto;
    
    const queryBuilder = this.ordersRepository.createQueryBuilder('order')
      .where('order.userId = :userId', { userId });

    // Apply other filters
    this.applyFilters(queryBuilder, queryDto);

    // Add sorting
    if (sortBy && this.isValidSortField(sortBy)) {
      queryBuilder.orderBy(`order.${sortBy}`, sortOrder);
    }

    // Add pagination
    queryBuilder.skip((page - 1) * limit).take(limit);

    // Add relations
    queryBuilder
      .leftJoinAndSelect('order.orderItems', 'orderItems')
      .leftJoinAndSelect('orderItems.product', 'product');

    const [orders, total] = await queryBuilder.getManyAndCount();

    return { orders, total };
  }

  async update(id: string, updateOrderDto: UpdateOrderDto): Promise<Order> {
    const order = await this.findOne(id);

    // Validate status transitions
    if (updateOrderDto.status && !this.isValidStatusTransition(order.status, updateOrderDto.status)) {
      throw new BadRequestException(
        `Cannot transition from ${order.status} to ${updateOrderDto.status}`
      );
    }

    Object.assign(order, updateOrderDto);
    
    // Update delivery date if status is delivered
    if (updateOrderDto.status === OrderStatus.DELIVERED && !order.actualDeliveryDate) {
      order.actualDeliveryDate = new Date();
    }

    return this.ordersRepository.save(order);
  }

  async cancel(id: string): Promise<Order> {
    const order = await this.findOne(id);

    if (!order.canBeCancelled) {
      throw new BadRequestException('Order cannot be cancelled at this stage');
    }

    return this.dataSource.transaction(async manager => {
      // Restore product stock
      for (const item of order.orderItems) {
        if (item.product && item.product.trackQuantity) {
          const product = await manager.findOne(Product, { where: { id: item.productId } });
          if (product) {
            product.stockQuantity += item.quantity;
            if (product.status === 'out_of_stock' && product.stockQuantity > 0) {
              product.status = 'active' as any;
            }
            await manager.save(Product, product);
          }
        }
      }

      // Update order status
      order.status = OrderStatus.CANCELLED;
      return manager.save(Order, order);
    });
  }

  async getOrderStats(userId?: string): Promise<{
    totalOrders: number;
    totalRevenue: number;
    averageOrderValue: number;
    ordersByStatus: { [key: string]: number };
  }> {
    const queryBuilder = this.ordersRepository.createQueryBuilder('order');
    
    if (userId) {
      queryBuilder.where('order.userId = :userId', { userId });
    }

    const orders = await queryBuilder.getMany();

    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, order) => sum + Number(order.total), 0);
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    const ordersByStatus = orders.reduce((acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    return {
      totalOrders,
      totalRevenue,
      averageOrderValue,
      ordersByStatus,
    };
  }

  private createQueryBuilder(queryDto: OrderQueryDto): SelectQueryBuilder<Order> {
    const queryBuilder = this.ordersRepository.createQueryBuilder('order');
    this.applyFilters(queryBuilder, queryDto);
    return queryBuilder;
  }

  private applyFilters(queryBuilder: SelectQueryBuilder<Order>, queryDto: OrderQueryDto): void {
    // Search functionality
    if (queryDto.search) {
      const searchOperator = process.env.NODE_ENV === 'test' ? 'LIKE' : 'ILIKE';
      queryBuilder.andWhere(
        `(order.orderNumber ${searchOperator} :search OR order.billingEmail ${searchOperator} :search OR ` +
        `order.billingFirstName ${searchOperator} :search OR order.billingLastName ${searchOperator} :search)`,
        { search: `%${queryDto.search}%` }
      );
    }

    // User filter
    if (queryDto.userId) {
      queryBuilder.andWhere('order.userId = :userId', { userId: queryDto.userId });
    }

    // Status filter
    if (queryDto.status) {
      queryBuilder.andWhere('order.status = :status', { status: queryDto.status });
    }

    // Payment status filter
    if (queryDto.paymentStatus) {
      queryBuilder.andWhere('order.paymentStatus = :paymentStatus', { 
        paymentStatus: queryDto.paymentStatus 
      });
    }

    // Payment method filter
    if (queryDto.paymentMethod) {
      queryBuilder.andWhere('order.paymentMethod = :paymentMethod', { 
        paymentMethod: queryDto.paymentMethod 
      });
    }

    // Date range filter
    if (queryDto.startDate) {
      queryBuilder.andWhere('order.createdAt >= :startDate', { startDate: queryDto.startDate });
    }

    if (queryDto.endDate) {
      queryBuilder.andWhere('order.createdAt <= :endDate', { endDate: queryDto.endDate });
    }

    // Total range filter
    if (queryDto.minTotal !== undefined) {
      queryBuilder.andWhere('order.total >= :minTotal', { minTotal: queryDto.minTotal });
    }

    if (queryDto.maxTotal !== undefined) {
      queryBuilder.andWhere('order.total <= :maxTotal', { maxTotal: queryDto.maxTotal });
    }
  }

  private isValidSortField(field: string): boolean {
    const validFields = [
      'orderNumber', 'total', 'createdAt', 'updatedAt', 'status', 
      'paymentStatus', 'billingEmail', 'billingFirstName', 'billingLastName'
    ];
    return validFields.includes(field);
  }

  private isValidStatusTransition(currentStatus: OrderStatus, newStatus: OrderStatus): boolean {
    const validTransitions: Record<OrderStatus, OrderStatus[]> = {
      [OrderStatus.PENDING]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
      [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
      [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
      [OrderStatus.DELIVERED]: [OrderStatus.REFUNDED],
      [OrderStatus.CANCELLED]: [],
      [OrderStatus.REFUNDED]: [],
    };

    return validTransitions[currentStatus]?.includes(newStatus) || false;
  }

  private async generateOrderNumber(): Promise<string> {
    const date = new Date();
    const year = date.getFullYear().toString().substr(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    
    // Get count of orders today
    const startOfDay = new Date(date.setHours(0, 0, 0, 0));
    const endOfDay = new Date(date.setHours(23, 59, 59, 999));
    
    const count = await this.ordersRepository.count({
      where: {
        createdAt: {
          $gte: startOfDay,
          $lte: endOfDay,
        } as any,
      },
    });

    const sequence = (count + 1).toString().padStart(4, '0');
    return `ORD${year}${month}${day}${sequence}`;
  }
}
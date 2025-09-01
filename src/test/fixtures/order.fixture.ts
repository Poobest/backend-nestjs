import { Order, OrderStatus, PaymentStatus, PaymentMethod } from '../../orders/order.entity';
import { OrderItem } from '../../order-items/order-item.entity';
import { CreateOrderDto, CreateOrderItemDto, AddressDto } from '../../orders/dto/create-order.dto';
import { createMockUser } from './user.fixture';
import { createMockProduct } from './product.fixture';

export const createMockOrder = (overrides: Partial<Order> = {}): Order => {
  const order = new Order();
  order.id = 'order-1';
  order.orderNumber = 'ORD240101001';
  order.subtotal = 199.98;
  order.taxAmount = 16.00;
  order.shippingCost = 9.99;
  order.discountAmount = 0;
  order.total = 225.97;
  order.status = OrderStatus.PROCESSING;
  order.paymentStatus = PaymentStatus.PAID;
  order.paymentMethod = PaymentMethod.CREDIT_CARD;
  order.paymentTransactionId = 'tx_123456';
  order.notes = 'Please handle with care';
  
  // Billing address
  order.billingFirstName = 'John';
  order.billingLastName = 'Doe';
  order.billingEmail = 'john@example.com';
  order.billingPhone = '+1234567890';
  order.billingAddressLine1 = '123 Main St';
  order.billingCity = 'Anytown';
  order.billingState = 'CA';
  order.billingPostalCode = '12345';
  order.billingCountry = 'USA';

  // Shipping address
  order.shippingFirstName = 'John';
  order.shippingLastName = 'Doe';
  order.shippingPhone = '+1234567890';
  order.shippingAddressLine1 = '123 Main St';
  order.shippingCity = 'Anytown';
  order.shippingState = 'CA';
  order.shippingPostalCode = '12345';
  order.shippingCountry = 'USA';

  order.userId = 'user-1';
  order.user = createMockUser();
  order.orderItems = [];
  order.createdAt = new Date('2024-01-01');
  order.updatedAt = new Date('2024-01-01');

  return Object.assign(order, overrides);
};

export const createMockOrderItem = (overrides: Partial<OrderItem> = {}): OrderItem => {
  const orderItem = new OrderItem();
  orderItem.id = 'order-item-1';
  orderItem.quantity = 2;
  orderItem.unitPrice = 99.99;
  orderItem.totalPrice = 199.98;
  orderItem.productName = 'Test Product';
  orderItem.productSku = 'TEST-001';
  orderItem.productImage = 'https://example.com/product.jpg';
  orderItem.productWeight = 1.5;
  orderItem.orderId = 'order-1';
  orderItem.productId = 'product-1';
  orderItem.product = createMockProduct();
  orderItem.createdAt = new Date('2024-01-01');
  orderItem.updatedAt = new Date('2024-01-01');

  return Object.assign(orderItem, overrides);
};

export const createAddressDto = (overrides: Partial<AddressDto> = {}): AddressDto => {
  return {
    firstName: 'John',
    lastName: 'Doe',
    phone: '+1234567890',
    addressLine1: '123 Test St',
    city: 'Test City',
    state: 'Test State',
    postalCode: '12345',
    country: 'Test Country',
    ...overrides,
  };
};

export const createOrderItemDto = (overrides: Partial<CreateOrderItemDto> = {}): CreateOrderItemDto => {
  return {
    productId: 'product-1',
    quantity: 2,
    unitPrice: 99.99,
    ...overrides,
  };
};

export const createOrderDto = (overrides: Partial<CreateOrderDto> = {}): CreateOrderDto => {
  return {
    orderItems: [createOrderItemDto()],
    paymentMethod: PaymentMethod.CREDIT_CARD,
    billingEmail: 'john@example.com',
    billingAddress: createAddressDto(),
    shippingAddress: createAddressDto(),
    ...overrides,
  };
};

export const createMockOrderArray = (count: number = 3): Order[] => {
  return Array.from({ length: count }, (_, index) =>
    createMockOrder({
      id: `order-${index + 1}`,
      orderNumber: `ORD24010100${index + 1}`,
      userId: `user-${index + 1}`,
    })
  );
};
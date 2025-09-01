import { PartialType, OmitType } from '@nestjs/mapped-types';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { CreateOrderDto } from './create-order.dto';
import { OrderStatus, PaymentStatus } from '../order.entity';

export class UpdateOrderDto extends PartialType(
  OmitType(CreateOrderDto, ['orderItems', 'billingEmail', 'billingAddress', 'shippingAddress'] as const)
) {
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @IsOptional()
  @IsEnum(PaymentStatus)
  paymentStatus?: PaymentStatus;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  paymentTransactionId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  trackingNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  shippingCarrier?: string;
}
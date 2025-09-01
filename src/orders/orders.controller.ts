import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  ParseUUIDPipe,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role, UserRole } from '../users/user.entity';
import { ResponseBuilderService } from '../common/services/response-builder.service';
import { ApiResponse } from '../common/types/api-response.type';
import { HttpStatus } from '../common/enums/http-status.enum';
import { Order } from './order.entity';
import { GetUser } from '../common/decorators/get-user.decorator';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly responseBuilder: ResponseBuilderService,
  ) {}

  @Post()
  async create(
    @Body() createOrderDto: CreateOrderDto,
    @GetUser('id') userId: string,
    @Req() req: Request,
  ): Promise<ApiResponse<Order | null>> {
    const order = await this.ordersService.create(createOrderDto, userId);
    return this.responseBuilder.created(order, 'Order created successfully', req);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  async findAll(
    @Query() queryDto: OrderQueryDto,
    @Req() req: Request,
  ): Promise<ApiResponse<Order[]>> {
    const { orders, total } = await this.ordersService.findAll(queryDto);
    
    const { page = 1, limit = 10 } = queryDto;
    const totalPages = Math.ceil(total / limit);
    
    return this.responseBuilder.successWithPagination(
      orders,
      'Orders retrieved successfully',
      req,
      {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    );
  }

  @Get('my-orders')
  async getMyOrders(
    @Query() queryDto: OrderQueryDto,
    @GetUser('id') userId: string,
    @Req() req: Request,
  ): Promise<ApiResponse<Order[]>> {
    const { orders, total } = await this.ordersService.findByUserId(userId, queryDto);
    
    const { page = 1, limit = 10 } = queryDto;
    const totalPages = Math.ceil(total / limit);
    
    return this.responseBuilder.successWithPagination(
      orders,
      'My orders retrieved successfully',
      req,
      {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    );
  }

  @Get('stats')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  async getStats(
    @Query('userId') userId?: string,
    @Req() req?: Request,
  ): Promise<ApiResponse<any>> {
    const stats = await this.ordersService.getOrderStats(userId);
    return this.responseBuilder.success(stats, 'Order statistics retrieved successfully', HttpStatus.OK, req);
  }

  @Get('my-stats')
  async getMyStats(
    @GetUser('id') userId: string,
    @Req() req: Request,
  ): Promise<ApiResponse<any>> {
    const stats = await this.ordersService.getOrderStats(userId);
    return this.responseBuilder.success(stats, 'My order statistics retrieved successfully', HttpStatus.OK, req);
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @GetUser('id') userId: string,
    @GetUser('role') userRole: UserRole,
    @Req() req: Request,
  ): Promise<ApiResponse<Order | null>> {
    const order = await this.ordersService.findOne(id);
    
    // Users can only see their own orders unless they are admin/manager
    if (order.userId !== userId && userRole !== UserRole.ADMIN && userRole !== UserRole.MODERATOR) {
      return this.responseBuilder.forbidden('Access denied to this order', req);
    }
    
    return this.responseBuilder.success(order, 'Order retrieved successfully', HttpStatus.OK, req);
  }

  @Get('number/:orderNumber')
  async findByOrderNumber(
    @Param('orderNumber') orderNumber: string,
    @GetUser('id') userId: string,
    @GetUser('role') userRole: UserRole,
    @Req() req: Request,
  ): Promise<ApiResponse<Order | null>> {
    const order = await this.ordersService.findByOrderNumber(orderNumber);
    
    // Users can only see their own orders unless they are admin/manager
    if (order.userId !== userId && userRole !== UserRole.ADMIN && userRole !== UserRole.MODERATOR) {
      return this.responseBuilder.forbidden('Access denied to this order', req);
    }
    
    return this.responseBuilder.success(order, 'Order retrieved successfully', HttpStatus.OK, req);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateOrderDto: UpdateOrderDto,
    @Req() req: Request,
  ): Promise<ApiResponse<Order | null>> {
    const order = await this.ordersService.update(id, updateOrderDto);
    return this.responseBuilder.success(order, 'Order updated successfully', HttpStatus.OK, req);
  }

  @Patch(':id/cancel')
  async cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @GetUser('id') userId: string,
    @GetUser('role') userRole: UserRole,
    @Req() req: Request,
  ): Promise<ApiResponse<Order | null>> {
    const order = await this.ordersService.findOne(id);
    
    // Users can only cancel their own orders unless they are admin/manager
    if (order.userId !== userId && userRole !== UserRole.ADMIN && userRole !== UserRole.MODERATOR) {
      return this.responseBuilder.forbidden('Access denied to cancel this order', req);
    }
    
    const cancelledOrder = await this.ordersService.cancel(id);
    return this.responseBuilder.success(cancelledOrder, 'Order cancelled successfully', HttpStatus.OK, req);
  }
}
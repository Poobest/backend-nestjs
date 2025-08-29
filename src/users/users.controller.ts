import {
  Controller,
  Get,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Query,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User, UserRole } from './user.entity';
import { ResponseBuilderService } from '../common/services/response-builder.service';
import { PaginationDto } from '../common/dto/pagination.dto';
import { HttpStatus } from '../common/enums/http-status.enum';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private usersService: UsersService,
    private responseBuilder: ResponseBuilderService,
  ) {}

  @Get()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async findAll(@Query() paginationDto: PaginationDto, @Req() request: Request) {
    const { users, total } = await this.usersService.findAllPaginated(paginationDto);
    
    return this.responseBuilder.paginated(
      users,
      paginationDto.page!,
      paginationDto.limit!,
      total,
      'Users retrieved successfully',
      request,
    );
  }

  @Get('me')
  getMe(@CurrentUser() user: User, @Req() request: Request) {
    const { password, ...userWithoutPassword } = user;
    
    return this.responseBuilder.success(
      userWithoutPassword,
      'Current user profile retrieved successfully',
      HttpStatus.OK,
      request,
    );
  }

  @Get(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async findOne(@Param('id') id: string, @Req() request: Request) {
    const user = await this.usersService.findById(id);
    
    if (!user) {
      return this.responseBuilder.notFound('User not found', request);
    }

    const { password, ...userWithoutPassword } = user;
    
    return this.responseBuilder.success(
      userWithoutPassword,
      'User retrieved successfully',
      HttpStatus.OK,
      request,
    );
  }

  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async update(
    @Param('id') id: string, 
    @Body() updateData: Partial<User>,
    @Req() request: Request,
  ) {
    const user = await this.usersService.update(id, updateData);
    const { password, ...userWithoutPassword } = user;
    
    return this.responseBuilder.success(
      userWithoutPassword,
      'User updated successfully',
      HttpStatus.OK,
      request,
    );
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string, @Req() request: Request) {
    await this.usersService.remove(id);
    
    return this.responseBuilder.noContent(
      'User deleted successfully',
      request,
    );
  }
}
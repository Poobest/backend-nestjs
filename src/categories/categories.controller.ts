import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Put,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../users/user.entity';
import { ResponseBuilderService } from '../common/services/response-builder.service';
import { PaginationDto } from '../common/dto/pagination.dto';
import { HttpStatus } from '../common/enums/http-status.enum';

@Controller('categories')
export class CategoriesController {
  constructor(
    private readonly categoriesService: CategoriesService,
    private readonly responseBuilder: ResponseBuilderService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  async create(@Body() createCategoryDto: CreateCategoryDto, @Req() request: Request) {
    const category = await this.categoriesService.create(createCategoryDto);
    
    return this.responseBuilder.created(
      category,
      'Category created successfully',
      request,
    );
  }

  @Get()
  async findAll(@Query() paginationDto: PaginationDto, @Req() request: Request) {
    // If no pagination params, return all categories
    if (!paginationDto.page && !paginationDto.limit) {
      const categories = await this.categoriesService.findAll();
      return this.responseBuilder.success(
        categories,
        'Categories retrieved successfully',
        HttpStatus.OK,
        request,
      );
    }

    // Return paginated results
    const { categories, total } = await this.categoriesService.findAllPaginated(paginationDto);
    
    return this.responseBuilder.paginated(
      categories,
      paginationDto.page!,
      paginationDto.limit!,
      total,
      'Categories retrieved successfully',
      request,
    );
  }

  @Get('slug/:slug')
  async findBySlug(@Param('slug') slug: string, @Req() request: Request) {
    const category = await this.categoriesService.findBySlug(slug);
    
    return this.responseBuilder.success(
      category,
      'Category retrieved successfully',
      HttpStatus.OK,
      request,
    );
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() request: Request) {
    const category = await this.categoriesService.findOne(id);
    
    return this.responseBuilder.success(
      category,
      'Category retrieved successfully',
      HttpStatus.OK,
      request,
    );
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  async update(
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
    @Req() request: Request,
  ) {
    const category = await this.categoriesService.update(id, updateCategoryDto);
    
    return this.responseBuilder.success(
      category,
      'Category updated successfully',
      HttpStatus.OK,
      request,
    );
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string, @Req() request: Request) {
    await this.categoriesService.remove(id);
    
    return this.responseBuilder.noContent(
      'Category deleted successfully',
      request,
    );
  }
}
import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';
import { ResponseBuilderService } from '../common/services/response-builder.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { createMockCategory, createCategoryDto, createMockCategoryArray } from '../test/fixtures/category.fixture';
import { createMockRequest } from '../test/utils/test-db.util';
import { HttpStatus, ResponseStatus } from '../common/enums/http-status.enum';

describe('CategoriesController', () => {
  let controller: CategoriesController;
  let categoriesService: jest.Mocked<CategoriesService>;
  let responseBuilder: jest.Mocked<ResponseBuilderService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [
        {
          provide: CategoriesService,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findOne: jest.fn(),
            findBySlug: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
          },
        },
        {
          provide: ResponseBuilderService,
          useValue: {
            success: jest.fn(),
            paginated: jest.fn(),
            noContent: jest.fn(),
            created: jest.fn(),
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<CategoriesController>(CategoriesController);
    categoriesService = module.get(CategoriesService);
    responseBuilder = module.get(ResponseBuilderService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a new category', async () => {
      const createCategoryDtoData = createCategoryDto();
      const mockCategory = createMockCategory({ name: createCategoryDtoData.name });
      const mockRequest = createMockRequest();
      const mockResponse = {
        status: ResponseStatus.SUCCESS as any,
        statusCode: 201,
        message: 'Category created successfully',
        data: mockCategory,
        timestamp: '2023-01-01T00:00:00Z',
        path: '/categories',
      };

      categoriesService.create.mockResolvedValue(mockCategory);
      responseBuilder.created.mockReturnValue(mockResponse);

      const result = await controller.create(createCategoryDtoData, mockRequest);

      expect(categoriesService.create).toHaveBeenCalledWith(createCategoryDtoData);
      expect(responseBuilder.created).toHaveBeenCalledWith(
        mockCategory,
        'Category created successfully',
        mockRequest
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('findAll', () => {
    it('should return all categories when no pagination params', async () => {
      const query = {};
      const mockCategories = createMockCategoryArray(5);
      const mockRequest = createMockRequest();
      const mockResponse = {
        status: ResponseStatus.SUCCESS as any,
        statusCode: 200,
        message: 'Categories retrieved successfully',
        data: mockCategories,
        timestamp: '2023-01-01T00:00:00Z',
        path: '/categories',
      };

      categoriesService.findAll.mockResolvedValue(mockCategories);
      responseBuilder.success.mockReturnValue(mockResponse);

      const result = await controller.findAll(query, mockRequest);

      expect(categoriesService.findAll).toHaveBeenCalledWith();
      expect(responseBuilder.success).toHaveBeenCalledWith(
        mockCategories,
        'Categories retrieved successfully',
        HttpStatus.OK,
        mockRequest
      );
      expect(result).toEqual(mockResponse);
    });

    it('should return paginated categories when pagination params provided', async () => {
      const query = { page: 1, limit: 10 };
      const mockCategories = createMockCategoryArray(5);
      const total = 5;
      const mockRequest = createMockRequest();
      const serviceResult = { categories: mockCategories, total };
      const mockResponse = {
        status: ResponseStatus.SUCCESS as any,
        statusCode: 200,
        message: 'Categories retrieved successfully',
        data: mockCategories,
        timestamp: '2023-01-01T00:00:00Z',
        path: '/categories',
      };

      categoriesService.findAllPaginated = jest.fn().mockResolvedValue(serviceResult);
      responseBuilder.paginated.mockReturnValue(mockResponse);

      const result = await controller.findAll(query, mockRequest);

      expect(categoriesService.findAllPaginated).toHaveBeenCalledWith(query);
      expect(responseBuilder.paginated).toHaveBeenCalledWith(
        mockCategories,
        1,
        10,
        total,
        'Categories retrieved successfully',
        mockRequest
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('findOne', () => {
    it('should return a category by id', async () => {
      const categoryId = 'category-1';
      const mockCategory = createMockCategory({ id: categoryId });
      const mockRequest = createMockRequest();
      const mockResponse = {
        status: ResponseStatus.SUCCESS as any,
        statusCode: 200,
        message: 'Category retrieved successfully',
        data: mockCategory,
        timestamp: '2023-01-01T00:00:00Z',
        path: '/categories/category-1',
      };

      categoriesService.findOne.mockResolvedValue(mockCategory);
      responseBuilder.success.mockReturnValue(mockResponse);

      const result = await controller.findOne(categoryId, mockRequest);

      expect(categoriesService.findOne).toHaveBeenCalledWith(categoryId);
      expect(responseBuilder.success).toHaveBeenCalledWith(
        mockCategory,
        'Category retrieved successfully',
        HttpStatus.OK,
        mockRequest
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('findBySlug', () => {
    it('should return a category by slug', async () => {
      const slug = 'test-category';
      const mockCategory = createMockCategory({ slug });
      const mockRequest = createMockRequest();
      const mockResponse = {
        status: ResponseStatus.SUCCESS as any,
        statusCode: 200,
        message: 'Category retrieved successfully',
        data: mockCategory,
        timestamp: '2023-01-01T00:00:00Z',
        path: '/categories/slug/test-category',
      };

      categoriesService.findBySlug.mockResolvedValue(mockCategory);
      responseBuilder.success.mockReturnValue(mockResponse);

      const result = await controller.findBySlug(slug, mockRequest);

      expect(categoriesService.findBySlug).toHaveBeenCalledWith(slug);
      expect(responseBuilder.success).toHaveBeenCalledWith(
        mockCategory,
        'Category retrieved successfully',
        HttpStatus.OK,
        mockRequest
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('update', () => {
    it('should update a category', async () => {
      const categoryId = 'category-1';
      const updateData = { name: 'Updated Category', description: 'Updated description' };
      const mockCategory = createMockCategory({ id: categoryId, ...updateData });
      const mockRequest = createMockRequest();
      const mockResponse = {
        status: ResponseStatus.SUCCESS as any,
        statusCode: 200,
        message: 'Category updated successfully',
        data: mockCategory,
        timestamp: '2023-01-01T00:00:00Z',
        path: '/categories/category-1',
      };

      categoriesService.update.mockResolvedValue(mockCategory);
      responseBuilder.success.mockReturnValue(mockResponse);

      const result = await controller.update(categoryId, updateData, mockRequest);

      expect(categoriesService.update).toHaveBeenCalledWith(categoryId, updateData);
      expect(responseBuilder.success).toHaveBeenCalledWith(
        mockCategory,
        'Category updated successfully',
        HttpStatus.OK,
        mockRequest
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('remove', () => {
    it('should remove a category', async () => {
      const categoryId = 'category-1';
      const mockRequest = createMockRequest();
      const mockResponse = {
        status: ResponseStatus.SUCCESS as any,
        statusCode: 204,
        message: 'Category deleted successfully',
        data: null,
        timestamp: '2023-01-01T00:00:00Z',
        path: '/categories/category-1',
      };

      categoriesService.remove.mockResolvedValue(undefined);
      responseBuilder.noContent.mockReturnValue(mockResponse);

      const result = await controller.remove(categoryId, mockRequest);

      expect(categoriesService.remove).toHaveBeenCalledWith(categoryId);
      expect(responseBuilder.noContent).toHaveBeenCalledWith(
        'Category deleted successfully',
        mockRequest
      );
      expect(result).toEqual(mockResponse);
    });
  });

});
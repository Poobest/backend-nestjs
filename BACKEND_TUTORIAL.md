# NestJS Backend Development Tutorial

## ภาพรวมของโปรเจค

โปรเจคนี้เป็น **E-commerce Backend API** ที่สร้างด้วย **NestJS** ซึ่งเป็น Node.js Framework ที่ใช้ TypeScript และมีโครงสร้างที่ได้แรงบันดาลใจมาจาก Angular

### สถาปัตยกรรมหลัก (Architecture Overview)

```
Backend Architecture:
┌─────────────────────────────────────────────────────────────────┐
│                     Client (Frontend)                          │
└─────────────────────────┬───────────────────────────────────────┘
                          │ HTTP Requests
┌─────────────────────────▼───────────────────────────────────────┐
│                  API Gateway Layer                             │
│  • Request ID Middleware                                       │
│  • CORS Configuration                                          │
│  • Request/Response Logging                                    │
└─────────────────────────┬───────────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────────┐
│               Authentication Layer                             │
│  • JWT Strategy                                                │
│  • Local Strategy (Username/Password)                          │
│  • Role-based Access Control                                   │
│  • Guards & Decorators                                         │
└─────────────────────────┬───────────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────────┐
│                  Business Logic Layer                          │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐                │
│  │   Users     │ │   Products  │ │   Orders    │                │
│  │   Module    │ │   Module    │ │   Module    │                │
│  └─────────────┘ └─────────────┘ └─────────────┘                │
│  ┌─────────────┐ ┌─────────────┐                                │
│  │    Auth     │ │ Categories  │                                │
│  │   Module    │ │   Module    │                                │
│  └─────────────┘ └─────────────┘                                │
└─────────────────────────┬───────────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────────┐
│                Response Formatting Layer                       │
│  • Transform Response Interceptor                              │
│  • Exception Filters                                          │
│  • Response Builder Service                                   │
└─────────────────────────┬───────────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────────┐
│                 Data Persistence Layer                         │
│  • TypeORM (ORM)                                               │
│  • PostgreSQL Database                                         │
│  • Entity Models                                               │
│  • Repository Pattern                                          │
└─────────────────────────────────────────────────────────────────┘
```

---

## Step 1: การตั้งค่าเริ่มต้น (Project Setup)

### 1.1 การติดตั้ง Dependencies

```bash
# Core NestJS dependencies
npm install @nestjs/common @nestjs/core @nestjs/platform-express

# Database & ORM
npm install @nestjs/typeorm typeorm pg

# Authentication & Security
npm install @nestjs/jwt @nestjs/passport passport passport-jwt passport-local bcryptjs

# Configuration & Validation
npm install @nestjs/config class-validator class-transformer

# API Documentation
npm install @nestjs/swagger

# Development dependencies
npm install -D @types/passport-jwt @types/passport-local @types/bcryptjs @types/pg
```

**ทำไมถึงเลือกเทคโนโลยีเหล่านี้:**

- **NestJS**: ให้โครงสร้างที่ชัดเจน, TypeScript native, Decorator pattern, Dependency Injection
- **TypeORM**: ORM ที่ทำงานดีกับ TypeScript, รองรับหลาย Database
- **PostgreSQL**: Relational database ที่เสถียร, รองรับ ACID transactions
- **JWT**: Stateless authentication, ง่ายต่อการ scale

### 1.2 โครงสร้างโฟลเดอร์

```
src/
├── app.module.ts              # Root module
├── main.ts                    # Application entry point
├── auth/                      # Authentication module
│   ├── auth.module.ts
│   ├── auth.service.ts
│   ├── auth.controller.ts
│   ├── dto/
│   └── strategies/
├── users/                     # User management
│   ├── users.module.ts
│   ├── users.service.ts
│   ├── users.controller.ts
│   ├── user.entity.ts
│   └── dto/
├── products/                  # Product management
│   └── ...
├── orders/                    # Order management
│   └── ...
├── common/                    # Shared utilities
│   ├── decorators/
│   ├── guards/
│   ├── interceptors/
│   ├── filters/
│   └── dto/
└── database/                  # Database configuration
    └── seeders/
```

**ข้อดีของโครงสร้างนี้:**
- แยกโมดูลตามหน้าที่ (Separation of Concerns)
- ง่ายต่อการขยายและบำรุงรักษา
- ทีมสามารถทำงานแยกกันได้

---

## Step 2: การกำหนดค่าฐานข้อมูล (Database Configuration)

### 2.1 Database Connection Setup

```typescript
// src/app.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true, // ทำให้ config ใช้ได้ทั่วทั้งแอป
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_HOST'),
        port: parseInt(configService.get('DB_PORT') || '5432'),
        username: configService.get('DB_USERNAME'),
        password: configService.get('DB_PASSWORD'),
        database: configService.get('DB_DATABASE'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: configService.get('NODE_ENV') === 'development', // อันตราย! ใช้เฉพาะ dev
        logging: configService.get('NODE_ENV') === 'development',
      }),
      inject: [ConfigService],
    }),
  ],
})
export class AppModule {}
```

**การอธิบาย:**
- **`forRootAsync`**: ใช้เมื่อต้องการ configuration แบบ asynchronous
- **`synchronize: true`**: TypeORM จะสร้าง/แก้ไขตารางอัตโนมัติตาม entities (ระวัง! ใช้เฉพาะ development)
- **Environment Variables**: แยกการตั้งค่าออกจาก code เพื่อความปลอดภัย

**ข้อดี:**
- ความยืดหยุ่นในการเปลี่ยน environment
- ปลอดภัยจากการ expose credentials

**ข้อเสีย:**
- ต้องจัดการ environment variables ให้ดี
- `synchronize` อันตรายใน production

### 2.2 Entity Definition

```typescript
// src/users/user.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, BeforeInsert } from 'typeorm';
import * as bcrypt from 'bcryptjs';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column()
  password: string;

  @Column({ type: 'enum', enum: ['admin', 'user'], default: 'user' })
  role: string;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Hash password ก่อน save
  @BeforeInsert()
  async hashPassword() {
    this.password = await bcrypt.hash(this.password, 12);
  }

  // Method เพื่อ validate password
  async validatePassword(password: string): Promise<boolean> {
    return bcrypt.compare(password, this.password);
  }
}
```

**การออกแบบ Entity:**
- **UUID**: ใช้แทน auto-increment เพื่อความปลอดภัย
- **@BeforeInsert()**: Hook ที่ทำงานก่อน save ใช้สำหรับ hash password
- **Enum for roles**: จำกัดค่าที่เป็นไปได้
- **Timestamp fields**: ติดตามเวลาสร้างและแก้ไข

---

## Step 3: Authentication System

### 3.1 JWT Strategy Implementation

```typescript
// src/auth/strategies/jwt.strategy.ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../../users/users.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get('JWT_SECRET'),
    });
  }

  async validate(payload: any) {
    // payload มาจาก JWT token ที่ถูก decode แล้ว
    const user = await this.usersService.findById(payload.sub);
    return user; // จะถูกใส่เข้าไปใน request.user
  }
}
```

### 3.2 Local Strategy (Username/Password)

```typescript
// src/auth/strategies/local.strategy.ts
import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth.service';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({ usernameField: 'email' }); // ใช้ email แทน username
  }

  async validate(email: string, password: string): Promise<any> {
    const user = await this.authService.validateUser(email, password);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return user;
  }
}
```

### 3.3 Authentication Service

```typescript
// src/auth/auth.service.ts
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.usersService.findByEmail(email);
    
    if (user && await user.validatePassword(password)) {
      const { password, ...result } = user;
      return result; // ตัด password ออกก่อน return
    }
    return null;
  }

  async login(user: any) {
    const payload = { email: user.email, sub: user.id, role: user.role };
    return {
      access_token: this.jwtService.sign(payload),
      user: user,
    };
  }
}
```

**การทำงานของ Authentication:**

1. **Register/Login** → User ส่ง email/password
2. **Local Strategy** → Validate credentials
3. **Generate JWT** → สร้าง token ใส่ user info
4. **Client ส่ง Token** → ใน Authorization header
5. **JWT Strategy** → Decode token และ validate
6. **Access Granted** → User info ใส่ใน request.user

**ข้อดี:**
- **Stateless**: Server ไม่ต้องเก็บ session
- **Scalable**: เหมาะกับ microservices
- **Cross-domain**: ใช้ได้หลาย domain

**ข้อเสีย:**
- **Token size**: JWT มีขนาดใหญ่กว่า session ID
- **Revocation**: ยากที่จะยกเลิก token ก่อนหมดอายุ

---

## Step 4: Role-Based Access Control (RBAC)

### 4.1 Roles Guard

```typescript
// src/common/guards/roles.guard.ts
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    
    if (!requiredRoles) {
      return true; // ไม่มี role requirement
    }
    
    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.some((role) => user.role?.includes(role));
  }
}
```

### 4.2 Roles Decorator

```typescript
// src/common/decorators/roles.decorator.ts
import { SetMetadata } from '@nestjs/common';

export const Roles = (...roles: string[]) => SetMetadata('roles', roles);
```

### 4.3 การใช้งาน RBAC

```typescript
// src/users/users.controller.ts
import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('users')
@UseGuards(JwtAuthGuard) // ทุก endpoint ต้อง login
export class UsersController {
  
  @Get()
  @UseGuards(RolesGuard)
  @Roles('admin') // เฉพาะ admin เท่านั้น
  findAll() {
    return this.usersService.findAll();
  }
  
  @Get('profile')
  // ไม่มี @Roles = ทุกคนที่ login แล้วเข้าได้
  getProfile(@CurrentUser() user) {
    return user;
  }
}
```

**การทำงานของ RBAC:**

1. **@Roles decorator** → บอก roles ที่อนุญาต
2. **RolesGuard** → ดึง roles จาก metadata
3. **Check user.role** → เทียบกับ required roles
4. **Allow/Deny** → ตัดสินใจให้เข้าถึงหรือไม่

---

## Step 5: Response Formatting System

### 5.1 Response Builder Service

```typescript
// src/common/services/response-builder.service.ts
export interface ApiResponse<T> {
  status: 'success' | 'error';
  statusCode: number;
  message: string;
  data?: T;
  meta?: {
    requestId: string;
    timestamp: string;
    path: string;
    method: string;
  };
  errors?: any[];
}

@Injectable()
export class ResponseBuilderService {
  success<T>(
    data: T,
    message = 'Operation successful',
    statusCode = 200,
    request?: Request,
    additionalMeta?: any,
  ): ApiResponse<T> {
    return {
      status: 'success',
      statusCode,
      message,
      data,
      meta: {
        requestId: request?.headers['x-request-id'] as string,
        timestamp: new Date().toISOString(),
        path: request?.url,
        method: request?.method,
        ...additionalMeta,
      },
    };
  }

  error(
    message: string,
    statusCode = 500,
    request?: Request,
    errors?: any[],
  ): ApiResponse<null> {
    return {
      status: 'error',
      statusCode,
      message,
      data: null,
      meta: {
        requestId: request?.headers['x-request-id'] as string,
        timestamp: new Date().toISOString(),
        path: request?.url,
        method: request?.method,
      },
      errors,
    };
  }
}
```

### 5.2 Transform Response Interceptor

```typescript
// src/common/interceptors/transform-response.interceptor.ts
@Injectable()
export class TransformResponseInterceptor implements NestInterceptor {
  constructor(private readonly responseBuilder: ResponseBuilderService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    return next.handle().pipe(
      map((data) => {
        // ถ้าเป็น error response แล้ว ให้ return ตรงๆ
        if (data && typeof data === 'object' && 'status' in data) {
          return data;
        }

        // แปลง response ให้เป็นรูปแบบมาตรฐาน
        return this.responseBuilder.success(
          data,
          'Operation successful',
          response.statusCode,
          request,
        );
      }),
    );
  }
}
```

### 5.3 Exception Filter

```typescript
// src/common/filters/all-exceptions.filter.ts
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(
    private readonly responseBuilder: ResponseBuilderService,
    private readonly logger: Logger,
  ) {}

  catch(exception: any, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    let status = 500;
    let message = 'Internal server error';
    let errors: any[] = [];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      
      if (typeof exceptionResponse === 'object') {
        message = exceptionResponse['message'] || message;
        errors = exceptionResponse['errors'] || [];
      } else {
        message = exceptionResponse;
      }
    }

    // Log error
    this.logger.error(
      `${request.method} ${request.url}`,
      exception.stack,
      'ExceptionFilter',
    );

    // Send consistent error response
    const errorResponse = this.responseBuilder.error(
      message,
      status,
      request,
      errors,
    );

    response.status(status).json(errorResponse);
  }
}
```

**ผลลัพธ์ของ Response Format:**

```json
{
  "status": "success",
  "statusCode": 200,
  "message": "Operation successful",
  "data": {
    "id": "123",
    "name": "Product Name"
  },
  "meta": {
    "requestId": "req-123",
    "timestamp": "2024-01-01T00:00:00.000Z",
    "path": "/api/products",
    "method": "GET"
  }
}
```

**ข้อดี:**
- **Consistency**: ทุก response มีรูปแบบเดียวกัน
- **Debugging**: ง่ายต่อการติดตาม request
- **Error Handling**: จัดการ error แบบรวมศูนย์

---

## Step 6: Business Logic Implementation

### 6.1 Service Layer Pattern

```typescript
// src/products/products.service.ts
@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private productsRepository: Repository<Product>,
    @InjectRepository(Category)
    private categoriesRepository: Repository<Category>,
  ) {}

  async create(createProductDto: CreateProductDto): Promise<Product> {
    // Validate category exists
    const category = await this.categoriesRepository.findOne({
      where: { id: createProductDto.categoryId }
    });
    
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const product = this.productsRepository.create({
      ...createProductDto,
      category,
    });

    return this.productsRepository.save(product);
  }

  async findAllPaginated(queryDto: ProductQueryDto) {
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'DESC' } = queryDto;
    
    const queryBuilder = this.productsRepository.createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category');

    // Apply filters
    if (queryDto.categoryId) {
      queryBuilder.where('product.categoryId = :categoryId', { 
        categoryId: queryDto.categoryId 
      });
    }

    if (queryDto.search) {
      queryBuilder.andWhere('product.name ILIKE :search', { 
        search: `%${queryDto.search}%` 
      });
    }

    if (queryDto.minPrice) {
      queryBuilder.andWhere('product.price >= :minPrice', { 
        minPrice: queryDto.minPrice 
      });
    }

    if (queryDto.maxPrice) {
      queryBuilder.andWhere('product.price <= :maxPrice', { 
        maxPrice: queryDto.maxPrice 
      });
    }

    // Apply sorting and pagination
    queryBuilder
      .orderBy(`product.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [products, total] = await queryBuilder.getManyAndCount();

    return {
      products,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
```

### 6.2 DTO Validation

```typescript
// src/products/dto/create-product.dto.ts
import { IsString, IsNumber, IsUUID, IsOptional, Min, Max } from 'class-validator';

export class CreateProductDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;

  @IsNumber()
  @Min(0)
  price: number;

  @IsNumber()
  @Min(0)
  stock: number;

  @IsUUID()
  categoryId: string;
}
```

**Service Layer Pattern:**
- **Single Responsibility**: แต่ละ service ดูแลหน้าที่เฉพาะ
- **Business Logic**: รวม logic การทำงานไว้ใน service
- **Data Validation**: ใช้ DTO กับ class-validator
- **Error Handling**: ใช้ built-in exceptions

---

## Step 7: Testing Strategy

### 7.1 Unit Testing

```typescript
// src/users/users.service.spec.ts
describe('UsersService', () => {
  let service: UsersService;
  let mockRepository: MockRepository<User>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    mockRepository = module.get(getRepositoryToken(User));
  });

  describe('create', () => {
    it('should create a user successfully', async () => {
      const createUserDto = {
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
        password: 'password123',
      };

      const user = { id: '1', ...createUserDto };
      mockRepository.create.mockReturnValue(user);
      mockRepository.save.mockResolvedValue(user);
      mockRepository.findOne.mockResolvedValue(null); // No existing user

      const result = await service.create(createUserDto);

      expect(result).toEqual(user);
      expect(mockRepository.create).toHaveBeenCalledWith(createUserDto);
      expect(mockRepository.save).toHaveBeenCalledWith(user);
    });

    it('should throw ConflictException if user exists', async () => {
      const createUserDto = {
        email: 'existing@example.com',
        firstName: 'Test',
        lastName: 'User',
        password: 'password123',
      };

      mockRepository.findOne.mockResolvedValue({ id: '1', email: 'existing@example.com' });

      await expect(service.create(createUserDto)).rejects.toThrow(ConflictException);
    });
  });
});
```

### 7.2 Integration Testing

```typescript
// src/auth/auth.integration.spec.ts
describe('Auth (Integration)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
    .overrideModule(TypeOrmModule)
    .useModule(TypeOrmModule.forRoot({
      type: 'sqlite',
      database: ':memory:',
      entities: [User],
      synchronize: true,
    }))
    .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    
    dataSource = moduleFixture.get(DataSource);
  });

  describe('/auth/register (POST)', () => {
    it('should register a new user', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          firstName: 'Test',
          lastName: 'User',
          password: 'password123',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.status).toBe('success');
          expect(res.body.data.user.email).toBe('test@example.com');
          expect(res.body.data.access_token).toBeDefined();
        });
    });
  });
});
```

**Testing Strategy:**
- **Unit Tests**: ทดสอบ individual functions/methods
- **Integration Tests**: ทดสอบการทำงานร่วมกันของ components
- **E2E Tests**: ทดสอบ API endpoints ผ่าน HTTP
- **Test Coverage**: ตั้งเป้า 70%+ coverage

---

## Step 8: API Documentation with Swagger

### 8.1 Swagger Setup

```typescript
// src/main.ts
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Swagger configuration
  const config = new DocumentBuilder()
    .setTitle('E-commerce API')
    .setDescription('Backend API for e-commerce application')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(3000);
}
```

### 8.2 API Decorators

```typescript
// src/products/products.controller.ts
@Controller('products')
@ApiTags('products')
export class ProductsController {
  
  @Post()
  @ApiOperation({ summary: 'Create a new product' })
  @ApiResponse({ status: 201, description: 'Product created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  create(@Body() createProductDto: CreateProductDto) {
    return this.productsService.create(createProductDto);
  }
  
  @Get()
  @ApiOperation({ summary: 'Get all products with pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  findAll(@Query() query: ProductQueryDto) {
    return this.productsService.findAllPaginated(query);
  }
}
```

---

## Step 9: Database Seeding

### 9.1 Seeder Implementation

```typescript
// src/database/seeders/database.seeder.ts
@Injectable()
export class DatabaseSeeder {
  constructor(
    private userSeeder: UserSeeder,
    private categorySeeder: CategorySeeder,
    private productSeeder: ProductSeeder,
  ) {}

  async seed() {
    console.log('🌱 Starting database seeding...');
    
    try {
      await this.userSeeder.seed();
      console.log('✅ Users seeded');
      
      await this.categorySeeder.seed();
      console.log('✅ Categories seeded');
      
      await this.productSeeder.seed();
      console.log('✅ Products seeded');
      
      console.log('🎉 Database seeding completed!');
    } catch (error) {
      console.error('❌ Seeding failed:', error);
      throw error;
    }
  }
}
```

### 9.2 Seeder Commands

```typescript
// src/commands/seed.command.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { DatabaseSeeder } from '../database/seeders/database.seeder';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const seeder = app.get(DatabaseSeeder);
  
  try {
    await seeder.seed();
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  } finally {
    await app.close();
  }
}

bootstrap();
```

---

## Step 10: Performance & Security Best Practices

### 10.1 Pagination Implementation

```typescript
// การใช้ Query Builder สำหรับ Performance
async findAllPaginated(queryDto: PaginationDto) {
  const queryBuilder = this.repository.createQueryBuilder('entity');
  
  // ใช้ Index สำหรับการค้นหา
  if (queryDto.search) {
    queryBuilder.where('entity.name ILIKE :search', { 
      search: `%${queryDto.search}%` 
    });
  }
  
  // Pagination
  queryBuilder
    .orderBy('entity.createdAt', 'DESC')
    .skip((queryDto.page - 1) * queryDto.limit)
    .take(queryDto.limit);

  const [items, total] = await queryBuilder.getManyAndCount();
  
  return {
    items,
    meta: {
      total,
      page: queryDto.page,
      limit: queryDto.limit,
      totalPages: Math.ceil(total / queryDto.limit),
    },
  };
}
```

### 10.2 Security Headers & CORS

```typescript
// src/main.ts
app.enableCors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id'],
  credentials: true,
});

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});
```

---

## การวิเคราะห์ข้อดี-ข้อเสีย

### ข้อดีของสถาปัตยกรรมนี้

1. **Type Safety**
   - TypeScript ให้ type checking compile time
   - ลด runtime errors
   - ดี IDE support

2. **Modular Architecture**
   - แยก concerns ชัดเจน
   - ง่ายต่อการ maintain
   - ทีมทำงานแยกกันได้

3. **Decorator Pattern**
   - Code ดู clean
   - ง่ายต่อการใช้ middleware/guards
   - Declarative programming style

4. **Built-in Features**
   - Dependency Injection
   - Exception handling
   - Validation
   - Swagger integration

### ข้อเสียและข้อควรระวัง

1. **Learning Curve**
   - ต้องเรียนรู้ NestJS concepts
   - TypeScript decorators
   - Dependency injection

2. **Over-engineering สำหรับโปรเจคเล็ก**
   - Structure ซับซ้อนเกินไปสำหรับ simple API
   - Express.js แบบธรรมดาอาจเพียงพอ

3. **Performance Overhead**
   - Reflection และ decorators มี cost
   - ใหญ่กว่า vanilla Express.js

4. **Database Synchronization**
   - `synchronize: true` อันตรายใน production
   - ควรใช้ migration ใน production

---

## Best Practices Summary

### 1. **Security**
```typescript
// ใช้ environment variables
JWT_SECRET=your-super-secret-key
DB_PASSWORD=your-db-password

// Hash passwords
@BeforeInsert()
async hashPassword() {
  this.password = await bcrypt.hash(this.password, 12);
}

// Validate input
@IsEmail()
@IsString()
@MinLength(8)
password: string;
```

### 2. **Error Handling**
```typescript
// ใช้ custom exceptions
if (!user) {
  throw new NotFoundException('User not found');
}

// Global exception filter
@Catch()
export class AllExceptionsFilter {
  // Handle all errors consistently
}
```

### 3. **Database**
```typescript
// ใช้ transactions สำหรับ operations ที่เกี่ยวข้องกัน
await this.dataSource.transaction(async (manager) => {
  await manager.save(order);
  await manager.save(orderItems);
});

// Index สำหรับ frequently queried fields
@Index(['email'])
@Index(['createdAt'])
```

### 4. **Testing**
```typescript
// High test coverage
"coverageThreshold": {
  "global": {
    "branches": 70,
    "functions": 70,
    "lines": 70,
    "statements": 70
  }
}

// Separate test databases
NODE_ENV=test DATABASE_URL=sqlite::memory:
```

### 5. **Documentation**
```typescript
// Swagger decorators
@ApiOperation({ summary: 'Create product' })
@ApiResponse({ status: 201, type: Product })

// Code comments สำหรับ complex logic
// Calculate total price including tax and discounts
const totalPrice = basePrice * (1 + taxRate) - discount;
```

---

## ขั้นตอนการ Deploy

### 1. **Environment Setup**
```bash
# Production environment variables
NODE_ENV=production
PORT=3000
DB_HOST=your-production-db
JWT_SECRET=your-production-secret
```

### 2. **Build & Start**
```bash
# Build application
npm run build

# Start production server
npm run start:prod
```

### 3. **Database Migration**
```bash
# ใช้ migration แทน synchronize ใน production
npm run migration:run
```

### 4. **Monitoring & Logging**
```typescript
// Implement proper logging
import { Logger } from '@nestjs/common';

private readonly logger = new Logger(UsersService.name);

this.logger.log(`User created: ${user.id}`);
this.logger.error('Failed to create user', error.stack);
```

---

## สรุป

Backend นี้ใช้สถาปัตยกรรมที่ทันสมัยและมีประสิทธิภาพ โดยเน้น:

- **Type Safety** ด้วย TypeScript
- **Modular Design** ที่แยก concerns ชัดเจน  
- **Security First** ด้วย JWT และ RBAC
- **Consistent API** ด้วย response formatting
- **Comprehensive Testing** สำหรับความมั่นใจ
- **Clear Documentation** ด้วย Swagger

สถาปัตยกรรมนี้เหมาะสำหรับโปรเจค enterprise ที่ต้องการความยืดหยุ่นและการขยายตัว แต่อาจ over-engineering สำหรับโปรเจคเล็ก ๆ

การเลือกใช้เทคโนโลยีแต่ละตัวมีเหตุผลที่ชัดเจน และสามารถปรับเปลี่ยนได้ตามความต้องการของโปรเจค
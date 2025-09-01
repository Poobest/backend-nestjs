# E-Commerce Backend API คู่มือการใช้งาน

## 🚀 Quick Start

### การติดตั้งและรัน
```bash
# ติดตั้ง dependencies
npm install

# รันในโหมด development
npm run start:dev

# รันในโหมด production
npm run start:prod
```

### URLs สำคัญ
- **API Base URL**: `http://localhost:3000/api/v1`
- **Swagger Documentation**: `http://localhost:3000/api/docs`

---

## 📖 API Documentation

### Swagger UI
เข้าถึง API documentation ผ่าน Swagger UI ได้ที่ `http://localhost:3000/api/docs`

Features:
- 🔐 JWT Authentication support
- 📊 Interactive API testing
- 📋 Complete request/response schemas
- 🏷️ Organized by API tags

---

## 🔐 Authentication

### 1. User Registration
```bash
POST /api/v1/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}
```

### 2. User Login
```bash
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com", 
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "USER"
    }
  }
}
```

### 3. Get User Profile
```bash
GET /api/v1/auth/profile
Authorization: Bearer YOUR_JWT_TOKEN
```

---

## 🛍️ Products API

### Get All Products (with Pagination)
```bash
GET /api/v1/products?page=1&limit=10&search=shirt&categoryId=uuid&sortBy=createdAt&sortOrder=DESC
```

**Query Parameters:**
- `page`: หมายเลขหน้า (default: 1)
- `limit`: จำนวนรายการต่อหน้า (default: 10)
- `search`: ค้นหาจากชื่อหรือคำอธิบาย
- `categoryId`: กรองตามหมวดหมู่
- `status`: กรองตามสถานะ (DRAFT, PUBLISHED, ARCHIVED)
- `sortBy`: เรียงตาม (name, price, createdAt)
- `sortOrder`: ลำดับการเรียง (ASC, DESC)

### Get Product by ID
```bash
GET /api/v1/products/123e4567-e89b-12d3-a456-426614174000
```

### Get Product by Slug
```bash
GET /api/v1/products/slug/awesome-product
```

### Get Featured Products
```bash
GET /api/v1/products/featured?limit=10
```

### Get Related Products
```bash
GET /api/v1/products/123e4567-e89b-12d3-a456-426614174000/related?limit=5
```

### Create Product (Admin/Moderator Only)
```bash
POST /api/v1/products
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json

{
  "name": "Awesome T-Shirt",
  "description": "A comfortable cotton t-shirt",
  "price": 29.99,
  "stockQuantity": 100,
  "categoryId": "123e4567-e89b-12d3-a456-426614174000",
  "status": "PUBLISHED",
  "isFeatured": true
}
```

### Update Product (Admin/Moderator Only)
```bash
PATCH /api/v1/products/123e4567-e89b-12d3-a456-426614174000
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json

{
  "name": "Updated Product Name",
  "price": 39.99
}
```

### Update Product Stock (Admin/Moderator Only)
```bash
PATCH /api/v1/products/123e4567-e89b-12d3-a456-426614174000/stock
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json

{
  "quantity": 150
}
```

### Delete Product (Admin Only)
```bash
DELETE /api/v1/products/123e4567-e89b-12d3-a456-426614174000
Authorization: Bearer YOUR_JWT_TOKEN
```

---

## 👥 Users API

### Get All Users (Admin Only)
```bash
GET /api/v1/users?page=1&limit=10&role=USER
Authorization: Bearer YOUR_JWT_TOKEN
```

### Get User by ID
```bash
GET /api/v1/users/123e4567-e89b-12d3-a456-426614174000
Authorization: Bearer YOUR_JWT_TOKEN
```

### Update User (Admin/Own Profile)
```bash
PATCH /api/v1/users/123e4567-e89b-12d3-a456-426614174000
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json

{
  "name": "Updated Name",
  "phone": "+66987654321"
}
```

---

## 🏷️ Categories API

### Get All Categories
```bash
GET /api/v1/categories
```

### Get Category by ID
```bash
GET /api/v1/categories/123e4567-e89b-12d3-a456-426614174000
```

### Create Category (Admin/Moderator Only)
```bash
POST /api/v1/categories
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json

{
  "name": "Electronics",
  "description": "Electronic products and gadgets"
}
```

---

## 🛒 Orders API

### Get User Orders
```bash
GET /api/v1/orders/my-orders?page=1&limit=10&status=PENDING
Authorization: Bearer YOUR_JWT_TOKEN
```

### Get All Orders (Admin/Moderator Only)
```bash
GET /api/v1/orders?page=1&limit=10&status=COMPLETED&userId=uuid
Authorization: Bearer YOUR_JWT_TOKEN
```

### Create Order
```bash
POST /api/v1/orders
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json

{
  "items": [
    {
      "productId": "123e4567-e89b-12d3-a456-426614174000",
      "quantity": 2,
      "price": 29.99
    }
  ],
  "shippingAddress": {
    "street": "123 Main St",
    "city": "Bangkok",
    "postalCode": "10110",
    "country": "Thailand"
  }
}
```

### Update Order Status (Admin/Moderator Only)
```bash
PATCH /api/v1/orders/123e4567-e89b-12d3-a456-426614174000/status
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json

{
  "status": "SHIPPED"
}
```

---

## 🔑 User Roles & Permissions

### USER (ผู้ใช้ทั่วไป)
- ดูข้อมูลสินค้าและหมวดหมู่
- สร้างและจัดการคำสั่งซื้อของตนเอง
- ดูและแก้ไขโปรไฟล์ตนเอง

### MODERATOR (ผู้ดูแล)
- สิทธิ์เดียวกับ USER
- สร้าง แก้ไข สินค้าและหมวดหมู่
- อัพเดทสถานะคำสั่งซื้อ
- อัพเดทสต็อกสินค้า

### ADMIN (ผู้ดูแลระบบ)
- สิทธิ์เดียวกับ MODERATOR
- ลบสินค้า
- จัดการผู้ใช้ทั้งหมด
- ดูรายงานและข้อมูลทั้งหมด

---

## 📊 Response Format

### Success Response
```json
{
  "success": true,
  "data": {...},
  "message": "Operation successful",
  "timestamp": "2024-01-01T12:00:00Z",
  "requestId": "req-123",
  "pagination": {  // สำหรับ paginated responses
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": [
      {
        "field": "email",
        "message": "Email must be valid"
      }
    ]
  },
  "timestamp": "2024-01-01T12:00:00Z",
  "requestId": "req-123"
}
```

---

## 🔧 Development Tools

### Database Commands
```bash
# เติมข้อมูลตัวอย่าง
npm run seed

# ล้างข้อมูลในฐานข้อมูล
npm run clear-db
```

### Testing Commands
```bash
# รัน unit tests
npm run test

# รัน integration tests  
npm run test:integration

# รัน e2e tests
npm run test:e2e

# ดู test coverage
npm run test:cov
```

### Code Quality
```bash
# ตรวจสอบ linting
npm run lint

# แก้ไข linting issues
npm run lint --fix

# format code
npm run format
```

---

## 🌐 Environment Variables

สร้างไฟล์ `.env` จาก `.env.example`:

```bash
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=password
DATABASE_NAME=ecommerce

# JWT
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=7d

# Redis (for caching/sessions)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Node Environment
NODE_ENV=development
PORT=3000
```

---

## 🐳 Docker Support

### รันด้วย Docker Compose
```bash
# รัน database และ redis
docker-compose up -d postgres redis

# รัน backend
npm run start:dev
```

---

## 📝 API Status Codes

### Success Codes
- `200` - OK (GET, PATCH operations)
- `201` - Created (POST operations)
- `204` - No Content (DELETE operations)

### Error Codes
- `400` - Bad Request (Invalid input)
- `401` - Unauthorized (No/Invalid token)
- `403` - Forbidden (Insufficient permissions)
- `404` - Not Found (Resource not exists)
- `409` - Conflict (Duplicate resource)
- `422` - Unprocessable Entity (Validation errors)
- `500` - Internal Server Error

---

## 📞 Support & Documentation

- **Swagger UI**: `http://localhost:3000/api/docs`
- **Postman Collection**: `/postman/E-Commerce-API.postman_collection.json`
- **Source Code**: [Project Repository]
- **Issues**: [GitHub Issues]

---

## 🚀 Production Deployment

### Environment Setup
1. ตั้งค่า environment variables สำหรับ production
2. ใช้ PostgreSQL database
3. ใช้ Redis สำหรับ caching
4. ตั้งค่า HTTPS
5. ใช้ process manager เช่น PM2

### Build Commands
```bash
# Build project
npm run build

# Start production server
npm run start:prod
```

---

**สร้างด้วย NestJS + TypeScript + PostgreSQL + Redis + Swagger**
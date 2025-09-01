# Postman API Collection

This directory contains the Postman collection and environment files for testing the Fullstack Backend API.

## Files

- `Fullstack-Backend-API.postman_collection.json` - Complete API collection with all endpoints
- `Local-Environment.postman_environment.json` - Environment for local development (localhost:3000)
- `Production-Environment.postman_environment.json` - Environment for production deployment

## Setup Instructions

### 1. Import Collection
1. Open Postman
2. Click "Import" button
3. Select `Fullstack-Backend-API.postman_collection.json`

### 2. Import Environment
1. Click "Import" button
2. Select the appropriate environment file:
   - For local testing: `Local-Environment.postman_environment.json`
   - For production testing: `Production-Environment.postman_environment.json`

### 3. Select Environment
1. In the top-right corner of Postman, select your imported environment from the dropdown

## Usage

### Authentication Flow
1. **Register a new user**: Use `POST /auth/register` with user details
2. **Login**: Use `POST /auth/login` with credentials
   - The login request has a test script that automatically saves the JWT token to the environment
3. **Access protected routes**: All authenticated endpoints will use the saved token automatically

### Testing Workflow
1. Start with Health Check to verify API connectivity
2. Register and login to get authentication token
3. Test CRUD operations for each resource (Categories, Products, Orders)
4. Use environment variables for IDs between requests

### Environment Variables
- `baseUrl`: API base URL (http://localhost:3000 for local, production URL for prod)
- `token`: JWT authentication token (automatically set after login)
- `userId`: User ID for testing user-specific endpoints
- `categoryId`: Category ID for testing category-related endpoints
- `productId`: Product ID for testing product-related endpoints
- `orderId`: Order ID for testing order-related endpoints

### Available Endpoints

#### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user
- `GET /auth/profile` - Get user profile (requires auth)

#### Users
- `GET /users` - Get all users (admin only)
- `GET /users/me` - Get current user
- `GET /users/:id` - Get user by ID
- `PUT /users/:id` - Update user
- `DELETE /users/:id` - Delete user

#### Categories
- `POST /categories` - Create category (admin only)
- `GET /categories` - Get all categories
- `GET /categories/slug/:slug` - Get category by slug
- `GET /categories/:id` - Get category by ID
- `PUT /categories/:id` - Update category (admin only)
- `DELETE /categories/:id` - Delete category (admin only)

#### Products
- `POST /products` - Create product (admin only)
- `GET /products` - Get all products (with pagination and filters)
- `GET /products/featured` - Get featured products
- `GET /products/:id` - Get product by ID
- `GET /products/slug/:slug` - Get product by slug
- `GET /products/:id/related` - Get related products
- `PATCH /products/:id` - Update product (admin only)
- `PATCH /products/:id/stock` - Update product stock (admin only)
- `DELETE /products/:id` - Delete product (admin only)

#### Orders
- `POST /orders` - Create order (requires auth)
- `GET /orders` - Get all orders (admin only)
- `GET /orders/my-orders` - Get user's orders
- `GET /orders/stats` - Get order statistics (admin only)
- `GET /orders/my-stats` - Get user's order statistics
- `GET /orders/:id` - Get order by ID
- `GET /orders/number/:orderNumber` - Get order by order number
- `PATCH /orders/:id` - Update order status (admin only)
- `PATCH /orders/:id/cancel` - Cancel order

#### Health Check
- `GET /` - API health check

## Tips

1. **Authentication**: Many endpoints require authentication. Make sure to login first and check that the token is saved in your environment.

2. **Role-based Access**: Some endpoints require admin privileges. Create an admin user or modify your user's role in the database.

3. **Variables**: Use environment variables (like `{{productId}}`) to link requests together. After creating a resource, copy its ID to the appropriate environment variable.

4. **Query Parameters**: Many GET endpoints support query parameters like `page`, `limit`, `search`, etc. Check the request URLs for available parameters.

5. **Response Format**: All responses follow a consistent format:
   ```json
   {
     "success": true,
     "statusCode": 200,
     "message": "Success message",
     "data": { ... },
     "requestId": "uuid",
     "timestamp": "2025-01-01T00:00:00.000Z"
   }
   ```

## Troubleshooting

- **401 Unauthorized**: Check if you're logged in and the token is set in your environment
- **403 Forbidden**: You might need admin privileges for this endpoint
- **404 Not Found**: Verify the endpoint URL and any path parameters
- **422 Validation Error**: Check your request body against the expected format
- **500 Internal Server Error**: Check the server logs for detailed error information
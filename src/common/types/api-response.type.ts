import { ResponseStatus } from '../enums/http-status.enum';

// Base response interface
export interface ApiResponse<T = any> {
  status: ResponseStatus;
  statusCode: number;
  message: string;
  data?: T;
  meta?: PaginationMeta;
  errors?: ValidationError[];
  timestamp: string;
  path: string;
  requestId?: string;
}

// Success response
export interface SuccessResponse<T = any> extends ApiResponse<T> {
  status: ResponseStatus.SUCCESS;
  data: T;
}

// Error response
export interface ErrorResponse extends ApiResponse<null> {
  status: ResponseStatus.ERROR | ResponseStatus.FAIL;
  data: null;
  errors?: ValidationError[];
  stack?: string; // Only in development
}

// Pagination metadata
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

// Validation error details
export interface ValidationError {
  field: string;
  message: string;
  value?: any;
  constraint?: string;
}

// Pagination query parameters
export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  search?: string;
}

import { Injectable } from '@nestjs/common';
import { Request } from 'express';
import { 
  ApiResponse, 
  SuccessResponse, 
  ErrorResponse, 
  PaginationMeta,
  ValidationError
} from '../types/api-response.type';
import { HttpStatus, ResponseStatus, StatusMessages } from '../enums/http-status.enum';
import { PaginationMetaDto } from '../dto/pagination.dto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ResponseBuilderService {
  // Success response builder
  success<T>(
    data: T,
    message?: string,
    statusCode: number = HttpStatus.OK,
    request?: Request,
    meta?: PaginationMeta
  ): SuccessResponse<T> {
    return {
      status: ResponseStatus.SUCCESS,
      statusCode,
      message: message || StatusMessages[statusCode as keyof typeof StatusMessages] || 'Success',
      data,
      meta,
      timestamp: new Date().toISOString(),
      path: request?.url || '',
      requestId: this.getRequestId(request),
    };
  }

  // Error response builder
  error(
    message: string,
    statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR,
    request?: Request,
    errors?: ValidationError[],
    stack?: string
  ): ErrorResponse {
    return {
      status: this.getErrorStatus(statusCode),
      statusCode,
      message: message || StatusMessages[statusCode as keyof typeof StatusMessages] || 'Error',
      data: null,
      errors,
      timestamp: new Date().toISOString(),
      path: request?.url || '',
      requestId: this.getRequestId(request),
      ...(process.env.NODE_ENV === 'development' && stack && { stack }),
    };
  }

  // Paginated response builder
  paginated<T>(
    data: T[],
    page: number,
    limit: number,
    total: number,
    message?: string,
    request?: Request
  ): SuccessResponse<T[]> {
    const meta = new PaginationMetaDto(page, limit, total);
    
    return this.success(
      data,
      message || `Retrieved ${data.length} items`,
      HttpStatus.OK,
      request,
      meta
    );
  }

  // Success with pagination response builder
  successWithPagination<T>(
    data: T[],
    message?: string,
    request?: Request,
    paginationMeta?: PaginationMeta
  ): SuccessResponse<T[]> {
    return this.success(
      data,
      message || `Retrieved ${data.length} items`,
      HttpStatus.OK,
      request,
      paginationMeta
    );
  }

  // Created response builder
  created<T>(
    data: T,
    message?: string,
    request?: Request
  ): SuccessResponse<T> {
    return this.success(
      data,
      message || StatusMessages[HttpStatus.CREATED],
      HttpStatus.CREATED,
      request
    );
  }

  // No content response builder
  noContent(message?: string, request?: Request): SuccessResponse<null> {
    return this.success(
      null,
      message || StatusMessages[HttpStatus.NO_CONTENT],
      HttpStatus.NO_CONTENT,
      request
    );
  }

  // Bad request response builder
  badRequest(
    message?: string,
    request?: Request,
    errors?: ValidationError[]
  ): ErrorResponse {
    return this.error(
      message || StatusMessages[HttpStatus.BAD_REQUEST],
      HttpStatus.BAD_REQUEST,
      request,
      errors
    );
  }

  // Unauthorized response builder
  unauthorized(message?: string, request?: Request): ErrorResponse {
    return this.error(
      message || StatusMessages[HttpStatus.UNAUTHORIZED],
      HttpStatus.UNAUTHORIZED,
      request
    );
  }

  // Forbidden response builder
  forbidden(message?: string, request?: Request): ErrorResponse {
    return this.error(
      message || StatusMessages[HttpStatus.FORBIDDEN],
      HttpStatus.FORBIDDEN,
      request
    );
  }

  // Not found response builder
  notFound(message?: string, request?: Request): ErrorResponse {
    return this.error(
      message || StatusMessages[HttpStatus.NOT_FOUND],
      HttpStatus.NOT_FOUND,
      request
    );
  }

  // Conflict response builder
  conflict(message?: string, request?: Request): ErrorResponse {
    return this.error(
      message || StatusMessages[HttpStatus.CONFLICT],
      HttpStatus.CONFLICT,
      request
    );
  }

  // Validation failed response builder
  validationFailed(
    errors: ValidationError[],
    message?: string,
    request?: Request
  ): ErrorResponse {
    return this.error(
      message || StatusMessages[HttpStatus.UNPROCESSABLE_ENTITY],
      HttpStatus.UNPROCESSABLE_ENTITY,
      request,
      errors
    );
  }

  // Internal server error response builder
  internalServerError(
    message?: string,
    request?: Request,
    stack?: string
  ): ErrorResponse {
    return this.error(
      message || StatusMessages[HttpStatus.INTERNAL_SERVER_ERROR],
      HttpStatus.INTERNAL_SERVER_ERROR,
      request,
      undefined,
      stack
    );
  }

  private getErrorStatus(statusCode: number): ResponseStatus.ERROR | ResponseStatus.FAIL {
    if (statusCode >= 400 && statusCode < 500) {
      return ResponseStatus.FAIL; // Client error
    }
    return ResponseStatus.ERROR; // Server error
  }

  private getRequestId(request?: Request): string | undefined {
    return request?.headers['x-request-id'] as string || uuidv4();
  }
}
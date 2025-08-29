import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Request } from 'express';
import { ResponseBuilderService } from '../services/response-builder.service';
import { ApiResponse } from '../types/api-response.type';
import { HttpStatus } from '../enums/http-status.enum';

export interface TransformResponse<T> {
  data: T;
  message?: string;
  statusCode?: number;
  meta?: any;
}

@Injectable()
export class TransformResponseInterceptor<T>
  implements NestInterceptor<T, ApiResponse<T>> {
  
  constructor(private readonly responseBuilder: ResponseBuilderService) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse();

    return next.handle().pipe(
      map((data) => {
        // If data is already an ApiResponse (from error handling), return it as is
        if (data && typeof data === 'object' && 'status' in data && 'statusCode' in data) {
          return data;
        }

        // Handle different response types
        if (this.isTransformResponse(data)) {
          return this.responseBuilder.success(
            data.data,
            data.message,
            data.statusCode || response.statusCode || HttpStatus.OK,
            request,
            data.meta,
          );
        }

        // Default success response
        const statusCode = response.statusCode || HttpStatus.OK;
        return this.responseBuilder.success(data, undefined, statusCode, request);
      }),
    );
  }

  private isTransformResponse(data: any): data is TransformResponse<T> {
    return (
      data &&
      typeof data === 'object' &&
      'data' in data &&
      (data.message === undefined || typeof data.message === 'string') &&
      (data.statusCode === undefined || typeof data.statusCode === 'number')
    );
  }
}
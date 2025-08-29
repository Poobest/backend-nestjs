import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ResponseBuilderService } from '../services/response-builder.service';
import { ValidationError } from '../types/api-response.type';
import { QueryFailedError } from 'typeorm';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly responseBuilder: ResponseBuilderService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    this.logger.error(
      `Exception caught: ${exception}`,
      exception instanceof Error ? exception.stack : undefined,
      `${request.method} ${request.url}`,
    );

    if (exception instanceof HttpException) {
      this.handleHttpException(exception, request, response);
    } else if (exception instanceof QueryFailedError) {
      this.handleDatabaseException(exception, request, response);
    } else if (exception instanceof Error) {
      this.handleGenericError(exception, request, response);
    } else {
      this.handleUnknownError(exception, request, response);
    }
  }

  private handleHttpException(
    exception: HttpException,
    request: Request,
    response: Response,
  ): void {
    const statusCode = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    let message = exception.message;
    let errors: ValidationError[] | undefined;

    // Handle validation errors from class-validator
    if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
      const responseObj = exceptionResponse as any;
      
      if (responseObj.message) {
        if (Array.isArray(responseObj.message)) {
          message = 'Validation failed';
          errors = this.formatValidationErrors(responseObj.message);
        } else if (typeof responseObj.message === 'string') {
          message = responseObj.message;
        }
      }
    }

    const errorResponse = this.responseBuilder.error(
      message,
      statusCode,
      request,
      errors,
      process.env.NODE_ENV === 'development' ? exception.stack : undefined,
    );

    response.status(statusCode).json(errorResponse);
  }

  private handleDatabaseException(
    exception: QueryFailedError,
    request: Request,
    response: Response,
  ): void {
    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Database error occurred';

    // Handle common PostgreSQL errors
    const error = exception as any;
    if (error.code) {
      switch (error.code) {
        case '23505': // unique_violation
          statusCode = HttpStatus.CONFLICT;
          message = 'Resource already exists';
          break;
        case '23503': // foreign_key_violation
          statusCode = HttpStatus.BAD_REQUEST;
          message = 'Referenced resource does not exist';
          break;
        case '23502': // not_null_violation
          statusCode = HttpStatus.BAD_REQUEST;
          message = 'Required field is missing';
          break;
        case '22001': // string_data_right_truncation
          statusCode = HttpStatus.BAD_REQUEST;
          message = 'Data too long for field';
          break;
        case '42703': // undefined_column
          statusCode = HttpStatus.BAD_REQUEST;
          message = 'Invalid column name';
          break;
        default:
          this.logger.error(`Unhandled database error code: ${error.code}`, error);
      }
    }

    const errorResponse = this.responseBuilder.error(
      message,
      statusCode,
      request,
      undefined,
      process.env.NODE_ENV === 'development' ? exception.stack : undefined,
    );

    response.status(statusCode).json(errorResponse);
  }

  private handleGenericError(
    exception: Error,
    request: Request,
    response: Response,
  ): void {
    const errorResponse = this.responseBuilder.internalServerError(
      exception.message || 'Internal server error',
      request,
      exception.stack,
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(errorResponse);
  }

  private handleUnknownError(
    exception: unknown,
    request: Request,
    response: Response,
  ): void {
    this.logger.error('Unknown exception type', exception);

    const errorResponse = this.responseBuilder.internalServerError(
      'Unknown error occurred',
      request,
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(errorResponse);
  }

  private formatValidationErrors(messages: string[]): ValidationError[] {
    return messages.map((message) => {
      // Parse class-validator error messages
      // Format: "property should not be empty", "email must be an email"
      const parts = message.split(' ');
      const field = parts[0];
      
      return {
        field,
        message,
        constraint: this.extractConstraint(message),
      };
    });
  }

  private extractConstraint(message: string): string {
    // Extract constraint type from validation message
    if (message.includes('should not be empty')) return 'isNotEmpty';
    if (message.includes('must be an email')) return 'isEmail';
    if (message.includes('must be a string')) return 'isString';
    if (message.includes('must be a number')) return 'isNumber';
    if (message.includes('must be longer than')) return 'minLength';
    if (message.includes('must be shorter than')) return 'maxLength';
    
    return 'validation';
  }
}
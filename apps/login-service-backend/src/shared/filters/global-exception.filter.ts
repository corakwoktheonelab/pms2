/* global-exception.filter.ts */

import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';

interface ErrorResponse {
  success: false;
  errorCode: string;
  errorMessage: string;
  traceId: string;
  timestamp: string;
  path?: string;
  method?: string;
  statusCode: number;
  detail?: any;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const traceId = uuidv4();
    const timestamp = new Date().toISOString();
    const isProduction = process.env.NODE_ENV === 'production';

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let errorCode = 'E5000';
    let errorMessage = isProduction ? 'Internal Server Error' : exception.message;
    let detail = undefined;

    // ────────────────────────────────────────────────────────────────
    // Handle NestJS HttpException
    // ────────────────────────────────────────────────────────────────
    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse() as any;

      // BadRequestException: validation error
      if (exception instanceof BadRequestException) {
        errorCode = 'E2001'; // Business/validation error
        errorMessage = exceptionResponse?.message || 'Validation failed';
        if (Array.isArray(exceptionResponse?.message)) {
          detail = exceptionResponse.message;
        }
      } else if (statusCode === HttpStatus.UNAUTHORIZED) {
        errorCode = 'E1001'; // Auth error
        errorMessage = 'Unauthorized';
      } else if (statusCode === HttpStatus.FORBIDDEN) {
        errorCode = 'E1002'; // Permission error
        errorMessage = 'Forbidden';
      } else if (statusCode === HttpStatus.NOT_FOUND) {
        errorCode = 'E2002'; // Not found
        errorMessage = 'Resource not found';
      } else {
        errorCode = `E${statusCode}`;
        errorMessage =
          exceptionResponse?.message || exception.message || 'Unknown error';
      }
    } else if (exception instanceof Error) {
      // ────────────────────────────────────────────────────────────────
      // Handle standard JS Error
      // ────────────────────────────────────────────────────────────────
      errorCode = 'E5001';
      errorMessage = isProduction ? 'Internal Server Error' : exception.message;

      // Check for common error patterns
      if (exception.message.includes('Not found')) {
        statusCode = HttpStatus.NOT_FOUND;
        errorCode = 'E2002';
      } else if (exception.message.includes('Unauthorized')) {
        statusCode = HttpStatus.UNAUTHORIZED;
        errorCode = 'E1001';
      } else if (exception.message.includes('Invalid')) {
        statusCode = HttpStatus.BAD_REQUEST;
        errorCode = 'E2001';
      }

      // Include stack in non-prod
      if (!isProduction) {
        detail = {
          stack: exception.stack,
          name: exception.name,
        };
      }
    }

    // ────────────────────────────────────────────────────────────────
    // Log error
    // ────────────────────────────────────────────────────────────────
    const logEntry = {
      traceId,
      timestamp,
      errorCode,
      statusCode,
      errorMessage,
      path: request.url,
      method: request.method,
      clientIp: request.ip,
      userAgent: request.get('user-agent'),
    };

    if (!isProduction) {
      console.error('[GlobalExceptionFilter]', {
        ...logEntry,
        stack: exception.stack,
      });
    } else {
      console.error('[GlobalExceptionFilter]', logEntry);
    }

    // ────────────────────────────────────────────────────────────────
    // Send response
    // ────────────────────────────────────────────────────────────────
    const errorResponse: ErrorResponse = {
      success: false,
      errorCode,
      errorMessage,
      traceId,
      timestamp,
      statusCode,
      path: request.url,
      method: request.method,
    };

    if (!isProduction && detail) {
      errorResponse.detail = detail;
    }

    response.status(statusCode).json(errorResponse);
  }
}

import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

@Injectable()
export class InternalServiceGuard implements CanActivate {
  private readonly internalToken = String(
    process.env.DATA_SERVICE_INTERNAL_TOKEN || '',
  ).trim();

  private readonly usesPlaceholderToken =
    this.internalToken === 'replace_with_internal_service_token';

  canActivate(context: ExecutionContext) {
    if (!this.internalToken || this.usesPlaceholderToken) {
      throw new ServiceUnavailableException(
        'DATA_SERVICE_INTERNAL_TOKEN is not configured',
      );
    }

    const request = context.switchToHttp().getRequest<Request>();
    const headerValue = String(
      request.headers['x-service-token'] || '',
    ).trim();

    if (!headerValue || headerValue !== this.internalToken) {
      throw new UnauthorizedException('Valid x-service-token is required');
    }

    return true;
  }
}

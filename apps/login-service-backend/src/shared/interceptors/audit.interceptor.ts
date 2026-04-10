import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AUDIT_LOG_KEY, AuditLogMetadata } from '@/shared/decorators/audit-log.decorator';
import { AuditLogService } from '@/tenant/core/service/audit-log.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly auditLogService: AuditLogService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const metadata = this.reflector.getAllAndOverride<AuditLogMetadata>(AUDIT_LOG_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!metadata) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<any>();

    return next.handle().pipe(
      tap(async (responseBody) => {
        await this.auditLogService.record({
          connection: request?.tenantConnection,
          personalId: request?.user?.centralUserId || request?.user?.id || null,
          eventType: `${metadata.entity}:${metadata.action}`,
          eventDetail: {
            method: request?.method,
            path: request?.originalUrl || request?.url,
            entityId: this.resolveEntityId(metadata, request, responseBody),
            params: request?.params || {},
            query: request?.query || {},
            requestBody: request?.body || {},
            response: this.summarizeResponse(responseBody),
          },
          ip: request?.ip || request?.socket?.remoteAddress || null,
          userAgent: request?.headers?.['user-agent'] || null,
        });
      }),
    );
  }

  private resolveEntityId(
    metadata: AuditLogMetadata,
    request: any,
    responseBody: any,
  ): string | null {
    const explicitParam = metadata.entityIdParam ? request?.params?.[metadata.entityIdParam] : null;
    const defaultParam = request?.params?.id;
    const responseId = responseBody?.id || responseBody?.data?.id || null;
    return explicitParam || defaultParam || responseId || null;
  }

  private summarizeResponse(responseBody: any): Record<string, any> | null {
    if (!responseBody || typeof responseBody !== 'object') {
      return null;
    }

    return {
      id: responseBody.id || responseBody.data?.id || null,
      status: responseBody.status || responseBody.data?.status || null,
      keys: Object.keys(responseBody).slice(0, 12),
    };
  }
}
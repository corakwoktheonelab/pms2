/* tenant-isolation.guard.ts */

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Request } from 'express';
import { TenantConnectionService } from '../services/tenant-connection.service';

@Injectable()
export class TenantIsolationGuard implements CanActivate {
  constructor(private readonly tenantConnectionService: TenantConnectionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const user = request['user'];

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    const tenantCode = user.tenantCode;
    if (!tenantCode) {
      throw new ForbiddenException('Missing tenant code in token');
    }

    const normalizedTenantCode = String(tenantCode).trim().toUpperCase();
    const normalizedCompanyCode = user.companyCode
      ? String(user.companyCode).trim().toUpperCase()
      : null;
    const headerTenantCode = this.readTenantHeader(request);

    if (normalizedCompanyCode && normalizedCompanyCode !== normalizedTenantCode) {
      throw new ForbiddenException('Token tenant scope mismatch');
    }

    if (headerTenantCode && headerTenantCode !== normalizedTenantCode) {
      throw new ForbiddenException('X-Tenant-Code does not match token tenantCode');
    }

    try {
      // Get tenant connection details from service
      const connection = await this.tenantConnectionService.getConnection(normalizedTenantCode);
      if (!connection) {
        throw new ForbiddenException(`Invalid tenant: ${normalizedTenantCode}`);
      }

      // Attach tenant DB connection info to request for use in controllers/services
      request['tenantConnection'] = connection;
      request['tenantCode'] = normalizedTenantCode;

      return true;
    } catch (err: any) {
      if (err.status) {
        throw err; // Re-throw ForbiddenException
      }
      throw new ForbiddenException(
        `Failed to resolve tenant connection: ${err.message}`
      );
    }
  }

  private readTenantHeader(request: Request): string | null {
    const raw = request.headers['x-tenant-code'];
    if (!raw || Array.isArray(raw)) {
      return null;
    }

    const normalized = raw.trim().toUpperCase();
    return normalized.length > 0 ? normalized : null;
  }
}

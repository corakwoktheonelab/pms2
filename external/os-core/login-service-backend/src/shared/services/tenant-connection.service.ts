/* tenant-connection.service.ts */

import { Injectable, BadRequestException } from '@nestjs/common';
import { TenantDbRoutingService } from '@/lib/prisma/tenant-db-routing.service';

export interface TenantConnection {
  dbName: string;
  host: string;
  username: string;
  password: string;
  port?: number;
}

@Injectable()
export class TenantConnectionService {
  constructor(private readonly tenantRouting: TenantDbRoutingService) {}

  async getConnection(tenantCode: string): Promise<TenantConnection | null> {
    if (!tenantCode) {
      throw new BadRequestException('Tenant code is required');
    }

    try {
      const localFirstEnabled = process.env.TENANT_DB_LOCAL_FIRST !== 'false';
      if (localFirstEnabled) {
        const local = this.getLocalTenantConnection(tenantCode);
        if (local) {
          return local;
        }
      }

      const route = await this.tenantRouting.resolvePrimaryConnection(tenantCode);
      const parsed = new URL(route.connectionString);

      return {
        dbName: decodeURIComponent(parsed.pathname.replace(/^\//, '')),
        host: parsed.hostname,
        username: decodeURIComponent(parsed.username),
        password: decodeURIComponent(parsed.password),
        port: Number(parsed.port || 5432),
      };
    } catch (err: any) {
      console.error('[TenantConnectionService.getConnection]', err.message);
      throw err;
    }
  }

  private getLocalTenantConnection(tenantCodeRaw: string): TenantConnection | null {
    const tenantCode = String(tenantCodeRaw || '').trim().toUpperCase();
    const mappedHost = process.env[`TENANT_DB_HOST_${tenantCode}`];
    const host = mappedHost || process.env.TENANT_DB_LOCAL_HOST || '127.0.0.1';

    const dbName =
      process.env[`TENANT_DB_NAME_${tenantCode}`] ||
      process.env.TENANT_DB_LOCAL_NAME ||
      `tenant_${tenantCode.toLowerCase()}_db`;

    const username =
      process.env[`TENANT_DB_USER_${tenantCode}`] ||
      process.env.TENANT_DB_LOCAL_USER ||
      'postgres';

    const password =
      process.env[`TENANT_DB_PASSWORD_${tenantCode}`] ||
      process.env.TENANT_DB_LOCAL_PASSWORD ||
      'postgres';

    const portRaw =
      process.env[`TENANT_DB_PORT_${tenantCode}`] ||
      process.env.TENANT_DB_LOCAL_PORT ||
      '5432';

    const port = Number(portRaw);
    if (!Number.isFinite(port) || port <= 0) {
      return null;
    }

    return {
      dbName,
      host,
      username,
      password,
      port,
    };
  }
}

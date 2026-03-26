/* tenantContext.middleware.ts
 * -------------------------------------------
 * Middleware to resolve tenant-specific Prisma Client
 * using PrismaService (NestJS DI)
 * -------------------------------------------
 */

import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

import { TenantDbRoutingService } from '@/lib/prisma/tenant-db-routing.service';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';

@Injectable()
export class TenantContextMiddleware implements NestMiddleware {
  constructor(
    private readonly tenantDbRoutingService: TenantDbRoutingService,
    private readonly tenantDb: TenantPrismaService,
  ) {}

  async use(req: Request, res: Response, next: NextFunction) {
    const companyCode = req.headers['x-tenant-code'] as string;

    if (!companyCode) {
      throw new Error('Missing X-Tenant-Code header');
    }

    const tenantInfo = await this.tenantDbRoutingService.resolvePrimaryConnection(companyCode);

    req['tenantPrisma'] = this.tenantDb.getClient(tenantInfo.connectionString);

    next();
  }
}

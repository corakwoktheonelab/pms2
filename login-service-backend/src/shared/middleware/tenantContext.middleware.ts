/* tenantContext.middleware.ts
 * -------------------------------------------
 * Middleware to resolve tenant-specific Prisma Client
 * using PrismaService (NestJS DI)
 * -------------------------------------------
 */

import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

import { CentralPrismaService } from '@/lib/prisma/central.prisma.service';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';

@Injectable()
export class TenantContextMiddleware implements NestMiddleware {
  constructor(
    private readonly centralDb: CentralPrismaService,
    private readonly tenantDb: TenantPrismaService,
  ) {}

  async use(req: Request, res: Response, next: NextFunction) {
    const companyCode = req.headers['x-tenant-code'] as string;

    if (!companyCode) {
      throw new Error('Missing X-Tenant-Code header');
    }

    // 1️⃣ Lookup tenant in central DB
    const tenantInfo = await this.centralDb.tenantRegistry.findUnique({
      where: { companyCode },
    });

    if (!tenantInfo) {
      throw new Error(`Tenant not found: ${companyCode}`);
    }

    // 2️⃣ Build database URL
    const dbUrl =
      `postgresql://${tenantInfo.dbUser}:${tenantInfo.dbPassword}` +
      `@${tenantInfo.dbHost}/${tenantInfo.dbName}?schema=public`;

    // 3️⃣ Attach Prisma Tenant Client into request context
    req['tenantPrisma'] = this.tenantDb.getClient(dbUrl);

    next();
  }
}

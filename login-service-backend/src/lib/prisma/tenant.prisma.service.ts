/*
 # pms-backend/lib/prisma/tenant.prisma.service.ts
 #
 # Tenant Prisma service (Prisma 6 compatible)
 # - Uses datasource URL per tenant
 */

import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '../../generated/tenant';
type CachedTenantClient = { client: PrismaClient };

@Injectable()
export class TenantPrismaService implements OnModuleDestroy {
  private cache = new Map<string, CachedTenantClient>();

  getClient(url: string): PrismaClient {
    const cached = this.cache.get(url);
    if (cached) return cached.client;

    const client = new PrismaClient({
      datasources: {
        db: { url },
      },
    });

    this.cache.set(url, { client });
    return client;
  }

  async onModuleDestroy() {
    for (const { client } of this.cache.values()) {
      await client.$disconnect().catch(() => {});
    }
  }
}

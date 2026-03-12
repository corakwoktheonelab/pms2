/*
 # pms-backend/lib/prisma/tenant.prisma.service.ts
 #
 # Tenant Prisma service backed by the shared Prisma package client.
 # Prisma 7 clients are instantiated with an explicit PostgreSQL adapter.
 */

import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@os/prisma-tools/generated/tenant';
type CachedTenantClient = { client: PrismaClient };

@Injectable()
export class TenantPrismaService implements OnModuleDestroy {
  private cache = new Map<string, CachedTenantClient>();

  getClient(url: string): PrismaClient {
    const cached = this.cache.get(url);
    if (cached) return cached.client;

    const client = new PrismaClient({
      adapter: new PrismaPg({ connectionString: url }),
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

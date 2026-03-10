/*
 # pms-backend/lib/prisma/tenant.prisma.service.ts
 #
 # Tenant Prisma service backed by the shared Prisma package client.
 # Shared Prisma 7 clients are instantiated from env-backed DATABASE_URL.
 */

import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@os/prisma-tools/generated/tenant';
type CachedTenantClient = { client: PrismaClient };

@Injectable()
export class TenantPrismaService implements OnModuleDestroy {
  private cache = new Map<string, CachedTenantClient>();

  getClient(url: string): PrismaClient {
    const cached = this.cache.get(url);
    if (cached) return cached.client;

    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = url;
    const client = new PrismaClient();
    process.env.DATABASE_URL = previous;

    this.cache.set(url, { client });
    return client;
  }

  async onModuleDestroy() {
    for (const { client } of this.cache.values()) {
      await client.$disconnect().catch(() => {});
    }
  }
}

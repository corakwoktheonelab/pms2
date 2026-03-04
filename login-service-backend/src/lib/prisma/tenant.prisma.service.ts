/*
 # pms-backend/lib/prisma/tenant.prisma.service.ts
 #
 # Prisma 7-compatible tenant Prisma service
 # - Uses adapter-based per-tenant pools
 # - No datasources constructor option
 */

import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '../../generated/tenant';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

type CachedTenantClient = { client: PrismaClient; pool: Pool };

@Injectable()
export class TenantPrismaService implements OnModuleDestroy {
  private cache = new Map<string, CachedTenantClient>();

  getClient(url: string): PrismaClient {
    const cached = this.cache.get(url);
    if (cached) return cached.client;

    const pool = new Pool({ connectionString: url });
    const adapter = new PrismaPg(pool);
    const client = new PrismaClient({ adapter });

    this.cache.set(url, { client, pool });
    return client;
  }

  async onModuleDestroy() {
    for (const { client, pool } of this.cache.values()) {
      await client.$disconnect().catch(() => {});
      await pool.end().catch(() => {});
    }
  }
}


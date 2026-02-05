/*
 # pms-backend/lib/prisma/tenant.prisma.service.ts
 #
 # Prisma 7–compatible tenant Prisma service
 # - No constructor options
 # - Uses runtime DATABASE_URL switching
 # - Safe for multi-tenant usage
 */

import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '../../generated/tenant';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

type Cached = { client: PrismaClient; pool: Pool };

@Injectable()
export class TenantPrismaService implements OnModuleDestroy {
  private cache = new Map<string, Cached>();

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
    // optional: gracefully close pools on shutdown
    for (const { client, pool } of this.cache.values()) {
      await client.$disconnect().catch(() => {});
      await pool.end().catch(() => {});
    }
  }
}

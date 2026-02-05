//central.prisma.service.ts
/*
 # pms-backend/lib/prisma/central.prisma.service.ts
 #
 # Prisma 7–compatible central Prisma service
 # - Uses Prisma's new adapter system to manage a single connection pool
 # - No constructor options needed
 # - Safe for multi-tenant usage as it doesn't rely on environment variables for connection management
 */
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '../../generated/central';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

@Injectable()
export class CentralPrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly pool: Pool;

  constructor() {
    const url = process.env.CENTRAL_DATABASE_URL || process.env.DATABASE_URL;
    if (!url) {
      throw new Error('CENTRAL_DATABASE_URL (or DATABASE_URL) is not set');
    }

    const pool = new Pool({ connectionString: url });
    const adapter = new PrismaPg(pool);

    super({ adapter });

    this.pool = pool;
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
    await this.pool.end();
  }
}



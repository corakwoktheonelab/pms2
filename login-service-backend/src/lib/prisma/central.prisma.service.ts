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
import { Pool, type PoolConfig } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import type { ConnectionOptions as TlsConnectionOptions } from 'tls';

function resolveCentralTlsOptions(connectionString: string): TlsConnectionOptions | false | undefined {
  let sslMode = 'disable';
  try {
    const parsed = new URL(connectionString);
    sslMode = (parsed.searchParams.get('sslmode') || 'disable').toLowerCase();
  } catch {
    sslMode = 'disable';
  }

  if (sslMode === 'disable') {
    return false;
  }

  const minVersionRaw = process.env.CENTRAL_DB_TLS_MIN_VERSION || 'TLSv1.3';
  const minVersion = minVersionRaw === 'TLSv1.2' ? 'TLSv1.2' : 'TLSv1.3';
  const rejectUnauthorized = process.env.CENTRAL_DB_TLS_REJECT_UNAUTHORIZED !== 'false';
  const ca = process.env.CENTRAL_DB_TLS_CA_PEM;

  const tls: TlsConnectionOptions = {
    minVersion,
    rejectUnauthorized,
  };

  if (ca) {
    tls.ca = ca;
  }

  return tls;
}

@Injectable()
export class CentralPrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly pool: Pool;

  constructor() {
    const url = process.env.CENTRAL_DATABASE_URL || process.env.DATABASE_URL;
    if (!url) {
      throw new Error('CENTRAL_DATABASE_URL (or DATABASE_URL) is not set');
    }

    const poolConfig: PoolConfig = {
      connectionString: url,
    };

    const ssl = resolveCentralTlsOptions(url);
    if (ssl !== undefined) {
      poolConfig.ssl = ssl;
    }

    const pool = new Pool(poolConfig);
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

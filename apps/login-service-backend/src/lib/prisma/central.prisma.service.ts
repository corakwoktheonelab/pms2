//central.prisma.service.ts
/*
 # pms-backend/lib/prisma/central.prisma.service.ts
 #
 # Central Prisma service backed by the shared Prisma package client.
 # Prisma 7 clients are instantiated with an explicit PostgreSQL adapter.
 */
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@os/prisma-tools/central';
import { Logger } from '@nestjs/common';

@Injectable()
export class CentralPrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CentralPrismaService.name);
  private readonly connectionTarget: string;

  constructor() {
    const url = process.env.CENTRAL_DATABASE_URL || process.env.DATABASE_URL;
    if (!url) {
      throw new Error('CENTRAL_DATABASE_URL (or DATABASE_URL) is not set');
    }
    const connectionTarget = CentralPrismaService.describeConnectionTarget(url);
    super({
      adapter: new PrismaPg({ connectionString: url }),
    });
    this.connectionTarget = connectionTarget;
  }

  async onModuleInit() {
    const maxAttempts = Number.parseInt(process.env.PRISMA_CONNECT_RETRIES ?? '20', 10);
    const retryDelayMs = Number.parseInt(process.env.PRISMA_CONNECT_RETRY_DELAY_MS ?? '1500', 10);

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        await this.$connect();
        this.logger.log(`Central database target: ${this.connectionTarget}`);
        if (attempt > 1) {
          this.logger.log(`Connected to central database on attempt ${attempt}/${maxAttempts}`);
        }
        return;
      } catch (error: any) {
        if (attempt >= maxAttempts) {
          this.logger.error(
            `Failed to connect to central database after ${maxAttempts} attempts: ${error?.message ?? error}`,
          );
          throw error;
        }
        this.logger.warn(
          `Central database not ready (attempt ${attempt}/${maxAttempts}). Retrying in ${retryDelayMs}ms...`,
        );
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      }
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  private static describeConnectionTarget(connectionString: string): string {
    try {
      const parsed = new URL(connectionString);
      const host = parsed.hostname || 'unknown-host';
      const port = parsed.port || 'implicit-port';
      const database = parsed.pathname.replace(/^\/+/, '') || 'postgres';
      return `${host}:${port}/${database}`;
    } catch {
      return 'unparseable-central-database-url';
    }
  }
}

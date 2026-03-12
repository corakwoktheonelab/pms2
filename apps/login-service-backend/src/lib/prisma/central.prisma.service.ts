//central.prisma.service.ts
/*
 # pms-backend/lib/prisma/central.prisma.service.ts
 #
 # Central Prisma service backed by the shared Prisma package client.
 # Prisma 7 clients are instantiated with an explicit PostgreSQL adapter.
 */
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@os/prisma-tools/generated/central';
import { Logger } from '@nestjs/common';

@Injectable()
export class CentralPrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CentralPrismaService.name);

  constructor() {
    const url = process.env.CENTRAL_DATABASE_URL || process.env.DATABASE_URL;
    if (!url) {
      throw new Error('CENTRAL_DATABASE_URL (or DATABASE_URL) is not set');
    }
    super({
      adapter: new PrismaPg({ connectionString: url }),
    });
  }

  async onModuleInit() {
    const maxAttempts = Number.parseInt(process.env.PRISMA_CONNECT_RETRIES ?? '20', 10);
    const retryDelayMs = Number.parseInt(process.env.PRISMA_CONNECT_RETRY_DELAY_MS ?? '1500', 10);

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        await this.$connect();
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
}

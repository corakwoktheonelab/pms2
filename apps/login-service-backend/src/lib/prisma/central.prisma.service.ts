//central.prisma.service.ts
/*
 # pms-backend/lib/prisma/central.prisma.service.ts
 #
 # Central Prisma service backed by the shared Prisma package client.
 # Shared Prisma 7 clients are instantiated from env-backed DATABASE_URL.
 */
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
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

    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = url;
    super();
    process.env.DATABASE_URL = previous;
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

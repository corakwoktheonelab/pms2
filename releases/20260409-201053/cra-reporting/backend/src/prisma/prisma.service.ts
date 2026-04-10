import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient as CentralPrismaClient } from '@os/prisma-tools/central';

const DEFAULT_DATABASE_URL =
  'postgresql://postgres:postgres@host.docker.internal:5433/central_db?sslmode=disable';

@Injectable()
export class PrismaService
  extends CentralPrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    const url =
      process.env.DATABASE_URL ||
      process.env.CENTRAL_DATABASE_URL ||
      process.env.CRA_REPORTING_DATABASE_URL ||
      DEFAULT_DATABASE_URL;

    super({
      adapter: new PrismaPg({ connectionString: url }),
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}

/*prisma.service.ts
 * Prisma service backed by the shared Prisma package client.
  * Prisma 7 clients are instantiated with an explicit PostgreSQL adapter.
  * The central Prisma client is used here since the tenant factory also uses the central client to create tenant clients.
 */
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@os/prisma-tools/central';

function resolveDatabaseUrl(service: string): string {
  return (
    process.env[`${service}_DATABASE_URL`] ||
    process.env.CENTRAL_DATABASE_URL ||
    process.env.DATABASE_URL ||
    'postgresql://postgres:postgres@localhost:5432/central_db'
  );
}

@Injectable()
export class PrismaService
  implements OnModuleInit, OnModuleDestroy
{
  public client: PrismaClient;

  constructor() {
    const url = resolveDatabaseUrl('CRA_REPORTING');

    process.env.DATABASE_URL = url; // 🔥 關鍵

    this.client = new PrismaClient();
  }

  async onModuleInit() {
    await this.client.$connect();
  }

  async onModuleDestroy() {
    await this.client.$disconnect();
  }
}
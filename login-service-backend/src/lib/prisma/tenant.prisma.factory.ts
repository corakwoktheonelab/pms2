// src/lib/prisma/tenant.prisma.factory.ts
import { PrismaClient } from '@/generated/tenant';

const clients: Record<string, PrismaClient> = {};

export function getTenantPrismaClient(connection: {
  host: string;
  username: string;
  password: string;
  dbName: string;
}): PrismaClient {
  const key = `${connection.host}/${connection.dbName}`;

  if (!clients[key]) {
    const url = `postgresql://${connection.username}:${connection.password}@${connection.host}/${connection.dbName}?schema=public`;

    // Prisma 7: instantiate client using current DATABASE_URL (no datasources option)
    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = url;

    clients[key] = new PrismaClient();

    // restore to avoid cross-tenant leakage between constructions
    process.env.DATABASE_URL = previous;
  }

  return clients[key];
}

// src/lib/prisma/tenant.prisma.factory.ts
/*
 * This file is responsible for creating and managing Prisma clients for tenant databases. 
 * It ensures that a single Prisma client instance is created for each unique tenant connection configuration,
 * and that the same instance is reused for subsequent requests with the same configuration.
 */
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

    // Prisma 7: set DATABASE_URL at runtime
    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = url;

    clients[key] = new PrismaClient();

    // restore to avoid cross-tenant leakage
    process.env.DATABASE_URL = previous;
  }

  return clients[key];
}


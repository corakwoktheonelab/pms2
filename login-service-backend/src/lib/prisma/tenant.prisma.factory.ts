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
    clients[key] = new PrismaClient({
      datasources: {
        db: {
          url: `postgresql://${connection.username}:${connection.password}@${connection.host}/${connection.dbName}?schema=public`,
        },
      },
    });
  }

  return clients[key];
}

// src/lib/prisma/tenant.prisma.factory.ts
import { PrismaClient } from '@os/prisma-tools/generated/tenant';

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

    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = url;
    clients[key] = new PrismaClient();
    process.env.DATABASE_URL = previous;
  }

  return clients[key];
}

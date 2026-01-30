/*
 # pms-backend/lib/prisma/tenant.prisma.service.ts
 # 
 # Factory function to create and manage Prisma client instances 
 # for tenant databases
 # in a multi-tenant application.
 */

/*
 Factory for creating & caching Prisma clients
 for EACH tenant database.

 - Prisma 6.19 compatible
 - Uses datasources API (not adapters)
 - Works in multi-tenant architecture
*/
import { Injectable } from '@nestjs/common';
import { PrismaClient } from '../../generated/tenant';

@Injectable()
export class TenantPrismaService {
  private cache = new Map<string, PrismaClient>();

  getClient(url: string): PrismaClient {
    if (this.cache.has(url)) return this.cache.get(url);

    const client = new PrismaClient({
      datasources: { db: { url } },
    });

    this.cache.set(url, client);
    return client;
  }
}



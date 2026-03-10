/* pms-backend/lib/prisma/prisma.ts
 * 
 * Centralized exports for Prisma clients
 * for both central and tenant databases
 * in a multi-tenant application.
 */
export * from './central.prisma.service';
export * from './central.prisma.module';

export * from './tenant.prisma.service';
export * from './tenant.prisma.module';
export * from './tenant-db-routing.service';




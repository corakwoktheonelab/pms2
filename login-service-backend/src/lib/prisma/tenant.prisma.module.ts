/* tenant-prisma.module.ts
 *  -------------------------------------------
 *  NestJS module to provide TenantPrismaService
 *  for managing tenant-specific Prisma Client instances.
 */
import { Module } from '@nestjs/common';
import { TenantPrismaService } from './tenant.prisma.service';

@Module({
  providers: [TenantPrismaService],
  exports: [TenantPrismaService],
})
export class TenantPrismaModule {}

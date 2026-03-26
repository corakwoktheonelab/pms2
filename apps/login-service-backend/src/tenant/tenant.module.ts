import { Module } from '@nestjs/common';

import { AuthModule } from '@/central/auth/auth.module';
import { TenantRegistryModule } from '@/central/core/tenant-registry/tenant-registry.module';
import { CentralPrismaModule } from '@/lib/prisma/central.prisma.module';
import { TenantPrismaModule } from '@/lib/prisma/tenant.prisma.module';
import { TenantDbRoutingService } from '@/lib/prisma/tenant-db-routing.service';

import { TenantPersonalController } from './core/controller/tenant-personal.controller';
import { TenantPersonalService } from './core/service/tenant-personal.service';

@Module({
  imports: [
    AuthModule,
    TenantRegistryModule,
    CentralPrismaModule,
    TenantPrismaModule,
  ],
  controllers: [TenantPersonalController],
  providers: [TenantDbRoutingService, TenantPersonalService],
  exports: [],
})
export class TenantModule {}

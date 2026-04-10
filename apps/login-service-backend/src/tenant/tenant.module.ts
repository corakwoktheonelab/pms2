import { Module } from '@nestjs/common';

import { AuthModule } from '@/central/auth/auth.module';
import { TenantRegistryModule } from '@/central/core/tenant-registry/tenant-registry.module';
import { CentralPrismaModule } from '@/lib/prisma/central.prisma.module';
import { TenantPrismaModule } from '@/lib/prisma/tenant.prisma.module';
import { TenantDbRoutingService } from '@/lib/prisma/tenant-db-routing.service';
import { TenantIsolationGuard } from '@/shared/guards/tenant-isolation.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { TenantConnectionService } from '@/shared/services/tenant-connection.service';

import { TenantPersonalController } from './core/controller/tenant-personal.controller';
import { TenantPersonalService } from './core/service/tenant-personal.service';
import { OsEventLogModule } from './core/os-event-log.module';
import { ProjectModule } from './lims/project/project.module';
import { PrfModule } from './lims/prf/prf.module';
import { TestModule } from './lims/test/test.module';
import { DocumentModule } from './lims/document/document.module';

@Module({
  imports: [
    AuthModule,
    TenantRegistryModule,
    CentralPrismaModule,
    TenantPrismaModule,
    OsEventLogModule,
    ProjectModule,
    PrfModule,
    TestModule,
    DocumentModule,
  ],
  controllers: [TenantPersonalController],
  providers: [TenantDbRoutingService, TenantPersonalService, TenantIsolationGuard, PermissionGuard, TenantConnectionService],
  exports: [],
})
export class TenantModule {}

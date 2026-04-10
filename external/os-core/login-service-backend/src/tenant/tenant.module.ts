import { Module } from '@nestjs/common';
import { OsEventLogModule } from './core/os-event-log.module';
import { ProjectModule } from './lims/project/project.module';
import { PrfModule } from './lims/prf/prf.module';
import { TestModule } from './lims/test/test.module';
import { DocumentModule } from './lims/document/document.module';
import { CentralPrismaModule } from '@/lib/prisma/central.prisma.module';
import { JwtAuthGuard } from '@/shared/guards/jwt-auth.guard';
import { TenantIsolationGuard } from '@/shared/guards/tenant-isolation.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { TenantConnectionService } from '@/shared/services/tenant-connection.service';

@Module({
  imports: [
    CentralPrismaModule,
    OsEventLogModule,
    ProjectModule,
    PrfModule,
    TestModule,
    DocumentModule,
  ],
  controllers: [],
  providers: [JwtAuthGuard, TenantIsolationGuard, PermissionGuard, TenantConnectionService],
  exports: [],
})
export class TenantModule {}

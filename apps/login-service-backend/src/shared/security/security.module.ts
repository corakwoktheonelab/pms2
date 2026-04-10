/* security.module.ts */

import { Module } from '@nestjs/common';
import { AuthModule } from '@/central/auth/auth.module';
import { CentralPrismaModule } from '@/lib/prisma/central.prisma.module';
import { TenantIsolationGuard } from '@/shared/guards/tenant-isolation.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { TenantConnectionService } from '@/shared/services/tenant-connection.service';
import { AuditLogService } from '@/tenant/core/service/audit-log.service';
import { AuditInterceptor } from '@/shared/interceptors/audit.interceptor';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';

@Module({
  imports: [CentralPrismaModule, AuthModule],
  providers: [
    TenantIsolationGuard,
    PermissionGuard,
    TenantConnectionService,
    TenantPrismaService,
    AuditLogService,
    AuditInterceptor,
  ],
  exports: [
    AuthModule,
    TenantIsolationGuard,
    PermissionGuard,
    TenantConnectionService,
    AuditLogService,
    AuditInterceptor,
  ],
})
export class SecurityModule {}

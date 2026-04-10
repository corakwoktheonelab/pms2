/* security.module.ts */

import { Module } from '@nestjs/common';
import { CentralPrismaModule } from '@/lib/prisma/central.prisma.module';
import { JwtAuthGuard } from '@/central/auth/guards/jwt-auth.guard';
import { TenantIsolationGuard } from '@/shared/guards/tenant-isolation.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { TenantConnectionService } from '@/shared/services/tenant-connection.service';
import { AuditLogService } from '@/tenant/core/service/audit-log.service';
import { AuditInterceptor } from '@/shared/interceptors/audit.interceptor';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';

@Module({
  imports: [CentralPrismaModule],
  providers: [
    JwtAuthGuard,
    TenantIsolationGuard,
    PermissionGuard,
    TenantConnectionService,
    TenantPrismaService,
    AuditLogService,
    AuditInterceptor,
  ],
  exports: [
    JwtAuthGuard,
    TenantIsolationGuard,
    PermissionGuard,
    TenantConnectionService,
    AuditLogService,
    AuditInterceptor,
  ],
})
export class SecurityModule {}

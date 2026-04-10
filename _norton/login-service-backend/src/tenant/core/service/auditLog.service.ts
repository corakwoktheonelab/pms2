/* auditLog.service.ts */

import { Injectable } from '@nestjs/common';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';
import { buildTenantDbUrl, TenantDbConnection } from '@/shared/utils/tenant-db-url';

@Injectable()
export class AuditLogService {
  constructor(
    private readonly tenantPrisma: TenantPrismaService,
  ) {}

  /**
   * Record tenant audit log
   * ⚠️ Audit logging must NEVER throw
   */
  async record(params: {
    connection?: TenantDbConnection | null;
    actorUserId?: string | null;
    action: string;
    entity: string;
    entityId?: string | null;
    detail?: any;
  }): Promise<void> {
    const {
      connection,
      actorUserId = null,
      action,
      entity,
      entityId = null,
      detail,
    } = params;

    try {
      if (!connection) {
        return;
      }

      const prisma = this.tenantPrisma.getClient(buildTenantDbUrl(connection));
      await prisma.tenantAuditLogs.create({
        data: {
          actorUserId: String(actorUserId || 'system'),
          action,
          entity,
          entityId: entityId ? String(entityId) : null,
          detail: detail ?? null,
        },
      });
    } catch (err: any) {
      // 🔕 Audit must NEVER break business logic
      console.error('[AuditLogService]', err.message);
    }
  }
}

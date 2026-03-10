/* audit-log.service.ts */

import { Injectable } from '@nestjs/common';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';

@Injectable()
export class AuditLogService {
  constructor(
    private readonly tenantPrisma: TenantPrismaService,
  ) {}

  /**
   * Record tenant audit log
   * ⚠️ Audit logging must NEVER throw
   * 
   * NOTE: This service needs to be updated to use the correct tenant schema models
   * Currently disabled to prevent build errors
   */
  async record(params: {
    connection: {
      dbName: string;
      host: string;
      username: string;
      password: string;
    };
    personalId?: string | null;
    eventType: string;
    eventDetail?: any;
    ip?: string;
    userAgent?: string;
  }): Promise<void> {
    const {
      connection,
      personalId = null,
      eventType,
      eventDetail,
      ip,
      userAgent,
    } = params;

    try {
      // TODO: Update to use correct tenant schema models
      // const prisma = this.tenantPrisma.getClient(
      //   `postgresql://${connection.username}:${connection.password}@${connection.host}/${connection.dbName}?schema=public`
      // );

      // await prisma.auditLog.create({
      //   data: {
      //     personalId,
      //     eventType,
      //     eventDetail,
      //     ipAddress: ip,
      //     userAgent,
      //   },
      // });
      
      console.log('[AuditLogService] Audit logging temporarily disabled');
    } catch (err: any) {
      // 🔕 Audit must NEVER break business logic
      console.error('[AuditLogService]', err.message);
    }
  }
}

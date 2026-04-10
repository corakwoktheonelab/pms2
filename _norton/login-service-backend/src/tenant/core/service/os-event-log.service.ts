/* os-event-log.service.ts */

import { Injectable } from '@nestjs/common';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';
import { buildTenantDbUrl, TenantDbConnection } from '@/shared/utils/tenant-db-url';

export interface CreateOsEventLogDto {
  personalId?: string;
  level: 'info' | 'warn' | 'error';
  category: string;
  message: string;
  detail?: any;
}

export interface QueryOsEventLogsDto {
  level?: 'info' | 'warn' | 'error';
  category?: string;
  personalId?: string;
  limit?: number;
  offset?: number;
  since?: Date;
}

@Injectable()
export class OsEventLogService {
  constructor(
    private readonly tenantPrisma: TenantPrismaService,
  ) {}

  /**
   * Batch create OS event logs
   * Called from frontend with multiple events
   */
  async createBatch(
    connection: TenantDbConnection,
    events: CreateOsEventLogDto[],
  ): Promise<{ created: number }> {
    try {
      const prisma = this.tenantPrisma.getClient(buildTenantDbUrl(connection));

      // Filter out any events without required fields
      const validEvents = events.filter(e => e.level && e.category && e.message);

      if (validEvents.length === 0) {
        return { created: 0 };
      }

      // Use createMany for batch insert
      const result = await prisma.osEventLog.createMany({
        data: validEvents.map(e => ({
          personalId: e.personalId || null,
          level: e.level,
          category: e.category,
          message: e.message,
          detail: e.detail || null,
        })),
        skipDuplicates: false,
      });

      return { created: result.count };
    } catch (err: any) {
      console.error('[OsEventLogService.createBatch]', err.message);
      // Don't throw; event logging should NOT break business logic
      return { created: 0 };
    }
  }

  /**
   * Query event logs for a tenant user
   * Filters by personalId (multi-tenant isolation)
   */
  async query(
    connection: TenantDbConnection,
    personalId: string,
    filter?: QueryOsEventLogsDto,
  ): Promise<any[]> {
    try {
      const prisma = this.tenantPrisma.getClient(buildTenantDbUrl(connection));

      const limit = filter?.limit || 500;
      const offset = filter?.offset || 0;

      // Build where clause with multi-tenant filter
      const where: any = {
        personalId,
      };

      if (filter?.level) {
        where.level = filter.level;
      }

      if (filter?.category) {
        where.category = filter.category;
      }

      if (filter?.since) {
        where.createdAt = { gte: filter.since };
      }

      const logs = await prisma.osEventLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      });

      return logs;
    } catch (err: any) {
      console.error('[OsEventLogService.query]', err.message);
      return [];
    }
  }

  /**
   * Get total count of event logs for a user
   */
  async getCount(
    connection: TenantDbConnection,
    personalId: string,
    filter?: { level?: string; category?: string },
  ): Promise<number> {
    try {
      const prisma = this.tenantPrisma.getClient(buildTenantDbUrl(connection));

      const where: any = { personalId };

      if (filter?.level) {
        where.level = filter.level;
      }

      if (filter?.category) {
        where.category = filter.category;
      }

      const count = await prisma.osEventLog.count({ where });

      return count;
    } catch (err: any) {
      console.error('[OsEventLogService.getCount]', err.message);
      return 0;
    }
  }

  /**
   * Delete old event logs (retention policy)
   * Keep logs for past N days
   */
  async cleanup(
    connection: TenantDbConnection,
    retentionDays: number = 7,
  ): Promise<{ deleted: number }> {
    try {
      const prisma = this.tenantPrisma.getClient(buildTenantDbUrl(connection));

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

      const result = await prisma.osEventLog.deleteMany({
        where: {
          createdAt: { lt: cutoffDate },
        },
      });

      return { deleted: result.count };
    } catch (err: any) {
      console.error('[OsEventLogService.cleanup]', err.message);
      return { deleted: 0 };
    }
  }
}

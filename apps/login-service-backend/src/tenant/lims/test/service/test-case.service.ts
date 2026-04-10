/* test.service.ts - Test Case Service */

import { Injectable } from '@nestjs/common';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';
import { buildTenantDbUrl, TenantDbConnection } from '@/shared/utils/tenant-db-url';
import { activeRowFilter, softDeleteById } from '@/shared/utils/soft-delete.util';

@Injectable()
export class TestCaseService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  private getClient(connection: TenantDbConnection) {
    return this.tenantPrisma.getClient(buildTenantDbUrl(connection));
  }

  async findAllByProject(connection: TenantDbConnection, projectId: string) {
    try {
      const prisma = this.getClient(connection);
      return await prisma.$queryRawUnsafe<Array<Record<string, any>>>(`
        SELECT sp.*, sps.status_code, sps.status_name
        FROM sub_project sp
        LEFT JOIN sub_project_status sps ON sps.id = sp.status_id
        WHERE sp.project_id = $1
          AND ${activeRowFilter('sp')}
        ORDER BY sp.created_at DESC
      `, projectId);
    } catch (err) {
      console.error('[TestCaseService.findAllByProject]', err.message);
      return [];
    }
  }

  async findById(connection: TenantDbConnection, id: string) {
    try {
      const prisma = this.getClient(connection);
      const rows = await prisma.$queryRawUnsafe<Array<Record<string, any>>>(`
        SELECT sp.*, sps.status_code, sps.status_name
        FROM sub_project sp
        LEFT JOIN sub_project_status sps ON sps.id = sp.status_id
        WHERE sp.id = $1
          AND ${activeRowFilter('sp')}
        LIMIT 1
      `, id);
      return rows[0] || null;
    } catch (err) {
      console.error('[TestCaseService.findById]', err.message);
      return null;
    }
  }

  async create(connection: TenantDbConnection, dto: any, projectId: string, personalId?: string) {
    try {
      const prisma = this.getClient(connection);
      const status = await this.ensureSubProjectStatus(prisma, 'pending_assignment');
      const code = dto.subProjectCode || `TC-${Date.now()}`;

      const rows = await prisma.$queryRaw<Array<Record<string, any>> >`
        INSERT INTO sub_project (
          sub_project_code,
          project_id,
          status_id,
          start_date,
          end_date,
          created_by
        )
        VALUES (
          ${code},
          ${projectId},
          ${status.id},
          ${dto.startDate ? new Date(dto.startDate) : null},
          ${dto.endDate ? new Date(dto.endDate) : null},
          ${personalId || null}
        )
        RETURNING *
      `;

      return rows[0] || null;
    } catch (err) {
      console.error('[TestCaseService.create]', err.message);
      throw err;
    }
  }

  async updateStatus(connection: TenantDbConnection, id: string, status: string, personalId?: string) {
    try {
      const prisma = this.getClient(connection);
      // Validate status transition
      const validTransitions: { [key: string]: string[] } = {
        pending_assignment: ['in_progress'],
        in_progress: ['pending_review'],
        pending_review: ['completed', 'in_progress'],
        completed: [],
      };

      const testRows = await prisma.$queryRawUnsafe<Array<{ id: string; status_code: string | null }>>(`
        SELECT sp.id, sps.status_code
        FROM sub_project sp
        LEFT JOIN sub_project_status sps ON sps.id = sp.status_id
        WHERE sp.id = $1
          AND ${activeRowFilter('sp')}
        LIMIT 1
      `, id);

      const testCase = testRows[0];
      if (!testCase) throw new Error(`Test case ${id} not found`);

      const currentStatus = this.normalizeStatus(testCase.status_code || 'pending_assignment');
      const nextStatus = this.normalizeStatus(status);

      if (!validTransitions[currentStatus]?.includes(nextStatus)) {
        throw new Error(
          `Invalid status transition: ${currentStatus} -> ${nextStatus}`
        );
      }

      const statusRow = await this.ensureSubProjectStatus(prisma, nextStatus);

      const rows = await prisma.$queryRaw<Array<Record<string, any>> >`
        UPDATE sub_project
        SET
          status_id = ${statusRow.id},
          updated_by = ${personalId || null},
          updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;

      return rows[0] || null;
    } catch (err) {
      console.error('[TestCaseService.updateStatus]', err.message);
      throw err;
    }
  }

  async softDelete(connection: TenantDbConnection, id: string, personalId?: string) {
    try {
      const prisma = this.getClient(connection);
      return softDeleteById(prisma, 'sub_project', id, personalId);
    } catch (err) {
      console.error('[TestCaseService.softDelete]', err.message);
      throw err;
    }
  }

  private normalizeStatus(input: string): string {
    return String(input || '').trim().toLowerCase();
  }

  private async ensureSubProjectStatus(
    prisma: any,
    statusName: string,
  ): Promise<{ id: string; status_code: string }> {
    const normalized = this.normalizeStatus(statusName);

    const rows = await prisma.$queryRaw<Array<{ id: string; status_code: string }>>`
      INSERT INTO sub_project_status (status_code, status_name, is_active, is_default, sort_order)
      VALUES (${normalized}, ${normalized}, TRUE, FALSE, 0)
      ON CONFLICT (status_code)
      DO UPDATE SET status_name = EXCLUDED.status_name
      RETURNING id, status_code
    `;

    return rows[0];
  }
}

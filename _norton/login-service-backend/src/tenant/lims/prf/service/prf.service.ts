/* prf.service.ts - Project Request Form Service */

import { Injectable } from '@nestjs/common';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';
import { buildTenantDbUrl, TenantDbConnection } from '@/shared/utils/tenant-db-url';
import { activeRowFilter, softDeleteById } from '@/shared/utils/soft-delete.util';

@Injectable()
export class PrfService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  private getClient(connection: TenantDbConnection) {
    return this.tenantPrisma.getClient(buildTenantDbUrl(connection));
  }

  async findAllActive(connection: TenantDbConnection) {
    try {
      const prisma = this.getClient(connection);
      return await prisma.$queryRawUnsafe<Array<Record<string, any>>>(`
        SELECT prf.*, ps.status_code, ps.status_name
        FROM project_request_form prf
        LEFT JOIN prf_status ps ON ps.id = prf.status_id
        WHERE ${activeRowFilter('prf')}
        ORDER BY prf.created_at DESC
      `);
    } catch (err) {
      console.error('[PrfService.findAllActive]', err.message);
      return [];
    }
  }

  async findById(connection: TenantDbConnection, id: string) {
    try {
      const prisma = this.getClient(connection);
      const rows = await prisma.$queryRawUnsafe<Array<Record<string, any>>>(`
        SELECT prf.*, ps.status_code, ps.status_name
        FROM project_request_form prf
        LEFT JOIN prf_status ps ON ps.id = prf.status_id
        WHERE prf.id = $1
          AND ${activeRowFilter('prf')}
        LIMIT 1
      `, id);
      return rows[0] || null;
    } catch (err) {
      console.error('[PrfService.findById]', err.message);
      return null;
    }
  }

  async create(connection: TenantDbConnection, dto: any, personalId?: string) {
    try {
      const prisma = this.getClient(connection);
      const statusName = this.normalizeStatus(dto?.status || 'draft');
      const status = await this.ensurePrfStatus(prisma, statusName);

      const prfCode = dto.prfCode || `PRF-${Date.now()}`;

      const rows = await prisma.$queryRaw<Array<Record<string, any>> >`
        INSERT INTO project_request_form (
          prf_code,
          remarks,
          status_id,
          created_by
        )
        VALUES (
          ${prfCode},
          ${dto.description || dto.remarks || null},
          ${status.id},
          ${personalId || null}
        )
        RETURNING *
      `;

      return rows[0] || null;
    } catch (err) {
      console.error('[PrfService.create]', err.message);
      throw err;
    }
  }

  async update(connection: TenantDbConnection, id: string, dto: any, personalId?: string) {
    try {
      const prisma = this.getClient(connection);
      const rows = await prisma.$queryRaw<Array<Record<string, any>> >`
        UPDATE project_request_form
        SET
          remarks = COALESCE(${dto.description || dto.remarks || null}, remarks),
          updated_by = ${personalId || null},
          updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;

      return rows[0] || null;
    } catch (err) {
      console.error('[PrfService.update]', err.message);
      throw err;
    }
  }

  async updateStatus(connection: TenantDbConnection, id: string, status: string, personalId?: string) {
    try {
      const prisma = this.getClient(connection);
      // Validate status transition (basic state machine)
      const validTransitions: { [key: string]: string[] } = {
        draft: ['submitted'],
        submitted: ['under_review', 'draft'],
        under_review: ['approved', 'rejected'],
        approved: [],
        rejected: ['draft'],
      };

      const prfRows = await prisma.$queryRawUnsafe<Array<{ id: string; status_code: string | null }>>(`
        SELECT prf.id, ps.status_code
        FROM project_request_form prf
        LEFT JOIN prf_status ps ON ps.id = prf.status_id
        WHERE prf.id = $1
          AND ${activeRowFilter('prf')}
        LIMIT 1
      `, id);
      const prf = prfRows[0];
      if (!prf) throw new Error(`PRF ${id} not found`);

      const currentStatus = this.normalizeStatus(prf.status_code || 'draft');
      const nextStatus = this.normalizeStatus(status);

      if (!validTransitions[currentStatus]?.includes(nextStatus)) {
        throw new Error(
          `Invalid status transition: ${currentStatus} -> ${nextStatus}`
        );
      }

      const statusRow = await this.ensurePrfStatus(prisma, nextStatus);

      const rows = await prisma.$queryRaw<Array<Record<string, any>> >`
        UPDATE project_request_form
        SET
          status_id = ${statusRow.id},
          updated_by = ${personalId || null},
          updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;

      return rows[0] || null;
    } catch (err) {
      console.error('[PrfService.updateStatus]', err.message);
      throw err;
    }
  }

  async softDelete(connection: TenantDbConnection, id: string, personalId?: string) {
    try {
      const prisma = this.getClient(connection);
      return softDeleteById(prisma, 'project_request_form', id, personalId);
    } catch (err) {
      console.error('[PrfService.softDelete]', err.message);
      throw err;
    }
  }

  private normalizeStatus(input: string): string {
    return String(input || '').trim().toLowerCase();
  }

  private async ensurePrfStatus(prisma: any, statusName: string): Promise<{ id: string; status_code: string }> {
    const normalized = this.normalizeStatus(statusName);

    const rows = await prisma.$queryRaw<Array<{ id: string; status_code: string }>>`
      INSERT INTO prf_status (status_code, status_name, is_active, is_default, sort_order)
      VALUES (${normalized}, ${normalized}, TRUE, FALSE, 0)
      ON CONFLICT (status_code)
      DO UPDATE SET status_name = EXCLUDED.status_name
      RETURNING id, status_code
    `;

    return rows[0];
  }
}

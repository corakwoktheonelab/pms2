/* project.service.ts
 * - A-02: LIMS Endpoint JWT Guard + Tenant Isolation
 * -------------------------------------------------
 * Service layer for LIMS Project entity (Prisma version).
 * Now uses per-tenant Prisma client for multi-tenant isolation.
 */

import { Injectable } from '@nestjs/common';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';
import { buildTenantDbUrl, TenantDbConnection } from '@/shared/utils/tenant-db-url';
import { activeRowFilter, softDeleteById } from '@/shared/utils/soft-delete.util';

type TenantConnection = TenantDbConnection;

@Injectable()
export class ProjectService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  private getClient(connection: TenantConnection) {
    return this.tenantPrisma.getClient(buildTenantDbUrl(connection));
  }

  async findAllActive(connection: TenantConnection) {
    try {
      const prisma = this.getClient(connection);
      return await prisma.$queryRawUnsafe<Array<Record<string, any>>>(`
        SELECT *
        FROM project
        WHERE ${activeRowFilter()}
        ORDER BY created_at DESC
      `);
    } catch (err) {
      console.error('[ProjectService.findAllActive]', err.message);
      return [];
    }
  }

  async findById(id: string, connection: TenantConnection) {
    try {
      const prisma = this.getClient(connection);
      const rows = await prisma.$queryRawUnsafe<Array<Record<string, any>>>(`
        SELECT *
        FROM project
        WHERE id = $1
          AND ${activeRowFilter()}
        LIMIT 1
      `, id);
      return rows[0] || null;
    } catch (err) {
      console.error('[ProjectService.findById]', err.message);
      return null;
    }
  }

  async create(dto: any, connection: TenantConnection, userId?: string) {
    try {
      const prisma = this.getClient(connection);
      const projectCode = dto.projectCode || `PRJ-${Date.now()}`;

      const rows = await prisma.$queryRaw<Array<Record<string, any>> >`
        INSERT INTO project (
          project_code,
          project_title,
          prf_id,
          status_id,
          created_by
        )
        VALUES (
          ${projectCode},
          ${dto.projectTitle || null},
          ${dto.prfId || null},
          ${dto.projectStatusId || null},
          ${userId || null}
        )
        RETURNING *
      `;

      return rows[0] || null;
    } catch (err) {
      console.error('[ProjectService.create]', err.message);
      throw err;
    }
  }

  async update(id: string, dto: any, connection: TenantConnection, userId?: string) {
    try {
      const prisma = this.getClient(connection);

      await prisma.$executeRaw`
        UPDATE project
        SET
          project_title = COALESCE(${dto.projectTitle}, project_title),
          prf_id = COALESCE(${dto.prfId}, prf_id),
          status_id = COALESCE(${dto.projectStatusId}, status_id),
          updated_by = ${userId || null},
          updated_at = NOW()
        WHERE id = ${id}
      `;

      return this.findById(id, connection);
    } catch (err) {
      console.error('[ProjectService.update]', err.message);
      throw err;
    }
  }

  async softDelete(id: string, connection: TenantConnection, userId?: string) {
    try {
      const prisma = this.getClient(connection);
      const exists = await this.findById(id, connection);
      if (!exists) throw new Error(`Record ${id} not found`);
      return softDeleteById(prisma, 'project', id, userId);
    } catch (err) {
      console.error('[ProjectService.softDelete]', err.message);
      throw err;
    }
  }
}

/* document.service.ts - Document Management Service */

import { Injectable, BadRequestException } from '@nestjs/common';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';
import { buildTenantDbUrl, TenantDbConnection } from '@/shared/utils/tenant-db-url';
import { activeRowFilter, softDeleteById } from '@/shared/utils/soft-delete.util';

@Injectable()
export class DocumentService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  private getClient(connection: TenantDbConnection) {
    return this.tenantPrisma.getClient(buildTenantDbUrl(connection));
  }

  async findAllByEntity(connection: TenantDbConnection, entityType: string, entityId: string) {
    try {
      const prisma = this.getClient(connection);
      this.normalizeEntityType(entityType);
      return await prisma.$queryRawUnsafe<Array<Record<string, any>>>(`
        SELECT *
        FROM document
        WHERE business_object_id = $1
          AND ${activeRowFilter()}
        ORDER BY created_at DESC
      `, entityId);

    } catch (err) {
      console.error('[DocumentService.findAllByEntity]', err.message);
      return [];
    }
  }

  async findById(connection: TenantDbConnection, id: string) {
    try {
      const prisma = this.getClient(connection);
      const rows = await prisma.$queryRawUnsafe<Array<Record<string, any>>>(`
        SELECT *
        FROM document
        WHERE id = $1
          AND ${activeRowFilter()}
        LIMIT 1
      `, id);
      return rows[0] || null;
    } catch (err) {
      console.error('[DocumentService.findById]', err.message);
      return null;
    }
  }

  async create(connection: TenantDbConnection, dto: any, personalId?: string) {
    try {
      const prisma = this.getClient(connection);
      this.normalizeEntityType(dto.entityType);
      const entityId = String(dto.entityId || '').trim();

      const rows = await prisma.$queryRaw<Array<Record<string, any>> >`
        INSERT INTO document (
          document_name,
          business_object_id,
          created_by
        )
        VALUES (
          ${dto.name || dto.filePath || 'document'},
          ${entityId},
          ${personalId || null}
        )
        RETURNING *
      `;

      return rows[0] || null;
    } catch (err) {
      console.error('[DocumentService.create]', err.message);
      throw err;
    }
  }

  async softDelete(connection: TenantDbConnection, id: string, personalId?: string) {
    try {
      const prisma = this.getClient(connection);
      return softDeleteById(prisma, 'document', id, personalId);
    } catch (err) {
      console.error('[DocumentService.softDelete]', err.message);
      throw err;
    }
  }

  private normalizeEntityType(raw: string): 'project' | 'sub_project' {
    const normalized = String(raw || '').trim().toLowerCase();
    if (normalized === 'project') {
      return 'project';
    }
    if (
      normalized === 'sub_project' ||
      normalized === 'subproject' ||
      normalized === 'test_case' ||
      normalized === 'testcase'
    ) {
      return 'sub_project';
    }
    throw new BadRequestException(`Unsupported entityType: ${raw}`);
  }
}

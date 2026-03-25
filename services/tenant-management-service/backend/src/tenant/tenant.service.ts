import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDepartmentDto, CreateRoleDto } from './dto/tenant.dto';

type TenantSettingsRow = {
  id: string;
  companyCode: string;
  maxAccountNo: number;
  defaultTimezone: string;
  defaultLocale: string;
  activeUserCount?: number;
  remainingActiveQuota?: number;
};

type RoleRow = {
  id: string;
  roleName: string;
  roleType: string;
};

@Injectable()
export class TenantService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get tenant settings for a company
   */
  async getTenantSettings(companyCode: string) {
    const client = (await this.prisma.getTenantClient(companyCode)) as any;

    const rows = await client.$queryRaw<TenantSettingsRow[]>`
      SELECT
        id,
        company_code AS "companyCode",
        max_account_no AS "maxAccountNo",
        default_timezone AS "defaultTimezone",
        default_locale AS "defaultLocale"
      FROM tenant_setting
      WHERE UPPER(company_code) = UPPER(${companyCode})
      LIMIT 1
    `;

    const settings = rows[0] ?? null;
    if (!settings) {
      return null;
    }

    const activeUserRows = await client.$queryRaw<Array<{ count: number }>>`
      SELECT COUNT(*)::int AS count
      FROM tenant_user
      WHERE LOWER(COALESCE(status, '')) = 'active'
    `;
    const activeUserCount = Number(activeUserRows[0]?.count ?? 0);

    return {
      ...settings,
      activeUserCount,
      remainingActiveQuota: Math.max(0, Number(settings.maxAccountNo || 0) - activeUserCount),
    };
  }

  /**
   * Get all departments for a tenant company
   */
  async getDepartments(companyCode: string) {
    const client = await this.prisma.getTenantClient(companyCode);

    const departments = await client.department.findMany({
      where: { isDeleted: false },
      select: {
        id: true,
        departmentName: true,
        parentId: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    return departments;
  }

  /**
   * Get all roles for a tenant company
   */
  async getRoles(companyCode: string) {
    const client = (await this.prisma.getTenantClient(companyCode)) as any;

    const roles = await client.$queryRaw<RoleRow[]>`
      SELECT
        id,
        role_name AS "roleName",
        role_type::text AS "roleType"
      FROM role
      WHERE is_deleted = FALSE
      ORDER BY created_at ASC
    `;

    return roles;
  }

  async createDepartment(companyCode: string, dto: CreateDepartmentDto, actor?: string) {
    const client = (await this.prisma.getTenantClient(companyCode)) as any;
    const departmentName = String(dto?.departmentName ?? '').trim();
    if (departmentName.length < 2) {
      throw new BadRequestException('Department name must be at least 2 characters');
    }

    const existingRows = await client.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM department
      WHERE is_deleted = FALSE
        AND LOWER(department_name) = LOWER(${departmentName})
      LIMIT 1
    `;
    if (existingRows[0]) {
      throw new ConflictException(`Department already exists: ${departmentName}`);
    }

    const createdRows = await client.$queryRaw<Array<{ id: string; departmentName: string; parentId: string | null; status: string }>>`
      INSERT INTO department (
        id,
        department_name,
        parent_id,
        status,
        created_by
      )
      VALUES (
        gen_nano_id('department'),
        ${departmentName},
        ${dto?.parentId || null},
        'active'::department_status_enum,
        ${actor || 'system'}
      )
      RETURNING
        id,
        department_name AS "departmentName",
        parent_id AS "parentId",
        status::text AS status
    `;

    return createdRows[0];
  }

  async createRole(companyCode: string, dto: CreateRoleDto, actor?: string) {
    const client = (await this.prisma.getTenantClient(companyCode)) as any;
    const roleName = String(dto?.roleName ?? '').trim();
    const roleType = String(dto?.roleType ?? 'custom').trim().toLowerCase() === 'system' ? 'system' : 'custom';
    if (roleName.length < 2) {
      throw new BadRequestException('Role name must be at least 2 characters');
    }

    const existingRows = await client.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM role
      WHERE is_deleted = FALSE
        AND LOWER(role_name) = LOWER(${roleName})
      LIMIT 1
    `;
    if (existingRows[0]) {
      throw new ConflictException(`Role already exists: ${roleName}`);
    }

    const createdRows = await client.$queryRaw<Array<{ id: string; roleName: string; roleType: string }>>`
      INSERT INTO role (
        id,
        role_name,
        role_type,
        status,
        created_by
      )
      VALUES (
        gen_nano_id('role'),
        ${roleName},
        ${roleType}::role_type_enum,
        'active'::role_status_enum,
        ${actor || 'system'}
      )
      RETURNING
        id,
        role_name AS "roleName",
        role_type::text AS "roleType"
    `;

    return createdRows[0];
  }
}

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TenantService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get tenant settings for a company
   */
  async getTenantSettings(companyCode: string) {
    const client = await this.prisma.getTenantClient(companyCode);

    const settings = await client.tenantSettings.findFirst({
      where: { companyCode: companyCode.toUpperCase() },
    });

    return settings;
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
    const client = await this.prisma.getTenantClient(companyCode);

    const roles = await client.role.findMany({
      where: { isDeleted: false },
      include: {
        rolePermissions: {
          include: { permission: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return roles;
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaClient } from '@os/prisma-tools/tenant';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TenantsService {
  constructor(private readonly prisma: PrismaService) {}

  async findByCompanyCode(companyCode: string, prismaClient?: PrismaClient) {
    const tenantPrisma =
      prismaClient || (await this.prisma.getTenantClient(companyCode));

    return tenantPrisma.tenant.findUnique({
      where: {
        companyCode,
      },
    });
  }

  async getRequiredByCompanyCode(
    companyCode: string,
    prismaClient?: PrismaClient,
  ) {
    const tenant = await this.findByCompanyCode(companyCode, prismaClient);
    if (!tenant) {
      throw new NotFoundException(
        `Tenant not found for company code ${companyCode}`,
      );
    }
    return tenant;
  }

  async getOrCreateByCompanyCode(
    companyCode: string,
    prismaClient?: PrismaClient,
  ) {
    const tenantPrisma =
      prismaClient || (await this.prisma.getTenantClient(companyCode));

    return tenantPrisma.tenant.upsert({
      where: {
        companyCode,
      },
      update: {},
      create: {
        companyCode,
        name: companyCode,
        status: 'active',
      },
    });
  }
}

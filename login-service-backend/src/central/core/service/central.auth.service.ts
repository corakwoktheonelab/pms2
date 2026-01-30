/*
 * central.auth.service.ts (Prisma Version)
 * -------------------------------------------------------------
 * Central auth domain logic ONLY
 * -------------------------------------------------------------
 */

import { Injectable } from '@nestjs/common';
import { CentralPrismaService } from '@/lib/prisma/central.prisma.service';
import { TenantStatus } from '@/generated/central';
import { CentralUserService } from './centralUser.service';

@Injectable()
export class CentralAuthService {
  constructor(
    private readonly centralDb: CentralPrismaService,
    private readonly centralUserService: CentralUserService,
  ) {}

  /**
   * HQ login (central admin)
   */
  async loginCentral(account: string, password: string) {
    return this.centralUserService.login(account, password);
  }

  /**
   * Verify tenant & resolve tenant DB connection
   */
  async verifyCompany(companyCode: string) {
    const company = await this.centralDb.company.findUnique({
      where: {  companyCode },
    });

    if (!company) {
      throw new Error('Company not found');
    }

    const registry = await this.centralDb.tenantRegistry.findFirst({
      where: {
        companyId: company.id,
        status: TenantStatus.active,
      },
    });

    if (!registry) {
      throw new Error('Tenant registry not found or inactive');
    }

    const license = await this.centralDb.tenantLicense.findFirst({
      where: { tenantId: registry.id },
    });

    if (!license || (license.expiresAt && new Date() > license.expiresAt)) {
      throw new Error('Tenant license expired or missing');
    }

    return {
      company,
      registry,
      license,
      connection: {
        dbName: registry.dbName,
        host: registry.dbHost,
        username: registry.dbUser,
        password: registry.dbPassword,
      },
    };
  }
}

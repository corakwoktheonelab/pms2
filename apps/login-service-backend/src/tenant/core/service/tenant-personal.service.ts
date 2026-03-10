import {
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { CentralPrismaService } from '@/lib/prisma/central.prisma.service';
import { TenantDbRoutingService } from '@/lib/prisma/tenant-db-routing.service';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';
import { UserContext } from '@/central/auth/interfaces/user-context.interface';

type CurrentDatabaseRow = {
  db_name: string;
};

type TenantRegistryDebugRow = {
  tenant_seq: number | bigint | null;
  db_host: string | null;
  db_name: string | null;
  db_user: string | null;
};

@Injectable()
export class TenantPersonalService {
  private readonly logger = new Logger(TenantPersonalService.name);

  constructor(
    private readonly tenantDbRoutingService: TenantDbRoutingService,
    private readonly tenantPrismaService: TenantPrismaService,
    private readonly centralPrismaService: CentralPrismaService,
  ) {}

  async getTenantPersonalSnapshot(user: UserContext) {
    const companyCode = String(user?.companyCode ?? '')
      .trim()
      .toUpperCase();

    if (!companyCode) {
      throw new UnauthorizedException('Tenant company code is required');
    }

    const connection = await this.tenantDbRoutingService.resolvePrimaryConnection(companyCode);
    const prisma = this.tenantPrismaService.getClient(connection.connectionString);

    const [currentDatabaseRows, registryRows, tenantSettings, personalRows] = await Promise.all([
      prisma.$queryRaw<CurrentDatabaseRow[]>`SELECT current_database() AS db_name`,
      this.centralPrismaService.$queryRaw<TenantRegistryDebugRow[]>`
        SELECT
          tenant_seq,
          db_host,
          db_name,
          db_user
        FROM tenant_registries
        WHERE UPPER(company_code) = UPPER(${companyCode})
        LIMIT 1
      `,
      prisma.tenantSettings.findFirst({
        select: {
          companyCode: true,
          defaultLocale: true,
          defaultTimezone: true,
        },
      }),
      prisma.personal.findMany({
        orderBy: [{ createdAt: 'asc' }],
        select: {
          id: true,
          fullName: true,
          contactEmail: true,
          phoneNumber: true,
          displayName: true,
          status: true,
          createdAt: true,
          tenantUserId: true,
        },
      }),
    ]);

    const registry = registryRows[0];
    if (!registry) {
      this.logger.warn(`No tenant_registry row found for company ${companyCode}`);
      throw new NotFoundException(`No tenant registry row found for ${companyCode}`);
    }

    const currentDatabase = currentDatabaseRows[0]?.db_name ?? this.extractDatabaseName(connection.connectionString);

    return {
      success: true,
      companyCode,
      accountType: user.accountType ?? null,
      tenantSequence: this.toNumber(registry.tenant_seq),
      routedDatabase: currentDatabase,
      routedHost: registry.db_host ?? null,
      routedUser: registry.db_user ?? null,
      configuredDatabase: registry.db_name ?? null,
      routingSource: connection.source,
      tenantSettings: tenantSettings
        ? {
            companyCode: tenantSettings.companyCode,
            defaultLocale: tenantSettings.defaultLocale,
            defaultTimezone: tenantSettings.defaultTimezone,
          }
        : null,
      personalCount: personalRows.length,
      personal: personalRows.map((row) => ({
        id: row.id,
        fullName: row.fullName,
        displayName: row.displayName,
        contactEmail: row.contactEmail,
        phoneNumber: row.phoneNumber,
        status: row.status,
        tenantUserId: row.tenantUserId,
        createdAt: row.createdAt,
      })),
    };
  }

  private extractDatabaseName(connectionString: string): string | null {
    try {
      const parsed = new URL(connectionString);
      const pathname = parsed.pathname?.replace(/^\/+/, '').trim();
      return pathname ? decodeURIComponent(pathname) : null;
    } catch {
      return null;
    }
  }

  private toNumber(value: number | bigint | null): number | null {
    if (value === null || value === undefined) {
      return null;
    }

    if (typeof value === 'bigint') {
      return Number(value);
    }

    return Number.isFinite(value) ? value : Number(value);
  }
}

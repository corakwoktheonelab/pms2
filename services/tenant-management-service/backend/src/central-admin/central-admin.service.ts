/* central-admin.service.ts 
 * Service layer for central administration functionalities, 
 * including tenant management and connection handling.  
 */
import { Injectable, NotFoundException } from '@nestjs/common';

import { ControlPlaneService } from '../control-plane/control-plane.service';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { UpdateTenantConnectionDto } from './dto/update-tenant-connection.dto';

type HeaderMap = Record<string, string | undefined>;

type RegistryTenant = {
  id: string;
  companyCode: string | null;
  companyLegalNameEn: string | null;
  companyLocalName: string | null;
  contactPersonName: string | null;
  contactEmail: string | null;
  registrationPlan: string | null;
  numberOfAuthorizedAccounts: number | null;
  tenantSeq: number | null;
  status: string | null;
  databaseConnectionDetails?: Record<string, any> | null;
  dbHost?: string | null;
  dbPort?: number | null;
  dbName?: string | null;
  dbUser?: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

type EndpointRecord = {
  tenantId: string;
  tenantCode: string;
  dbHost: string;
  dbPort: number;
  dbName: string;
  dbUser: string;
  status: 'active' | 'draining' | 'disabled';
  updatedAt?: string | null;
};

@Injectable()
export class CentralAdminService {
  constructor(
    private readonly controlPlaneService: ControlPlaneService,
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {}

  async listTenants(headers: HeaderMap) {
    const [registryResult, endpointResult] = await Promise.allSettled([
      this.controlPlaneService.listRegistryTenants(headers, { limit: 500 }),
      this.controlPlaneService.listEndpoints(headers),
    ]);

    const registryTenants =
      registryResult.status === 'fulfilled'
        ? this.extractRegistryTenants(registryResult.value)
        : [];
    const endpoints =
      endpointResult.status === 'fulfilled'
        ? this.extractEndpoints(endpointResult.value)
        : [];

    const endpointByTenantId = new Map(endpoints.map((endpoint) => [endpoint.tenantId, endpoint]));
    const endpointByTenantCode = new Map(
      endpoints.map((endpoint) => [String(endpoint.tenantCode || '').trim().toUpperCase(), endpoint]),
    );

    const merged = await Promise.all(
      registryTenants.map(async (tenant) => {
        const endpoint =
          endpointByTenantId.get(tenant.id) ??
          endpointByTenantCode.get(String(tenant.companyCode || '').trim().toUpperCase()) ??
          null;

        const userCount = await this.safeCountTenantUsers(tenant.companyCode);
        return this.toTenantSummary(tenant, endpoint, userCount);
      }),
    );

    return merged.sort((left, right) => {
      const leftSeq = Number.isFinite(left.tenantSeq ?? NaN) ? Number(left.tenantSeq) : Number.MAX_SAFE_INTEGER;
      const rightSeq = Number.isFinite(right.tenantSeq ?? NaN) ? Number(right.tenantSeq) : Number.MAX_SAFE_INTEGER;
      if (leftSeq !== rightSeq) {
        return leftSeq - rightSeq;
      }
      return left.tenantCode.localeCompare(right.tenantCode);
    });
  }

  async getTenant(headers: HeaderMap, tenantRef: string) {
    return this.resolveTenant(headers, tenantRef);
  }

  async updateTenantConnection(
    headers: HeaderMap,
    tenantRef: string,
    body: UpdateTenantConnectionDto,
  ) {
    const resolved = await this.resolveTenant(headers, tenantRef);
    const { status, ...updateBody } = body;
    const updated = await this.controlPlaneService.updateEndpoint(headers, resolved.tenantId, updateBody);

    if (status === 'active') {
      await this.controlPlaneService.activateEndpoint(headers, resolved.tenantId);
    } else if (status === 'draining') {
      await this.controlPlaneService.drainEndpoint(headers, resolved.tenantId);
    }

    return updated;
  }

  testTenantConnection(
    headers: HeaderMap,
    tenantRef: string,
    body?: { dbPassword?: string; credentialRef?: string },
  ) {
    return this.resolveTenant(headers, tenantRef).then((tenant) =>
      this.controlPlaneService.testConnection(headers, tenant.tenantId, body),
    );
  }

  async listTenantUsers(headers: HeaderMap, tenantRef: string) {
    const tenant = await this.resolveTenant(headers, tenantRef);
    return this.usersService.getAllUsers(tenant.tenantCode);
  }

  private extractRegistryTenants(payload: unknown): RegistryTenant[] {
    const rows =
      payload &&
      typeof payload === 'object' &&
      Array.isArray((payload as { tenants?: unknown[] }).tenants)
        ? ((payload as { tenants: RegistryTenant[] }).tenants ?? [])
        : [];

    return rows.filter((row) => row && typeof row === 'object' && typeof row.id === 'string');
  }

  private extractEndpoints(payload: unknown): EndpointRecord[] {
    if (!Array.isArray(payload)) {
      return [];
    }

    return payload.filter(
      (row): row is EndpointRecord =>
        !!row &&
        typeof row === 'object' &&
        typeof (row as { tenantId?: unknown }).tenantId === 'string' &&
        typeof (row as { tenantCode?: unknown }).tenantCode === 'string',
    );
  }

  private async resolveTenant(headers: HeaderMap, tenantRef: string) {
    const normalizedRef = String(tenantRef || '').trim();
    if (!normalizedRef) {
      throw new NotFoundException('Tenant reference is required');
    }

    const tenants = await this.listTenants(headers);
    const normalizedCode = normalizedRef.toUpperCase();
    const matched =
      tenants.find((tenant) => tenant.tenantId === normalizedRef) ??
      tenants.find((tenant) => tenant.tenantCode.toUpperCase() === normalizedCode);

    if (!matched) {
      throw new NotFoundException(`Tenant not found: ${tenantRef}`);
    }

    return matched;
  }

  private async safeCountTenantUsers(companyCode: string | null): Promise<number | null> {
    const normalizedCode = String(companyCode || '').trim().toUpperCase();
    if (!normalizedCode) {
      return null;
    }

    try {
      const result = await this.usersService.getAllUsers(normalizedCode);
      if (Array.isArray(result)) {
        return result.length;
      }
      if (result && typeof result === 'object' && Array.isArray((result as { users?: unknown[] }).users)) {
        return (result as { users: unknown[] }).users.length;
      }
      return 0;
    } catch {
      return 0;
    }
  }

  private toTenantSummary(
    tenant: RegistryTenant,
    endpoint: EndpointRecord | null,
    userCount: number | null,
  ) {
    const tenantCode = String(tenant.companyCode || '').trim().toUpperCase();
    const companyName = tenant.companyLegalNameEn || tenant.companyLocalName || tenantCode || null;
    const tenantSeq = Number.isFinite(Number(tenant.tenantSeq)) ? Number(tenant.tenantSeq) : null;
    const registryDetails =
      tenant.databaseConnectionDetails && typeof tenant.databaseConnectionDetails === 'object'
        ? tenant.databaseConnectionDetails
        : {};
    const fallbackDbHost =
      String(
        endpoint?.dbHost ??
          tenant.dbHost ??
          registryDetails.host ??
          registryDetails.dbHost ??
          '',
      ).trim() || '';
    const fallbackDbPortRaw =
      endpoint?.dbPort ??
      tenant.dbPort ??
      registryDetails.port ??
      registryDetails.dbPort ??
      null;
    const fallbackDbPort = Number.isFinite(Number(fallbackDbPortRaw))
      ? Number(fallbackDbPortRaw)
      : null;
    const fallbackDbName =
      String(
        endpoint?.dbName ??
          tenant.dbName ??
          registryDetails.databaseName ??
          registryDetails.dbName ??
          '',
      ).trim() || '';
    const fallbackDbUser =
      String(
        endpoint?.dbUser ??
          tenant.dbUser ??
          registryDetails.username ??
          registryDetails.user ??
          '',
      ).trim() || '';

    return {
      tenantId: tenant.id,
      tenantCode,
      tenantSeq,
      tenantDisplayId: tenantSeq ? `tenant_${String(tenantSeq).padStart(5, '0')}` : tenant.id,
      companyName,
      companyLocalName: tenant.companyLocalName,
      contactPersonName: tenant.contactPersonName,
      contactEmail: tenant.contactEmail,
      registrationPlan: tenant.registrationPlan,
      maxAccounts: tenant.numberOfAuthorizedAccounts,
      registryStatus: tenant.status,
      hasEndpoint: Boolean(endpoint),
      endpointStatus: endpoint?.status ?? null,
      status: endpoint?.status ?? null,
      dbHost: fallbackDbHost,
      dbPort: fallbackDbPort,
      dbName: fallbackDbName,
      dbUser: fallbackDbUser,
      userCount,
      createdAt: tenant.createdAt,
      updatedAt: endpoint?.updatedAt ?? tenant.updatedAt,
    };
  }
}

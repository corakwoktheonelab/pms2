import { Injectable, NotFoundException } from '@nestjs/common';

import { ControlPlaneService } from '../control-plane/control-plane.service';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { UpdateTenantConnectionDto } from './dto/update-tenant-connection.dto';

type HeaderMap = Record<string, string | undefined>;

@Injectable()
export class CentralAdminService {
  constructor(
    private readonly controlPlaneService: ControlPlaneService,
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {}

  listTenants(headers: HeaderMap) {
    return this.controlPlaneService.listEndpoints(headers);
  }

  getTenant(headers: HeaderMap, tenantId: string) {
    return this.controlPlaneService.getEndpoint(headers, tenantId);
  }

  async updateTenantConnection(
    headers: HeaderMap,
    tenantId: string,
    body: UpdateTenantConnectionDto,
  ) {
    const { status, ...updateBody } = body;
    const updated = await this.controlPlaneService.updateEndpoint(headers, tenantId, updateBody);

    if (status === 'active') {
      await this.controlPlaneService.activateEndpoint(headers, tenantId);
    } else if (status === 'draining') {
      await this.controlPlaneService.drainEndpoint(headers, tenantId);
    }

    return updated;
  }

  testTenantConnection(
    headers: HeaderMap,
    tenantId: string,
    body?: { dbPassword?: string; credentialRef?: string },
  ) {
    return this.controlPlaneService.testConnection(headers, tenantId, body);
  }

  async listTenantUsers(tenantId: string) {
    const tenant = await this.prisma.getTenantRegistryByTenantIdOrCompanyCode(tenantId);
    if (!tenant) {
      throw new NotFoundException(`Tenant ${tenantId} not found`);
    }

    return this.usersService.getAllUsers(tenant.companyCode);
  }
}

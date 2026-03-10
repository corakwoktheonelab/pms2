import { Injectable } from '@nestjs/common';

import { ControlPlaneService } from '../control-plane/control-plane.service';
import { UsersService } from '../users/users.service';
import { UpdateTenantConnectionDto } from './dto/update-tenant-connection.dto';

type HeaderMap = Record<string, string | undefined>;

@Injectable()
export class CentralAdminService {
  constructor(
    private readonly controlPlaneService: ControlPlaneService,
    private readonly usersService: UsersService,
  ) {}

  listTenants(headers: HeaderMap) {
    return this.controlPlaneService.listEndpoints(headers);
  }

  getTenant(headers: HeaderMap, tenantCode: string) {
    return this.controlPlaneService.getEndpoint(headers, tenantCode);
  }

  async updateTenantConnection(
    headers: HeaderMap,
    tenantCode: string,
    body: UpdateTenantConnectionDto,
  ) {
    const { status, ...updateBody } = body;
    const updated = await this.controlPlaneService.updateEndpoint(headers, tenantCode, updateBody);

    if (status === 'active') {
      await this.controlPlaneService.activateEndpoint(headers, tenantCode);
    } else if (status === 'draining') {
      await this.controlPlaneService.drainEndpoint(headers, tenantCode);
    }

    return updated;
  }

  testTenantConnection(
    headers: HeaderMap,
    tenantCode: string,
    body?: { dbPassword?: string; credentialRef?: string },
  ) {
    return this.controlPlaneService.testConnection(headers, tenantCode, body);
  }

  async listTenantUsers(tenantCode: string) {
    return this.usersService.getAllUsers(tenantCode);
  }
}

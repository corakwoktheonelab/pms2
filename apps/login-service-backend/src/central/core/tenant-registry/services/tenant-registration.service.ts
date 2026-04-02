import { Injectable } from '@nestjs/common';
import { CentralAdminCreationService } from './central-admin-creation.service';
import { TenantProvisionSagaService } from '../saga/tenant-provision-saga.service';

@Injectable()
export class TenantRegistrationService {
  constructor(
    private readonly centralAdminService: CentralAdminCreationService,
    private readonly tenantProvisionSagaService: TenantProvisionSagaService,
  ) {}

  async listApprovalRequests(filters?: { status?: string; companyCode?: string; limit?: number }) {
    return this.centralAdminService.listApprovalRequests(filters);
  }

  async getApprovalRequestById(requestId: string) {
    return this.centralAdminService.getApprovalRequestById(requestId);
  }

  async updateApprovalRequest(
    requestId: string,
    payload: Record<string, unknown>,
    updatedBy?: string | null,
  ) {
    return this.tenantProvisionSagaService.updatePendingRegistrationRequest(
      requestId,
      payload,
      updatedBy ?? null,
    );
  }

  async listTenantLicenses(limit?: number) {
    return this.centralAdminService.listTenantLicenses(limit);
  }

  async listTenants(filters?: { status?: string; companyCode?: string; limit?: number }) {
    return this.centralAdminService.listTenants(filters);
  }

  async updateTenantRegistryRecord(
    tenantId: string,
    patch: Record<string, unknown>,
    updatedBy?: string | null,
  ) {
    return this.centralAdminService.updateTenantRegistryRecord(tenantId, patch, updatedBy ?? null);
  }

  async submit(payload: any) {
    return this.tenantProvisionSagaService.submitRegistration(payload);
  }
}

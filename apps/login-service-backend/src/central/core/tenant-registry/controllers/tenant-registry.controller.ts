import { Controller, Post, Body, Logger, Get, Query, Param } from '@nestjs/common';
import { CentralAdminCreationService } from '../services/central-admin-creation.service';

@Controller('api/services/tenant-registry')
export class TenantRegistryController {
  private readonly logger = new Logger(TenantRegistryController.name);

  constructor(private readonly service: CentralAdminCreationService) {
    console.log('[INIT] TenantRegistryController initialized');
    this.logger.log('[INIT] TenantRegistryController initialized');
  }

  @Get()
  async list(
    @Query('status') status?: string,
    @Query('companyCode') companyCode?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit = Number.parseInt(String(limit ?? 50), 10);
    return this.service.listApprovalRequests({
      status,
      companyCode,
      limit: Number.isFinite(parsedLimit) ? parsedLimit : 50,
    });
  }

  @Get('approval-requests')
  async listApprovalRequests(
    @Query('status') status?: string,
    @Query('companyCode') companyCode?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit = Number.parseInt(String(limit ?? 50), 10);
    return this.service.listApprovalRequests({
      status,
      companyCode,
      limit: Number.isFinite(parsedLimit) ? parsedLimit : 50,
    });
  }

  @Get('approval-requests/:requestId')
  async getApprovalRequest(@Param('requestId') requestId: string) {
    return this.service.getApprovalRequestById(requestId);
  }

  @Post('database-validation')
  async validateDatabaseSetup(@Body() payload: any) {
    return this.service.validateDatabaseSetup(payload);
  }

  @Get('licenses')
  async listLicenses(@Query('limit') limit?: string) {
    const parsedLimit = Number.parseInt(String(limit ?? 50), 10);
    return this.service.listTenantLicenses(Number.isFinite(parsedLimit) ? parsedLimit : 50);
  }

  @Get('tenants')
  async listTenants(
    @Query('status') status?: string,
    @Query('companyCode') companyCode?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit = Number.parseInt(String(limit ?? 100), 10);
    return this.service.listTenants({
      status,
      companyCode,
      limit: Number.isFinite(parsedLimit) ? parsedLimit : 100,
    });
  }

  @Get('tenant-user-approvals')
  async listTenantUserApprovals(
    @Query('status') status?: string,
    @Query('companyCode') companyCode?: string,
    @Query('tenantId') tenantId?: string,
    @Query('requestedBy') requestedBy?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit = Number.parseInt(String(limit ?? 100), 10);
    return this.service.listTenantUserApprovalRequests({
      status,
      companyCode,
      tenantId,
      requestedBy,
      limit: Number.isFinite(parsedLimit) ? parsedLimit : 100,
    });
  }

  @Post('tenant-user-approvals')
  async submitTenantUserApprovals(
    @Body()
    body: {
      tenantId?: string;
      companyCode?: string;
      requestedBy?: string;
      requestedByEmail?: string;
      batchName?: string;
      batchNotes?: string;
      users?: Array<{
        fullName?: string;
        contactEmail?: string;
        phoneNumber?: string;
        roleAssignment?: string;
        permissions?: string[];
        notes?: string;
        passwordOption?: 'auto' | 'manual';
        manualPassword?: string;
      }>;
    },
  ) {
    return this.service.submitTenantUserCreationRequests(body);
  }

  @Post('tenant-user-approvals/:requestId/decision')
  async decideTenantUserApproval(
    @Param('requestId') requestId: string,
    @Body()
    body: {
      status: 'approved' | 'rejected';
      reviewedBy?: string;
      reviewedByEmail?: string;
      reviewComment?: string;
    },
  ) {
    return this.service.reviewTenantUserApprovalRequest(requestId, body);
  }

  @Post('tenant-users/provision')
  async provisionTenantUser(
    @Body()
    body: {
      tenantId?: string;
      companyCode?: string;
      requestedBy?: string;
      requestedByEmail?: string;
      fullName?: string;
      contactEmail?: string;
      phoneNumber?: string;
      roleAssignment?: string;
      permissions?: string[];
      notes?: string;
      passwordOption?: 'auto' | 'manual';
      manualPassword?: string;
    },
  ) {
    return this.service.provisionTenantUserLogin(body);
  }

  @Post('approval-requests/:requestId/self-approve')
  async selfApprove(
    @Param('requestId') requestId: string,
    @Body() body: { reviewedBy?: string; reviewedByEmail?: string; reviewComment?: string },
  ) {
    return this.service.selfApproveRegistrationRequest(requestId, {
      reviewedBy: body?.reviewedBy ?? null,
      reviewedByEmail: body?.reviewedByEmail ?? null,
      reviewComment: body?.reviewComment ?? null,
    });
  }

  @Post()
  async submit(@Body() payload: any) {
    console.log('[ENDPOINT HIT] POST /api/services/tenant-registry', payload);
    this.logger.log('[ENDPOINT HIT] POST /api/services/tenant-registry');
    this.logger.debug('[PAYLOAD]', payload);
    
    try {
      const result = await this.service.submit(payload);
      const registrationRef = result?.registrationRequest?.id ?? result?.tenant?.id ?? result?.license?.id;
      console.log('[SUCCESS] Tenant registration submitted', registrationRef);
      this.logger.log('[SUCCESS] Tenant registration submitted', registrationRef);
      return result;
    } catch (error: any) {
      this.logger.error('[ERROR] Failed to create tenant', error.message);
      throw error;
    }
  }
}

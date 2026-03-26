import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Logger,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { JwtPayload } from '../../../auth/interfaces';
import { CentralAdminCreationService } from '../services/central-admin-creation.service';

type AuthenticatedRequest = {
  user?: JwtPayload;
};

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

  @Patch('tenants/:tenantId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('central_admin')
  async updateTenantRegistry(
    @Req() req: AuthenticatedRequest,
    @Param('tenantId') tenantId: string,
    @Body()
    body: {
      companyLegalNameEn?: string;
      companyLocalName?: string;
      primaryDomainName?: string;
      contactPersonName?: string;
      contactPosition?: string | null;
      telephoneNumber?: string;
      officePhone?: string | null;
      officeExt?: string | null;
      mobilePhone?: string | null;
      contactEmail?: string;
      website?: string | null;
      registrationPlan?: string;
      subscriptionPeriod?: string;
      numberOfAuthorizedAccounts?: number;
      preferredLanguage?: string;
    },
  ) {
    return this.service.updateTenantRegistryRecord(tenantId, body, req.user?.sub ?? null);
  }

  @Get('tenant-user-approvals')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('central_admin')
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
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('tenant_admin')
  async submitTenantUserApprovals(
    @Req() req: AuthenticatedRequest,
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
    const user = req.user;
    const companyCodeFromJwt = String(user?.companyCode ?? '')
      .trim()
      .toUpperCase();
    const companyCodeFromBody = String(body?.companyCode ?? '')
      .trim()
      .toUpperCase();

    if (companyCodeFromBody && companyCodeFromBody !== companyCodeFromJwt) {
      throw new ForbiddenException('companyCode does not match authenticated tenant');
    }

    return this.service.submitTenantUserCreationRequests({
      ...body,
      companyCode: companyCodeFromJwt || body?.companyCode,
      requestedBy: user?.sub,
      requestedByEmail: user?.email,
    });
  }

  @Post('tenant-user-approvals/:requestId/decision')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('central_admin')
  async decideTenantUserApproval(
    @Req() req: AuthenticatedRequest,
    @Param('requestId') requestId: string,
    @Body()
    body: {
      status: 'approved' | 'rejected';
      reviewedBy?: string;
      reviewedByEmail?: string;
      reviewComment?: string;
    },
  ) {
    return this.service.reviewTenantUserApprovalRequest(requestId, {
      ...body,
      reviewedBy: req.user?.sub,
      reviewedByEmail: req.user?.email,
    });
  }

  @Post('tenant-users/provision')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('tenant_admin', 'central_admin')
  async provisionTenantUser(
    @Req() req: AuthenticatedRequest,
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
    const user = req.user;
    const actorRole = String(user?.accountType ?? '').toLowerCase();
    const companyCodeFromJwt = String(user?.companyCode ?? '')
      .trim()
      .toUpperCase();
    const companyCodeFromBody = String(body?.companyCode ?? '')
      .trim()
      .toUpperCase();

    if (
      actorRole === 'tenant_admin' &&
      companyCodeFromBody &&
      companyCodeFromBody !== companyCodeFromJwt
    ) {
      throw new ForbiddenException('companyCode does not match authenticated tenant');
    }

    return this.service.provisionTenantUserLogin({
      ...body,
      companyCode:
        actorRole === 'tenant_admin' ? companyCodeFromJwt || body?.companyCode : body?.companyCode,
      requestedBy: user?.sub,
      requestedByEmail: user?.email,
    });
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

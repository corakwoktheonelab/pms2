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
import {
  ApiBearerAuth,
  ApiBody,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { JwtPayload } from '../../../auth/interfaces';
import { CentralAdminCreationService } from '../services/central-admin-creation.service';

type AuthenticatedRequest = {
  user?: JwtPayload;
};

const approvalRequestItemExample = {
  id: 'approval-request-001',
  tenantId: 'tenant-registry-id-001',
  companyCode: 'GDC',
  tenantUserId: 'tenant-user-request-001',
  requestedBy: 'central-user-001',
  reviewedBy: null,
  payload: {
    registrationType: 'tenant_onboarding',
    companyCode: 'GDC',
    companyNameEn: 'Global Diagnostics Center',
    contactEmail: 'tenant.admin@gdc.example',
  },
  status: 'pending',
  reviewedAt: null,
  reviewComment: null,
  createdAt: '2026-03-25T09:45:00.000Z',
  actionRequired: true,
  actionReason: null,
};

const approvalRequestListExample = {
  success: true,
  count: 1,
  requests: [approvalRequestItemExample],
};

const approvalRequestDetailExample = {
  success: true,
  request: approvalRequestItemExample,
};

const databaseValidationRequestExample = {
  companyCode: 'GDC',
  databaseHostingType: 'self-hosted',
  databaseConnectionDetails: {
    host: 'gdc-db.example.internal',
    port: 5432,
    databaseName: 'gdc_uat',
    username: 'gdc_app',
    password: 'ExamplePassword#2026',
  },
};

const databaseValidationResponseExample = {
  success: true,
  message: 'Database connectivity validated successfully',
  checks: {
    hostAccessible: true,
    portAvailable: true,
    databaseNameAvailable: true,
  },
};

const tenantLicenseListExample = {
  success: true,
  count: 1,
  licenses: [
    {
      id: 'license-001',
      tenantId: 'tenant-registry-id-001',
      companyCode: 'GDC',
      status: 'active',
      licenseType: 'Professional',
      quotaLimit: 100,
      quotaUsed: 12,
      modules: {
        projectManagementSystem: true,
        documentManagementSystem: true,
      },
      expiresAt: '2027-03-25T00:00:00.000Z',
      issuedAt: '2026-03-25T00:00:00.000Z',
      createdAt: '2026-03-25T00:00:00.000Z',
    },
  ],
};

const tenantListExample = {
  success: true,
  count: 1,
  tenants: [
    {
      id: 'tenant-registry-id-001',
      companyCode: 'GDC',
      companyLegalNameEn: 'Global Diagnostics Center',
      companyLocalName: '環球診斷中心',
      primaryDomainName: 'gdc.example',
      contactPersonName: 'Grace Chan',
      telephoneNumber: '+886223456789',
      contactEmail: 'tenant.admin@gdc.example',
      registrationPlan: 'Professional',
      subscriptionPeriod: '12 months',
      numberOfAuthorizedAccounts: 100,
      preferredLanguage: 'en',
      status: 'active',
    },
  ],
};

const updateTenantRegistryRequestExample = {
  companyLegalNameEn: 'Global Diagnostics Center Limited',
  companyLocalName: '環球診斷中心有限公司',
  primaryDomainName: 'gdc.example',
  contactPersonName: 'Grace Chan',
  contactPosition: 'Operations Director',
  telephoneNumber: '+886223456789',
  officePhone: '+886223456700',
  officeExt: '128',
  mobilePhone: '+886912345678',
  contactEmail: 'tenant.admin@gdc.example',
  website: 'https://gdc.example',
  registrationPlan: 'Professional',
  subscriptionPeriod: '12 months',
  numberOfAuthorizedAccounts: 120,
  preferredLanguage: 'en',
};

const updateTenantRegistryResponseExample = {
  success: true,
  message: 'Tenant registry updated successfully',
  tenant: tenantListExample.tenants[0],
};

const tenantUserApprovalListExample = {
  success: true,
  count: 1,
  requests: [
    {
      id: 'tenant-user-approval-001',
      tenantId: 'tenant-registry-id-001',
      companyCode: 'GDC',
      tenantUserId: 'tenant-user-gdc-001',
      requestedBy: 'central-user-001',
      reviewedBy: null,
      status: 'pending',
      reviewedAt: null,
      reviewComment: null,
      createdAt: '2026-03-25T10:00:00.000Z',
      batchId: 'tenant-user-batch-1742899500',
      payload: {
        registrationType: 'tenant_user_creation',
        tenantId: 'tenant-registry-id-001',
        companyCode: 'GDC',
        fullName: 'Lab User',
        contactEmail: 'lab.user@gdc.example',
        phoneNumber: '+886912345678',
        roleAssignment: 'tenant_user',
        permissions: ['project.read', 'sample.read'],
      },
    },
  ],
};

const tenantUserApprovalSubmitExample = {
  tenantId: 'tenant-registry-id-001',
  companyCode: 'GDC',
  batchName: 'March 2026 onboarding',
  batchNotes: 'First lab user onboarding batch',
  users: [
    {
      fullName: 'Lab User',
      contactEmail: 'lab.user@gdc.example',
      phoneNumber: '+886912345678',
      roleAssignment: 'tenant_user',
      permissions: ['project.read', 'sample.read'],
      notes: 'Night shift operator',
      passwordOption: 'auto',
    },
  ],
};

const tenantUserApprovalSubmitResponseExample = {
  success: true,
  message: 'Tenant user creation requests submitted for central admin approval',
  batchId: 'tenant-user-batch-1742899500',
  totalUsers: 1,
  successCount: 1,
  failureCount: 0,
  requests: [
    {
      requestId: 'tenant-user-approval-001',
      tenantUserId: 'tenant-user-gdc-001',
      email: 'lab.user@gdc.example',
      status: 'pending',
    },
  ],
  errors: [],
};

const tenantUserApprovalDecisionExample = {
  status: 'approved',
  reviewComment: 'Approved for tenant onboarding',
};

const tenantUserApprovalDecisionResponseExample = {
  success: true,
  requestId: 'tenant-user-approval-001',
  status: 'approved',
  tenantId: 'tenant-registry-id-001',
  companyCode: 'GDC',
  centralUserId: 'central-user-002',
  loginId: 'login-002',
  email: 'lab.user@gdc.example',
  credentialDelivery: 'email',
  credentialEmail: 'l***@gdc.example',
  fullName: 'Lab User',
  roleAssignment: 'tenant_user',
  permissions: ['project.read', 'sample.read'],
  alreadyProvisioned: false,
  message: 'Tenant user account created. A one-time password setup link was sent by email.',
};

const tenantUserProvisionExample = {
  tenantId: 'tenant-registry-id-001',
  companyCode: 'GDC',
  fullName: 'Lab User',
  contactEmail: 'lab.user@gdc.example',
  phoneNumber: '+886912345678',
  roleAssignment: 'tenant_user',
  permissions: ['project.read', 'sample.read'],
  notes: 'Provision directly from admin console',
  passwordOption: 'auto',
};

const tenantUserProvisionResponseExample = {
  success: true,
  tenantId: 'tenant-registry-id-001',
  companyCode: 'GDC',
  centralUserId: 'central-user-002',
  loginId: 'login-002',
  email: 'lab.user@gdc.example',
  credentialDelivery: 'email',
  credentialEmail: 'l***@gdc.example',
  fullName: 'Lab User',
  roleAssignment: 'tenant_user',
  permissions: ['project.read', 'sample.read'],
  alreadyProvisioned: false,
  message: 'Tenant user account created. A one-time password setup link was sent by email.',
};

const selfApproveRequestExample = {
  reviewedBy: 'central-user-001',
  reviewedByEmail: 'central.admin@example.com',
  reviewComment: 'Auto-approved after internal review',
};

const selfApproveResponseExample = {
  success: true,
  requestId: 'approval-request-001',
  tenantId: 'tenant-registry-id-001',
  licenseId: 'license-001',
  centralUserId: 'central-user-001',
  loginId: 'login-001',
  companyCode: 'GDC',
  email: 'tenant.admin@gdc.example',
  dbName: 'gdc_uat',
  dbHost: 'gdc-db.example.internal',
  credentialDelivery: 'email',
  credentialEmail: 't***@gdc.example',
  subscribedServices: ['Project Management', 'Document Management'],
  message:
    'Approval completed. Tenant admin account created and a one-time password setup link was sent by email.',
};

const registrationSubmitExample = {
  companyCode: 'GDC',
  companyNameEn: 'Global Diagnostics Center',
  companyNameZh: '環球診斷中心',
  businessAccountNumber: '24567891',
  primaryDomainName: 'gdc.example',
  countryRegion: 'TW',
  registeredAddress: '10 Science Park Rd, Hsinchu',
  contactPersonName: 'Grace Chan',
  contactPosition: 'Operations Director',
  telephoneNumber: '+886223456789',
  contactEmail: 'tenant.admin@gdc.example',
  website: 'https://gdc.example',
  registrationPlan: 'Professional',
  subscriptionPeriod: '12 months',
  numberOfAuthorizedAccounts: 100,
  coreServices: {
    projectManagementSystem: true,
    basicWorkflowManagementSystem: true,
  },
  additionalServices: {
    documentManagementSystem: true,
    equipmentManagementSystem: false,
    sampleManagementSystem: true,
    testSuiteManagementSystem: false,
    customizeWorkflowManagementSystem: false,
  },
  databaseHostingType: 'self-hosted',
  databaseConnectionDetails: {
    host: 'gdc-db.example.internal',
    port: 5432,
    databaseName: 'gdc_uat',
    username: 'gdc_app',
    password: 'ExamplePassword#2026',
  },
  preferredLanguage: 'en',
  createLoginAccount: false,
};

const registrationSubmitResponseExample = {
  success: true,
  message:
    'Tenant registration request submitted successfully. Central tenant records were created and DB provisioning is pending approval.',
  registrationId: 'approval-request-001',
  tenant: {
    id: 'tenant-registry-id-001',
  },
  registrationRequest: {
    id: 'approval-request-001',
    tenantId: 'tenant-registry-id-001',
    companyCode: 'GDC',
    status: 'pending',
  },
  license: {
    id: 'license-001',
  },
  admin: {
    id: 'central-user-001',
    email: 'tenant.admin@gdc.example',
  },
  dbInfo: {
    databaseHostingType: 'self-hosted',
    databaseName: 'gdc_uat',
    host: 'gdc-db.example.internal',
  },
};

@ApiTags('Tenant Registry')
@Controller('api/services/tenant-registry')
export class TenantRegistryController {
  private readonly logger = new Logger(TenantRegistryController.name);

  constructor(private readonly service: CentralAdminCreationService) {
    console.log('[INIT] TenantRegistryController initialized');
    this.logger.log('[INIT] TenantRegistryController initialized');
  }

  @Get()
  @ApiOperation({ summary: 'List tenant onboarding approval requests' })
  @ApiOkResponse({
    description: 'Approval request list returned',
    schema: {
      example: approvalRequestListExample,
    },
  })
  @ApiQuery({ name: 'status', required: false, example: 'pending' })
  @ApiQuery({ name: 'companyCode', required: false, example: 'GDC' })
  @ApiQuery({ name: 'limit', required: false, example: '50' })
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
  @ApiOperation({ summary: 'List tenant onboarding approval requests' })
  @ApiOkResponse({
    description: 'Approval request list returned',
    schema: {
      example: approvalRequestListExample,
    },
  })
  @ApiQuery({ name: 'status', required: false, example: 'pending' })
  @ApiQuery({ name: 'companyCode', required: false, example: 'GDC' })
  @ApiQuery({ name: 'limit', required: false, example: '50' })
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
  @ApiOperation({ summary: 'Get one tenant onboarding approval request' })
  @ApiParam({ name: 'requestId', example: 'approval-request-001' })
  @ApiOkResponse({
    description: 'Approval request returned',
    schema: {
      example: approvalRequestDetailExample,
    },
  })
  async getApprovalRequest(@Param('requestId') requestId: string) {
    return this.service.getApprovalRequestById(requestId);
  }

  @Post('database-validation')
  @ApiOperation({ summary: 'Validate tenant database connectivity before onboarding' })
  @ApiBody({
    schema: {
      example: databaseValidationRequestExample,
    },
  })
  @ApiOkResponse({
    description: 'Database validation result returned',
    schema: {
      example: databaseValidationResponseExample,
    },
  })
  async validateDatabaseSetup(@Body() payload: any) {
    return this.service.validateDatabaseSetup(payload);
  }

  @Get('licenses')
  @ApiOperation({ summary: 'List tenant licenses' })
  @ApiOkResponse({
    description: 'Tenant license list returned',
    schema: {
      example: tenantLicenseListExample,
    },
  })
  @ApiQuery({ name: 'limit', required: false, example: '50' })
  async listLicenses(@Query('limit') limit?: string) {
    const parsedLimit = Number.parseInt(String(limit ?? 50), 10);
    return this.service.listTenantLicenses(Number.isFinite(parsedLimit) ? parsedLimit : 50);
  }

  @Get('tenants')
  @ApiOperation({ summary: 'List tenant registry records' })
  @ApiOkResponse({
    description: 'Tenant registry list returned',
    schema: {
      example: tenantListExample,
    },
  })
  @ApiQuery({ name: 'status', required: false, example: 'active' })
  @ApiQuery({ name: 'companyCode', required: false, example: 'GDC' })
  @ApiQuery({ name: 'limit', required: false, example: '100' })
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
<<<<<<< Updated upstream
=======
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Update editable tenant registry fields by tenantId' })
  @ApiParam({ name: 'tenantId', example: 'tenant-registry-id-001' })
  @ApiBody({
    schema: {
      example: updateTenantRegistryRequestExample,
    },
  })
  @ApiOkResponse({
    description: 'Tenant registry updated',
    schema: {
      example: updateTenantRegistryResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' })
  @ApiForbiddenResponse({ description: 'Requires central_admin role' })
>>>>>>> Stashed changes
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
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'List tenant user approval requests' })
  @ApiOkResponse({
    description: 'Tenant user approval request list returned',
    schema: {
      example: tenantUserApprovalListExample,
    },
  })
  @ApiQuery({ name: 'status', required: false, example: 'pending' })
  @ApiQuery({ name: 'companyCode', required: false, example: 'GDC' })
  @ApiQuery({ name: 'tenantId', required: false, example: 'tenant-registry-id-001' })
  @ApiQuery({ name: 'requestedBy', required: false, example: 'central-user-001' })
  @ApiQuery({ name: 'limit', required: false, example: '100' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' })
  @ApiForbiddenResponse({ description: 'Requires central_admin role' })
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
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Submit tenant user creation requests for approval' })
  @ApiBody({
    schema: {
      example: tenantUserApprovalSubmitExample,
    },
  })
  @ApiOkResponse({
    description: 'Tenant user approval batch accepted',
    schema: {
      example: tenantUserApprovalSubmitResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role' })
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
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Approve or reject a tenant user creation request' })
  @ApiParam({ name: 'requestId', example: 'tenant-user-approval-001' })
  @ApiBody({
    schema: {
      example: tenantUserApprovalDecisionExample,
    },
  })
  @ApiOkResponse({
    description: 'Tenant user approval decision processed',
    schema: {
      example: tenantUserApprovalDecisionResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' })
  @ApiForbiddenResponse({ description: 'Requires central_admin role' })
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
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Provision a tenant user immediately without approval queue' })
  @ApiBody({
    schema: {
      example: tenantUserProvisionExample,
    },
  })
  @ApiOkResponse({
    description: 'Tenant user provisioned',
    schema: {
      example: tenantUserProvisionResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin or central_admin role' })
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
  @ApiOperation({ summary: 'Self-approve tenant onboarding request and provision tenant admin account' })
  @ApiParam({ name: 'requestId', example: 'approval-request-001' })
  @ApiBody({
    schema: {
      example: selfApproveRequestExample,
    },
  })
  @ApiOkResponse({
    description: 'Tenant onboarding request self-approved',
    schema: {
      example: selfApproveResponseExample,
    },
  })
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
  @ApiOperation({ summary: 'Submit a tenant onboarding request' })
  @ApiBody({
    schema: {
      example: registrationSubmitExample,
    },
  })
  @ApiOkResponse({
    description: 'Tenant onboarding request accepted',
    schema: {
      example: registrationSubmitResponseExample,
    },
  })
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

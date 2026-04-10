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
import { TenantDatabaseProvisionService } from '../services/tenant-database-provision.service';
import { TenantRegistrationApprovalService } from '../services/tenant-registration-approval.service';
import { TenantRegistrationService } from '../services/tenant-registration.service';
import { TenantProvisionSagaService } from '../saga/tenant-provision-saga.service';

type AuthenticatedRequest = {
  user?: JwtPayload;
};

const tenantUserApprovalBatchExample = {
  tenantId: '00000000-0000-0000-0000-000000000001',
  companyCode: 'GDC',
  batchName: '2026-Q1 新進人員',
  batchNotes: '批次建立研發部門帳號',
  users: [
    {
      fullName: '王小明',
      contactEmail: 'ming.wang@gdc.example',
      phoneNumber: '+886912345678',
      roleAssignment: 'lab_user',
      permissions: ['sample.read', 'project.read'],
      notes: '新進分析人員',
      passwordOption: 'auto',
    },
  ],
};

const tenantUserDecisionExample = {
  status: 'approved',
  reviewComment: '資料完整，核准建立帳號。',
};

const tenantRegistrationExample = {
  companyLegalNameEn: 'Global Diagnostics Center',
  companyLocalName: '全球檢測中心',
  companyCode: 'GDC',
  businessAccountNumber: '12345678',
  primaryDomainName: 'gdc.example',
  countryRegion: 'TW',
  contactPersonName: '陳管理員',
  telephoneNumber: '+886212345678',
  contactEmail: 'admin@gdc.example',
  registeredAddress: '台北市信義區市府路 1 號',
  registrationPlan: 'Professional',
  subscriptionPeriod: '12 months',
  numberOfAuthorizedAccounts: 50,
  coreServices: {
    projectManagementSystem: true,
    basicWorkflowManagementSystem: true,
  },
  additionalServices: {
    documentManagementSystem: true,
    equipmentManagementSystem: false,
    sampleManagementSystem: true,
    testSuiteManagementSystem: true,
    customizeWorkflowManagementSystem: false,
  },
  databaseHostingType: 'self-hosted',
  databaseConnectionDetails: {
    host: 'host.docker.internal',
    port: 5432,
    databaseName: 'gdc_uat',
    username: 'postgres',
    password: 'Password123!',
  },
  preferredLanguage: 'zh-TW',
  notes: 'Swagger 範例資料',
};

const updateTenantRegistryRequestExample = {
  companyLegalNameEn: 'Global Diagnostics Center Taiwan',
  companyLocalName: '全球檢測中心台灣',
  primaryDomainName: 'gdc.example',
  contactPersonName: '陳管理員',
  contactPosition: '資訊主管',
  telephoneNumber: '+886212345678',
  officePhone: '+886212345678',
  officeExt: '123',
  mobilePhone: '+886912345678',
  contactEmail: 'admin@gdc.example',
  website: 'https://gdc.example',
  registrationPlan: 'Professional',
  subscriptionPeriod: '24 months',
  numberOfAuthorizedAccounts: 80,
  preferredLanguage: 'zh-TW',
};

const updateTenantRegistryResponseExample = {
  tenantId: 'tenant-registry-id-001',
  companyCode: 'GDC',
  ...updateTenantRegistryRequestExample,
  updatedAt: '2026-03-25T10:30:00.000Z',
};

@ApiTags('租戶註冊與管理')
@Controller('api/services/tenant-registry')
export class TenantRegistryController {
  private readonly logger = new Logger(TenantRegistryController.name);

  constructor(
    private readonly centralAdminService: CentralAdminCreationService,
    private readonly tenantRegistrationService: TenantRegistrationService,
    private readonly tenantRegistrationApprovalService: TenantRegistrationApprovalService,
    private readonly tenantDatabaseProvisionService: TenantDatabaseProvisionService,
    private readonly tenantProvisionSagaService: TenantProvisionSagaService,
  ) {
    console.log('[INIT] TenantRegistryController initialized');
    this.logger.log('[INIT] TenantRegistryController initialized');
  }

  @Get()
  @ApiOperation({
    summary: '查詢租戶申請清單',
    description: '依狀態、公司代碼與筆數限制查詢租戶註冊或審批申請資料。',
  })
  @ApiOkResponse({ description: '成功回傳租戶申請清單。' })
  @ApiQuery({ name: 'status', required: false, description: '申請狀態，例如 pending、approved、rejected。', example: 'pending' })
  @ApiQuery({ name: 'companyCode', required: false, description: '公司代碼篩選條件。', example: 'GDC' })
  @ApiQuery({ name: 'limit', required: false, description: '最多回傳筆數。', example: 50 })
  async list(
    @Query('status') status?: string,
    @Query('companyCode') companyCode?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit = Number.parseInt(String(limit ?? 50), 10);
    return this.tenantRegistrationService.listApprovalRequests({
      status,
      companyCode,
      limit: Number.isFinite(parsedLimit) ? parsedLimit : 50,
    });
  }

  @Get('approval-requests')
  @ApiOperation({
    summary: '查詢租戶申請審批清單',
    description: '查詢中央管理端目前待處理或已處理的租戶註冊申請。',
  })
  @ApiOkResponse({ description: '成功回傳租戶申請審批清單。' })
  @ApiQuery({ name: 'status', required: false, description: '申請狀態，例如 pending、approved、rejected。', example: 'pending' })
  @ApiQuery({ name: 'companyCode', required: false, description: '公司代碼篩選條件。', example: 'GDC' })
  @ApiQuery({ name: 'limit', required: false, description: '最多回傳筆數。', example: 50 })
  async listApprovalRequests(
    @Query('status') status?: string,
    @Query('companyCode') companyCode?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit = Number.parseInt(String(limit ?? 50), 10);
    return this.tenantRegistrationService.listApprovalRequests({
      status,
      companyCode,
      limit: Number.isFinite(parsedLimit) ? parsedLimit : 50,
    });
  }

  @Get('approval-requests/:requestId/preview-db-name')
  @ApiOperation({
    summary: '預覽下一個 tenant DB 名稱（不消耗 sequence）',
    description: '讀取 id_sequence_tracker 的下一個 sequence 值，回傳預覽用的 tenantDbName，不執行 UPDATE。',
  })
  @ApiParam({ name: 'requestId', description: '租戶申請單 ID。', example: '7d4ec6f4-68af-4e66-8efe-d674756bc4ab' })
  @ApiOkResponse({ description: '成功回傳預覽 tenantDbName。', schema: { example: { tenantDbName: 'tenant_00003', tenantSeq: 3 } } })
  async previewDbName(@Param('requestId') _requestId: string) {
    return this.centralAdminService.previewNextTenantDbName();
  }

  @Get('approval-requests/:requestId')
  @ApiOperation({
    summary: '查詢單筆租戶申請',
    description: '依申請單 ID 讀取單筆租戶註冊申請與審批資訊。',
  })
  @ApiParam({ name: 'requestId', description: '租戶申請單 ID。', example: '7d4ec6f4-68af-4e66-8efe-d674756bc4ab' })
  @ApiOkResponse({ description: '成功回傳單筆租戶申請內容。' })
  async getApprovalRequest(@Param('requestId') requestId: string) {
    return this.tenantRegistrationService.getApprovalRequestById(requestId);
  }

  @Patch('approval-requests/:requestId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('central_admin')
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: '更新待審核租戶申請',
    description: '中央管理員依申請單 ID 更新待審核中的租戶註冊申請內容。',
  })
  @ApiParam({ name: 'requestId', description: '租戶申請單 ID。', example: '7d4ec6f4-68af-4e66-8efe-d674756bc4ab' })
  @ApiBody({
    description: '待審核租戶註冊申請更新資料。',
    schema: {
      example: tenantRegistrationExample,
    },
  })
  @ApiOkResponse({ description: '成功更新待審核租戶申請。' })
  @ApiUnauthorizedResponse({ description: 'JWT 無效、過期或未提供。' })
  @ApiForbiddenResponse({ description: '需要 central_admin 權限。' })
  async updateApprovalRequest(
    @Req() req: AuthenticatedRequest,
    @Param('requestId') requestId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.tenantRegistrationService.updateApprovalRequest(
      requestId,
      body,
      req.user?.sub ?? null,
    );
  }

  @Post('database-validation')
  @ApiOperation({
    summary: '驗證資料庫設定',
    description: '驗證租戶自建資料庫的連線資訊是否可用。',
  })
  @ApiBody({
    description: '資料庫設定驗證請求。',
    schema: {
      example: {
        connectionDetails: {
          host: 'host.docker.internal',
          port: 5432,
          databaseName: 'gdc_uat',
          username: 'postgres',
          password: 'Password123!',
        },
      },
    },
  })
  @ApiOkResponse({ description: '成功回傳資料庫驗證結果。' })
  async validateDatabaseSetup(@Body() payload: any) {
    return this.tenantDatabaseProvisionService.validateDatabaseSetup(payload);
  }

  @Get('licenses')
  @ApiOperation({
    summary: '查詢租戶授權清單',
    description: '回傳目前租戶授權與配額資料。',
  })
  @ApiOkResponse({ description: '成功回傳租戶授權清單。' })
  @ApiQuery({ name: 'limit', required: false, description: '最多回傳筆數。', example: 50 })
  async listLicenses(@Query('limit') limit?: string) {
    const parsedLimit = Number.parseInt(String(limit ?? 50), 10);
    return this.tenantRegistrationService.listTenantLicenses(
      Number.isFinite(parsedLimit) ? parsedLimit : 50,
    );
  }

  @Get('tenants')
  @ApiOperation({
    summary: '查詢租戶清單',
    description: '依租戶狀態、公司代碼與筆數限制查詢租戶基本資料。',
  })
  @ApiOkResponse({ description: '成功回傳租戶清單。' })
  @ApiQuery({ name: 'status', required: false, description: '租戶狀態，例如 active、inactive。', example: 'active' })
  @ApiQuery({ name: 'companyCode', required: false, description: '公司代碼篩選條件。', example: 'GDC' })
  @ApiQuery({ name: 'limit', required: false, description: '最多回傳筆數。', example: 100 })
  async listTenants(
    @Query('status') status?: string,
    @Query('companyCode') companyCode?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit = Number.parseInt(String(limit ?? 100), 10);
    return this.tenantRegistrationService.listTenants({
      status,
      companyCode,
      limit: Number.isFinite(parsedLimit) ? parsedLimit : 100,
    });
  }

  @Patch('tenants/:tenantId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('central_admin')
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: '更新租戶主檔可編輯欄位',
    description: '由中央管理員依 tenantId 更新租戶主檔中的可編輯欄位。',
  })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: '租戶主檔 ID。',
  })
  @ApiBody({
    description: '租戶主檔更新資料。',
    schema: {
      example: updateTenantRegistryRequestExample,
    },
  })
  @ApiOkResponse({
    description: '成功更新租戶主檔。',
    schema: {
      example: updateTenantRegistryResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'JWT 無效、過期或未提供。' })
  @ApiForbiddenResponse({ description: '需要 central_admin 權限。' })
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
    return this.tenantRegistrationService.updateTenantRegistryRecord(
      tenantId,
      body,
      req.user?.sub ?? null,
    );
  }

  @Get('tenant-user-approvals')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('central_admin')
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: '查詢租戶使用者審批清單',
    description: '中央管理員查詢租戶管理員送出的帳號建立審批請求。',
  })
  @ApiOkResponse({ description: '成功回傳租戶使用者審批清單。' })
  @ApiUnauthorizedResponse({ description: 'JWT 無效、過期或未提供。' })
  @ApiForbiddenResponse({ description: '需要 central_admin 權限。' })
  @ApiQuery({ name: 'status', required: false, description: '審批狀態，例如 pending、approved、rejected。', example: 'pending' })
  @ApiQuery({ name: 'companyCode', required: false, description: '公司代碼篩選條件。', example: 'GDC' })
  @ApiQuery({ name: 'tenantId', required: false, description: '租戶 ID 篩選條件。', example: '00000000-0000-0000-0000-000000000001' })
  @ApiQuery({ name: 'requestedBy', required: false, description: '申請人帳號或 ID。', example: 'tenant-admin-001' })
  @ApiQuery({ name: 'limit', required: false, description: '最多回傳筆數。', example: 100 })
  async listTenantUserApprovals(
    @Query('status') status?: string,
    @Query('companyCode') companyCode?: string,
    @Query('tenantId') tenantId?: string,
    @Query('requestedBy') requestedBy?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit = Number.parseInt(String(limit ?? 100), 10);
    return this.centralAdminService.listTenantUserApprovalRequests({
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
  @ApiOperation({
    summary: '送出租戶使用者建立審批',
    description: '租戶管理員批次送出帳號建立請求，等待中央管理員審批。',
  })
  @ApiBody({
    description: '租戶使用者批次建立審批資料。',
    schema: { example: tenantUserApprovalBatchExample },
  })
  @ApiOkResponse({ description: '成功送出租戶使用者建立審批請求。' })
  @ApiUnauthorizedResponse({ description: 'JWT 無效、過期或未提供。' })
  @ApiForbiddenResponse({ description: '需要 tenant_admin 權限，且 companyCode 必須符合 JWT。' })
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

    return this.centralAdminService.submitTenantUserCreationRequests({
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
  @ApiOperation({
    summary: '審核租戶使用者建立申請',
    description: '中央管理員核准或退回租戶使用者建立申請。',
  })
  @ApiParam({ name: 'requestId', description: '租戶使用者審批申請 ID。', example: 'a6114a6e-d7b3-4a42-9d90-d1af5c4c5f39' })
  @ApiBody({
    description: '審批決策資料。',
    schema: { example: tenantUserDecisionExample },
  })
  @ApiOkResponse({ description: '成功完成租戶使用者申請審核。' })
  @ApiUnauthorizedResponse({ description: 'JWT 無效、過期或未提供。' })
  @ApiForbiddenResponse({ description: '需要 central_admin 權限。' })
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
    return this.tenantProvisionSagaService.reviewTenantUserApprovalRequest(requestId, {
      ...body,
      reviewedBy: req.user?.sub,
      reviewedByEmail: req.user?.email,
    });
  }

  @Post('tenant-users/provision')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('tenant_admin', 'central_admin')
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: '直接建立租戶使用者登入帳號',
    description: '租戶管理員或中央管理員直接建立租戶使用者登入帳號。',
  })
  @ApiBody({
    description: '單筆租戶使用者建立資料。',
    schema: {
      example: {
        tenantId: '00000000-0000-0000-0000-000000000001',
        companyCode: 'GDC',
        fullName: '王小明',
        contactEmail: 'ming.wang@gdc.example',
        phoneNumber: '+886912345678',
        roleAssignment: 'lab_user',
        permissions: ['sample.read', 'project.read'],
        passwordOption: 'auto',
      },
    },
  })
  @ApiOkResponse({ description: '成功建立租戶使用者登入帳號。' })
  @ApiUnauthorizedResponse({ description: 'JWT 無效、過期或未提供。' })
  @ApiForbiddenResponse({ description: '權限不足，或 tenant_admin 的 companyCode 與 JWT 不一致。' })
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

    return this.centralAdminService.provisionTenantUserLogin({
      ...body,
      companyCode:
        actorRole === 'tenant_admin' ? companyCodeFromJwt || body?.companyCode : body?.companyCode,
      requestedBy: user?.sub,
      requestedByEmail: user?.email,
    });
  }

  @Post('approval-requests/:requestId/self-approve')
  @ApiOperation({
    summary: '租戶申請自動核准',
    description: '依申請單 ID 執行自動核准流程，通常用於特定自助註冊情境。',
  })
  @ApiParam({ name: 'requestId', description: '租戶申請單 ID。', example: '7d4ec6f4-68af-4e66-8efe-d674756bc4ab' })
  @ApiBody({
    description: '自動核准補充資料。',
    schema: {
      example: {
        reviewedBy: 'system-admin-001',
        reviewedByEmail: 'system-admin@example.com',
        reviewComment: '系統自動核准',
      },
    },
  })
  @ApiOkResponse({ description: '成功完成租戶申請自動核准。' })
  async selfApprove(
    @Param('requestId') requestId: string,
    @Body() body: { reviewedBy?: string; reviewedByEmail?: string; reviewComment?: string },
  ) {
    return this.tenantRegistrationApprovalService.selfApproveRegistrationRequest(requestId, {
      reviewedBy: body?.reviewedBy ?? null,
      reviewedByEmail: body?.reviewedByEmail ?? null,
      reviewComment: body?.reviewComment ?? null,
    });
  }

  @Post()
  @ApiOperation({
    summary: '送出租戶註冊申請',
    description: '送出新的租戶註冊資料，建立租戶申請、授權與相關審批流程。',
  })
  @ApiBody({
    description: '租戶註冊申請資料。',
    schema: { example: tenantRegistrationExample },
  })
  @ApiOkResponse({ description: '成功送出租戶註冊申請。' })
  async submit(@Body() payload: any) {
    console.log('[ENDPOINT HIT] POST /api/services/tenant-registry', payload);
    this.logger.log('[ENDPOINT HIT] POST /api/services/tenant-registry');
    this.logger.debug('[PAYLOAD]', payload);
    
    try {
      const result = await this.tenantRegistrationService.submit(payload);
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

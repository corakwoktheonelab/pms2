import {
  Body,
  Controller,
  Get,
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

import { Roles } from '@/central/auth/decorators/roles.decorator';
import { JwtAuthGuard } from '@/central/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/central/auth/guards/roles.guard';
import { QueryTenantDbChangeLogDto } from '../dto/query-tenant-db-change-log.dto';
import { TestTenantDbConnectionDto } from '../dto/test-tenant-db-connection.dto';
import { UpdateTenantDbEndpointDto } from '../dto/update-tenant-db-endpoint.dto';
import { TenantDbEndpointService } from '../services/tenant-db-endpoint.service';

const tenantDbEndpointExample = {
  tenantId: 'tenant-registry-id-001',
  tenantCode: 'GDC',
  dbHost: 'gdc-db.example.internal',
  dbPort: 5432,
  dbName: 'gdc_uat',
  dbUser: 'gdc_app',
  credentialRef: 'env:GDC_DB_PASSWORD',
  sslMode: 'require',
  tlsMinVersion: 'tlsv1_3',
  tlsVerifyServerCert: true,
  tlsServerName: 'gdc-db.example.internal',
  caCertRef: 'env:GDC_DB_CA_PEM',
  connectTimeoutMs: 3000,
  poolMin: 1,
  poolMax: 20,
  status: 'active',
  version: 7,
  updatedAt: '2026-03-25T10:20:00.000Z',
  updatedBy: 'system_admin@example.com',
};

const updateTenantDbEndpointExample = {
  dbHost: 'gdc-db-dr.example.internal',
  credentialRef: 'env:GDC_DB_PASSWORD_ROTATED',
  tlsServerName: 'gdc-db-dr.example.internal',
  connectTimeoutMs: 5000,
  poolMax: 30,
};

const tenantDbEndpointStatusExample = {
  tenantId: 'tenant-registry-id-001',
  tenantCode: 'GDC',
  status: 'draining',
  version: 8,
  updatedAt: '2026-03-25T10:25:00.000Z',
  updatedBy: 'system_admin@example.com',
};

const tenantDbConnectionTestExample = {
  ok: true,
  tenantId: 'tenant-registry-id-001',
  tenantCode: 'GDC',
  durationMs: 48,
  dbTime: '2026-03-25T10:26:15.184Z',
};

const tenantDbChangeLogExample = {
  page: 1,
  limit: 20,
  total: 1,
  items: [
    {
      id: 'c74ab32d-df87-4ee9-bef1-f80f6cc62f4e',
      tenantId: 'tenant-registry-id-001',
      tenantCode: 'GDC',
      version: 7,
      action: 'UPDATE',
      changedBy: 'system_admin@example.com',
      changedAt: '2026-03-25T10:20:00.000Z',
      beforeData: {
        dbHost: 'gdc-db-old.example.internal',
        credentialRef: 'env:GDC_DB_PASSWORD',
        poolMax: 20,
      },
      afterData: {
        dbHost: 'gdc-db.example.internal',
        credentialRef: 'env:GDC_DB_PASSWORD_ROTATED',
        poolMax: 30,
      },
    },
  ],
};

const tenantIdParamDescription =
  '租戶識別碼。最新流程以 tenant_id 為主；為相容既有服務，也接受 tenant_code。';

@ApiTags('中央租戶資料庫端點')
@ApiBearerAuth('JWT')
@Controller('api/admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('system_admin', 'central_admin')
export class TenantDbEndpointController {
  constructor(private readonly service: TenantDbEndpointService) {}

  @Get('tenant-db-endpoints')
  @ApiOperation({
    summary: '查詢租戶資料庫端點清單',
    description: '依狀態查詢中央控制平面管理的租戶資料庫端點設定。',
  })
  @ApiOkResponse({
    description: '成功回傳租戶資料庫端點清單。',
    schema: {
      example: [tenantDbEndpointExample],
    },
  })
  @ApiUnauthorizedResponse({ description: 'JWT 無效、過期或未提供。' })
  @ApiForbiddenResponse({ description: '需要 system_admin 權限。' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['active', 'draining', 'disabled'],
    description: '端點狀態篩選條件。',
    example: 'active',
  })
  async listEndpoints(@Query('status') status?: 'active' | 'draining' | 'disabled') {
    return this.service.listEndpoints(status);
  }

  @Get('tenant-db-endpoints/:tenantId')
  @ApiOperation({
    summary: '查詢單一租戶資料庫端點',
    description: '依租戶識別碼查詢單一資料庫端點設定。最新流程以 tenant_id 為主。',
  })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: tenantIdParamDescription,
  })
  @ApiOkResponse({
    description: '成功回傳單一租戶資料庫端點設定。',
    schema: {
      example: tenantDbEndpointExample,
    },
  })
  async getEndpoint(@Param('tenantId') tenantId: string) {
    return this.service.getEndpoint(tenantId);
  }

  @Patch('tenant-db-endpoints/:tenantId')
  @ApiOperation({
    summary: '更新租戶資料庫端點設定',
    description: '更新指定租戶的資料庫端點設定，版本號會自動遞增。',
  })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: tenantIdParamDescription,
  })
  @ApiBody({
    type: UpdateTenantDbEndpointDto,
    description: '租戶資料庫端點更新資料。',
    examples: {
      updateEndpoint: {
        summary: '切換資料庫主機與憑證參考',
        value: updateTenantDbEndpointExample,
      },
    },
  })
  @ApiOkResponse({
    description: '成功回傳更新後的租戶資料庫端點設定。',
    schema: {
      example: {
        ...tenantDbEndpointExample,
        ...updateTenantDbEndpointExample,
        version: 8,
        updatedAt: '2026-03-25T10:25:00.000Z',
      },
    },
  })
  async updateEndpoint(
    @Param('tenantId') tenantId: string,
    @Body() body: UpdateTenantDbEndpointDto,
    @Req() req: any,
  ) {
    return this.service.updateEndpoint(tenantId, body, req.user || {});
  }

  @Post('tenant-db-endpoints/:tenantId/activate')
  @ApiOperation({
    summary: '啟用租戶資料庫端點',
    description: '將指定租戶的資料庫端點狀態切換為 active。',
  })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: tenantIdParamDescription,
  })
  @ApiOkResponse({
    description: '成功啟用租戶資料庫端點。',
    schema: {
      example: {
        ...tenantDbEndpointStatusExample,
        status: 'active',
      },
    },
  })
  async activateEndpoint(@Param('tenantId') tenantId: string, @Req() req: any) {
    return this.service.setStatus(tenantId, 'active', req.user || {});
  }

  @Post('tenant-db-endpoints/:tenantId/drain')
  @ApiOperation({
    summary: '切換為排空狀態',
    description: '將指定租戶的資料庫端點狀態切換為 draining，通常用於維護或切換流程。',
  })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: tenantIdParamDescription,
  })
  @ApiOkResponse({
    description: '成功將租戶資料庫端點切換為 draining。',
    schema: {
      example: tenantDbEndpointStatusExample,
    },
  })
  async drainEndpoint(@Param('tenantId') tenantId: string, @Req() req: any) {
    return this.service.setStatus(tenantId, 'draining', req.user || {});
  }

  @Post('tenant-db-endpoints/:tenantId/test-connection')
  @ApiOperation({
    summary: '測試租戶資料庫連線',
    description: '使用目前設定或暫時覆寫的認證資訊，測試指定租戶資料庫端點的連線狀態。',
  })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: tenantIdParamDescription,
  })
  @ApiBody({
    type: TestTenantDbConnectionDto,
    required: false,
    description: '可選的測試覆寫認證資料。',
    examples: {
      useOverrideCredential: {
        summary: '使用新的 credential_ref 進行測試',
        value: {
          credentialRef: 'env:GDC_DB_PASSWORD_ROTATED',
        },
      },
    },
  })
  @ApiOkResponse({
    description: '成功回傳資料庫連線測試結果。',
    schema: {
      example: tenantDbConnectionTestExample,
    },
  })
  async testConnection(
    @Param('tenantId') tenantId: string,
    @Body() body: TestTenantDbConnectionDto,
    @Req() req: any,
  ) {
    return this.service.testConnection(tenantId, body, req.user || {});
  }

  @Get('tenant-db-change-logs')
  @ApiOperation({
    summary: '查詢租戶資料庫端點變更紀錄',
    description: '查詢中央控制平面中租戶資料庫端點的歷史變更紀錄。',
  })
  @ApiOkResponse({
    description: '成功回傳租戶資料庫端點變更紀錄。',
    schema: {
      example: tenantDbChangeLogExample,
    },
  })
  async queryChangeLogs(@Query() query: QueryTenantDbChangeLogDto) {
    return this.service.queryChangeLogs(query);
  }
}

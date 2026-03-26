import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

import { CentralAdminGuard } from './central-admin.guard';
import { CentralAdminService } from './central-admin.service';
import { UpdateTenantConnectionDto } from './dto/update-tenant-connection.dto';

const centralAdminTenantExample = {
  tenantId: 'tenant-registry-id-001',
  tenantCode: 'GDC',
  companyName: '全球檢測中心',
  status: 'active',
  dbHost: 'gdc-db.example.internal',
  dbPort: 5432,
  dbName: 'gdc_uat',
};

@ApiTags('中央管理')
@ApiBearerAuth('JWT')
@Controller('api/central-admin')
@UseGuards(CentralAdminGuard)
export class CentralAdminController {
  constructor(private readonly centralAdminService: CentralAdminService) {}

  @Get('tenants')
  @ApiOperation({ summary: '列出中央管理可見的租戶清單' })
  @ApiOkResponse({
    description: '回傳租戶清單',
    schema: {
      example: [centralAdminTenantExample],
    },
  })
  listTenants(@Headers() headers: Record<string, string | undefined>) {
    return this.centralAdminService.listTenants(headers);
  }

  @Get('tenants/:tenantId')
  @ApiOperation({ summary: '依租戶識別碼查詢單一租戶' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: '租戶識別碼。最新租戶路由結構以 tenant_id 為主鍵；相容情況下也接受 tenant_code。',
  })
  @ApiOkResponse({
    description: '回傳租戶資料',
    schema: {
      example: centralAdminTenantExample,
    },
  })
  getTenant(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.centralAdminService.getTenant(headers, tenantId);
  }

  @Patch('tenants/:tenantId/connection')
  @ApiOperation({ summary: '以中央管理身分更新租戶資料庫連線' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: '租戶識別碼。最新租戶路由結構以 tenant_id 為主鍵；相容情況下也接受 tenant_code。',
  })
  @ApiBody({
    type: UpdateTenantConnectionDto,
    examples: {
      rotateConnection: {
        summary: '更新資料庫連線欄位',
        value: {
          dbHost: 'gdc-db-dr.example.internal',
          credentialRef: 'env:GDC_DB_PASSWORD_ROTATED',
          status: 'active',
        },
      },
    },
  })
  @ApiOkResponse({
    description: '回傳更新後的租戶連線設定',
    schema: {
      example: {
        ...centralAdminTenantExample,
        dbHost: 'gdc-db-dr.example.internal',
      },
    },
  })
  updateTenantConnection(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Body() body: UpdateTenantConnectionDto,
  ) {
    return this.centralAdminService.updateTenantConnection(headers, tenantId, body);
  }

  @Post('tenants/:tenantId/test-connection')
  @ApiOperation({ summary: '以中央管理身分測試租戶資料庫連線' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: '租戶識別碼。最新 tenant_db_endpoint 結構以 tenant_id 為主鍵；相容情況下也接受 tenant_code。',
  })
  @ApiBody({
    schema: {
      example: {
        credentialRef: 'env:GDC_DB_PASSWORD_ROTATED',
      },
    },
  })
  @ApiOkResponse({
    description: '回傳連線測試結果',
    schema: {
      example: {
        ok: true,
        tenantId: 'tenant-registry-id-001',
        tenantCode: 'GDC',
        durationMs: 48,
      },
    },
  })
  testTenantConnection(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Body() body: { dbPassword?: string; credentialRef?: string },
  ) {
    return this.centralAdminService.testTenantConnection(headers, tenantId, body);
  }

  @Get('tenants/:tenantId/users')
  @ApiOperation({ summary: '列出單一租戶的使用者清單' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: '租戶識別碼。服務會優先以 tenant_id 查詢，並相容接受 tenant_code 後再轉回 company_code 連到租戶資料庫。',
  })
  @ApiOkResponse({
    description: '回傳租戶使用者清單',
    schema: {
      example: [
        {
          id: 'tenant-user-001',
          fullName: '王小明',
          contactEmail: 'ming.wang@gdc.example',
          status: 'active',
        },
      ],
    },
  })
  listTenantUsers(@Param('tenantId') tenantId: string) {
    return this.centralAdminService.listTenantUsers(tenantId);
  }
}
